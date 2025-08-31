import React, { useState, useRef } from 'react';
import { Upload, X, Image as ImageIcon, Video, Move, Edit2, Crop, Filter, RotateCw, Zap } from 'lucide-react';
import { Button } from './Button';
import { Dialog } from './Dialog';
import { compressImages, getOptimalCompressionSettings } from '../helpers/imageCompression';
import styles from './MediaUploader.module.css';

interface MediaFile {
  id: string;
  file?: File;
  url: string;
  type: 'image' | 'video';
  name: string;
  size: number;
  thumbnail?: string;
  order: number;
}

interface MediaUploaderProps {
  files: MediaFile[];
  onFilesChange: (files: MediaFile[]) => void;
  maxFiles?: number;
  maxFileSize?: number; // in MB
  allowedTypes?: string[];
  showArrangement?: boolean;
  showEditingTools?: boolean;
}

export const MediaUploader: React.FC<MediaUploaderProps> = ({
  files,
  onFilesChange,
  maxFiles = 10,
  maxFileSize = 100, // 100MB
  allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/mov', 'video/avi'],
  showArrangement = true,
  showEditingTools = true
}) => {
  const [draggedFile, setDraggedFile] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingFile, setEditingFile] = useState<MediaFile | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [isCompressing, setIsCompressing] = useState(false);
  const [compressionProgress, setCompressionProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (selectedFiles: FileList | File[]) => {
    const fileArray = Array.from(selectedFiles);
    const validFiles: MediaFile[] = [];
    
    setIsCompressing(true);
    setCompressionProgress(0);

    try {
      // Separate images and videos
      const imageFiles: File[] = [];
      const videoFiles: File[] = [];
      
      fileArray.forEach(file => {
        // Check file type
        if (!allowedTypes.includes(file.type)) {
          console.warn(`File type ${file.type} not allowed`);
          return;
        }

        // Check max files limit
        if (files.length + validFiles.length >= maxFiles) {
          console.warn(`Maximum ${maxFiles} files allowed`);
          return;
        }

        if (file.type.startsWith('image/')) {
          imageFiles.push(file);
        } else if (file.type.startsWith('video/')) {
          // Check video file size
          if (file.size > maxFileSize * 1024 * 1024) {
            console.warn(`Video file ${file.name} exceeds size limit`);
            return;
          }
          videoFiles.push(file);
        }
      });

      let processedFiles: File[] = [];

      // Compress images
      if (imageFiles.length > 0) {
        setCompressionProgress(25);
        
        const compressionPromises = imageFiles.map(async (file, index) => {
          const fileSizeMB = file.size / (1024 * 1024);
          const compressionSettings = getOptimalCompressionSettings(fileSizeMB);
          
          try {
            const compressedFile = await compressImages([file], compressionSettings);
            setCompressionProgress(25 + (index + 1) / imageFiles.length * 50);
            return compressedFile[0];
          } catch (error) {
            console.warn(`Failed to compress ${file.name}, using original`);
            return file;
          }
        });

        const compressedImages = await Promise.all(compressionPromises);
        processedFiles = [...compressedImages, ...videoFiles];
      } else {
        processedFiles = videoFiles;
      }

      setCompressionProgress(75);

      // Create MediaFile objects
      processedFiles.forEach((file, index) => {
        const mediaFile: MediaFile = {
          id: `file_${Date.now()}_${index}`,
          file,
          url: URL.createObjectURL(file),
          type: file.type.startsWith('video/') ? 'video' : 'image',
          name: file.name,
          size: file.size,
          order: files.length + validFiles.length
        };

        // Generate thumbnail for videos
        if (mediaFile.type === 'video') {
          generateVideoThumbnail(file).then(thumbnail => {
            mediaFile.thumbnail = thumbnail;
            onFilesChange([...files, ...validFiles, mediaFile]);
          });
        } else {
          validFiles.push(mediaFile);
        }
      });

      setCompressionProgress(100);

      if (validFiles.length > 0) {
        onFilesChange([...files, ...validFiles]);
      }
    } catch (error) {
      console.error('Error processing files:', error);
    } finally {
      setTimeout(() => {
        setIsCompressing(false);
        setCompressionProgress(0);
      }, 500);
    }
  };

  const generateVideoThumbnail = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      const video = document.createElement('video');
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');

      video.onloadedmetadata = () => {
        video.currentTime = 1; // Get frame at 1 second
      };

      video.oncanplay = () => {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx?.drawImage(video, 0, 0);
        const thumbnail = canvas.toDataURL('image/jpeg', 0.8);
        resolve(thumbnail);
      };

      video.src = URL.createObjectURL(file);
    });
  };

  const handleDragStart = (e: React.DragEvent, fileId: string) => {
    setDraggedFile(fileId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    
    if (!draggedFile) return;

    const draggedIndex = files.findIndex(f => f.id === draggedFile);
    if (draggedIndex === -1) return;

    const newFiles = [...files];
    const [draggedItem] = newFiles.splice(draggedIndex, 1);
    newFiles.splice(dropIndex, 0, draggedItem);

    // Update order values
    const reorderedFiles = newFiles.map((file, index) => ({
      ...file,
      order: index
    }));

    onFilesChange(reorderedFiles);
    setDraggedFile(null);
  };

  const handleFileDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleFileDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
  };

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    
    if (e.dataTransfer.files) {
      handleFileSelect(e.dataTransfer.files);
    }
  };

  const removeFile = (fileId: string) => {
    const updatedFiles = files
      .filter(f => f.id !== fileId)
      .map((file, index) => ({ ...file, order: index }));
    onFilesChange(updatedFiles);
  };

  const openEditModal = (file: MediaFile) => {
    setEditingFile(file);
    setShowEditModal(true);
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className={styles.mediaUploader}>
      {/* Upload Area */}
      <div 
        className={`${styles.uploadArea} ${dragOver ? styles.dragOver : ''} ${isCompressing ? styles.compressing : ''}`}
        onDragOver={handleFileDragOver}
        onDragLeave={handleFileDragLeave}
        onDrop={handleFileDrop}
        onClick={() => !isCompressing && fileInputRef.current?.click()}
      >
        <div className={styles.uploadContent}>
          {isCompressing ? (
            <div className={styles.compressionProgress}>
              <div className={styles.compressionIcon}>
                <Zap size={48} className={styles.lightning} />
              </div>
              <h3>Optimizing your photos...</h3>
              <p>Making them faster to upload and share</p>
              <div className={styles.progressBar}>
                <div 
                  className={styles.progressFill}
                  style={{ width: `${compressionProgress}%` }}
                />
              </div>
              <span className={styles.progressText}>{compressionProgress}%</span>
            </div>
          ) : (
            <>
              <div className={styles.uploadIcon}>
                <Upload size={48} />
              </div>
              <h3>Drop your media files here</h3>
              <p>or click to browse and select files</p>
              
              <div className={styles.uploadTips}>
                <div className={styles.compressionNotice}>
                  <Zap size={16} />
                  <span>Photos are automatically optimized for faster uploads</span>
                </div>
                <div className={styles.formatInfo}>
                  <h4>Supported formats:</h4>
                  <p>Images: JPG, PNG, WebP, GIF</p>
                  <p>Videos: MP4, MOV, AVI</p>
                </div>
                <div className={styles.sizeInfo}>
                  <h4>File requirements:</h4>
                  <p>Maximum {maxFiles} files total</p>
                  <p>Up to {maxFileSize}MB per file</p>
                </div>
              </div>
            </>
          )}
        </div>
        
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={allowedTypes.join(',')}
          onChange={(e) => e.target.files && handleFileSelect(e.target.files)}
          className={styles.hiddenInput}
        />
      </div>

      {/* Media Grid */}
      {files.length > 0 && (
        <div className={styles.mediaGrid}>
          <div className={styles.gridHeader}>
            <h4>Uploaded Media ({files.length}/{maxFiles})</h4>
            {showArrangement && files.length > 1 && (
              <span className={styles.arrangeHint}>
                <Move size={14} /> Drag to reorder
              </span>
            )}
          </div>
          
          <div className={styles.filesGrid}>
            {files
              .sort((a, b) => a.order - b.order)
              .map((file, index) => (
                <div
                  key={file.id}
                  className={`${styles.fileItem} ${draggedFile === file.id ? styles.dragging : ''}`}
                  draggable={showArrangement && files.length > 1}
                  onDragStart={(e) => handleDragStart(e, file.id)}
                  onDragOver={handleDragOver}
                  onDrop={(e) => handleDrop(e, index)}
                >
                  <div className={styles.filePreview}>
                    {file.type === 'video' ? (
                      <div className={styles.videoPreview}>
                        {file.thumbnail ? (
                          <img src={file.thumbnail} alt={file.name} />
                        ) : (
                          <video src={file.url} />
                        )}
                        <div className={styles.videoIndicator}>
                          <Video size={16} />
                        </div>
                      </div>
                    ) : (
                      <img src={file.url} alt={file.name} />
                    )}
                    
                    <div className={styles.fileOverlay}>
                      <div className={styles.fileActions}>
                        {showEditingTools && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditModal(file);
                            }}
                            className={styles.actionButton}
                          >
                            <Edit2 size={14} />
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeFile(file.id);
                          }}
                          className={`${styles.actionButton} ${styles.deleteButton}`}
                        >
                          <X size={14} />
                        </Button>
                      </div>
                    </div>

                    {showArrangement && files.length > 1 && (
                      <div className={styles.orderIndicator}>
                        {index + 1}
                      </div>
                    )}
                  </div>
                  
                  <div className={styles.fileInfo}>
                    <div className={styles.fileName}>{file.name}</div>
                    <div className={styles.fileSize}>{formatFileSize(file.size)}</div>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Edit Modal */}
      <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
        {editingFile && (
          <div className={styles.editModal}>
            <div className={styles.editHeader}>
              <h3>Edit {editingFile.name}</h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowEditModal(false)}
              >
                <X size={16} />
              </Button>
            </div>
            
            <div className={styles.editContent}>
              <div className={styles.editPreview}>
                {editingFile.type === 'video' ? (
                  <video src={editingFile.url} controls />
                ) : (
                  <img src={editingFile.url} alt={editingFile.name} />
                )}
              </div>
              
              <div className={styles.editTools}>
                <h4>Editing Tools</h4>
                <div className={styles.toolButtons}>
                  <Button variant="outline" size="sm">
                    <Crop size={16} />
                    Crop
                  </Button>
                  <Button variant="outline" size="sm">
                    <Filter size={16} />
                    Filter
                  </Button>
                  <Button variant="outline" size="sm">
                    <RotateCw size={16} />
                    Rotate
                  </Button>
                </div>
                <p className={styles.comingSoon}>
                  🚧 Advanced editing tools coming soon!
                </p>
              </div>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
};
