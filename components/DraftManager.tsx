import React, { useState, useEffect } from 'react';
import { Save, FileText, Trash2, Clock, X } from 'lucide-react';
import { Button } from './Button';
import { Dialog } from './Dialog';
import styles from './DraftManager.module.css';

interface Draft {
  id: string;
  title: string;
  content: {
    caption: string;
    mediaUrl?: string;
    embedUrl?: string;
    pricingType: 'free' | 'subscription' | 'payPerPost';
    payPerPostPrice?: number;
    hashtags: string[];
    location?: string;
    scheduledFor?: Date;
  };
  createdAt: Date;
  updatedAt: Date;
}

interface DraftManagerProps {
  currentDraft?: Partial<Draft['content']>;
  onLoadDraft: (draft: Draft['content']) => void;
  onSaveDraft: () => void;
  autoSave?: boolean;
  autoSaveInterval?: number; // in milliseconds
}

export const DraftManager: React.FC<DraftManagerProps> = ({
  currentDraft,
  onLoadDraft,
  onSaveDraft,
  autoSave = true,
  autoSaveInterval = 30000 // 30 seconds
}) => {
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [showDraftModal, setShowDraftModal] = useState(false);
  const [lastAutoSave, setLastAutoSave] = useState<Date | null>(null);
  const [autoSaveStatus, setAutoSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

  // Load drafts from localStorage on mount
  useEffect(() => {
    const savedDrafts = localStorage.getItem('socialconnect_post_drafts');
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
  }, []);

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
          caption: currentDraft.caption,
          mediaUrl: currentDraft.mediaUrl,
          embedUrl: currentDraft.embedUrl,
          pricingType: currentDraft.pricingType || 'free',
          payPerPostPrice: currentDraft.payPerPostPrice,
          hashtags: extractHashtags(currentDraft.caption),
          location: extractLocation(currentDraft.caption),
          scheduledFor: currentDraft.scheduledFor
        },
        createdAt: new Date(),
        updatedAt: new Date()
      };

      // Remove old auto-save drafts (keep only the latest auto-save + manual saves)
      const filteredDrafts = isAutoSave 
        ? drafts.filter(d => !d.id.startsWith('autosave_'))
        : drafts;

      if (isAutoSave) {
        newDraft.id = 'autosave_' + Date.now();
        newDraft.title = '🔄 ' + newDraft.title;
      }

      const updatedDrafts = [newDraft, ...filteredDrafts].slice(0, 10); // Keep max 10 drafts
      setDrafts(updatedDrafts);
      
      localStorage.setItem('socialconnect_post_drafts', JSON.stringify(updatedDrafts));
      
      setLastAutoSave(new Date());
      setAutoSaveStatus('saved');
      
      if (!isAutoSave) {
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

  const loadDraft = (draft: Draft) => {
    onLoadDraft(draft.content);
    setShowDraftModal(false);
  };

  const deleteDraft = (draftId: string) => {
    const updatedDrafts = drafts.filter(d => d.id !== draftId);
    setDrafts(updatedDrafts);
    localStorage.setItem('socialconnect_post_drafts', JSON.stringify(updatedDrafts));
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
        <div className={styles.saveButton}>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => saveDraftInternal(false)}
            disabled={!currentDraft?.caption?.trim()}
          >
            <Save size={16} />
            Save Draft
          </Button>
        </div>
        
        {drafts.length > 0 && (
          <div className={styles.loadButton}>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setShowDraftModal(true)}
            >
              <FileText size={16} />
              Drafts ({drafts.length})
            </Button>
          </div>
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
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowDraftModal(false)}
            >
              <X size={16} />
            </Button>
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
                        {formatRelativeTime(draft.updatedAt)}
                      </span>
                      {draft.content.hashtags.length > 0 && (
                        <span className={styles.draftHashtags}>
                          {draft.content.hashtags.slice(0, 3).map(tag => `#${tag}`).join(' ')}
                          {draft.content.hashtags.length > 3 && '...'}
                        </span>
                      )}
                      {draft.content.location && (
                        <span className={styles.draftLocation}>
                          📍 {draft.content.location}
                        </span>
                      )}
                    </div>
                    <div className={styles.draftPreview}>
                      {draft.content.caption.substring(0, 120)}
                      {draft.content.caption.length > 120 && '...'}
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
