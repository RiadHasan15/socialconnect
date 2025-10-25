"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/router";
import { Button } from "./Button";
import { Badge } from "./Badge";
import { Crown, Star, Upload, Image, Check } from "lucide-react";
import { toast } from "sonner";
import supabase from '../utils/supabase/client';
import { UserPlan } from "../helpers/UserPlanUtils";
import styles from "./BannerSettings.module.css";

interface BannerSettingsProps {
  currentBannerUrl?: string;
  userPlan: UserPlan;
  userId: string;
  onBannerUpdate: (bannerUrl: string) => void;
}

// Predefined banner templates for free users
const BANNER_TEMPLATES = [
  {
    id: "gradient-1",
    name: "Purple Gradient",
    url: "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iODAwIiBoZWlnaHQ9IjIwMCIgdmlld0JveD0iMCAwIDgwMCAyMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxkZWZzPgo8bGluZWFyR3JhZGllbnQgaWQ9ImdyYWRpZW50MSIgeDE9IjAiIHkxPSIwIiB4Mj0iMTAwJSIgeTI9IjEwMCUiPgo8c3RvcCBzdG9wLWNvbG9yPSIjNjMzM0VGIiBzdG9wLW9wYWNpdHk9IjEiLz4KPHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjOUIzM0ZGIiBzdG9wLW9wYWNpdHk9IjEiLz4KPC9saW5lYXJHcmFkaWVudD4KPC9kZWZzPgo8cmVjdCB3aWR0aD0iODAwIiBoZWlnaHQ9IjIwMCIgZmlsbD0idXJsKCNncmFkaWVudDEpIi8+Cjwvc3ZnPgo=",
    isPremium: false
  },
  {
    id: "gradient-2", 
    name: "Blue Ocean",
    url: "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iODAwIiBoZWlnaHQ9IjIwMCIgdmlld0JveD0iMCAwIDgwMCAyMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxkZWZzPgo8bGluZWFyR3JhZGllbnQgaWQ9ImdyYWRpZW50MiIgeDE9IjAiIHkxPSIwIiB4Mj0iMTAwJSIgeTI9IjEwMCUiPgo8c3RvcCBzdG9wLWNvbG9yPSIjMDg3N0Y2IiBzdG9wLW9wYWNpdHk9IjEiLz4KPHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMDBBOUY0IiBzdG9wLW9wYWNpdHk9IjEiLz4KPC9saW5lYXJHcmFkaWVudD4KPC9kZWZzPgo8cmVjdCB3aWR0aD0iODAwIiBoZWlnaHQ9IjIwMCIgZmlsbD0idXJsKCNncmFkaWVudDIpIi8+Cjwvc3ZnPgo=",
    isPremium: false
  },
  {
    id: "gradient-3",
    name: "Sunset",
    url: "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iODAwIiBoZWlnaHQ9IjIwMCIgdmlld0JveD0iMCAwIDgwMCAyMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxkZWZzPgo8bGluZWFyR3JhZGllbnQgaWQ9ImdyYWRpZW50MyIgeDE9IjAiIHkxPSIwIiB4Mj0iMTAwJSIgeTI9IjEwMCUiPgo8c3RvcCBzdG9wLWNvbG9yPSIjRkY2QjAwIiBzdG9wLW9wYWNpdHk9IjEiLz4KPHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjRkYzMDAwIiBzdG9wLW9wYWNpdHk9IjEiLz4KPC9saW5lYXJHcmFkaWVudD4KPC9kZWZzPgo8cmVjdCB3aWR0aD0iODAwIiBoZWlnaHQ9IjIwMCIgZmlsbD0idXJsKCNncmFkaWVudDMpIi8+Cjwvc3ZnPgo=",
    isPremium: false
  },
  {
    id: "gradient-4",
    name: "Forest",
    url: "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iODAwIiBoZWlnaHQ9IjIwMCIgdmlld0JveD0iMCAwIDgwMCAyMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxkZWZzPgo8bGluZWFyR3JhZGllbnQgaWQ9ImdyYWRpZW50NCIgeDE9IjAiIHkxPSIwIiB4Mj0iMTAwJSIgeTI9IjEwMCUiPgo8c3RvcCBzdG9wLWNvbG9yPSIjMTY5MzM3IiBzdG9wLW9wYWNpdHk9IjEiLz4KPHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMjJjNTU1IiBzdG9wLW9wYWNpdHk9IjEiLz4KPC9saW5lYXJHcmFkaWVudD4KPC9kZWZzPgo8cmVjdCB3aWR0aD0iODAwIiBoZWlnaHQ9IjIwMCIgZmlsbD0idXJsKCNncmFkaWVudDQpIi8+Cjwvc3ZnPgo=",
    isPremium: false
  },
  {
    id: "gradient-5",
    name: "Cosmic",
    url: "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iODAwIiBoZWlnaHQ9IjIwMCIgdmlld0JveD0iMCAwIDgwMCAyMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxkZWZzPgo8bGluZWFyR3JhZGllbnQgaWQ9ImdyYWRpZW50NSIgeDE9IjAiIHkxPSIwIiB4Mj0iMTAwJSIgeTI9IjEwMCUiPgo8c3RvcCBzdG9wLWNvbG9yPSIjNjMzM0VGIiBzdG9wLW9wYWNpdHk9IjEiLz4KPHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMDAwMDAwIiBzdG9wLW9wYWNpdHk9IjEiLz4KPC9saW5lYXJHcmFkaWVudD4KPC9kZWZzPgo8cmVjdCB3aWR0aD0iODAwIiBoZWlnaHQ9IjIwMCIgZmlsbD0idXJsKCNncmFkaWVudDUpIi8+Cjwvc3ZnPgo=",
    isPremium: false
  },
  {
    id: "gradient-6",
    name: "Rose Gold",
    url: "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iODAwIiBoZWlnaHQ9IjIwMCIgdmlld0JveD0iMCAwIDgwMCAyMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxkZWZzPgo8bGluZWFyR3JhZGllbnQgaWQ9ImdyYWRpZW50NiIgeDE9IjAiIHkxPSIwIiB4Mj0iMTAwJSIgeTI9IjEwMCUiPgo8c3RvcCBzdG9wLWNvbG9yPSIjRkY2QjY5IiBzdG9wLW9wYWNpdHk9IjEiLz4KPHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjRkY0OTQ5IiBzdG9wLW9wYWNpdHk9IjEiLz4KPC9saW5lYXJHcmFkaWVudD4KPC9kZWZzPgo8cmVjdCB3aWR0aD0iODAwIiBoZWlnaHQ9IjIwMCIgZmlsbD0idXJsKCNncmFkaWVudDYpIi8+Cjwvc3ZnPgo=",
    isPremium: false
  }
];

