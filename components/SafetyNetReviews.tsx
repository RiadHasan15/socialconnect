"use client";

import { useState, useEffect } from "react";
import { CheckCircle, XCircle, Eye, AlertTriangle, Clock, User, Image, Video } from "lucide-react";
import { Button } from "./Button";
import { toast } from "sonner";
import styles from "./SafetyNetReviews.module.css";

interface SafetyNetPost {
  id: string;
  caption: string;
  media_urls: string[];
  media_types: string[];
  created_at: string;
  safety_net_reason: string | null;
  auto_approved: boolean;
  moderation_status: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  review_type: string;
}

interface SafetyNetStats {
  total_flagged: number;
  auto_approved: number;
  pending_review: number;
  new_users: number;
  rapid_posting: number;
}

export default function SafetyNetReviews() {
  const [posts, setPosts] = useState<SafetyNetPost[]>([]);
  const [stats, setStats] = useState<SafetyNetStats>({
    total_flagged: 0,
    auto_approved: 0,
    pending_review: 0,
    new_users: 0,
    rapid_posting: 0
  });
  const [loading, setLoading] = useState(true);
  const [selectedPost, setSelectedPost] = useState<SafetyNetPost | null>(null);
  const [moderationNotes, setModerationNotes] = useState("");
  const [selectedMedia, setSelectedMedia] = useState<{url: string, type: string} | null>(null);

  useEffect(() => {
    fetchSafetyNetData();
  }, []);

  const fetchSafetyNetData = async () => {
    try {
      setLoading(true);
      
      // Import Supabase client
  const supabase = (await import('../utils/supabase/client')).default;
      
      // Fetch safety net reviews
      const { data: postsData, error: postsError } = await (supabase as any)
        .from('safety_net_reviews')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);

      if (postsError) throw postsError;

      setPosts((postsData as any) || []);

      // Calculate stats
      const flaggedPosts = (postsData as any)?.filter((post: any) => !post.auto_approved) || [];
      const newUserPosts = flaggedPosts.filter((post: any) => 
        post.safety_net_reason?.includes('New user')
      ).length;
      const rapidPostingPosts = flaggedPosts.filter((post: any) => 
        post.safety_net_reason?.includes('Rapid posting')
      ).length;

      setStats({
        total_flagged: flaggedPosts.length,
        auto_approved: (postsData as any)?.filter((post: any) => post.auto_approved).length || 0,
        pending_review: flaggedPosts.length,
        new_users: newUserPosts,
        rapid_posting: rapidPostingPosts
      });

    } catch (error) {
      console.error('Error fetching safety net data:', error);
      toast.error('Failed to load safety net reviews');
    } finally {
      setLoading(false);
    }
  };

  const handleModerationAction = async (postId: string, action: 'approve' | 'reject') => {
    try {
  const supabase = (await import('../utils/supabase/client')).default;
      
      // Update post moderation status
      const { error: postError } = await (supabase as any)
        .from('posts')
        .update({
          moderation_status: action === 'approve' ? 'approved' : 'rejected',
          moderation_notes: moderationNotes || `Safety net review: ${action}d`,
          is_private: action === 'reject'
        })
        .eq('id', postId);

      if (postError) throw postError;

      // Update media moderation records
      const { error: mediaError } = await (supabase as any)
        .from('media_moderation')
        .update({
          moderation_status: action === 'approve' ? 'approved' : 'rejected',
          moderation_notes: moderationNotes || `Safety net review: ${action}d`,
          moderated_at: new Date().toISOString()
        })
        .eq('post_id', postId);

      if (mediaError) throw mediaError;

      toast.success(`Post ${action === 'approve' ? 'approved' : 'rejected'} successfully`);
      setSelectedPost(null);
      setModerationNotes('');
      fetchSafetyNetData();

    } catch (error) {
      console.error('Error moderating post:', error);
      toast.error(`Failed to ${action} post`);
    }
  };

  const getSafetyNetIcon = (reason: string | null) => {
    if (!reason) return <CheckCircle size={16} className={styles.autoApproved} />;
    
    if (reason.includes('New user')) return <User size={16} className={styles.newUser} />;
    if (reason.includes('Rapid posting')) return <Clock size={16} className={styles.rapidPosting} />;
    if (reason.includes('spam')) return <AlertTriangle size={16} className={styles.spam} />;
    
    return <AlertTriangle size={16} className={styles.flagged} />;
  };

  const getSafetyNetColor = (reason: string | null) => {
    if (!reason) return styles.autoApproved;
    if (reason.includes('New user')) return styles.newUser;
    if (reason.includes('Rapid posting')) return styles.rapidPosting;
    if (reason.includes('spam')) return styles.spam;
    return styles.flagged;
  };

  if (loading) {
    return (
      <div className={styles.container}>
        <div className={styles.loading}>Loading safety net reviews...</div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h2 className={styles.title}>
          <AlertTriangle size={24} />
          Safety Net Reviews
        </h2>
        <p className={styles.subtitle}>
          Automated content filtering with manual review for flagged posts
        </p>
      </div>

      {/* Stats */}
      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.statNumber}>{stats.auto_approved}</div>
          <div className={styles.statLabel}>Auto-Approved</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statNumber}>{stats.pending_review}</div>
          <div className={styles.statLabel}>Pending Review</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statNumber}>{stats.new_users}</div>
          <div className={styles.statLabel}>New Users</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statNumber}>{stats.rapid_posting}</div>
          <div className={styles.statLabel}>Rapid Posting</div>
        </div>
      </div>

      {/* Posts List */}
      <div className={styles.postsList}>
        {posts.length === 0 ? (
          <div className={styles.emptyState}>
            <CheckCircle size={48} />
            <h3>No posts need review</h3>
            <p>All content has been automatically approved by the safety net</p>
          </div>
        ) : (
          posts.map((post) => (
            <div key={post.id} className={styles.postCard}>
              <div className={styles.postHeader}>
                <div className={styles.userInfo}>
                  <img 
                    src={post.avatar_url || '/default-avatar.png'} 
                    alt={post.display_name}
                    className={styles.avatar}
                  />
                  <div>
                    <div className={styles.displayName}>{post.display_name}</div>
                    <div className={styles.username}>@{post.username}</div>
                  </div>
                </div>
                <div className={styles.postMeta}>
                  <div className={`${styles.safetyStatus} ${getSafetyNetColor(post.safety_net_reason)}`}>
                    {getSafetyNetIcon(post.safety_net_reason)}
                    <span>{post.review_type}</span>
                  </div>
                  <div className={styles.timestamp}>
                    {new Date(post.created_at).toLocaleDateString()}
                  </div>
                </div>
              </div>

              {post.caption && (
                <div className={styles.caption}>{post.caption}</div>
              )}

              {post.media_urls && post.media_urls.length > 0 && (
                <div className={styles.mediaPreview}>
                  {post.media_urls.slice(0, 4).map((url, index) => (
                    <div 
                      key={index} 
                      className={styles.mediaThumbnail}
                      onClick={() => setSelectedMedia({
                        url,
                        type: post.media_types?.[index] || 'image'
                      })}
                    >
                      {post.media_types?.[index] === 'video' ? (
                        <div className={styles.videoThumbnail}>
                          <video 
                            src={url} 
                            className={styles.thumbnailMedia}
                            muted
                            preload="metadata"
                          />
                          <div className={styles.videoOverlay}>
                            <Video size={20} />
                          </div>
                        </div>
                      ) : (
                        <img 
                          src={url} 
                          alt={`Post media ${index + 1}`}
                          className={styles.thumbnailMedia}
                          loading="lazy"
                        />
                      )}
                    </div>
                  ))}
                  {post.media_urls.length > 4 && (
                    <div className={styles.moreMedia}>
                      +{post.media_urls.length - 4} more
                    </div>
                  )}
                </div>
              )}

              {post.safety_net_reason && (
                <div className={styles.safetyReason}>
                  <AlertTriangle size={16} />
                  <span>{post.safety_net_reason}</span>
                </div>
              )}

              <div className={styles.actions}>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedPost(post)}
                >
                  <Eye size={16} />
                  Review
                </Button>
                {!post.auto_approved && (
                  <>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleModerationAction(post.id, 'reject')}
                    >
                      <XCircle size={16} />
                      Reject
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleModerationAction(post.id, 'approve')}
                    >
                      <CheckCircle size={16} />
                      Approve
                    </Button>
                  </>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Review Modal */}
      {selectedPost && (
        <div className={styles.modal}>
          <div className={styles.modalContent}>
            <div className={styles.modalHeader}>
              <h3>Review Post</h3>
              <button 
                className={styles.closeButton}
                onClick={() => setSelectedPost(null)}
              >
                ×
              </button>
            </div>
            
            <div className={styles.modalBody}>
              <div className={styles.reviewPost}>
                <div className={styles.userInfo}>
                  <img 
                    src={selectedPost.avatar_url || '/default-avatar.png'} 
                    alt={selectedPost.display_name}
                    className={styles.avatar}
                  />
                  <div>
                    <div className={styles.displayName}>{selectedPost.display_name}</div>
                    <div className={styles.username}>@{selectedPost.username}</div>
                  </div>
                </div>
                
                {selectedPost.caption && (
                  <div className={styles.caption}>{selectedPost.caption}</div>
                )}
                
                {selectedPost.media_urls && selectedPost.media_urls.length > 0 && (
                  <div className={styles.modalMedia}>
                    {selectedPost.media_urls.map((url, index) => (
                      <div key={index} className={styles.modalMediaItem}>
                        {selectedPost.media_types?.[index] === 'video' ? (
                          <video 
                            src={url} 
                            controls
                            className={styles.modalMediaContent}
                            preload="metadata"
                          />
                        ) : (
                          <img 
                            src={url} 
                            alt={`Post media ${index + 1}`}
                            className={styles.modalMediaContent}
                          />
                        )}
                      </div>
                    ))}
                  </div>
                )}
                
                {selectedPost.safety_net_reason && (
                  <div className={styles.safetyReason}>
                    <AlertTriangle size={16} />
                    <span>{selectedPost.safety_net_reason}</span>
                  </div>
                )}
              </div>
              
              <div className={styles.moderationNotes}>
                <label>Moderation Notes (Optional)</label>
                <textarea
                  value={moderationNotes}
                  onChange={(e) => setModerationNotes(e.target.value)}
                  placeholder="Add notes about your decision..."
                  rows={3}
                />
              </div>
            </div>
            
            <div className={styles.modalActions}>
              <Button
                variant="outline"
                onClick={() => setSelectedPost(null)}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={() => handleModerationAction(selectedPost.id, 'reject')}
              >
                <XCircle size={16} />
                Reject
              </Button>
              <Button
                variant="primary"
                onClick={() => handleModerationAction(selectedPost.id, 'approve')}
              >
                <CheckCircle size={16} />
                Approve
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Media Viewer Modal */}
      {selectedMedia && (
        <div className={styles.mediaModal}>
          <div className={styles.mediaModalContent}>
            <div className={styles.mediaModalHeader}>
              <h3>Media Preview</h3>
              <button 
                className={styles.closeButton}
                onClick={() => setSelectedMedia(null)}
              >
                ×
              </button>
            </div>
            <div className={styles.mediaModalBody}>
              {selectedMedia.type === 'video' ? (
                <video 
                  src={selectedMedia.url} 
                  controls
                  autoPlay
                  className={styles.fullMedia}
                />
              ) : (
                <img 
                  src={selectedMedia.url} 
                  alt="Full size media"
                  className={styles.fullMedia}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
