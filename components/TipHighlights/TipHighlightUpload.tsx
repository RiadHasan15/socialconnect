import React, { useState, useRef } from 'react';
import { TipHighlight, TipHighlightCategory, TipHighlightsService } from '../../helpers/tipHighlightsService';
import { useAuth } from '../../helpers/useAuth';
import supabase from '../../utils/supabase/client';
import { Video, X } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../Dialog';
import { toast } from 'sonner';
import styles from './TipHighlightUpload.module.css';

interface TipHighlightUploadProps {
  onClose: () => void;
  onSuccess: (highlight: TipHighlight) => void;
  categories: TipHighlightCategory[];
}

const TipHighlightUpload: React.FC<TipHighlightUploadProps> = ({
  onClose,
  onSuccess,
  categories
}) => {
  const auth = useAuth();
  const user = auth?.user;
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleVideoUpload = async (file: File) => {
    try {
      setIsUploading(true);
      
      // Validate file type and size
      const maxSize = 50 * 1024 * 1024; // 50MB for videos
      const allowedTypes = ['video/mp4', 'video/mov', 'video/avi', 'video/webm'];
      
      if (!allowedTypes.includes(file.type)) {
        toast.error('Please select a valid video file (MP4, MOV, AVI, or WebM)');
        return;
      }
      
      if (file.size > maxSize) {
        toast.error('File size must be less than 50MB');
        return;
      }

      // Show uploading toast
      const uploadingToast = toast.loading('Uploading video...');

      // 1) Upload to Supabase Storage (bucket: tiphighlights)
      const ext = file.name.split('.').pop() || 'mp4';
      const path = `${user!.id}/${Date.now()}-${file.name}`;
      const { error: uploadErr } = await supabase.storage
        .from('tiphighlights')
        .upload(path, file, { cacheControl: '3600', upsert: false });
      if (uploadErr) throw uploadErr;

      // 2) Get public URL
      const { data: publicUrlData } = supabase.storage
        .from('tiphighlights')
        .getPublicUrl(path);
      const videoUrl = publicUrlData.publicUrl;

      // 3) Optimistically attempt a quick client-side thumbnail capture
      const thumbnailDataUrl = await new Promise<string | null>((resolve) => {
        try {
          const v = document.createElement('video');
          v.src = videoUrl;
          v.muted = true;
          v.preload = 'metadata';
          v.addEventListener('loadedmetadata', () => {
            try {
              v.currentTime = Math.min(0.2, (v.duration || 1) - 0.2);
            } catch { resolve(null); }
          }, { once: true });
          v.addEventListener('seeked', () => {
            try {
              const canvas = document.createElement('canvas');
              const width = 320;
              const height = Math.max(1, Math.floor((v.videoHeight / v.videoWidth) * width));
              canvas.width = width;
              canvas.height = height;
              const ctx = canvas.getContext('2d');
              if (!ctx) return resolve(null);
              ctx.drawImage(v, 0, 0, width, height);
              resolve(canvas.toDataURL('image/jpeg'));
            } catch { resolve(null); }
          }, { once: true });
        } catch {
          resolve(null);
        }
      });

      // 4) Create DB record
      const result = await TipHighlightsService.createHighlight(user!.id, {
        title: file.name.replace(/\.[^/.]+$/, ''),
        video_url: videoUrl,
        thumbnail_url: thumbnailDataUrl || undefined,
        duration: undefined,
        file_size: file.size,
        video_format: file.type.split('/')[1],
        aspect_ratio: '9:16',
        resolution: '1080x1920',
        file_name: file.name,
        source_platform: 'upload'
      });

      toast.dismiss(uploadingToast);

      if (result.success && result.highlight) {
        onSuccess(result.highlight);
        toast.success('Video uploaded successfully! 🎬');
        onClose();
      } else {
        toast.error(result.message);
      }
      
    } catch (error) {
      console.error('Error uploading video:', error);
      toast.error('Failed to upload video. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className={styles.uploadModal}>
        <DialogHeader>
          <DialogTitle className={styles.uploadModalTitle}>
            <Video size={24} />
            Add Video Highlight
          </DialogTitle>
          <DialogDescription className={styles.uploadModalDescription}>
            Upload a video to showcase your best moments and connect with your audience
          </DialogDescription>
        </DialogHeader>
        
        <div className={styles.uploadContainer}>
          <div 
            className={`${styles.dropZone} ${isUploading ? styles.uploading : ''}`}
            onDrop={(e) => {
              e.preventDefault();
              const file = e.dataTransfer.files?.[0];
              if (file && file.type.startsWith('video/')) {
                handleVideoUpload(file);
              }
            }}
            onDragOver={(e) => e.preventDefault()}
            onDragEnter={(e) => e.preventDefault()}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="video/*"
              disabled={isUploading}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  handleVideoUpload(file);
                }
              }}
              className={styles.fileInput}
              id="video-upload"
            />
            
            <label htmlFor="video-upload" className={styles.dropZoneContent}>
              {isUploading ? (
                <>
                  <div className={styles.uploadSpinner}></div>
                  <span className={styles.uploadingText}>Uploading your video...</span>
                  <span className={styles.uploadingSubtext}>Please wait while we process your video</span>
                </>
              ) : (
                <>
                  <div className={styles.uploadIcon}>
                    <Video size={48} />
                  </div>
                  <span className={styles.uploadText}>
                    Drag & drop your video here
                  </span>
                  <span className={styles.uploadSubtext}>
                    or click to browse files
                  </span>
                  <div className={styles.supportedFormats}>
                    <span>Supports: MP4, MOV, AVI, WebM up to 50MB</span>
                  </div>
                </>
              )}
            </label>
          </div>
          
          <div className={styles.uploadTips}>
            <div className={styles.tipItem}>
              <span className={styles.tipIcon}>🎬</span>
              <span>High-quality videos get more engagement</span>
            </div>
            <div className={styles.tipItem}>
              <span className={styles.tipIcon}>✨</span>
              <span>Vertical videos work best for highlights</span>
            </div>
            <div className={styles.tipItem}>
              <span className={styles.tipIcon}>🎯</span>
              <span>Keep videos short and engaging</span>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default TipHighlightUpload;
