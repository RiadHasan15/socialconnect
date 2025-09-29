import React, { useState, useEffect } from 'react';
import { 
  Image, 
  Video, 
  Eye, 
  X, 
  Check, 
  AlertTriangle, 
  Clock, 
  User, 
  Shield,
  Ban,
  RefreshCw,
  Filter,
  Search,
  Download,
  ExternalLink
} from 'lucide-react';
import { Button } from './Button';
import { Badge } from './Badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './Card';
import { Alert, AlertDescription } from './Alert';
import { Avatar, AvatarImage, AvatarFallback } from './Avatar';
import { Input } from './Input';
import { Skeleton } from './Skeleton';
import supabase from '../utils/supabase/client';
import { toast } from 'sonner';
import styles from './MediaModeration.module.css';

interface MediaItem {
  id: string;
  post_id: string;
  user_id: string;
  media_url: string;
  media_type: string;
  created_at: string;
  moderation_status: 'pending' | 'approved' | 'rejected';
  moderation_notes?: string;
  moderated_by?: string;
  moderated_at?: string;
  post_caption?: string;
  user_profile: {
    username: string;
    display_name: string;
    avatar_url: string | null;
  };
}

interface MediaModerationStats {
  totalMedia: number;
  pendingReview: number;
  approved: number;
  rejected: number;
  flagged: number;
}

