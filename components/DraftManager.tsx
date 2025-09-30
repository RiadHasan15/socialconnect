import React, { useState, useEffect } from 'react';
import { Save, FileText, Trash2, Clock, Play, Copy, Search } from 'lucide-react';
import { Button } from './Button';
import { Dialog } from './Dialog';
import { Input } from './Input';
import { postDraftsService, PostDraft } from '../helpers/postDraftsService';
import { useAuth } from '../helpers/useAuth';
import { toast } from 'sonner';
import styles from './DraftManager.module.css';

// Legacy Draft interface for localStorage compatibility
interface Draft {
  id?: string;
  title?: string;
  content: {
    caption?: string;
    mediaUrl?: string;
    embedUrl?: string;
    pricingType?: string;
    payPerPostPrice?: number;
    hashtags?: string[];
    location?: string;
    scheduledFor?: Date | string;
  };
  createdAt: Date;
  updatedAt: Date;
}

interface DraftContent {
  caption?: string;
  content_text?: string;
  media_urls?: string[];
  media_types?: string[];
  is_premium?: boolean;
  pay_per_post_price?: number;
  hashtags?: string[];
  location?: string;
  scheduled_for?: Date | string;
  embed_url?: string;
  social_media_platform?: string;
}

interface DraftManagerProps {
  currentDraft?: DraftContent;
  onLoadDraft: (draft: DraftContent) => void;
  onSaveDraft?: () => void;
  autoSave?: boolean;
  autoSaveInterval?: number; // in milliseconds
  currentDraftId?: string; // ID of currently editing draft
}

