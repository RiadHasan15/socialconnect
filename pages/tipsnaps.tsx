import React, { useState, useEffect, useRef } from 'react';
import { NextPage } from 'next';
import { Helmet } from 'react-helmet';
import { useRouter } from 'next/router';
import Head from 'next/head';
import { 
  Heart, 
  MessageCircle, 
  Share, 
  ChevronUp,
  ChevronDown,
  Crown,
  Smartphone,
  Plus
} from 'lucide-react';
import { Button } from '../components/Button';
import { Avatar, AvatarImage, AvatarFallback } from '../components/Avatar';
import { Badge } from '../components/Badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/Dialog';
import { SocialMediaEmbed } from '../components/SocialMediaEmbed';
import { useAuth } from '../helpers/useAuth';
import { TipSnapService, TipSnap } from '../helpers/tipsnapService';
import { canCreatePremiumPosts } from '../helpers/creatorStatusUtils';
import { getUserPlanBadge } from '../helpers/UserPlanUtils';
import { toast } from 'sonner';
import styles from './tipsnaps.module.css';

const TipSnapsPage: NextPage = () => {
  const router = useRouter();
  const { user, userProfile } = useAuth();
  const [tipSnaps, setTipSnaps] = useState<TipSnap[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(1);
  const [showComments, setShowComments] = useState(false);
  const [isLiking, setIsLiking] = useState(false);
  
  const containerRef = useRef<HTMLDivElement>(null);

  // Check if user can create TipSnaps
  const canCreateTipSnaps = userProfile ? canCreatePremiumPosts(userProfile) : false;

  useEffect(() => {
    loadTipSnaps();
  }, []);


  const loadTipSnaps = async (pageNum = 1) => {
    try {
      setIsLoading(true);
      // Fail-safe timeout to prevent hanging load
      const TIMEOUT_MS = 5000;
      const result = await Promise.race([
        TipSnapService.getTipSnaps(pageNum, 10, user?.id),
        new Promise<{ success: false; data: TipSnap[]; hasMore: boolean }>((resolve) =>
          setTimeout(() => resolve({ success: false, data: [], hasMore: false }), TIMEOUT_MS)
        ),
      ]);
      
      if (result.success) {
        if (pageNum === 1) {
          setTipSnaps(result.data);
        } else {
          setTipSnaps(prev => [...prev, ...result.data]);
        }
        setHasMore(result.hasMore);
        setPage(pageNum);
      } else {
        // Show soft warning but still render page without blocking
        if (pageNum === 1) {
          setTipSnaps([]);
        }
        toast.message('Loading TipSnaps is taking longer than expected.');
      }
    } catch (error) {
      console.error('Error loading TipSnaps:', error);
      toast.error('Error loading TipSnaps');
    } finally {
      setIsLoading(false);
    }
  };

  const handleScroll = (direction: 'up' | 'down') => {
    if (direction === 'up' && currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    } else if (direction === 'down' && currentIndex < tipSnaps.length - 1) {
      setCurrentIndex(currentIndex + 1);
      
      // Load more if near the end
      if (currentIndex >= tipSnaps.length - 3 && hasMore && !isLoading) {
        loadTipSnaps(page + 1);
      }
    }
  };

  const handleLike = async (tipSnapId: string) => {
    if (!user || isLiking) return;
    
    setIsLiking(true);
    try {
      const result = await TipSnapService.toggleLike(tipSnapId, user.id);
      
      if (result.success) {
        setTipSnaps(prev => prev.map(tipSnap => 
          tipSnap.id === tipSnapId 
            ? { ...tipSnap, is_liked: result.isLiked, likes_count: result.likesCount }
            : tipSnap
        ));
      }
    } catch (error) {
      console.error('Error toggling like:', error);
      toast.error('Failed to update like');
    } finally {
      setIsLiking(false);
    }
  };

  const handleShare = (tipSnap: TipSnap) => {
    if (navigator.share) {
      navigator.share({
        title: tipSnap.title,
        text: tipSnap.description || 'Check out this TipSnap!',
        url: window.location.href + '/' + tipSnap.id,
      });
    } else {
      navigator.clipboard.writeText(window.location.href + '/' + tipSnap.id);
      toast.success('Link copied to clipboard!');
    }
  };


  // Handle keyboard navigation
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowUp':
          e.preventDefault();
          handleScroll('up');
          break;
        case 'ArrowDown':
          e.preventDefault();
          handleScroll('down');
          break;
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [currentIndex, tipSnaps.length]);

  if (isLoading && tipSnaps.length === 0) {
    return (
      <div className={styles.container}>
        <Helmet>
          <title>TipSnaps - SocialConnect</title>
        </Helmet>
        <div className={styles.loading}>
          <Smartphone size={48} />
          <h2>Loading TipSnaps...</h2>
        </div>
      </div>
    );
  }

  if (tipSnaps.length === 0) {
    return (
      <div className={styles.container}>
        <Helmet>
          <title>TipSnaps - SocialConnect</title>
        </Helmet>
        <div className={styles.emptyState}>
          <Smartphone size={64} />
          <h2>No TipSnaps Yet</h2>
          <p>Be the first to create engaging vertical videos!</p>
          {canCreateTipSnaps ? (
            <Button
              onClick={() => router.push('/post/new?tab=tipsnap')}
              className={styles.createButton}
            >
              <Plus size={20} />
              Create TipSnap
            </Button>
          ) : (
            <Button
              onClick={() => router.push('/premium')}
              className={styles.upgradeButton}
            >
              <Crown size={20} />
              Upgrade to Create
            </Button>
          )}
        </div>
      </div>
    );
  }

  const currentTipSnap = tipSnaps[currentIndex];

  return (
    <>
      <Head>
        <title>TipSnaps - SocialConnect</title>
        <meta name="description" content="Discover engaging vertical videos from creators" />
        <style jsx global>{`
          body {
            margin: 0;
            padding: 0;
          }
          .tipsnaps-container {
            height: calc(100vh - 120px);
            overflow: hidden;
          }
        `}</style>
      </Head>
      <div className={`${styles.container} tipsnaps-container`} ref={containerRef}>

      {/* Header */}
      <div className={styles.header}>
        <div className={styles.logo}>
          <Smartphone size={24} />
          <span>TipSnaps</span>
        </div>
        {canCreateTipSnaps && (
          <Button
            onClick={() => router.push('/post/new?tab=tipsnap')}
            className={styles.createHeaderButton}
            size="sm"
          >
            <Plus size={16} />
            Create
          </Button>
        )}
      </div>


      {/* TikTok-style Layout */}
      <div className={styles.videoContainer}>
        {tipSnaps.map((tipSnap, index) => (
          <div
            key={tipSnap.id}
            className={`${styles.videoSlide} ${index === currentIndex ? styles.active : ''}`}
            style={{
              transform: `translateY(${(index - currentIndex) * 100}%)`,
              zIndex: index === currentIndex ? 10 : 1
            }}
          >
            <div className={styles.contentRow}>
              {/* Video Player */}
              <div className={styles.videoPlayer}>
                <SocialMediaEmbed 
                  url={tipSnap.video_url}
                  showPreview={true}
                  className={styles.tipSnapEmbed}
                  onValidUrl={() => {
                    if (index === currentIndex) {
                      TipSnapService.recordView(tipSnap.id, user?.id);
                    }
                  }}
                />
                
                {/* Video Info Overlay (bottom of video) */}
                <div className={styles.videoInfo}>
                  <div className={styles.creator}>
                    <Avatar className={styles.creatorAvatar}>
                      <AvatarImage src={tipSnap.user?.avatar_url || ''} alt={tipSnap.user?.display_name || 'User'} />
                      <AvatarFallback>{(tipSnap.user?.display_name || 'U').slice(0, 1)}</AvatarFallback>
                    </Avatar>
                    <div className={styles.creatorInfo}>
                      <div className={styles.creatorName}>
                        <span>{tipSnap.user?.display_name || 'Unknown User'}</span>
                        {tipSnap.user?.plan && tipSnap.user.plan !== 'free' && (
                          <Badge
                            variant={getUserPlanBadge(tipSnap.user.plan as any).variant}
                            className={styles.planBadge}
                          >
                            {getUserPlanBadge(tipSnap.user.plan as any).label}
                          </Badge>
                        )}
                      </div>
                      <div className={styles.username}>@{tipSnap.user?.username}</div>
                    </div>
                  </div>

                  <div className={styles.content}>
                    <h3 className={styles.title}>{tipSnap.title}</h3>
                    {tipSnap.description && (
                      <p className={styles.description}>{tipSnap.description}</p>
                    )}
                    {tipSnap.hashtags.length > 0 && (
                      <div className={styles.hashtags}>
                        {tipSnap.hashtags.map((tag, tagIndex) => (
                          <span key={tagIndex} className={styles.hashtag}>
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Actions Rail (TikTok-style right column) */}
              <div className={styles.actionsRail}>
                <button
                  className={`${styles.actionButton} ${tipSnap.is_liked ? styles.liked : ''}`}
                  onClick={() => handleLike(tipSnap.id)}
                  disabled={!user || isLiking}
                >
                  <Heart size={32} fill={tipSnap.is_liked ? '#ef4444' : 'none'} />
                  <span className={styles.actionCount}>{tipSnap.likes_count}</span>
                </button>
                
                <button
                  className={styles.actionButton}
                  onClick={() => setShowComments(true)}
                >
                  <MessageCircle size={32} />
                  <span className={styles.actionCount}>{tipSnap.comments_count}</span>
                </button>
                
                <button
                  className={styles.actionButton}
                  onClick={() => handleShare(tipSnap)}
                >
                  <Share size={32} />
                  <span className={styles.actionCount}>12.5K</span>
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Navigation */}
      <div className={styles.navigation}>
        <button
          className={styles.navButton}
          onClick={() => handleScroll('up')}
          disabled={currentIndex === 0}
        >
          <ChevronUp size={24} />
        </button>
        <button
          className={styles.navButton}
          onClick={() => handleScroll('down')}
          disabled={currentIndex === tipSnaps.length - 1}
        >
          <ChevronDown size={24} />
        </button>
      </div>

      {/* Progress Indicator */}
      <div className={styles.progress}>
        <div className={styles.progressBar}>
          <div
            className={styles.progressFill}
            style={{
              width: `${((currentIndex + 1) / tipSnaps.length) * 100}%`
            }}
          />
        </div>
        <span className={styles.progressText}>
          {currentIndex + 1} / {tipSnaps.length}
        </span>
      </div>

      {/* Comments Modal */}
      <Dialog open={showComments} onOpenChange={setShowComments}>
        <DialogContent className={styles.commentsModal}>
          <DialogHeader>
            <DialogTitle>Comments</DialogTitle>
          </DialogHeader>
          <div className={styles.commentsContent}>
            <p>Comments functionality will be implemented in the next phase.</p>
          </div>
        </DialogContent>
      </Dialog>
      </div>
    </>
  );
};

export default TipSnapsPage;
