import React, { useState, useRef } from 'react';
import { Upload, X, Image as ImageIcon, Video, Move, Edit2, Crop, Filter, RotateCw } from 'lucide-react';
import { Button } from './Button';
import { Dialog } from './Dialog';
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
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (selectedFiles: FileList | File[]) => {
    const fileArray = Array.from(selectedFiles);
    const validFiles: MediaFile[] = [];

    fileArray.forEach((file, index) => {
      // Check file type
      if (!allowedTypes.includes(file.type)) {
        console.warn(`File type ${file.type} not allowed`);
        return;
      }

      // Check file size
      if (file.size > maxFileSize * 1024 * 1024) {
        console.warn(`File ${file.name} exceeds size limit`);
        return;
      }

      // Check max files limit
      if (files.length + validFiles.length >= maxFiles) {
        console.warn(`Maximum ${maxFiles} files allowed`);
        return;
      }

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

    if (validFiles.length > 0) {
      onFilesChange([...files, ...validFiles]);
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
        className={`${styles.uploadArea} ${dragOver ? styles.dragOver : ''}`}
        onDragOver={handleFileDragOver}
        onDragLeave={handleFileDragLeave}
        onDrop={handleFileDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <div className={styles.uploadContent}>
          <div className={styles.uploadIcons}>
            <ImageIcon size={32} />
            <Video size={32} />
          </div>
          <h3>Drag & drop media files</h3>
          <p>or click to browse</p>
          <div className={styles.uploadLimits}>
            <span>Max {maxFiles} files • {maxFileSize}MB each</span>
            <span>JPG, PNG, WebP, GIF, MP4, MOV, AVI</span>
          </div>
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
