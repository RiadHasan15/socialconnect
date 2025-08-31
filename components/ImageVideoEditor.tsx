"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { 
  Crop, 
  RotateCw, 
  ZoomIn, 
  ZoomOut, 
  Sun, 
  Contrast, 
  Palette, 
  Filter,
  Download,
  X,
  RotateCcw,
  Move,
  Square,
  Circle,
  Maximize,
  Minimize,
  Scissors
} from "lucide-react";
import { Button } from "./Button";
import { Badge } from "./Badge";
import { Slider } from "./Slider";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "./Dialog";
import styles from "./ImageVideoEditor.module.css";

interface ImageVideoEditorProps {
  file: File;
  fileUrl: string;
  isOpen: boolean;
  onClose: () => void;
  onSave: (editedFile: File, editedUrl: string) => void;
  mediaType: 'image' | 'video';
}

interface EditSettings {
  brightness: number;
  contrast: number;
  saturation: number;
  rotation: number;
  scale: number;
  cropX: number;
  cropY: number;
  cropWidth: number;
  cropHeight: number;
  filter: string;
  flipHorizontal: boolean;
  flipVertical: boolean;
}

interface CropArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface AspectRatio {
  name: string;
  ratio: number | null; // null for free crop
  icon: React.ReactNode;
}