export const DraftManager: React.FC<DraftManagerProps> = ({
  currentDraft,
  onLoadDraft,
  onSaveDraft,
  autoSave = true,
  autoSaveInterval = 30000, // 30 seconds
  currentDraftId
}) => {
  const [drafts, setDrafts] = useState<PostDraft[]>([]);
  const [showDraftModal, setShowDraftModal] = useState(false);
  const [lastAutoSave, setLastAutoSave] = useState<Date | null>(null);
  const [autoSaveStatus, setAutoSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState<any>(null);

  const auth = useAuth();
  const user = auth?.user;
  const userId = user?.id;

  // Helper function to get storage key for user-specific drafts
  const getDraftStorageKey = () => {
    return userId ? `socialconnect_post_drafts_${userId}` : 'socialconnect_post_drafts';
  };

  // Load drafts from localStorage on mount
  useEffect(() => {
    const storageKey = getDraftStorageKey();
    const savedDrafts = localStorage.getItem(storageKey);
    
    // If no user-specific drafts exist but user is logged in, try to migrate global drafts
    if (!savedDrafts && userId) {
      const globalDrafts = localStorage.getItem('socialconnect_post_drafts');
      if (globalDrafts) {
        try {
          const parsed = JSON.parse(globalDrafts).map((d: any) => ({
            ...d,
            createdAt: new Date(d.createdAt),
            updatedAt: new Date(d.updatedAt),
            content: {
              ...d.content,
              scheduledFor: d.content.scheduledFor ? new Date(d.content.scheduledFor) : undefined
            }
          }));
          setDrafts(parsed);
          // Save to user-specific storage
          localStorage.setItem(storageKey, JSON.stringify(parsed));
          // Remove global drafts to prevent confusion
          localStorage.removeItem('socialconnect_post_drafts');
          console.log('Migrated global drafts to user-specific storage');
          return;
        } catch (error) {
          console.error('Error migrating drafts:', error);
        }
      }
    }
    
    if (savedDrafts) {
      try {
        const parsed = JSON.parse(savedDrafts).map((d: any) => ({
          ...d,
          createdAt: new Date(d.createdAt),
          updatedAt: new Date(d.updatedAt),
          content: {
            ...d.content,
            scheduledFor: d.content.scheduledFor ? new Date(d.content.scheduledFor) : undefined
          }
        }));
        setDrafts(parsed);
      } catch (error) {
        console.error('Error loading drafts:', error);
      }
    }
  }, [userId]); // Re-run when userId changes

  // Auto-save functionality
  useEffect(() => {
    if (!autoSave || !currentDraft || !currentDraft.caption?.trim()) {
      return;
    }

    const autoSaveTimer = setTimeout(() => {
      saveDraftInternal(true);
    }, autoSaveInterval);

    return () => clearTimeout(autoSaveTimer);
  }, [currentDraft, autoSave, autoSaveInterval]);

  const saveDraftInternal = async (isAutoSave = false) => {
    if (!currentDraft || !currentDraft.caption?.trim()) {
      return;
    }

    setAutoSaveStatus('saving');
    
    try {
      const draftId = `draft_${Date.now()}`;
      const title = currentDraft.caption.substring(0, 50).trim() + 
                   (currentDraft.caption.length > 50 ? '...' : '');
      
      const newDraft: Draft = {
        id: draftId,
        title: title || 'Untitled Draft',
        content: {
          caption: currentDraft.caption || currentDraft.content_text,
          mediaUrl: currentDraft.media_urls?.[0],
          embedUrl: currentDraft.embed_url,
          pricingType: currentDraft.is_premium ? 'premium' : 'free',
          payPerPostPrice: currentDraft.pay_per_post_price,
          hashtags: currentDraft.hashtags || extractHashtags(currentDraft.caption || currentDraft.content_text || ''),
          location: currentDraft.location || extractLocation(currentDraft.caption || currentDraft.content_text || ''),
          scheduledFor: currentDraft.scheduled_for
        },
        createdAt: new Date(),
        updatedAt: new Date()
      };

      // Remove old auto-save drafts (keep only the latest auto-save + manual saves)
      const filteredDrafts = isAutoSave 
        ? drafts.filter(d => d.id && !d.id.startsWith('autosave_'))
        : drafts;

      if (isAutoSave) {
        newDraft.id = 'autosave_' + Date.now();
        newDraft.title = '🔄 ' + newDraft.title;
      }

      const updatedDrafts = [newDraft, ...filteredDrafts].slice(0, 10); // Keep max 10 drafts
      setDrafts(updatedDrafts);
      
      const storageKey = getDraftStorageKey();
      localStorage.setItem(storageKey, JSON.stringify(updatedDrafts));
      
      setLastAutoSave(new Date());
      setAutoSaveStatus('saved');
      
      if (!isAutoSave && onSaveDraft) {
        onSaveDraft();
      }

      // Reset status after 2 seconds
      setTimeout(() => setAutoSaveStatus('idle'), 2000);
      
    } catch (error) {
      console.error('Error saving draft:', error);
      setAutoSaveStatus('error');
      setTimeout(() => setAutoSaveStatus('idle'), 2000);
    }
  };

  const extractHashtags = (text: string): string[] => {
    const hashtags = text.match(/#[\w]+/g);
    return hashtags ? hashtags.map(tag => tag.substring(1)) : [];
  };

  const extractLocation = (text: string): string | undefined => {
    const locationMatch = text.match(/@([^@\s]+)/);
    return locationMatch ? locationMatch[1] : undefined;
  };

  const loadDraft = (draft: PostDraft) => {
    const draftContent: DraftContent = {
      caption: draft.content_text || draft.draft_content,
      content_text: draft.content_text,
      media_urls: draft.media_urls,
      media_types: draft.media_types,
      is_premium: draft.is_premium,
      pay_per_post_price: draft.pay_per_post_price,
      hashtags: draft.hashtags,
      location: draft.location,
      scheduled_for: draft.scheduled_for,
      embed_url: draft.embed_url,
      social_media_platform: draft.social_media_platform,
    };
    onLoadDraft(draftContent);
    setShowDraftModal(false);
  };

  const deleteDraft = (draftId?: string) => {
    if (!draftId) return;
    const updatedDrafts = drafts.filter(d => d.id !== draftId);
    setDrafts(updatedDrafts);
    const storageKey = getDraftStorageKey();
    localStorage.setItem(storageKey, JSON.stringify(updatedDrafts));
  };

  const formatRelativeTime = (date: Date): string => {
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    if (diffInSeconds < 60) return 'just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;
    
    return date.toLocaleDateString();
  };

  const getAutoSaveStatusText = () => {
    switch (autoSaveStatus) {
      case 'saving': return 'Saving...';
      case 'saved': return 'Saved';
      case 'error': return 'Save failed';
      default: return lastAutoSave ? `Last saved ${formatRelativeTime(lastAutoSave)}` : '';
    }
  };

  return (
    <>
      <div className={styles.draftControls}>
        <Button
          type="button"
          variant="primary"
          size="sm"
          onClick={() => saveDraftInternal(false)}
          disabled={!currentDraft?.caption?.trim()}
          className={styles.saveButton}
        >
          <Save size={16} />
          Save Draft
        </Button>
        
        {drafts.length > 0 && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowDraftModal(true)}
            className={styles.loadButton}
          >
            <FileText size={16} />
            Drafts ({drafts.length})
          </Button>
        )}
        
        {autoSave && (
          <div className={styles.autoSaveStatus}>
            <span className={`${styles.statusText} ${styles[autoSaveStatus]}`}>
              {getAutoSaveStatusText()}
            </span>
          </div>
        )}
      </div>

      <Dialog open={showDraftModal} onOpenChange={setShowDraftModal}>
        <div className={styles.draftModal}>
          <div className={styles.modalHeader}>
            <h3>Your Drafts</h3>
          </div>
          
          <div className={styles.draftsList}>
            {drafts.length === 0 ? (
              <div className={styles.emptyState}>
                <FileText size={48} />
                <p>No drafts yet</p>
                <span>Save drafts to continue writing later</span>
              </div>
            ) : (
              drafts.map((draft) => (
                <div key={draft.id} className={styles.draftItem}>
                  <div className={styles.draftContent}>
                    <div className={styles.draftTitle}>
                      {draft.title}
                    </div>
                    <div className={styles.draftMeta}>
                      <span className={styles.draftTime}>
                        <Clock size={12} />
                        {formatRelativeTime(new Date(draft.updated_at || draft.created_at || Date.now()))}
                      </span>
                      {draft.hashtags && draft.hashtags.length > 0 && (
                        <span className={styles.draftHashtags}>
                          {draft.hashtags.slice(0, 3).map(tag => `#${tag}`).join(' ')}
                          {draft.hashtags.length > 3 && '...'}
                        </span>
                      )}
                      {draft.location && (
                        <span className={styles.draftLocation}>
                          📍 {draft.location}
                        </span>
                      )}
                    </div>
                    <div className={styles.draftPreview}>
                      {(draft.content_text || draft.draft_content || '').substring(0, 120)}
                      {(draft.content_text || draft.draft_content || '').length > 120 && '...'}
                    </div>
                  </div>
                  
                  <div className={styles.draftActions}>
                    <Button
                      size="sm"
                      onClick={() => loadDraft(draft)}
                    >
                      Load
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => deleteDraft(draft.id)}
                      className={styles.deleteButton}
                    >
                      <Trash2 size={16} />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </Dialog>
    </>
  );
};
