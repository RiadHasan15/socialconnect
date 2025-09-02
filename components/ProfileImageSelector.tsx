"use client";

import { useState, useRef } from "react";
import { Crown } from "lucide-react";
import { Check, Image as ImageIcon, X, Upload, Zap } from "lucide-react";
import { Button } from "./Button";
import { Badge } from "./Badge";
import { compressImages } from '../helpers/imageCompression';
import styles from "./ProfileImageSelector.module.css";

interface ProfileImage {
  id: string;
  url: string;
  name: string;
  uploadedAt: string;
}

interface ProfileImageSelectorProps {
  onImagesSelected: (images: ProfileImage[]) => void;
  selectedImages: ProfileImage[];
  maxSelection?: number;
  className?: string;
}

export const ProfileImageSelector = ({ 
  onImagesSelected, 
  selectedImages, 
  maxSelection = 5,
  className
}: ProfileImageSelectorProps) => {
  const [uploadedImages, setUploadedImages] = useState<ProfileImage[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [profilePictureId, setProfilePictureId] = useState<string | null>(null);
  const [isSettingProfile, setIsSettingProfile] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  // Simulate API call to set profile picture
  const handleSetProfilePicture = async (imageId: string) => {
    setIsSettingProfile(true);
    // TODO: Replace with actual Supabase API call
    await new Promise(res => setTimeout(res, 800));
    setProfilePictureId(imageId);
    setIsSettingProfile(false);
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileUpload = async (files: FileList) => {
    if (!files || files.length === 0) return;

    setIsUploading(true);
    setUploadProgress(0);

    try {
      // Convert FileList to array
      const fileArray = Array.from(files);
      
      // Simulate progress during compression
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => Math.min(prev + 10, 90));
      }, 100);

      // Compress images
      const compressedImages = await compressImages(fileArray);
      
      // Complete progress
      clearInterval(progressInterval);
      setUploadProgress(100);

      // Create ProfileImage objects from compressed images
      const newImages: ProfileImage[] = compressedImages.map((compressedFile, index) => ({
        id: `temp-${Date.now()}-${index}`,
        url: URL.createObjectURL(compressedFile),
        name: compressedFile.name || `Image ${index + 1}`,
        uploadedAt: new Date().toISOString()
      }));

      // Add to uploaded images
      setUploadedImages(prev => [...prev, ...newImages]);
      
      // Auto-select the newly uploaded images (up to the max selection limit)
      const availableSlots = maxSelection - selectedImages.length;
      const imagesToSelect = newImages.slice(0, availableSlots);
      
      if (imagesToSelect.length > 0) {
        onImagesSelected([...selectedImages, ...imagesToSelect]);
      }

    } catch (error) {
      console.error('Error uploading images:', error);
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const handleImageToggle = (image: ProfileImage) => {
    const isSelected = selectedImages.some(img => img.id === image.id);
    
    if (isSelected) {
      // Remove from selection
      onImagesSelected(selectedImages.filter(img => img.id !== image.id));
    } else {
      // Add to selection if under limit
      if (selectedImages.length < maxSelection) {
        onImagesSelected([...selectedImages, image]);
      }
    }
  };

  const handleClearAll = () => {
    onImagesSelected([]);
  };

  const handleSelectAll = () => {
    const availableImages = uploadedImages.slice(0, maxSelection);
    onImagesSelected(availableImages);
  };

  const handleRemoveImage = (imageId: string) => {
    // Remove from uploaded images
    setUploadedImages(prev => prev.filter(img => img.id !== imageId));
    // Remove from selection if selected
    onImagesSelected(selectedImages.filter(img => img.id !== imageId));
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // If no images uploaded yet, show upload interface
  if (uploadedImages.length === 0 && !isUploading) {
    return (
      <div className={`${styles.container} ${className || ''}`}>
        <div className={styles.emptyState}>
          <div className={styles.emptyStateIcon}>
            <ImageIcon size={64} />
          </div>
          <h3>Upload Images for Your Post</h3>
          <p>Select up to {maxSelection} images to include in your post. Images will be automatically compressed for faster uploads.</p>
          
          <div className={styles.emptyStateActions}>
            <Button variant="primary" onClick={handleUploadClick}>
              <Upload size={16} />
              Choose Images
            </Button>
          </div>
          
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={(e) => e.target.files && handleFileUpload(e.target.files)}
            style={{ display: 'none' }}
          />
        </div>
      </div>
    );
  }

  // Show uploading state
  if (isUploading) {
    return (
      <div className={`${styles.container} ${className || ''}`}>
        <div className={styles.emptyState}>
          <div className={styles.uploadProgress}>
            <div className={styles.uploadIcon}>
              <Zap size={32} className={styles.lightning} />
            </div>
            <h4>Uploading and optimizing...</h4>
            <div className={styles.progressBar}>
              <div 
                className={styles.progressFill}
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
            <span className={styles.progressText}>{uploadProgress}%</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`${styles.container} ${className || ''}`}>
      <div className={styles.header}>
        <div className={styles.headerInfo}>
          <h3 className={styles.title}>
            <ImageIcon size={20} />
            Uploaded Images
          </h3>
          <p className={styles.subtitle}>
            Select up to {maxSelection} images for your post
          </p>
        </div>
        <div className={styles.headerActions}>
          <Button variant="primary" size="sm" onClick={handleUploadClick}>
            <Upload size={14} />
            Add More
          </Button>
          {selectedImages.length > 0 && (
            <Button variant="outline" size="sm" onClick={handleClearAll}>
              <X size={14} />
              Clear All
            </Button>
          )}
          {uploadedImages.length > 0 && (
            <Button variant="outline" size="sm" onClick={handleSelectAll}>
              <Check size={14} />
              Select All
            </Button>
          )}
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,image/gif"
        onChange={(e) => e.target.files && handleFileUpload(e.target.files)}
        style={{ display: 'none' }}
      />

      {selectedImages.length > 0 && (
        <div className={styles.selectionSummary}>
          <Badge variant="secondary" className={styles.selectionBadge}>
            {selectedImages.length} of {maxSelection} selected
          </Badge>
          <div className={styles.selectedPreview}>
            {selectedImages.map((image) => (
              <div key={image.id} className={styles.selectedThumbnail}>
                <img src={image.url} alt={image.name} />
                <button
                  type="button"
                  onClick={() => handleImageToggle(image)}
                  className={styles.removeThumbnail}
                >
                  <X size={12} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className={styles.imageGrid}>
        {uploadedImages.map((image) => {
          const isSelected = selectedImages.some(img => img.id === image.id);
          const isDisabled = !isSelected && selectedImages.length >= maxSelection;
          const isProfilePicture = profilePictureId === image.id;

          return (
            <div
              key={image.id}
              className={`${styles.imageCard} ${isSelected ? styles.selected : ''} ${isDisabled ? styles.disabled : ''} ${isProfilePicture ? styles.profilePicture : ''}`}
            >
              <div className={styles.imageWrapper} onClick={() => !isDisabled && handleImageToggle(image)}>
                <img src={image.url} alt={image.name} className={styles.image} />
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRemoveImage(image.id);
                  }}
                  className={styles.removeImageButton}
                  title="Remove image"
                >
                  <X size={14} />
                </button>
                {isProfilePicture && (
                  <Badge variant="default" className={styles.profileBadge}>
                    <Crown size={12} /> Profile Picture
                  </Badge>
                )}
                <div className={styles.imageOverlay}>
                  {isSelected && (
                    <div className={styles.checkmark}>
                      <Check size={16} />
                    </div>
                  )}
                </div>
              </div>
              <div className={styles.imageInfo}>
                <h4 className={styles.imageName}>{image.name}</h4>
                <div className={styles.imageMeta}>
                  <span className={styles.imageDate}>{formatDate(image.uploadedAt)}</span>
                </div>
                <div className={styles.imageActions}>
                  <Button
                    type="button"
                    size="sm"
                    variant={isProfilePicture ? "primary" : "outline"}
                    disabled={isSettingProfile}
                    onClick={() => handleSetProfilePicture(image.id)}
                    className={styles.setProfileButton}
                  >
                    {isProfilePicture ? <Crown size={14} /> : <Crown size={14} />}
                    {isProfilePicture ? "Current Profile Picture" : "Set as Profile Picture"}
                  </Button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {selectedImages.length === maxSelection && (
        <div className={styles.maxSelectionNotice}>
          <Badge variant="outline" className={styles.maxBadge}>
            Maximum selection reached ({maxSelection} images)
          </Badge>
        </div>
      )}
    </div>
  );
};
