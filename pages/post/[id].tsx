"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { ArrowLeft, Heart, MessageCircle, Share2, Lock, Coins, Crown, Star } from "lucide-react";
import { Button } from "../../components/Button";
import { Avatar, AvatarFallback, AvatarImage } from "../../components/Avatar";
import { Badge } from "../../components/Badge";
import { SocialMediaEmbed } from "../../components/SocialMediaEmbed";
import { getUserPlanBadge, UserPlan } from "../../helpers/UserPlanUtils";
import { useAuth } from "../../helpers/useAuth";
import { FeedDataService, ProfileDataService, SupabasePost } from "../../helpers/supabaseDataServices";
import { toast } from "sonner";
import styles from "./view.module.css";

interface PostViewPageProps {}

const PostViewPage = () => {
  const router = useRouter();
  const { id } = router.query;
  const auth = useAuth();
  const { user } = auth || {};
  const [post, setPost] = useState<SupabasePost | null>(null);
  const [creator, setCreator] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (id && typeof id === 'string') {
      loadPost(id);
    }
  }, [id]);

  const loadPost = async (postId: string) => {
    setIsLoading(true);
    setError(null);
    
    try {
      const { data: postData, error: postError } = await FeedDataService.getPostById(postId);
      
      if (postError) {
        console.error("Error loading post:", postError);
        setError("Failed to load post");
        return;
      }
      
      if (!postData) {
        setError("Post not found");
        return;
      }

      setPost(postData);
      
      // Load creator data
      const creatorData = await ProfileDataService.getProfileById(postData.user_id);
      
      if (!creatorData) {
        console.error("Error loading creator: No data returned");
        setError("Failed to load creator information");
        return;
      }
      
      setCreator(creatorData);
      
    } catch (error) {
      console.error("Error loading post:", error);
      setError("An unexpected error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  const handleBack = () => {
    router.back();
  };

  const renderMedia = () => {
    if (!post) return null;

    if (post.embed_url) {
      return (
        <div className={styles.embedContainer}>
          <SocialMediaEmbed 
            url={post.embed_url} 
            showPreview={true}
            className={styles.embedComponent}
          />
        </div>
      );
    }

    if (post.media_urls && post.media_urls.length > 0) {
      return (
        <div className={styles.mediaContainer}>
          {post.media_urls.map((url, index) => (
            <div key={index} className={styles.mediaItem}>
              {post.media_types?.[index] === 'video' ? (
                <video 
                  src={url} 
                  controls 
                  className={styles.media}
                  poster={post.media_urls?.[index + 1]} // Use next image as poster if available
                />
              ) : (
                <img 
                  src={url} 
                  alt={`Post media ${index + 1}`} 
                  className={styles.media}
                />
              )}
            </div>
          ))}
        </div>
      );
    }

    return null;
  };

  const getContentTypeInfo = () => {
    if (!post) return { type: 'free', label: 'Free', icon: null };
    
    if (post.is_premium) {
      if (post.pay_per_post_price) {
        return { 
          type: 'pay-per-post', 
          label: `$${post.pay_per_post_price.toFixed(2)}`, 
          icon: <Star size={16} />
        };
      } else {
        return { 
          type: 'subscription', 
          label: 'Subscription', 
          icon: <Crown size={16} />
        };
      }
    }
    
    return { type: 'free', label: 'Free', icon: null };
  };

  if (isLoading) {
    return (
      <div className={styles.container}>
        <div className={styles.loading}>
          <div className={styles.spinner}></div>
          <p>Loading post...</p>
        </div>
      </div>
    );
  }

  if (error || !post || !creator) {
    return (
      <div className={styles.container}>
        <div className={styles.error}>
          <h2>Post Not Found</h2>
          <p>{error || "The post you're looking for doesn't exist or has been removed."}</p>
          <Button onClick={handleBack}>Go Back</Button>
        </div>
      </div>
    );
  }

  const contentTypeInfo = getContentTypeInfo();
  const planBadge = getUserPlanBadge(creator.plan as UserPlan);

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleBack}
          className={styles.backButton}
        >
          <ArrowLeft size={16} />
          Back
        </Button>
      </div>

      <div className={styles.postContainer}>
        <div className={styles.postHeader}>
          <div className={styles.creatorInfo}>
            <Avatar className={styles.avatar}>
              <AvatarImage src={creator.avatar_url} alt={creator.display_name} />
              <AvatarFallback>
                {creator.display_name?.charAt(0) || creator.username?.charAt(0) || 'U'}
              </AvatarFallback>
            </Avatar>
            <div className={styles.creatorDetails}>
              <div className={styles.creatorName}>
                <span className={styles.displayName}>{creator.display_name || creator.username}</span>
                <span className={styles.username}>@{creator.username}</span>
                {planBadge && planBadge.label && (
                  <Badge variant={planBadge.variant} className={styles.planBadge}>
                    {planBadge.label}
                  </Badge>
                )}
              </div>
              <div className={styles.postMeta}>
                <span className={styles.timestamp}>
                  {new Date(post.created_at).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </span>
                {post.location && (
                  <span className={styles.location}>📍 {post.location}</span>
                )}
              </div>
            </div>
          </div>
          <div className={styles.contentType}>
            <Badge 
              variant={contentTypeInfo.type === 'free' ? 'secondary' : 'outline'}
              className={styles.contentTypeBadge}
            >
              {contentTypeInfo.icon}
              {contentTypeInfo.label}
            </Badge>
          </div>
        </div>

        <div className={styles.postContent}>
          <div className={styles.caption}>
            <p>{post.caption}</p>
          </div>
          
          {renderMedia()}
        </div>

        <div className={styles.postActions}>
          <div className={styles.socialActions}>
            <Button variant="ghost" size="icon-md" className={styles.actionButton}>
              <Heart size={20} />
              <span className={styles.actionLabel}>Like</span>
            </Button>
            <Button variant="ghost" size="icon-md" className={styles.actionButton}>
              <MessageCircle size={20} />
              <span className={styles.actionLabel}>Comment</span>
            </Button>
            <Button variant="ghost" size="icon-md" className={styles.actionButton}>
              <Share2 size={20} />
              <span className={styles.actionLabel}>Share</span>
            </Button>
          </div>
          <div className={styles.spacer}></div>
          <Button size="sm" className={styles.tipButton}>
            <Coins size={16} /> Tip Coins
          </Button>
        </div>

        {post.hashtags && post.hashtags.length > 0 && (
          <div className={styles.hashtags}>
            {post.hashtags.map((tag, index) => (
              <Badge key={index} variant="secondary" className={styles.hashtag}>
                #{tag}
              </Badge>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default PostViewPage;
