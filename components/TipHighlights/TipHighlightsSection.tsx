import React, { useState, useEffect } from 'react';
import { TipHighlight, TipHighlightCategory, TipHighlightsService } from '../../helpers/tipHighlightsService';
import { useAuth } from '../../helpers/useAuth';
import TipHighlightCard from './TipHighlightCard';
import TipHighlightUpload from './TipHighlightUpload';
import { RealtimeService } from '../../helpers/realtimeService';
import styles from './TipHighlightsSection.module.css';
import { Plus, Grid, List, Settings, BarChart3 } from 'lucide-react';

interface TipHighlightsSectionProps {
  userId: string;
  isOwner?: boolean;
}

const TipHighlightsSection: React.FC<TipHighlightsSectionProps> = ({ 
  userId, 
  isOwner = false 
}) => {
  const auth = useAuth();
  const user = auth?.user;
  const [highlights, setHighlights] = useState<TipHighlight[]>([]);
  const [categories, setCategories] = useState<TipHighlightCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [showUpload, setShowUpload] = useState(false);
  const [canCreate, setCanCreate] = useState(false);
  const [highlightLimit, setHighlightLimit] = useState(0);
  const [currentCount, setCurrentCount] = useState(0);

  useEffect(() => {
    loadHighlights();
    loadCategories();
    checkPermissions();
  }, [userId]);

  // TipHighlights interactions (likes/comments/views) are not used

  const loadHighlights = async () => {
    try {
      setLoading(true);
      const result = isOwner 
        ? await TipHighlightsService.getUserHighlights(userId, true)
        : await TipHighlightsService.getPublicHighlights(userId);

      if (result.success) {
        setHighlights(result.highlights);
        setCurrentCount(result.highlights.length);
      } else {
        setError(result.message);
      }
    } catch (err) {
      setError('Failed to load highlights');
    } finally {
      setLoading(false);
    }
  };

  const loadCategories = async () => {
    if (!isOwner) return;

    try {
      const result = await TipHighlightsService.getCategories(userId);
      if (result.success) {
        setCategories(result.categories);
      }
    } catch (err) {
      console.error('Failed to load categories:', err);
    }
  };

  const checkPermissions = async () => {
    if (!isOwner || !user) return;

    try {
      const [canCreateResult, limitResult] = await Promise.all([
        TipHighlightsService.canCreateHighlights(user.id),
        TipHighlightsService.getHighlightsLimit(user.id)
      ]);

      setCanCreate(canCreateResult);
      setHighlightLimit(limitResult);
    } catch (err) {
      console.error('Failed to check permissions:', err);
    }
  };

  const handleHighlightCreated = (newHighlight: TipHighlight) => {
    setHighlights(prev => [newHighlight, ...prev]);
    setCurrentCount(prev => prev + 1);
    setShowUpload(false);
  };

  const handleHighlightDeleted = (highlightId: string) => {
    setHighlights(prev => prev.filter(h => h.id !== highlightId));
    setCurrentCount(prev => prev - 1);
  };

  const handleHighlightUpdated = (updatedHighlight: TipHighlight) => {
    setHighlights(prev => 
      prev.map(h => h.id === updatedHighlight.id ? updatedHighlight : h)
    );
  };

  const filteredHighlights = highlights.filter(highlight => 
    selectedCategory === 'all' || highlight.category === selectedCategory
  );

  const pinnedHighlights = filteredHighlights.filter(h => h.is_pinned);
  const regularHighlights = filteredHighlights.filter(h => !h.is_pinned);

  if (loading) {
    return (
      <div className={styles.loading}>
        <div className={styles.spinner}></div>
        <p>Loading highlights...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.error}>
        <p>{error}</p>
        <button onClick={loadHighlights} className={styles.retryButton}>
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      {/* Header - Similar to Photos section */}
      <div className={styles.sectionHeader}>
        <h3 className={styles.sectionTitle}>Highlights</h3>
        <div className={styles.sectionActions}>
          <span className={styles.sectionSubtitle}>
            {isOwner 
              ? `${currentCount}/${highlightLimit} highlights` 
              : `${currentCount} highlights`}
          </span>
          {isOwner && canCreate && (
            <button 
              className={styles.addButton} 
              onClick={() => setShowUpload(true)}
              disabled={currentCount >= highlightLimit}
              title={currentCount >= highlightLimit ? 'Highlight limit reached' : 'Add Highlight'}
            >
              <Plus size={16} />
              Add Highlight
            </button>
          )}
        </div>
      </div>

      {/* Highlights Carousel - Instagram Style */}
      <div className={styles.carouselWrapper}>
        <div className={styles.highlightsContainer}>
          {/* Always show the carousel, even if empty */}
          {/* Pinned Highlights First */}
          {pinnedHighlights.map(highlight => (
            <div key={highlight.id} className={styles.highlightItem}>
              <TipHighlightCard
                highlight={highlight}
                viewMode="carousel"
                isOwner={isOwner}
                onDeleted={handleHighlightDeleted}
                onUpdated={handleHighlightUpdated}
              />
            </div>
          ))}
          
          {/* Regular Highlights */}
          {regularHighlights.map(highlight => (
            <div key={highlight.id} className={styles.highlightItem}>
              <TipHighlightCard
                highlight={highlight}
                viewMode="carousel"
                isOwner={isOwner}
                onDeleted={handleHighlightDeleted}
                onUpdated={handleHighlightUpdated}
              />
            </div>
          ))}

          {/* Add Highlight Placeholder - Always show for owners */}
          {isOwner && canCreate && (
            <div 
              className={styles.addHighlightPlaceholder}
              onClick={() => setShowUpload(true)}
            >
              <div className={styles.addHighlightCircle}>
                <Plus size={20} />
              </div>
              <div className={styles.addHighlightLabel}>New</div>
            </div>
          )}
        </div>
      </div>

      {/* Empty state message below carousel - only show when no highlights */}
      {filteredHighlights.length === 0 && (
        <div className={styles.emptyStateBelow}>
          <div className={styles.emptyIcon}>
            <BarChart3 size={48} />
          </div>
          <h3>No highlights yet</h3>
          <p>
            {isOwner 
              ? 'Create your first highlight to showcase your best moments'
              : 'This user hasn\'t created any highlights yet'
            }
          </p>
        </div>
      )}

      {/* Upload Modal */}
      {showUpload && (
        <TipHighlightUpload
          onClose={() => setShowUpload(false)}
          onSuccess={handleHighlightCreated}
          categories={categories}
        />
      )}
    </div>
  );
};

export default TipHighlightsSection;