export const ImageVideoEditor = ({
  file,
  fileUrl,
  isOpen,
  onClose,
  onSave,
  mediaType
}: ImageVideoEditorProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  
  const [settings, setSettings] = useState<EditSettings>({
    brightness: 100,
    contrast: 100,
    saturation: 100,
    rotation: 0,
    scale: 1,
    cropX: 0,
    cropY: 0,
    cropWidth: 100,
    cropHeight: 100,
    filter: 'none',
    flipHorizontal: false,
    flipVertical: false
  });
  
  const [activeTab, setActiveTab] = useState<'adjust' | 'crop' | 'filter' | 'resize'>('adjust');
  const [isProcessing, setIsProcessing] = useState(false);
  const [originalDimensions, setOriginalDimensions] = useState({ width: 0, height: 0 });
  const [cropArea, setCropArea] = useState<CropArea>({ x: 0, y: 0, width: 100, height: 100 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [selectedAspectRatio, setSelectedAspectRatio] = useState<number | null>(null);

  const aspectRatios: AspectRatio[] = [
    { name: 'Free', ratio: null, icon: <Move size={16} /> },
    { name: '1:1', ratio: 1, icon: <Square size={16} /> },
    { name: '4:3', ratio: 4/3, icon: <Square size={16} /> },
    { name: '16:9', ratio: 16/9, icon: <Maximize size={16} /> },
    { name: '3:4', ratio: 3/4, icon: <Square size={16} /> },
    { name: '9:16', ratio: 9/16, icon: <Minimize size={16} /> }
  ];

  const filters = [
    { name: 'None', value: 'none', preview: 'brightness(1)' },
    { name: 'Vintage', value: 'vintage', preview: 'sepia(0.5) contrast(1.2) brightness(1.1)' },
    { name: 'Cool', value: 'cool', preview: 'hue-rotate(180deg) saturate(1.3)' },
    { name: 'Warm', value: 'warm', preview: 'hue-rotate(45deg) saturate(1.1) brightness(1.1)' },
    { name: 'B&W', value: 'bw', preview: 'grayscale(1) contrast(1.2)' },
    { name: 'Drama', value: 'drama', preview: 'contrast(1.5) brightness(0.9) saturate(1.4)' }
  ];

  useEffect(() => {
    if (isOpen && mediaType === 'image' && imageRef.current) {
      imageRef.current.onload = () => {
        if (imageRef.current) {
          const width = imageRef.current.naturalWidth;
          const height = imageRef.current.naturalHeight;
          setOriginalDimensions({ width, height });
          // Initialize crop area to full image
          setCropArea({ x: 0, y: 0, width, height });
        }
      };
    }
  }, [isOpen, mediaType]);

  const resetSettings = () => {
    setSettings({
      brightness: 100,
      contrast: 100,
      saturation: 100,
      rotation: 0,
      scale: 1,
      cropX: 0,
      cropY: 0,
      cropWidth: 100,
      cropHeight: 100,
      filter: 'none',
      flipHorizontal: false,
      flipVertical: false
    });
  };

  const applyFilter = (filterValue: string) => {
    const filterMap: Record<string, string> = {
      'none': 'none',
      'vintage': 'sepia(0.5) contrast(1.2) brightness(1.1)',
      'cool': 'hue-rotate(180deg) saturate(1.3)',
      'warm': 'hue-rotate(45deg) saturate(1.1) brightness(1.1)',
      'bw': 'grayscale(1) contrast(1.2)',
      'drama': 'contrast(1.5) brightness(0.9) saturate(1.4)'
    };
    return filterMap[filterValue] || 'none';
  };

  const getImageStyle = () => {
    const baseFilter = `brightness(${settings.brightness}%) contrast(${settings.contrast}%) saturate(${settings.saturation}%)`;
    const appliedFilter = settings.filter !== 'none' ? applyFilter(settings.filter) : '';
    
    const flipX = settings.flipHorizontal ? -1 : 1;
    const flipY = settings.flipVertical ? -1 : 1;
    
    return {
      transform: `rotate(${settings.rotation}deg) scale(${settings.scale * flipX}, ${settings.scale * flipY})`,
      filter: appliedFilter ? `${baseFilter} ${appliedFilter}` : baseFilter,
      transition: 'all 0.3s ease'
    };
  };

  const processAndSave = async () => {
    if (!canvasRef.current || !imageRef.current) return;
    
    setIsProcessing(true);
    
    try {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      const img = imageRef.current;
      
      if (!ctx) return;
      
      // Calculate crop dimensions (convert percentage to pixels if needed)
      const cropX = cropArea.x;
      const cropY = cropArea.y;
      const cropWidth = cropArea.width;
      const cropHeight = cropArea.height;
      
      // Set canvas size to crop dimensions
      canvas.width = cropWidth;
      canvas.height = cropHeight;
      
      // Clear canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      
      // Move to center for transformations
      ctx.translate(canvas.width / 2, canvas.height / 2);
      
      // Apply rotation
      ctx.rotate((settings.rotation * Math.PI) / 180);
      
      // Apply flipping
      const flipX = settings.flipHorizontal ? -1 : 1;
      const flipY = settings.flipVertical ? -1 : 1;
      ctx.scale(settings.scale * flipX, settings.scale * flipY);
      
      // Apply filters
      ctx.filter = `brightness(${settings.brightness}%) contrast(${settings.contrast}%) saturate(${settings.saturation}%)`;
      
      // Draw the cropped portion of the image
      const sourceX = cropX;
      const sourceY = cropY;
      const sourceWidth = cropWidth;
      const sourceHeight = cropHeight;
      
      ctx.drawImage(
        img,
        sourceX, sourceY, sourceWidth, sourceHeight,
        -canvas.width / 2, -canvas.height / 2, canvas.width, canvas.height
      );
      
      ctx.restore();
      
      // Convert to blob
      canvas.toBlob((blob) => {
        if (blob) {
          const editedFile = new File([blob], file.name, { type: file.type });
          const editedUrl = URL.createObjectURL(blob);
          onSave(editedFile, editedUrl);
        }
        setIsProcessing(false);
      }, file.type, 0.9);
      
    } catch (error) {
      console.error('Error processing image:', error);
      setIsProcessing(false);
    }
  };

  if (!isOpen) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className={styles.editorDialog}>
        <DialogHeader>
          <DialogTitle className={styles.editorTitle}>
            Edit {mediaType === 'image' ? 'Image' : 'Video'}
          </DialogTitle>
        </DialogHeader>

        <div className={styles.editorContainer}>
          {/* Preview Area */}
          <div className={styles.previewArea}>
            <div className={styles.mediaWrapper}>
              {mediaType === 'image' ? (
                <img
                  ref={imageRef}
                  src={fileUrl}
                  alt="Edit preview"
                  className={styles.previewMedia}
                  style={getImageStyle()}
                />
              ) : (
                <div className={styles.videoEditPlaceholder}>
                  <video
                    ref={videoRef}
                    src={fileUrl}
                    className={styles.previewMedia}
                    controls
                    muted
                  />
                  <div className={styles.videoEditNotice}>
                    <Badge variant="secondary">Video editing coming soon</Badge>
                    <p>Basic video trimming and filters will be available in a future update</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Controls Area */}
          {mediaType === 'image' && (
            <div className={styles.controlsArea}>
              {/* Tabs */}
              <div className={styles.editorTabs}>
                <button
                  type="button"
                  onClick={() => setActiveTab('adjust')}
                  className={`${styles.editorTab} ${activeTab === 'adjust' ? styles.activeTab : ''}`}
                >
                  <Sun size={16} />
                  Adjust
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('crop')}
                  className={`${styles.editorTab} ${activeTab === 'crop' ? styles.activeTab : ''}`}
                >
                  <Crop size={16} />
                  Crop
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('resize')}
                  className={`${styles.editorTab} ${activeTab === 'resize' ? styles.activeTab : ''}`}
                >
                  <Maximize size={16} />
                  Transform
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('filter')}
                  className={`${styles.editorTab} ${activeTab === 'filter' ? styles.activeTab : ''}`}
                >
                  <Filter size={16} />
                  Filters
                </button>
              </div>

              {/* Tab Content */}
              <div className={styles.tabContent}>
                {activeTab === 'adjust' && (
                  <div className={styles.adjustControls}>
                    <div className={styles.sliderGroup}>
                      <label className={styles.sliderLabel}>
                        <Sun size={16} />
                        Brightness: {settings.brightness}%
                      </label>
                      <Slider
                        value={[settings.brightness]}
                        onValueChange={(value) => setSettings(prev => ({ ...prev, brightness: value[0] }))}
                        min={0}
                        max={200}
                        step={1}
                        className={styles.slider}
                      />
                    </div>

                    <div className={styles.sliderGroup}>
                      <label className={styles.sliderLabel}>
                        <Contrast size={16} />
                        Contrast: {settings.contrast}%
                      </label>
                      <Slider
                        value={[settings.contrast]}
                        onValueChange={(value) => setSettings(prev => ({ ...prev, contrast: value[0] }))}
                        min={0}
                        max={200}
                        step={1}
                        className={styles.slider}
                      />
                    </div>

                    <div className={styles.sliderGroup}>
                      <label className={styles.sliderLabel}>
                        <Palette size={16} />
                        Saturation: {settings.saturation}%
                      </label>
                      <Slider
                        value={[settings.saturation]}
                        onValueChange={(value) => setSettings(prev => ({ ...prev, saturation: value[0] }))}
                        min={0}
                        max={200}
                        step={1}
                        className={styles.slider}
                      />
                    </div>
                  </div>
                )}

                {activeTab === 'crop' && (
                  <div className={styles.cropControls}>
                    <div className={styles.aspectRatioGrid}>
                      <label className={styles.cropLabel}>Aspect Ratio:</label>
                      <div className={styles.aspectRatioButtons}>
                        {aspectRatios.map((ratio) => (
                          <button
                            key={ratio.name}
                            type="button"
                            onClick={() => setSelectedAspectRatio(ratio.ratio)}
                            className={`${styles.aspectRatioButton} ${selectedAspectRatio === ratio.ratio ? styles.activeAspectRatio : ''}`}
                          >
                            {ratio.icon}
                            <span>{ratio.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className={styles.cropDimensions}>
                      <div className={styles.dimensionInputs}>
                        <div className={styles.dimensionGroup}>
                          <label>X Position</label>
                          <input
                            type="number"
                            value={Math.round(cropArea.x)}
                            onChange={(e) => setCropArea(prev => ({ ...prev, x: parseInt(e.target.value) || 0 }))}
                            className={styles.dimensionInput}
                            min="0"
                            max={originalDimensions.width}
                          />
                        </div>
                        <div className={styles.dimensionGroup}>
                          <label>Y Position</label>
                          <input
                            type="number"
                            value={Math.round(cropArea.y)}
                            onChange={(e) => setCropArea(prev => ({ ...prev, y: parseInt(e.target.value) || 0 }))}
                            className={styles.dimensionInput}
                            min="0"
                            max={originalDimensions.height}
                          />
                        </div>
                        <div className={styles.dimensionGroup}>
                          <label>Width</label>
                          <input
                            type="number"
                            value={Math.round(cropArea.width)}
                            onChange={(e) => setCropArea(prev => ({ ...prev, width: parseInt(e.target.value) || 100 }))}
                            className={styles.dimensionInput}
                            min="10"
                            max={originalDimensions.width}
                          />
                        </div>
                        <div className={styles.dimensionGroup}>
                          <label>Height</label>
                          <input
                            type="number"
                            value={Math.round(cropArea.height)}
                            onChange={(e) => setCropArea(prev => ({ ...prev, height: parseInt(e.target.value) || 100 }))}
                            className={styles.dimensionInput}
                            min="10"
                            max={originalDimensions.height}
                          />
                        </div>
                      </div>
                    </div>

                    <div className={styles.cropActions}>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCropArea({ x: 0, y: 0, width: originalDimensions.width, height: originalDimensions.height })}
                      >
                        <Maximize size={16} />
                        Reset Crop
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const size = Math.min(originalDimensions.width, originalDimensions.height);
                          const x = (originalDimensions.width - size) / 2;
                          const y = (originalDimensions.height - size) / 2;
                          setCropArea({ x, y, width: size, height: size });
                        }}
                      >
                        <Square size={16} />
                        Center Square
                      </Button>
                    </div>
                  </div>
                )}

                {activeTab === 'resize' && (
                  <div className={styles.resizeControls}>
                    <div className={styles.transformButtons}>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSettings(prev => ({ ...prev, rotation: prev.rotation - 90 }))}
                      >
                        <RotateCcw size={16} />
                        Rotate Left
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSettings(prev => ({ ...prev, rotation: prev.rotation + 90 }))}
                      >
                        <RotateCw size={16} />
                        Rotate Right
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSettings(prev => ({ ...prev, flipHorizontal: !prev.flipHorizontal }))}
                      >
                        <Move size={16} />
                        Flip H
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSettings(prev => ({ ...prev, flipVertical: !prev.flipVertical }))}
                      >
                        <Move size={16} />
                        Flip V
                      </Button>
                    </div>

                    <div className={styles.sliderGroup}>
                      <label className={styles.sliderLabel}>
                        <ZoomIn size={16} />
                        Scale: {(settings.scale * 100).toFixed(0)}%
                      </label>
                      <Slider
                        value={[settings.scale]}
                        onValueChange={(value) => setSettings(prev => ({ ...prev, scale: value[0] }))}
                        min={0.1}
                        max={3}
                        step={0.1}
                        className={styles.slider}
                      />
                    </div>

                    <div className={styles.presetSizes}>
                      <label className={styles.cropLabel}>Quick Resize:</label>
                      <div className={styles.presetButtons}>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSettings(prev => ({ ...prev, scale: 0.5 }))}
                        >
                          50%
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSettings(prev => ({ ...prev, scale: 0.75 }))}
                        >
                          75%
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSettings(prev => ({ ...prev, scale: 1 }))}
                        >
                          100%
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSettings(prev => ({ ...prev, scale: 1.5 }))}
                        >
                          150%
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSettings(prev => ({ ...prev, scale: 2 }))}
                        >
                          200%
                        </Button>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'filter' && (
                  <div className={styles.filterControls}>
                    <div className={styles.filterGrid}>
                      {filters.map((filter) => (
                        <button
                          key={filter.value}
                          type="button"
                          onClick={() => setSettings(prev => ({ ...prev, filter: filter.value }))}
                          className={`${styles.filterOption} ${settings.filter === filter.value ? styles.activeFilter : ''}`}
                        >
                          <div 
                            className={styles.filterPreview}
                            style={{ 
                              backgroundImage: `url(${fileUrl})`,
                              filter: filter.preview 
                            }}
                          />
                          <span className={styles.filterName}>{filter.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <DialogFooter className={styles.editorFooter}>
          <Button variant="outline" onClick={resetSettings}>
            Reset All
          </Button>
          <div className={styles.footerActions}>
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button 
              variant="primary" 
              onClick={processAndSave}
              disabled={isProcessing || mediaType === 'video'}
            >
              {isProcessing ? (
                <>Processing...</>
              ) : (
                <>
                  <Download size={16} />
                  Save Changes
                </>
              )}
            </Button>
          </div>
        </DialogFooter>

        {/* Hidden canvas for processing */}
        <canvas ref={canvasRef} style={{ display: 'none' }} />
      </DialogContent>
    </Dialog>
  );
};
