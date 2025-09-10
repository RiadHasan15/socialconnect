import React, { useState } from 'react';
import { 
  Video, 
  X, 
  Link2,
  Crown,
  Lock,
  Smartphone
} from 'lucide-react';
import { Button } from './Button';
import { Input } from './Input';
import { Textarea } from './Textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './Dialog';
import { Badge } from './Badge';
import { toast } from 'sonner';
import { TipSnapService, TipSnapCreateData } from '../helpers/tipsnapService';
import { useAuth } from '../helpers/useAuth';
import { canCreatePremiumPosts } from '../helpers/creatorStatusUtils';
import { supabase } from '../supabase/client';
import styles from './TipSnapUploader.module.css';

interface TipSnapUploaderProps {
  onSuccess?: (tipSnap: any) => void;
  onClose?: () => void;
  isOpen: boolean;
}


export const TipSnapUploader: React.FC<TipSnapUploaderProps> = ({
  onSuccess,
  onClose,
  isOpen
}) => {
  const { user, userProfile } = useAuth();
  const [isUploading, setIsUploading] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [importUrl, setImportUrl] = useState('');
  const [hashtags, setHashtags] = useState<string[]>([]);
  const [currentHashtag, setCurrentHashtag] = useState('');

  // Check if user can create TipSnaps
  const canCreateTipSnaps = userProfile ? canCreatePremiumPosts(userProfile) : false;


  const handleAddHashtag = () => {
    if (currentHashtag.trim() && !hashtags.includes(currentHashtag.trim())) {
      setHashtags([...hashtags, currentHashtag.trim()]);
      setCurrentHashtag('');
    }
  };

  const handleRemoveHashtag = (hashtagToRemove: string) => {
    setHashtags(hashtags.filter(tag => tag !== hashtagToRemove));
  };


  const handleImportSubmit = async () => {
    if (!canCreateTipSnaps) {
      toast.error('TipSnaps are exclusive to Pro and Elite members');
      return;
    }

    if (!importUrl.trim()) {
      toast.error('Please enter a valid URL');
      return;
    }

    if (!title.trim()) {
      toast.error('Please enter a title for your TipSnap');
      return;
    }

    setIsUploading(true);
    
    try {
      const result = await TipSnapService.importFromUrl(
        user!.id,
        importUrl.trim(),
        title.trim(),
        description.trim() || undefined,
        supabase
      );
      
      if (result.success) {
        toast.success('TipSnap created successfully!');
        onSuccess?.(result.tipsnap);
        resetForm();
        onClose?.();
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      console.error('Error importing TipSnap:', error);
      toast.error('Failed to import TipSnap. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setImportUrl('');
    setHashtags([]);
    setCurrentHashtag('');
  };

  const handleClose = () => {
    resetForm();
    onClose?.();
  };

  // Show upgrade prompt for free users
  if (!canCreateTipSnaps) {
    return (
      <Dialog open={isOpen} onOpenChange={handleClose}>
        <DialogContent className={styles.upgradeDialog}>
          <DialogHeader>
            <div className={styles.upgradeIcon}>
              <Crown size={48} />
            </div>
            <DialogTitle>TipSnaps - Premium Feature</DialogTitle>
            <DialogDescription>
              TipSnaps are exclusive to Pro and Elite members. Create engaging vertical videos and reach more audiences!
            </DialogDescription>
          </DialogHeader>
          
          <div className={styles.upgradeFeatures}>
            <div className={styles.feature}>
              <Smartphone size={20} />
              <span>Upload vertical videos</span>
            </div>
            <div className={styles.feature}>
              <Link2 size={20} />
              <span>Import from TikTok, Instagram & YouTube</span>
            </div>
            <div className={styles.feature}>
              <Video size={20} />
              <span>Dedicated TipSnaps feed</span>
            </div>
          </div>

          <div className={styles.upgradeActions}>
            <Button onClick={handleClose} variant="outline">
              Maybe Later
            </Button>
            <Button 
              onClick={() => {
                // Navigate to upgrade page
                window.location.href = '/premium';
              }}
              className={styles.upgradeButton}
            >
              <Crown size={16} />
              Upgrade Now
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className={styles.uploaderDialog}>
        <DialogHeader>
          <DialogTitle className={styles.title}>
            <Video size={24} />
            Create TipSnap
          </DialogTitle>
          <DialogDescription>
            Share engaging vertical videos with your audience
          </DialogDescription>
        </DialogHeader>


        <div className={styles.content}>
          <div className={styles.importTab}>
            <div className={styles.importInfo}>
              <h3>Create TipSnap</h3>
              <p>Paste a URL from TikTok, Instagram Reels, or YouTube Shorts to create an embedded TipSnap</p>
            </div>
            
            <Input
              placeholder="https://www.tiktok.com/@user/video/..."
              value={importUrl}
              onChange={(e) => setImportUrl(e.target.value)}
              icon={<Link2 size={16} />}
            />
            
            <div className={styles.supportedPlatforms}>
              <Badge variant="outline">TikTok</Badge>
              <Badge variant="outline">Instagram Reels</Badge>
              <Badge variant="outline">YouTube Shorts</Badge>
            </div>
          </div>

          <div className={styles.formFields}>
            <div className={styles.field}>
              <label htmlFor="title">Title *</label>
              <Input
                id="title"
                placeholder="Enter an engaging title..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={100}
              />
              <span className={styles.charCount}>{title.length}/100</span>
            </div>

            <div className={styles.field}>
              <label htmlFor="description">Description</label>
              <Textarea
                id="description"
                placeholder="Describe your TipSnap..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={500}
                rows={3}
              />
              <span className={styles.charCount}>{description.length}/500</span>
            </div>

            <div className={styles.field}>
              <label htmlFor="hashtags">Hashtags</label>
              <div className={styles.hashtagInput}>
                <Input
                  id="hashtags"
                  placeholder="Add hashtag..."
                  value={currentHashtag}
                  onChange={(e) => setCurrentHashtag(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleAddHashtag()}
                />
                <Button
                  type="button"
                  onClick={handleAddHashtag}
                  size="sm"
                  disabled={!currentHashtag.trim()}
                >
                  Add
                </Button>
              </div>
              {hashtags.length > 0 && (
                <div className={styles.hashtags}>
                  {hashtags.map((tag, index) => (
                    <Badge
                      key={index}
                      variant="secondary"
                      className={styles.hashtag}
                    >
                      #{tag}
                      <button
                        type="button"
                        onClick={() => handleRemoveHashtag(tag)}
                        className={styles.removeHashtag}
                      >
                        <X size={12} />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className={styles.actions}>
            <Button
              onClick={handleClose}
              variant="outline"
              disabled={isUploading}
            >
              Cancel
            </Button>
            <Button
              onClick={handleImportSubmit}
              disabled={isUploading || !title.trim() || !importUrl.trim()}
              loading={isUploading}
            >
              {isUploading ? 'Creating...' : 'Create TipSnap'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default TipSnapUploader;