export const MediaModeration = () => {
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
  const [stats, setStats] = useState<MediaModerationStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');
  const [selectedMedia, setSelectedMedia] = useState<MediaItem | null>(null);
  const [moderationNotes, setModerationNotes] = useState('');

  useEffect(() => {
    // Test database connection first
    testDatabaseConnection();
    fetchMediaItems();
    fetchStats();
  }, [statusFilter]);

  const testDatabaseConnection = async () => {
    try {
      console.log('🔍 Testing media_moderation table access...');
      const { data, error } = await supabase
        .from('media_moderation')
        .select('id')
        .limit(1);
      
      if (error) {
        console.error('❌ Cannot access media_moderation table:', error);
      } else {
        console.log('✅ Successfully accessed media_moderation table');
      }
    } catch (error) {
      console.error('❌ Database connection test failed:', error);
    }
  };

  const fetchMediaItems = async () => {
    try {
      setLoading(true);
      
      // First, get the media moderation records
      let query = (supabase as any)
        .from('media_moderation')
        .select(`
          id,
          post_id,
          media_url,
          media_type,
          media_index,
          moderation_status,
          moderation_notes,
          moderated_by,
          moderated_at,
          created_at
        `)
        .order('created_at', { ascending: false })
        .limit(100);

      if (statusFilter !== 'all') {
        query = query.eq('moderation_status', statusFilter);
      }

      const { data: mediaData, error: mediaError } = await query;

      if (mediaError) throw mediaError;

      if (!mediaData || mediaData.length === 0) {
        setMediaItems([]);
        return;
      }

      // Get unique post IDs
      const postIds = [...new Set(mediaData.map(item => item.post_id))];
      
      // Fetch posts data
      const { data: postsData, error: postsError } = await (supabase as any)
        .from('posts')
        .select(`
          id,
          caption,
          user_id
        `)
        .in('id', postIds);

      if (postsError) throw postsError;

      // Get unique user IDs
      const userIds = [...new Set(postsData?.map(post => post.user_id) || [])];
      
      // Fetch user profiles
      const { data: profilesData, error: profilesError } = await (supabase as any)
        .from('profiles')
        .select(`
          id,
          username,
          display_name,
          avatar_url
        `)
        .in('id', userIds);

      if (profilesError) throw profilesError;

      // Create lookup maps with type assertions
      const postsMap = new Map((postsData as any)?.map((post: any) => [post.id, post]) || []);
      const profilesMap = new Map((profilesData as any)?.map((profile: any) => [profile.id, profile]) || []);

      // Transform the data to match our interface
      const transformedMedia: MediaItem[] = (mediaData as any).map((item: any) => {
        const post = postsMap.get(item.post_id) as any;
        const profile = post ? profilesMap.get(post.user_id) : null;
        
        return {
          id: item.id,
          post_id: item.post_id,
          user_id: post?.user_id || '',
          media_url: item.media_url,
          media_type: item.media_type,
          created_at: item.created_at,
          moderation_status: item.moderation_status,
          moderation_notes: item.moderation_notes,
          moderated_by: item.moderated_by,
          moderated_at: item.moderated_at,
          post_caption: post?.caption || '',
          user_profile: profile || {
            username: 'Unknown',
            display_name: 'Unknown User',
            avatar_url: null
          }
        };
      });

      setMediaItems(transformedMedia);
    } catch (error) {
      console.error('Error fetching media items:', error);
      console.error('Error details:', {
        message: error.message,
        code: error.code,
        details: error.details,
        hint: error.hint
      });
      toast.error(`Failed to load media items: ${error.message || 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const { data, error } = await (supabase as any)
        .from('media_moderation')
        .select('moderation_status');

      if (error) throw error;

      const stats = {
        totalMedia: (data as any)?.length || 0,
        pendingReview: (data as any)?.filter((item: any) => item.moderation_status === 'pending').length || 0,
        approved: (data as any)?.filter((item: any) => item.moderation_status === 'approved').length || 0,
        rejected: (data as any)?.filter((item: any) => item.moderation_status === 'rejected').length || 0,
        flagged: (data as any)?.filter((item: any) => item.moderation_status === 'flagged').length || 0
      };

      setStats(stats);
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const handleModerationAction = async (mediaId: string, action: 'approve' | 'reject') => {
    try {
      setActionLoading(mediaId);
      
      // Get current user for moderation tracking
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      // Update the media moderation record in the database
      const { error } = await (supabase as any)
        .from('media_moderation')
        .update({
          moderation_status: action === 'approve' ? 'approved' : 'rejected',
          moderation_notes: moderationNotes || null,
          moderated_by: user.id,
          moderated_at: new Date().toISOString()
        })
        .eq('id', mediaId);

      if (error) throw error;

      // If media is rejected, hide the post from public view
      if (action === 'reject') {
        // Get the post ID to hide the post
        const { data: mediaItem } = await (supabase as any)
          .from('media_moderation')
          .select('post_id')
          .eq('id', mediaId)
          .single();

        if (mediaItem) {
          // Hide the post by setting it as private or adding a moderation flag
          const { error: hideError } = await (supabase as any)
            .from('posts')
            .update({ 
              is_private: true,
              moderation_status: 'rejected',
              moderation_notes: moderationNotes || 'Media content rejected by admin'
            })
            .eq('id', mediaItem.post_id);

          if (hideError) {
            console.error('Error hiding post:', hideError);
          } else {
            console.log(`Post ${mediaItem.post_id} hidden due to rejected media`);
          }
        }
      } else if (action === 'approve') {
        // If media is approved, ensure the post is visible
        const { data: mediaItem } = await (supabase as any)
          .from('media_moderation')
          .select('post_id')
          .eq('id', mediaId)
          .single();

        if (mediaItem) {
          // Make sure the post is visible
          const { error: showError } = await (supabase as any)
            .from('posts')
            .update({ 
              is_private: false,
              moderation_status: 'approved'
            })
            .eq('id', mediaItem.post_id);

          if (showError) {
            console.error('Error showing post:', showError);
          }
        }
      }

      toast.success(`Media ${action === 'approve' ? 'approved' : 'rejected'} successfully`);
      setSelectedMedia(null);
      setModerationNotes('');
      
      // Refresh the data
      await fetchMediaItems();
      await fetchStats();
      
    } catch (error) {
      console.error(`Error ${action}ing media:`, error);
      toast.error(`Failed to ${action} media`);
    } finally {
      setActionLoading(null);
    }
  };

  const filteredMedia = mediaItems.filter(item => {
    const matchesSearch = searchTerm === '' || 
      item.user_profile.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.user_profile.display_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.post_caption && item.post_caption.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesStatus = statusFilter === 'all' || item.moderation_status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  if (loading) {
    return (
      <div className={styles.container}>
        <div className={styles.header}>
          <Skeleton className={styles.titleSkeleton} />
          <Skeleton className={styles.subtitleSkeleton} />
        </div>
        <div className={styles.statsGrid}>
          {[1, 2, 3, 4].map(i => (
            <Skeleton key={i} className={styles.statSkeleton} />
          ))}
        </div>
        <div className={styles.mediaGrid}>
          {[1, 2, 3, 4, 5, 6].map(i => (
            <Skeleton key={i} className={styles.mediaSkeleton} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.headerInfo}>
          <Shield size={24} className={styles.headerIcon} />
          <div>
            <h2 className={styles.headerTitle}>Media Moderation</h2>
            <p className={styles.headerDescription}>
              Review all uploaded images and videos for content safety
            </p>
          </div>
        </div>
        
        <div className={styles.headerActions}>
          <Button
            variant="outline"
            onClick={fetchMediaItems}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className={styles.statsGrid}>
          <Card className={styles.statCard}>
            <CardContent className={styles.statContent}>
              <div className={styles.statIcon}>
                <Image size={20} />
              </div>
              <div className={styles.statInfo}>
                <div className={styles.statValue}>{stats.totalMedia}</div>
                <div className={styles.statLabel}>Total Media</div>
              </div>
            </CardContent>
          </Card>

          <Card className={styles.statCard}>
            <CardContent className={styles.statContent}>
              <div className={styles.statIcon}>
                <Clock size={20} />
              </div>
              <div className={styles.statInfo}>
                <div className={styles.statValue}>{stats.pendingReview}</div>
                <div className={styles.statLabel}>Pending Review</div>
              </div>
            </CardContent>
          </Card>

          <Card className={styles.statCard}>
            <CardContent className={styles.statContent}>
              <div className={styles.statIcon}>
                <Check size={20} />
              </div>
              <div className={styles.statInfo}>
                <div className={styles.statValue}>{stats.approved}</div>
                <div className={styles.statLabel}>Approved</div>
              </div>
            </CardContent>
          </Card>

          <Card className={styles.statCard}>
            <CardContent className={styles.statContent}>
              <div className={styles.statIcon}>
                <X size={20} />
              </div>
              <div className={styles.statInfo}>
                <div className={styles.statValue}>{stats.rejected}</div>
                <div className={styles.statLabel}>Rejected</div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filters */}
      <div className={styles.filtersSection}>
        <div className={styles.searchContainer}>
          <Search size={16} className={styles.searchIcon} />
          <Input
            placeholder="Search by username or caption..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={styles.searchInput}
          />
        </div>
        
        <div className={styles.filterButtons}>
          <Button
            variant={statusFilter === 'all' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setStatusFilter('all')}
          >
            All ({mediaItems.length})
          </Button>
          <Button
            variant={statusFilter === 'pending' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setStatusFilter('pending')}
          >
            Pending ({mediaItems.filter(item => item.moderation_status === 'pending').length})
          </Button>
          <Button
            variant={statusFilter === 'approved' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setStatusFilter('approved')}
          >
            Approved ({mediaItems.filter(item => item.moderation_status === 'approved').length})
          </Button>
          <Button
            variant={statusFilter === 'rejected' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setStatusFilter('rejected')}
          >
            Rejected ({mediaItems.filter(item => item.moderation_status === 'rejected').length})
          </Button>
        </div>
      </div>

      {/* Media Grid */}
      <div className={styles.mediaGrid}>
        {filteredMedia.map((item) => (
          <Card key={item.id} className={styles.mediaCard}>
            <CardContent className={styles.mediaContent}>
              <div className={styles.mediaPreview}>
                {item.media_type.startsWith('video') ? (
                  <video
                    src={item.media_url}
                    className={styles.mediaElement}
                    controls
                    preload="metadata"
                  />
                ) : (
                  <img
                    src={item.media_url}
                    alt="Media content"
                    className={styles.mediaElement}
                    onClick={() => setSelectedMedia(item)}
                  />
                )}
                
                <div className={styles.mediaOverlay}>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => setSelectedMedia(item)}
                    className={styles.viewButton}
                  >
                    <Eye size={14} />
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => window.open(item.media_url, '_blank')}
                    className={styles.externalButton}
                  >
                    <ExternalLink size={14} />
                  </Button>
                </div>
              </div>

              <div className={styles.mediaInfo}>
                <div className={styles.userInfo}>
                  <Avatar className={styles.userAvatar}>
                    <AvatarImage src={item.user_profile.avatar_url || undefined} />
                    <AvatarFallback>
                      {item.user_profile.display_name?.charAt(0) || item.user_profile.username?.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                  <div className={styles.userDetails}>
                    <span className={styles.displayName}>{item.user_profile.display_name}</span>
                    <span className={styles.username}>@{item.user_profile.username}</span>
                  </div>
                </div>

                {item.post_caption && (
                  <div className={styles.caption}>
                    {item.post_caption.length > 100 
                      ? `${item.post_caption.substring(0, 100)}...` 
                      : item.post_caption
                    }
                  </div>
                )}

                <div className={styles.mediaMeta}>
                  <Badge 
                    variant={item.moderation_status === 'approved' ? 'default' : 
                            item.moderation_status === 'rejected' ? 'destructive' : 'secondary'}
                    className={styles.statusBadge}
                  >
                    {item.moderation_status}
                  </Badge>
                  <span className={styles.date}>
                    {new Date(item.created_at).toLocaleDateString()}
                  </span>
                </div>

                {item.moderation_status === 'pending' && (
                  <div className={styles.actionButtons}>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleModerationAction(item.id, 'reject')}
                      disabled={actionLoading === item.id}
                      className={styles.rejectButton}
                    >
                      <X size={14} />
                      {actionLoading === item.id ? 'Processing...' : 'Reject'}
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => handleModerationAction(item.id, 'approve')}
                      disabled={actionLoading === item.id}
                      className={styles.approveButton}
                    >
                      <Check size={14} />
                      {actionLoading === item.id ? 'Processing...' : 'Approve'}
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredMedia.length === 0 && (
        <div className={styles.emptyState}>
          <Shield size={48} className={styles.emptyIcon} />
          <h3>No Media Found</h3>
          <p>No media items match your current filters.</p>
        </div>
      )}

      {/* Media Modal */}
      {selectedMedia && (
        <div className={styles.modalOverlay} onClick={() => setSelectedMedia(null)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3>Media Review</h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedMedia(null)}
              >
                <X size={16} />
              </Button>
            </div>
            
            <div className={styles.modalBody}>
              <div className={styles.modalMedia}>
                {selectedMedia.media_type.startsWith('video') ? (
                  <video
                    src={selectedMedia.media_url}
                    className={styles.modalMediaElement}
                    controls
                    autoPlay
                  />
                ) : (
                  <img
                    src={selectedMedia.media_url}
                    alt="Media content"
                    className={styles.modalMediaElement}
                  />
                )}
              </div>
              
              <div className={styles.modalInfo}>
                <div className={styles.modalUserInfo}>
                  <Avatar className={styles.modalAvatar}>
                    <AvatarImage src={selectedMedia.user_profile.avatar_url || undefined} />
                    <AvatarFallback>
                      {selectedMedia.user_profile.display_name?.charAt(0) || selectedMedia.user_profile.username?.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <div className={styles.modalDisplayName}>{selectedMedia.user_profile.display_name}</div>
                    <div className={styles.modalUsername}>@{selectedMedia.user_profile.username}</div>
                  </div>
                </div>
                
                {selectedMedia.post_caption && (
                  <div className={styles.modalCaption}>
                    <strong>Caption:</strong> {selectedMedia.post_caption}
                  </div>
                )}
                
                <div className={styles.modalMeta}>
                  <div><strong>Uploaded:</strong> {new Date(selectedMedia.created_at).toLocaleString()}</div>
                  <div><strong>Type:</strong> {selectedMedia.media_type}</div>
                  <div><strong>Status:</strong> 
                    <Badge 
                      variant={selectedMedia.moderation_status === 'approved' ? 'default' : 
                              selectedMedia.moderation_status === 'rejected' ? 'destructive' : 'secondary'}
                      className={styles.modalStatusBadge}
                    >
                      {selectedMedia.moderation_status}
                    </Badge>
                  </div>
                </div>
                
                {selectedMedia.moderation_status === 'pending' && (
                  <div className={styles.modalActions}>
                    <div className={styles.modalNotes}>
                      <label>Moderation Notes (Optional):</label>
                      <textarea
                        value={moderationNotes}
                        onChange={(e) => setModerationNotes(e.target.value)}
                        placeholder="Enter notes about this decision..."
                        className={styles.notesTextarea}
                        rows={3}
                      />
                    </div>
                    
                    <div className={styles.modalActionButtons}>
                      <Button
                        variant="outline"
                        onClick={() => handleModerationAction(selectedMedia.id, 'reject')}
                        disabled={actionLoading === selectedMedia.id}
                        className={styles.modalRejectButton}
                      >
                        <X size={16} />
                        Reject Content
                      </Button>
                      <Button
                        onClick={() => handleModerationAction(selectedMedia.id, 'approve')}
                        disabled={actionLoading === selectedMedia.id}
                        className={styles.modalApproveButton}
                      >
                        <Check size={16} />
                        Approve Content
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