export const BannerSettings = ({ currentBannerUrl, userPlan, userId, onBannerUpdate }: BannerSettingsProps) => {
  const router = useRouter();
  const [isUploading, setIsUploading] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isProOrElite = userPlan === "pro" || userPlan === "elite";

  const handleUpgradeClick = () => {
    // Navigate to the pricing page or shop page
    router.push('/shop');
  };

  const handleTemplateSelect = async (template: typeof BANNER_TEMPLATES[0]) => {
    try {
      setIsUploading(true);
      
      // Update the profile with the template URL
      const { error } = await (supabase as any)
        .from('profiles')
        .update({ banner_url: template.url })
        .eq('id', userId);

      if (error) {
        console.error('Error updating banner:', error);
        toast.error('Failed to update banner');
        return;
      }

      setSelectedTemplate(template.id);
      onBannerUpdate(template.url);
      toast.success('Banner updated successfully!');
    } catch (error) {
      console.error('Error updating banner:', error);
      toast.error('Failed to update banner');
    } finally {
      setIsUploading(false);
    }
  };

  const handleCustomUpload = async (file: File) => {
    try {
      setIsUploading(true);
      
      // Validate file type and size
      const maxSize = 5 * 1024 * 1024; // 5MB
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
      
      if (!allowedTypes.includes(file.type)) {
        toast.error('Please select a valid image file (JPEG, PNG, or WebP)');
        return;
      }
      
      if (file.size > maxSize) {
        toast.error('File size must be less than 5MB');
        return;
      }

      // Show uploading toast
      const uploadingToast = toast.loading('Uploading banner...');

      // Generate unique filename
      const fileExt = file.name.split('.').pop();
      const fileName = `${userId}/banners/${Date.now()}.${fileExt}`;

      // Upload to Supabase Storage
      const { data, error } = await supabase.storage
        .from('posts') // Using posts bucket for now
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (error) {
        console.error('Upload error:', error);
        toast.dismiss(uploadingToast);
        toast.error('Failed to upload banner. Please try again.');
        return;
      }

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('posts')
        .getPublicUrl(fileName);

      // Update profile with new banner URL
      const { error: updateError } = await (supabase as any)
        .from('profiles')
        .update({ banner_url: publicUrl })
        .eq('id', userId);

      if (updateError) {
        console.error('Error updating banner:', updateError);
        toast.dismiss(uploadingToast);
        toast.error('Failed to update banner');
        return;
      }

      setSelectedTemplate(null); // Clear template selection
      onBannerUpdate(publicUrl);
      toast.dismiss(uploadingToast);
      toast.success('Custom banner uploaded successfully!');
      
    } catch (error) {
      console.error('Error uploading banner:', error);
      toast.error('Failed to upload banner');
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemoveBanner = async () => {
    try {
      setIsUploading(true);
      
      const { error } = await (supabase as any)
        .from('profiles')
        .update({ banner_url: null })
        .eq('id', userId);

      if (error) {
        console.error('Error removing banner:', error);
        toast.error('Failed to remove banner');
        return;
      }

      setSelectedTemplate(null);
      onBannerUpdate('');
      toast.success('Banner removed successfully!');
    } catch (error) {
      console.error('Error removing banner:', error);
      toast.error('Failed to remove banner');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className={styles.bannerSettings}>
      <div className={styles.sectionHeader}>
        <h3 className={styles.sectionTitle}>Profile Banner</h3>
        <p className={styles.sectionDescription}>
          Customize your profile banner to make your profile stand out.
        </p>
      </div>

      {/* Current Banner Preview */}
      {currentBannerUrl && (
        <div className={styles.currentBanner}>
          <h4>Current Banner</h4>
          <div className={styles.bannerPreview}>
            <img 
              src={currentBannerUrl} 
              alt="Current banner" 
              className={styles.bannerImage}
            />
            <div className={styles.bannerOverlay}>
              <Button 
                variant="outline" 
                size="sm"
                onClick={handleRemoveBanner}
                disabled={isUploading}
              >
                Remove Banner
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Banner Templates for Free Users */}
      <div className={styles.templatesSection}>
        <div className={styles.templatesHeader}>
          <h4>Banner Templates</h4>
          <Badge variant="secondary">Free</Badge>
        </div>
        <p className={styles.templatesDescription}>
          Choose from our collection of beautiful banner templates.
        </p>
        <div className={styles.templatesGrid}>
          {BANNER_TEMPLATES.map((template) => (
            <div 
              key={template.id}
              className={`${styles.templateCard} ${selectedTemplate === template.id ? styles.selected : ''}`}
              onClick={() => handleTemplateSelect(template)}
            >
              <div className={styles.templatePreview}>
                <img 
                  src={template.url} 
                  alt={template.name}
                  className={styles.templateImage}
                />
                {selectedTemplate === template.id && (
                  <div className={styles.selectedOverlay}>
                    <Check size={20} />
                  </div>
                )}
              </div>
              <div className={styles.templateInfo}>
                <span className={styles.templateName}>{template.name}</span>
                {template.isPremium && (
                  <Badge variant="default" className={styles.premiumBadge}>
                    <Crown size={12} /> Premium
                  </Badge>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Custom Upload for Pro/Elite Users */}
      {isProOrElite && (
        <div className={styles.customUploadSection}>
          <div className={styles.customUploadHeader}>
            <h4>Custom Banner Upload</h4>
            <Badge variant="default" className={styles.proBadge}>
              {userPlan === "pro" ? <Star size={12} /> : <Crown size={12} />}
              {userPlan.toUpperCase()}
            </Badge>
          </div>
          <p className={styles.customUploadDescription}>
            Upload your own custom banner image. Recommended size: 1200x300px.
          </p>
          
          <div className={styles.uploadArea}>
            <input
              type="file"
              accept="image/*"
              ref={fileInputRef}
              style={{ display: 'none' }}
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  handleCustomUpload(e.target.files[0]);
                }
              }}
            />
            <Button 
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              className={styles.uploadButton}
            >
              <Upload size={16} />
              {isUploading ? 'Uploading...' : 'Upload Custom Banner'}
            </Button>
          </div>
        </div>
      )}

      {/* Upgrade Prompt for Free Users */}
      {!isProOrElite && (
        <div className={styles.upgradePrompt}>
          <div className={styles.upgradeContent}>
            <div className={styles.upgradeIcon}>
              <Crown size={24} />
            </div>
            <div className={styles.upgradeText}>
              <h4>Want to upload custom banners?</h4>
              <p>Upgrade to Pro or Elite to upload your own custom banner images.</p>
            </div>
            <Button 
              variant="primary" 
              className={styles.upgradeButton}
              onClick={handleUpgradeClick}
            >
              Upgrade Now
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
