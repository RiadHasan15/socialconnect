"use client";

import { useState, useEffect } from "react";
import { Check, Image as ImageIcon, Plus, X } from "lucide-react";
import { Button } from "./Button";
import { Badge } from "./Badge";
import styles from "./ProfileImageSelector.module.css";

interface ProfileImage {
  id: string;
  url: string;
  name: string;
  uploadedAt: string;
  views?: number;
  isFeatured?: boolean;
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
  const [profileImages, setProfileImages] = useState<ProfileImage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string>("");

  // Mock profile images - in real app, this would come from Supabase
  const mockProfileImages: ProfileImage[] = [
    {
      id: "img-1",
      url: "https://images.unsplash.com/photo-1494790108755-2616b612b740?w=400",
      name: "Profile Picture 1",
      uploadedAt: "2024-08-20T10:00:00Z",
      views: 1250,
      isFeatured: true
    },
    {
      id: "img-2", 
      url: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=400",
      name: "Profile Picture 2",
      uploadedAt: "2024-08-15T14:30:00Z",
      views: 890
    },
    {
      id: "img-3",
      url: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400",
      name: "Profile Picture 3", 
      uploadedAt: "2024-08-10T09:15:00Z",
      views: 654
    },
    {
      id: "img-4",
      url: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400",
      name: "Profile Picture 4",
      uploadedAt: "2024-08-05T16:45:00Z",
      views: 432
    },
    {
      id: "img-5",
      url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400", 
      name: "Profile Picture 5",
      uploadedAt: "2024-07-30T11:20:00Z",
      views: 321
    },
    {
      id: "img-6",
      url: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=400",
      name: "Profile Picture 6",
      uploadedAt: "2024-07-25T13:10:00Z", 
      views: 189
    }
  ];

  useEffect(() => {
    // Simulate API call to fetch user's profile images
    const fetchProfileImages = async () => {
      setIsLoading(true);
      try {
        // In real app: const images = await supabase.from('profile_images').select('*').eq('user_id', user.id);
        setTimeout(() => {
          setProfileImages(mockProfileImages);
          setIsLoading(false);
        }, 1000);
      } catch (err) {
        setError("Failed to load profile images");
        setIsLoading(false);
      }
    };

    fetchProfileImages();
  }, []);

  const handleImageToggle = (image: ProfileImage) => {
    const isSelected = selectedImages.some(img => img.id === image.id);
    
    if (isSelected) {
      // Remove image
      const newSelection = selectedImages.filter(img => img.id !== image.id);
      onImagesSelected(newSelection);
    } else {
      // Add image (check max limit)
      if (selectedImages.length < maxSelection) {
        const newSelection = [...selectedImages, image];
        onImagesSelected(newSelection);
      }
    }
  };

  const handleSelectAll = () => {
    const availableImages = profileImages.slice(0, maxSelection);
    onImagesSelected(availableImages);
  };

  const handleClearAll = () => {
    onImagesSelected([]);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      year: 'numeric'
    });
  };

  const formatViews = (views?: number) => {
    if (!views) return "0 views";
    if (views < 1000) return `${views} views`;
    if (views < 1000000) return `${(views / 1000).toFixed(1)}k views`;
    return `${(views / 1000000).toFixed(1)}M views`;
  };

  if (isLoading) {
    return (
      <div className={`${styles.container} ${className || ''}`}>
        <div className={styles.loadingState}>
          <div className={styles.spinner}></div>
          <p>Loading your profile images...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`${styles.container} ${className || ''}`}>
        <div className={styles.errorState}>
          <ImageIcon size={32} />
          <p>{error}</p>
          <Button variant="outline" onClick={() => window.location.reload()}>
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  if (profileImages.length === 0) {
    return (
      <div className={`${styles.container} ${className || ''}`}>
        <div className={styles.emptyState}>
          <ImageIcon size={48} />
          <h3>No Profile Images</h3>
          <p>You haven't uploaded any profile images yet. Upload some images to your profile to use them in posts.</p>
          <Button variant="primary">
            <Plus size={16} />
            Upload Profile Images
          </Button>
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
            Select from Profile Images
          </h3>
          <p className={styles.subtitle}>
            Choose up to {maxSelection} images from your profile gallery
          </p>
        </div>
        <div className={styles.headerActions}>
          {selectedImages.length > 0 && (
            <Button variant="outline" size="sm" onClick={handleClearAll}>
              <X size={14} />
              Clear All
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={handleSelectAll}>
            <Check size={14} />
            Select All
          </Button>
        </div>
      </div>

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
        {profileImages.map((image) => {
          const isSelected = selectedImages.some(img => img.id === image.id);
          const isDisabled = !isSelected && selectedImages.length >= maxSelection;

          return (
            <div
              key={image.id}
              className={`${styles.imageCard} ${isSelected ? styles.selected : ''} ${isDisabled ? styles.disabled : ''}`}
              onClick={() => !isDisabled && handleImageToggle(image)}
            >
              <div className={styles.imageWrapper}>
                <img src={image.url} alt={image.name} className={styles.image} />
                {image.isFeatured && (
                  <Badge variant="default" className={styles.featuredBadge}>
                    Featured
                  </Badge>
                )}
                <div className={styles.imageOverlay}>
                  <div className={styles.checkmark}>
                    <Check size={16} />
                  </div>
                </div>
              </div>
              <div className={styles.imageInfo}>
                <h4 className={styles.imageName}>{image.name}</h4>
                <div className={styles.imageMeta}>
                  <span className={styles.imageDate}>{formatDate(image.uploadedAt)}</span>
                  <span className={styles.imageViews}>{formatViews(image.views)}</span>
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
