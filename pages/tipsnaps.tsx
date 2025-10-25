import React, { useState, useEffect, useRef } from 'react';
import { NextPage } from 'next';
// ...existing code...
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
  Plus,
  DollarSign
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
import TipSnapsComments from '@/components/TipSnapsComments';
import TipSnapsTipModal from '@/components/TipSnapsTipModal';
import styles from './tipsnaps.module.css';

const TipSnapsPage: NextPage = () => {
  const router = useRouter();
  const { user, userProfile } = useAuth() || {};
  const [tipSnaps, setTipSnaps] = useState<TipSnap[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(1);
  const [showComments, setShowComments] = useState(false);
  const [showTipModal, setShowTipModal] = useState(false);
  const [isLiking, setIsLiking] = useState(false);
  const [currentTipSnapId, setCurrentTipSnapId] = useState<string | null>(null);
  const [currentTipSnap, setCurrentTipSnap] = useState<TipSnap | null>(null);
  const [feedType, setFeedType] = useState<'personalized' | 'prioritized' | 'trending'>('personalized');
  
  const containerRef = useRef<HTMLDivElement>(null);

  // Check if user can create TipSnaps
  const canCreateTipSnaps = userProfile ? canCreatePremiumPosts(userProfile) : false;


  // Load on mount
  useEffect(() => {
    loadTipSnaps();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Refetch feed if user logs in after page load
  const prevUserRef = useRef(user);
  useEffect(() => {
    if (user && prevUserRef.current !== user) {
      loadTipSnaps(1);
    }
    prevUserRef.current = user;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);



  // Robust loadTipSnaps with retry and exponential backoff
  const loadTipSnaps = async (pageNum = 1, maxAttempts = 3) => {
    setIsLoading(true);
    const TIMEOUT_MS = 5000;
    let didTimeout = false;
    let timeoutId: NodeJS.Timeout | null = null;
    let attempt = 0;
    let lastError: any = null;
    let result: { success: boolean; tipSnaps: any[]; hasMore: boolean } = { success: false, tipSnaps: [], hasMore: false };

    while (attempt < maxAttempts) {
      try {
        // Use personalized feed if user is logged in, otherwise use global prioritized feed
        const feedPromise = user
          ? TipSnapService.getPersonalizedFeed(user.id, pageNum, 10)
          : TipSnapService.getPrioritizedFeed(pageNum, 10);

        // Set up a timeout that only fires if data is not loaded in time
        const timeoutPromise = new Promise<{ success: boolean; tipSnaps: any[]; hasMore: boolean }>((resolve) => {
          timeoutId = setTimeout(() => {
            didTimeout = true;
            resolve({ success: false, tipSnaps: [], hasMore: false });
          }, TIMEOUT_MS);
        });

        result = await Promise.race([
          feedPromise,
          timeoutPromise
        ]);

        if (timeoutId) clearTimeout(timeoutId);

        if (result.success && Array.isArray(result.tipSnaps)) {
          if (pageNum === 1) {
            setTipSnaps(result.tipSnaps);
          } else {
            setTipSnaps(prev => [...prev, ...result.tipSnaps]);
          }
          setHasMore(result.hasMore);
          setPage(pageNum);
          setIsLoading(false);
          return;
        } else if (didTimeout) {
          toast.message('Loading TipSnaps is taking longer than expected.');
        } else {
          lastError = 'Feed returned no data';
        }
      } catch (error) {
        lastError = error;
        console.error('Error loading TipSnaps (attempt', attempt + 1, '):', error);
      }
      attempt++;
      // Exponential backoff
      await new Promise(res => setTimeout(res, 500 * Math.pow(2, attempt)));
    }
    setIsLoading(false);
    if (lastError) {
      toast.error('Failed to load TipSnaps after several attempts. Please try again.');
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
    console.log('Share button clicked for TipSnap:', tipSnap.id);
    
    if (navigator.share) {
      navigator.share({
        title: tipSnap.title,
        text: tipSnap.description || 'Check out this TipSnap!',
        url: window.location.href + '/' + tipSnap.id,
      }).then(() => {
        console.log('Share successful');
        toast.success('TipSnap shared successfully!');
      }).catch((error) => {
        console.error('Share failed:', error);
        // Fallback to clipboard
        navigator.clipboard.writeText(window.location.href + '/' + tipSnap.id);
        toast.success('Link copied to clipboard!');
      });
    } else {
      navigator.clipboard.writeText(window.location.href + '/' + tipSnap.id);
      toast.success('Link copied to clipboard!');
    }
  };

  const handleShowComments = () => {
    console.log('Comments button clicked');
    const currentTipSnap = tipSnaps[currentIndex];
    if (currentTipSnap) {
      console.log('Opening comments for TipSnap:', currentTipSnap.id);
      setCurrentTipSnapId(currentTipSnap.id);
      setShowComments(true);
    } else {
      console.error('No current TipSnap found');
    }
  };

  const handleCommentsCountChange = (newCount: number) => {
    // Update the comments count for the current TipSnap
    setTipSnaps(prev => prev.map((tipSnap, index) => 
      index === currentIndex 
        ? { ...tipSnap, comments_count: newCount }
        : tipSnap
    ));
  };

  const handleShowTipModal = () => {
    console.log('Tip button clicked');
    const currentTipSnap = tipSnaps[currentIndex];
    if (currentTipSnap) {
      console.log('Opening tip modal for TipSnap:', currentTipSnap.id);
      setCurrentTipSnap(currentTipSnap);
      setShowTipModal(true);
    } else {
      console.error('No current TipSnap found');
    }
  };

  const handleTipSent = (tip: any) => {
    // Update the tips count for the current TipSnap
    setTipSnaps(prev => prev.map((tipSnap, index) => 
      index === currentIndex 
        ? { ...tipSnap, tips_received: (tipSnap.tips_received || 0) + 1 }
        : tipSnap
    ));
    
    toast.success(`Tip sent! Creator will be notified.`);
  };

  const switchFeedType = async (newFeedType: 'personalized' | 'prioritized' | 'trending') => {
    if (newFeedType === feedType) return;
    
    setFeedType(newFeedType);
    setCurrentIndex(0);
    setPage(1);
    
    // Load new feed type
    try {
      setIsLoading(true);
      let result;
      
      switch (newFeedType) {
        case 'personalized':
          result = user 
            ? await TipSnapService.getPersonalizedFeed(user.id, 1, 10)
            : await TipSnapService.getPrioritizedFeed(1, 10);
          break;
        case 'trending':
          result = await TipSnapService.getTrendingTipSnaps(1, 10);
          break;
        case 'prioritized':
        default:
          result = await TipSnapService.getPrioritizedFeed(1, 10);
          break;
      }
      
      if (result.success) {
        setTipSnaps(result.tipSnaps);
        setHasMore(result.hasMore);
        toast.success(`Switched to ${newFeedType} feed`);
      } else {
        toast.error('Failed to load feed');
      }
    } catch (error) {
      console.error('Error switching feed:', error);
      toast.error('Failed to switch feed');
    } finally {
      setIsLoading(false);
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
        <Head>
          <title>TipSnaps - SocialConnect</title>
        </Head>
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
        <Head>
          <title>TipSnaps - SocialConnect</title>
        </Head>
        <div className={styles.emptyState}>
          <Smartphone size={64} />
          <h2>No TipSnaps Yet</h2>
          <p>Be the first to create engaging vertical videos!</p>
          <Button onClick={() => loadTipSnaps(1)} className={styles.retryButton}>
            Retry
          </Button>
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
        
        <div className={styles.feedControls}>
          <div className={styles.feedTypeSelector}>
            <button
              className={`${styles.feedTypeButton} ${feedType === 'personalized' ? styles.active : ''}`}
              onClick={() => switchFeedType('personalized')}
              disabled={!user}
              title={!user ? 'Login required for personalized feed' : 'Your personalized feed'}
            >
              For You
            </button>
            <button
              className={`${styles.feedTypeButton} ${feedType === 'prioritized' ? styles.active : ''}`}
              onClick={() => switchFeedType('prioritized')}
              title="Algorithm-based feed"
            >
              Trending
            </button>
            <button
              className={`${styles.feedTypeButton} ${feedType === 'trending' ? styles.active : ''}`}
              onClick={() => switchFeedType('trending')}
              title="Most popular in last 24 hours"
            >
              Hot
            </button>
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
      </div>


      {/* TikTok-style Layout */}
      <div className={styles.videoContainer}>
        {tipSnaps.map((tipSnap, index) => (
          <div
            key={tipSnap.id}
            className={`${styles.videoSlide} ${index === currentIndex ? styles.active : ''}`}
            style={{
              transform: `translateY(${(index - currentIndex) * 100}vh)`,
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
                  onClick={handleShowComments}
                >
                  <MessageCircle size={32} />
                  <span className={styles.actionCount}>{tipSnap.comments_count}</span>
                </button>
                
                <button
                  className={styles.actionButton}
                  onClick={handleShowTipModal}
                  disabled={!user || tipSnap.user_id === user.id}
                >
                  <DollarSign size={32} />
                  <span className={styles.actionCount}>{tipSnap.tips_received || 0}</span>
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
      {currentTipSnapId && (
        <TipSnapsComments
          isOpen={showComments}
          onClose={() => {
            setShowComments(false);
            setCurrentTipSnapId(null);
          }}
          tipSnapId={currentTipSnapId}
          commentsCount={tipSnaps[currentIndex]?.comments_count || 0}
          onCommentsCountChange={handleCommentsCountChange}
        />
      )}

      {/* Tip Modal */}
      {currentTipSnap && (
        <TipSnapsTipModal
          isOpen={showTipModal}
          onClose={() => {
            setShowTipModal(false);
            setCurrentTipSnap(null);
          }}
          tipSnap={currentTipSnap}
          onTipSent={handleTipSent}
        />
      )}
      </div>
    </>
  );
};

export default TipSnapsPage;
