import React, { useEffect, useState } from 'react';
import { TipHighlight, TipHighlightsService } from '../../helpers/tipHighlightsService';
import { useAuth } from '../../helpers/useAuth';
import supabase from '../../utils/supabase/client';
import { Dialog, DialogContent } from '../Dialog';
import { PaywalledVideo } from '../WithPaywall';
import { 
  Play, 
  Heart, 
  MessageCircle, 
  DollarSign, 
  Eye, 
  Pin, 
  MoreVertical, 
  Edit, 
  Trash2,
  Clock,
  Lock,
  X
} from 'lucide-react';
import styles from './TipHighlightCard.module.css';

interface TipHighlightCardProps {
  highlight: TipHighlight;
  viewMode: 'grid' | 'list' | 'carousel';
  isOwner: boolean;
  onDeleted: (highlightId: string) => void;
  onUpdated: (highlight: TipHighlight) => void;
}

const TipHighlightCard: React.FC<TipHighlightCardProps> = ({
  highlight,
  viewMode,
  isOwner,
  onDeleted,
  onUpdated
}) => {
  const auth = useAuth();
  const user = auth?.user;
  const [showMenu, setShowMenu] = useState(false);
  // Likes/comments/tips are not used for TipHighlights per spec
  const [isLoading, setIsLoading] = useState(false);
  const [derivedThumbnail, setDerivedThumbnail] = useState<string | null>(null);
  const [showPlayer, setShowPlayer] = useState(false);

  const getAuthHeaders = async (): Promise<Record<string, string>> => {
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      return token ? { Authorization: `Bearer ${token}` } : {};
    } catch {
      return {};
    }
  };

  // Generate a thumbnail from the start of the video when no thumbnail exists
  useEffect(() => {
    if (highlight.thumbnail_url || !highlight.video_url) return;

    let cancelled = false;
    const video = document.createElement('video');
    video.src = highlight.video_url;
    video.crossOrigin = 'anonymous';
    video.muted = true;
    video.preload = 'metadata';

    const handleLoadedMeta = () => {
      // Seek slightly in so we get a frame
      try {
        video.currentTime = Math.min(0.2, (video.duration || 1) - 0.2);
      } catch(_) {}
    };

    const handleSeeked = () => {
      try {
        const canvas = document.createElement('canvas');
        const width = 320;
        const height = Math.max(1, Math.floor((video.videoHeight / video.videoWidth) * width));
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(video, 0, 0, width, height);
          const dataUrl = canvas.toDataURL('image/jpeg');
          if (!cancelled) setDerivedThumbnail(dataUrl);
        }
      } catch (_) {
        // ignore
      }
    };

    video.addEventListener('loadedmetadata', handleLoadedMeta, { once: true });
    video.addEventListener('seeked', handleSeeked, { once: true });

    return () => {
      cancelled = true;
      video.removeEventListener('loadedmetadata', handleLoadedMeta);
      video.removeEventListener('seeked', handleSeeked);
    };
  }, [highlight.thumbnail_url, highlight.video_url]);

  const handlePlay = async () => {
    // Track view
    try {
      await fetch(`/api/tiphighlights/${highlight.id}/view`, {
        method: 'POST'
      });
    } catch (error) {
      console.error('Failed to track view:', error);
    }
    // Open inline video player
    setShowPlayer(true);
  };

  const handleLike = async () => {};

  const handlePin = async () => {
    if (!isOwner || isLoading) return;

    setIsLoading(true);
    try {
      const headers = await getAuthHeaders();
      const response = await fetch(`/api/tiphighlights/${highlight.id}/pin`, {
        method: 'POST',
        headers
      });

      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          onUpdated({
            ...highlight,
            is_pinned: result.isPinned
          });
        }
      }
    } catch (error) {
      console.error('Failed to toggle pin:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!isOwner || !confirm('Are you sure you want to delete this highlight?')) return;

    setIsLoading(true);
    try {
      const headers = await getAuthHeaders();
      const response = await fetch(`/api/tiphighlights/${highlight.id}`, {
        method: 'DELETE',
        headers
      });

      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          onDeleted(highlight.id);
        }
      }
    } catch (error) {
      console.error('Failed to delete highlight:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const formatDuration = (seconds?: number) => {
    if (!seconds) return '';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return '';
    const mb = bytes / (1024 * 1024);
    return `${mb.toFixed(1)} MB`;
  };

  const isExpired = highlight.expiration_date && new Date(highlight.expiration_date) < new Date();

  if (viewMode === 'carousel') {
    return (
      <div className={styles.carouselView}>
        {/* Circular Thumbnail */}
        <div className={styles.circularThumbnail}>
          <div className={styles.thumbnailRing}>
            <div className={styles.thumbnailInner}>
              {highlight.thumbnail_url || derivedThumbnail ? (
                <img 
                  src={highlight.thumbnail_url || (derivedThumbnail as string)} 
                  alt={highlight.title}
                  className={styles.thumbnailImage}
                />
              ) : (
                <div className={styles.placeholderThumbnail}>
                  <Play size={16} />
                </div>
              )}
              
              {/* Play Overlay */}
              <div className={styles.playOverlay} onClick={handlePlay}>
                <div className={styles.playButton}>
                  <Play size={12} fill="currentColor" />
                </div>
              </div>
              {/* Pin Indicator */}
              {highlight.is_pinned && (
                <div className={styles.pinIndicator}>
                  <Pin size={8} />
                </div>
              )}
            </div>
          </div>
          {/* Delete Button outside the circle */}
          {isOwner && (
            <button
              className={styles.deleteButtonOutside}
              onClick={(e) => {
                e.stopPropagation();
                handleDelete();
              }}
              disabled={isLoading}
              aria-label="Delete highlight"
            >
              <X size={14} />
            </button>
          )}
        </div>
        {/* Video Player Modal */}
        {showPlayer && (
          <Dialog open={true} onOpenChange={() => setShowPlayer(false)}>
            <DialogContent>
              <PaywalledVideo videoUrl={highlight.video_url}>
                <video
                  src={highlight.video_url}
                  controls
                  autoPlay
                  playsInline
                  style={{ maxWidth: '100%', height: 'auto', outline: 'none' }}
                />
              </PaywalledVideo>
            </DialogContent>
          </Dialog>
        )}
        {/* Label */}
        <div className={styles.highlightLabel}>
          {highlight.title.length > 10 ? highlight.title.substring(0, 10) + '...' : highlight.title}
        </div>
      </div>
    );
  }

  return (
    <div className={`${styles.card} ${viewMode === 'list' ? styles.listView : styles.gridView}`}>
      {/* Thumbnail/Video */}
      <div className={styles.mediaContainer}>
        <div className={styles.thumbnail}>
          {highlight.thumbnail_url ? (
            <img 
              src={highlight.thumbnail_url} 
              alt={highlight.title}
              className={styles.thumbnailImage}
            />
          ) : (
            <div className={styles.placeholderThumbnail}>
              <Play size={24} />
            </div>
          )}
          
          {/* Play Overlay */}
          <div className={styles.playOverlay} onClick={handlePlay}>
            <div className={styles.playButton}>
              <Play size={20} fill="currentColor" />
            </div>
          </div>

          {/* Duration Badge */}
          {highlight.duration && (
            <div className={styles.durationBadge}>
              {formatDuration(highlight.duration)}
            </div>
          )}

          {/* Privacy Badge */}
          {highlight.is_private && (
            <div className={styles.privacyBadge}>
              <Lock size={12} />
            </div>
          )}

          {/* Expired Badge */}
          {isExpired && (
            <div className={styles.expiredBadge}>
              <Clock size={12} />
              Expired
            </div>
          )}

          {/* Pin Badge */}
          {highlight.is_pinned && (
            <div className={styles.pinBadge}>
              <Pin size={12} />
            </div>
          )}
        </div>
      </div>

      {/* Content */}
      <div className={styles.content}>
        {/* Header */}
        <div className={styles.header}>
          <h3 className={styles.title}>{highlight.title}</h3>
          {isOwner && (
            <div className={styles.menu}>
              <button
                className={styles.menuButton}
                onClick={() => setShowMenu(!showMenu)}
                disabled={isLoading}
              >
                <MoreVertical size={16} />
              </button>
              
              {showMenu && (
                <div className={styles.menuDropdown}>
                  <button
                    className={styles.menuItem}
                    onClick={handlePin}
                    disabled={isLoading}
                  >
                    <Pin size={14} />
                    {highlight.is_pinned ? 'Unpin' : 'Pin'}
                  </button>
                  <button
                    className={styles.menuItem}
                    onClick={() => {
                      // TODO: Implement edit functionality
                      setShowMenu(false);
                    }}
                  >
                    <Edit size={14} />
                    Edit
                  </button>
                  <button
                    className={`${styles.menuItem} ${styles.danger}`}
                    onClick={handleDelete}
                    disabled={isLoading}
                  >
                    <Trash2 size={14} />
                    Delete
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Description */}
        {highlight.description && (
          <p className={styles.description}>{highlight.description}</p>
        )}

        {/* Stats removed per latest spec */}

        {/* Meta Info */}
        <div className={styles.meta}>
          {highlight.category && (
            <span className={styles.category}>{highlight.category}</span>
          )}
          
          {highlight.source_platform && (
            <span className={styles.source}>
              {highlight.source_platform}
            </span>
          )}
          
          {highlight.file_size && (
            <span className={styles.fileSize}>
              {formatFileSize(highlight.file_size)}
            </span>
          )}
          
          <span className={styles.date}>
            {new Date(highlight.created_at).toLocaleDateString()}
          </span>
        </div>
      </div>

      {/* Click Outside to Close Menu */}
      {showMenu && (
        <div 
          className={styles.menuOverlay}
          onClick={() => setShowMenu(false)}
        />
      )}
    </div>
  );
};

export default TipHighlightCard;
