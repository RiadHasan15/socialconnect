import React, { useState, useEffect, useCallback } from 'react';
import { Save, FileText, Trash2, Clock, Play, Copy, Search, RefreshCw } from 'lucide-react';
import { Button } from './Button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './Dialog';
import { Input } from './Input';
import { postDraftsService, PostDraft, CreateDraftData } from '../helpers/postDraftsService';
import { useAuth } from '../helpers/useAuth';
import { toast } from 'sonner';
import styles from './DatabaseDraftManager.module.css';

interface DraftContent {
  title?: string;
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

  // Load drafts from database
  const loadDrafts = useCallback(async (page: number = 1, search?: string) => {
    if (!user) return;
    
    setIsLoading(true);
    try {
      const response = await postDraftsService.getDrafts(page, 10, search);
      setDrafts(response.drafts);
      setPagination(response.pagination);
    } catch (error) {
      console.error('Failed to load drafts:', error);
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  // Load drafts on component mount and when user changes
  useEffect(() => {
    if (user && showDraftModal) {
      loadDrafts(1, searchTerm);
    }
  }, [user, showDraftModal, loadDrafts]);

  // Search functionality
  const handleSearch = useCallback((term: string) => {
    setSearchTerm(term);
    setCurrentPage(1);
    loadDrafts(1, term);
  }, [loadDrafts]);

  // Auto-save functionality
  useEffect(() => {
    if (!autoSave || !currentDraft || !user) return;

    const autoSaveTimer = setTimeout(async () => {
      if (autoSaveStatus === 'saving') return;

      setAutoSaveStatus('saving');
      try {
        const draftData: CreateDraftData = {
          title: currentDraft.title || 'Auto-saved Draft',
          draft_content: currentDraft.content_text,
          content_text: currentDraft.content_text,
          media_urls: currentDraft.media_urls,
          media_types: currentDraft.media_types,
          is_premium: currentDraft.is_premium,
          pay_per_post_price: currentDraft.pay_per_post_price,
          hashtags: currentDraft.hashtags,
          location: currentDraft.location,
          scheduled_for: currentDraft.scheduled_for,
          embed_url: currentDraft.embed_url,
          social_media_platform: currentDraft.social_media_platform,
        };

        await postDraftsService.autoSave(draftData, currentDraftId);
        setAutoSaveStatus('saved');
        setLastAutoSave(new Date());
        
        // Reset status after 3 seconds
        setTimeout(() => {
          setAutoSaveStatus('idle');
        }, 3000);
      } catch (error) {
        console.error('Auto-save failed:', error);
        setAutoSaveStatus('error');
        setTimeout(() => {
          setAutoSaveStatus('idle');
        }, 3000);
      }
    }, autoSaveInterval);

    return () => clearTimeout(autoSaveTimer);
  }, [currentDraft, autoSave, autoSaveInterval, currentDraftId, autoSaveStatus, user]);

  // Manual save draft
  const handleSaveDraft = async () => {
    if (!currentDraft || !user) return;

    setAutoSaveStatus('saving');
    try {
      const draftData: CreateDraftData = {
        title: currentDraft.title || 'Untitled Draft',
        draft_content: currentDraft.content_text,
        content_text: currentDraft.content_text,
        media_urls: currentDraft.media_urls,
        media_types: currentDraft.media_types,
        is_premium: currentDraft.is_premium,
        pay_per_post_price: currentDraft.pay_per_post_price,
        hashtags: currentDraft.hashtags,
        location: currentDraft.location,
        scheduled_for: currentDraft.scheduled_for,
        embed_url: currentDraft.embed_url,
        social_media_platform: currentDraft.social_media_platform,
      };

      if (currentDraftId) {
        await postDraftsService.updateDraft(currentDraftId, draftData);
      } else {
        await postDraftsService.createDraft(draftData);
      }

      setAutoSaveStatus('saved');
      setLastAutoSave(new Date());
      
      // Refresh drafts list if modal is open
      if (showDraftModal) {
        loadDrafts(currentPage, searchTerm);
      }

      // Call parent save handler
      if (onSaveDraft) {
        onSaveDraft();
      }
    } catch (error) {
      console.error('Failed to save draft:', error);
      setAutoSaveStatus('error');
    }
  };

  // Load draft into editor
  const handleLoadDraft = (draft: PostDraft) => {
    const draftContent: DraftContent = {
      title: draft.title,
      caption: draft.title, // Using title as caption for backward compatibility
      content_text: draft.draft_content || draft.content_text,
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
    toast.success('Draft loaded successfully');
  };

  // Delete draft
  const handleDeleteDraft = async (draftId: string) => {
    if (!draftId) return;

    try {
      await postDraftsService.deleteDraft(draftId);
      loadDrafts(currentPage, searchTerm);
    } catch (error) {
      console.error('Failed to delete draft:', error);
    }
  };

  // Publish draft
  const handlePublishDraft = async (draftId: string) => {
    if (!draftId) return;

    try {
      await postDraftsService.publishDraft(draftId);
      loadDrafts(currentPage, searchTerm);
      setShowDraftModal(false);
    } catch (error) {
      console.error('Failed to publish draft:', error);
    }
  };

  // Duplicate draft
  const handleDuplicateDraft = async (draftId: string) => {
    if (!draftId) return;

    try {
      await postDraftsService.duplicateDraft(draftId);
      loadDrafts(currentPage, searchTerm);
    } catch (error) {
      console.error('Failed to duplicate draft:', error);
    }
  };

  // Format relative time
  const formatRelativeTime = (dateString: string | Date | undefined) => {
    if (!dateString) return '';
    
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;
    
    return date.toLocaleDateString();
  };

  // Get auto-save status display
  const getAutoSaveStatusDisplay = () => {
    switch (autoSaveStatus) {
      case 'saving':
        return (
          <span className={styles.autoSaveStatus}>
            <RefreshCw className={styles.spinning} size={12} />
            Saving...
          </span>
        );
      case 'saved':
        return (
          <span className={`${styles.autoSaveStatus} ${styles.saved}`}>
            ✓ Auto-saved {lastAutoSave && formatRelativeTime(lastAutoSave)}
          </span>
        );
      case 'error':
        return (
          <span className={`${styles.autoSaveStatus} ${styles.error}`}>
            ⚠ Save failed
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <>
      <div className={styles.draftManager}>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShowDraftModal(true)}
          className={styles.draftButton}
        >
          <FileText size={16} />
          Drafts ({drafts.length})
        </Button>
        
        <Button
          variant="ghost"
          size="sm"
          onClick={handleSaveDraft}
          className={styles.saveButton}
          disabled={!currentDraft || autoSaveStatus === 'saving'}
        >
          <Save size={16} />
          Save Draft
        </Button>

        {autoSave && getAutoSaveStatusDisplay()}
      </div>

      <Dialog open={showDraftModal} onOpenChange={setShowDraftModal}>
        <DialogContent className={styles.draftModalContent}>
          <DialogHeader>
            <DialogTitle>Manage Drafts</DialogTitle>
          </DialogHeader>
          <div className={styles.draftHeader}>
            <div className={styles.searchContainer}>
              <Search size={16} className={styles.searchIcon} />
              <Input
                placeholder="Search drafts..."
                value={searchTerm}
                onChange={(e) => handleSearch(e.target.value)}
                className={styles.searchInput}
              />
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => loadDrafts(currentPage, searchTerm)}
              disabled={isLoading}
            >
              <RefreshCw size={16} className={isLoading ? styles.spinning : ''} />
              Refresh
            </Button>
          </div>

          <div className={styles.draftsContainer}>
            {isLoading ? (
              <div className={styles.loading}>
                <RefreshCw className={styles.spinning} size={24} />
                Loading drafts...
              </div>
            ) : drafts.length === 0 ? (
              <div className={styles.emptyState}>
                <FileText size={48} />
                <h3>No drafts found</h3>
                <p>
                  {searchTerm 
                    ? `No drafts match "${searchTerm}"`
                    : 'Start creating content to see your drafts here'
                  }
                </p>
              </div>
            ) : (
              <>
                {drafts.map((draft) => (
                  <div key={draft.id} className={styles.draftItem}>
                    <div className={styles.draftContent}>
                      <h4 className={styles.draftTitle}>
                        {draft.title || 'Untitled Draft'}
                      </h4>
                      <div className={styles.draftMeta}>
                        <span className={styles.draftTime}>
                          <Clock size={12} />
                          {formatRelativeTime(draft.updated_at)}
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
                        {draft.is_premium && (
                          <span className={styles.premiumBadge}>
                            Premium
                          </span>
                        )}
                      </div>
                      <div className={styles.draftPreview}>
                        {draft.draft_content?.substring(0, 120) || 
                         draft.content_text?.substring(0, 120) || 
                         'No content'}
                        {((draft.draft_content?.length || 0) > 120 || 
                          (draft.content_text?.length || 0) > 120) && '...'}
                      </div>
                    </div>
                    
                    <div className={styles.draftActions}>
                      <Button
                        size="sm"
                        onClick={() => handleLoadDraft(draft)}
                      >
                        Load
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => draft.id && handlePublishDraft(draft.id)}
                        title="Publish draft"
                      >
                        <Play size={16} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => draft.id && handleDuplicateDraft(draft.id)}
                        title="Duplicate draft"
                      >
                        <Copy size={16} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => draft.id && handleDeleteDraft(draft.id)}
                        className={styles.deleteButton}
                        title="Delete draft"
                      >
                        <Trash2 size={16} />
                      </Button>
                    </div>
                  </div>
                ))}

                {/* Pagination */}
                {pagination && pagination.totalPages > 1 && (
                  <div className={styles.pagination}>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        const newPage = currentPage - 1;
                        setCurrentPage(newPage);
                        loadDrafts(newPage, searchTerm);
                      }}
                      disabled={currentPage <= 1}
                    >
                      Previous
                    </Button>
                    <span className={styles.pageInfo}>
                      Page {currentPage} of {pagination.totalPages}
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        const newPage = currentPage + 1;
                        setCurrentPage(newPage);
                        loadDrafts(newPage, searchTerm);
                      }}
                      disabled={currentPage >= pagination.totalPages}
                    >
                      Next
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};