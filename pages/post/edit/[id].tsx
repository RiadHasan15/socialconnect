"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { z } from "zod";
import { Button } from "../../../components/Button";
import { Input } from "../../../components/Input";
import { Textarea } from "../../../components/Textarea";
import { Badge } from "../../../components/Badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../../../components/Tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../../../components/Dialog";
import { SocialMediaEmbed } from "../../../components/SocialMediaEmbed";
import { useAuth } from "../../../helpers/useAuth";
import { FeedDataService, SupabasePost } from "../../../helpers/supabaseDataServices";
import { getFeatureAvailability } from "../../../helpers/UserPlanUtils";
import { toast } from "sonner";
import { ArrowLeft, Upload, Link as LinkIcon, MapPin, Hash, Calendar, DollarSign, Save, X, UploadCloud, Image as ImageIcon, Video, Lock, Globe, Users, Eye, EyeOff } from "lucide-react";
import styles from "./edit.module.css";

// Form validation schema
const postSchema = z.object({
  caption: z.string().min(1, "Caption is required").max(2000, "Caption is too long"),
  embedUrl: z.string().url("Please enter a valid URL").optional().or(z.literal("")),
  pricingType: z.enum(["free", "subscription", "payPerPost"]),
  payPerPostPrice: z.number().min(1, "Price must be at least $1").max(1000, "Price cannot exceed $1000").optional(),
  hashtags: z.array(z.string()).optional(),
  location: z.string().optional(),
  scheduledFor: z.date().optional(),
});

type PostFormData = z.infer<typeof postSchema>;

interface MediaFile {
  file: File;
  preview: string;
  type: 'image' | 'video';
}

const EditPostPage = () => {
  const router = useRouter();
  const { id } = router.query;
  const auth = useAuth();
  const { user, userProfile } = auth || {};
  const canCreatePremium = userProfile ? getFeatureAvailability(userProfile.plan, "create_premium") : false;
  
  const [uploadTab, setUploadTab] = useState<"upload" | "embed">("upload");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [mediaFiles, setMediaFiles] = useState<MediaFile[]>([]);
  const [isEmbedValid, setIsEmbedValid] = useState(false);
  const [embedPlatform, setEmbedPlatform] = useState<string>("");
  const [originalPost, setOriginalPost] = useState<SupabasePost | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Form state
  const [formData, setFormData] = useState({
    caption: "",
    embedUrl: "",
    pricingType: "free" as "free" | "subscription" | "payPerPost",
    payPerPostPrice: undefined as number | undefined,
    hashtags: [] as string[],
    location: "",
    scheduledFor: undefined as Date | undefined,
  });

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Form validation
  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    
    if (!formData.caption.trim()) {
      errors.caption = "Caption is required";
    } else if (formData.caption.length > 2000) {
      errors.caption = "Caption is too long (max 2000 characters)";
    }
    
    if (formData.embedUrl && !isEmbedValid) {
      errors.embedUrl = "Please enter a valid embed URL";
    }
    
    if (formData.pricingType === "payPerPost") {
      if (!formData.payPerPostPrice || formData.payPerPostPrice < 1) {
        errors.payPerPostPrice = "Price must be at least $1";
      } else if (formData.payPerPostPrice > 1000) {
        errors.payPerPostPrice = "Price cannot exceed $1000";
      }
    }
    
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Load the original post data
  useEffect(() => {
    console.log("Router query:", router.query);
    console.log("ID from query:", id);
    if (id && typeof id === 'string') {
      loadPostData(id);
    }
  }, [id, router.query]);

  const loadPostData = async (postId: string) => {
    console.log("Loading post data for ID:", postId);
    setIsLoading(true);
    try {
      // Fetch the post data
      const { data: post, error } = await FeedDataService.getPostById(postId);
      
      console.log("Post fetch result:", { post, error });
      
      if (error) {
        console.error("Database error:", error);
        console.error("Error details:", {
          code: error.code,
          message: error.message,
          details: error.details,
          hint: error.hint
        });
        toast.error(`Database error: ${error.message}`);
        router.push("/feed");
        return;
      }
      
      if (!post) {
        console.error("No post data returned");
        toast.error("Post not found");
        router.push("/feed");
        return;
      }

      // Check if user owns this post
      console.log("User ID:", user?.id);
      console.log("Post user ID:", post.user_id);
      console.log("User match:", post.user_id === user?.id);
      
      if (post.user_id !== user?.id) {
        console.error("User does not own this post");
        toast.error("You can only edit your own posts");
        router.push("/feed");
        return;
      }

      setOriginalPost(post);
      
      // Populate form with existing data
      console.log("Populating form with post data:", {
        caption: post.caption,
        embed_url: post.embed_url,
        is_premium: post.is_premium,
        pay_per_post_price: post.pay_per_post_price,
        hashtags: post.hashtags,
        location: post.location,
        scheduled_at: post.scheduled_at
      });
      
      setFormData({
        caption: post.caption || "",
        embedUrl: post.embed_url || "",
        pricingType: post.is_premium ? (post.pay_per_post_price ? "payPerPost" : "subscription") : "free",
        payPerPostPrice: post.pay_per_post_price || undefined,
        hashtags: post.hashtags || [],
        location: post.location || "",
        scheduledFor: post.scheduled_at ? new Date(post.scheduled_at) : undefined,
      });

      // Component state is now managed by the form
      
      // Set embed validation
      if (post.embed_url) {
        setIsEmbedValid(true);
        setEmbedPlatform(detectEmbedPlatform(post.embed_url));
      }

    } catch (error) {
      console.error("Error loading post:", error);
      toast.error("Failed to load post");
      router.push("/feed");
    } finally {
      setIsLoading(false);
    }
  };

  const detectEmbedPlatform = (url: string): string => {
    if (url.includes('tiktok.com')) return 'tiktok';
    if (url.includes('instagram.com')) return 'instagram';
    if (url.includes('youtube.com') || url.includes('youtu.be')) return 'youtube';
    if (url.includes('twitch.tv')) return 'twitch';
    if (url.includes('facebook.com')) return 'facebook';
    return 'unknown';
  };

  const validateEmbedUrl = async (url: string) => {
    if (!url.trim()) {
      setIsEmbedValid(false);
      setEmbedPlatform('');
      return;
    }

    try {
      new URL(url);
      const platform = detectEmbedPlatform(url);
      setEmbedPlatform(platform);
      setIsEmbedValid(true);
    } catch {
      setIsEmbedValid(false);
      setEmbedPlatform('');
    }
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!originalPost) return;

    console.log("Form submission started with data:", formData);
    setIsSubmitting(true);

    try {
      // Validate form
      if (!validateForm()) {
        toast.error("Please fix the form errors");
        return;
      }

      // Validate embed URL if provided
      if (formData.embedUrl && !isEmbedValid) {
        toast.error("Please enter a valid embed URL");
        return;
      }

      // Prepare update data
      const updateData = {
        caption: formData.caption,
        embed_url: formData.embedUrl || null,
        is_premium: formData.pricingType === "subscription" || formData.pricingType === "payPerPost",
        pay_per_post_price: formData.pricingType === "payPerPost" ? formData.payPerPostPrice : null,
        hashtags: formData.hashtags && formData.hashtags.length > 0 ? formData.hashtags : null,
        location: formData.location || null,
        scheduled_at: formData.scheduledFor ? formData.scheduledFor.toISOString() : null,
      };

      console.log("About to update post with:", updateData);
      
      // Update the post
      const result = await FeedDataService.updatePost(originalPost.id, updateData);
      console.log("Post update result:", result);
      
      if (result.success) {
        // Show success message
        toast.success("Post updated successfully! 🎉", {
          description: "Your changes have been saved.",
          duration: 4000,
        });
        
        // Navigate back to the user's profile
        if (userProfile?.username) {
          router.push(`/profile/${userProfile.username}`);
        } else {
          router.push("/feed");
        }
      } else {
        console.error("Failed to update post:", result.message);
        toast.error("Failed to update post", {
          description: result.message,
          duration: 5000,
        });
      }
    } catch (error) {
      console.error("Error updating post:", error);
      toast.error("Failed to update post", {
        description: "An unexpected error occurred. Please try again.",
        duration: 5000,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    if (userProfile?.username) {
      router.push(`/profile/${userProfile.username}`);
    } else {
      router.push("/feed");
    }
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

  if (!originalPost) {
    return (
      <div className={styles.container}>
        <div className={styles.error}>
          <h2>Post not found</h2>
          <p>The post you're trying to edit doesn't exist or you don't have permission to edit it.</p>
          <Button onClick={handleCancel}>Go Back</Button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleCancel}
          className={styles.backButton}
        >
          <ArrowLeft size={16} />
          Back
        </Button>
      </div>
      
      <h1 className={styles.title}>Edit Your Post</h1>
      <p className={styles.subtitle}>
        Update your content, adjust pricing, and refine your post to better connect with your audience
      </p>

      <form onSubmit={onSubmit} className={styles.form}>
        <div className={`${styles.formSection} ${styles.mediaSection}`}>
          <h2 className={styles.sectionTitle}>
            <ImageIcon size={24} />
            Edit Your Content
          </h2>
          <p className={styles.sectionDescription}>
            Update your caption, media, or embed content to make your post more engaging
          </p>
          
          <div className={styles.formItem}>
            <label className={styles.label}>Caption *</label>
            <Textarea
              value={formData.caption}
              onChange={(e) => setFormData(prev => ({ ...prev, caption: e.target.value }))}
              placeholder="What's on your mind?"
              className={styles.captionInput}
              rows={4}
            />
            {formErrors.caption && <div className={styles.error}>{formErrors.caption}</div>}
            <div className={styles.characterCount}>
              {formData.caption.length}/2000
            </div>
          </div>

          <div className={styles.tabsContainer}>
            <div className={styles.tabs}>
              <button type="button" onClick={() => setUploadTab("upload")} className={`${styles.tab} ${uploadTab === 'upload' ? styles.active : ''}`}>
                <UploadCloud size={16} />
                <div className={styles.tabContent}>
                  <span className={styles.tabTitle}>Upload Media</span>
                  <span className={styles.tabDescription}>Images & Videos</span>
                </div>
              </button>
              <button type="button" onClick={() => setUploadTab("embed")} className={`${styles.tab} ${uploadTab === 'embed' ? styles.active : ''}`}>
                <LinkIcon size={16} />
                <div className={styles.tabContent}>
                  <span className={styles.tabTitle}>Embed Content</span>
                  <span className={styles.tabDescription}>Social Media Links</span>
                </div>
              </button>
            </div>
            
            {uploadTab === "embed" && (
              <div className={styles.tabPanel}>
                <div className={styles.embedSection}>
                  <Input
                    value={formData.embedUrl}
                    placeholder="Paste a link from TikTok, Instagram, YouTube, Twitch, or Facebook"
                    className={styles.embedInput}
                    onChange={(e) => {
                      const newUrl = e.target.value;
                      setFormData(prev => ({ ...prev, embedUrl: newUrl }));
                      validateEmbedUrl(newUrl);
                    }}
                  />
                  {formErrors.embedUrl && <div className={styles.error}>{formErrors.embedUrl}</div>}
                  {formData.embedUrl && (
                    <div className={styles.embedPreview}>
                      <SocialMediaEmbed 
                        url={formData.embedUrl} 
                        showPreview={true}
                        className={styles.embedComponent}
                      />
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {canCreatePremium && (
          <div className={`${styles.formSection} ${styles.pricingSection}`}>
            <h2 className={styles.sectionTitle}>
              <DollarSign size={24} />
              Pricing & Access
            </h2>
            <p className={styles.sectionDescription}>
              Choose how your content will be accessible to your audience
            </p>
            
            <div className={styles.pricingGrid}>
              <label className={`${styles.pricingCard} ${formData.pricingType === "free" ? styles.selected : ''}`}>
                <input
                  type="radio"
                  value="free"
                  checked={formData.pricingType === "free"}
                  onChange={(e) => setFormData(prev => ({ ...prev, pricingType: e.target.value as "free" }))}
                  className={styles.pricingInput}
                />
                <div className={styles.pricingIcon}>
                  <Globe size={24} />
                </div>
                <div className={styles.pricingContent}>
                  <h3 className={styles.pricingTitle}>Free</h3>
                  <p className={styles.pricingDescription}>Available to everyone</p>
                </div>
              </label>
              
              <label className={`${styles.pricingCard} ${formData.pricingType === "subscription" ? styles.selected : ''}`}>
                <input
                  type="radio"
                  value="subscription"
                  checked={formData.pricingType === "subscription"}
                  onChange={(e) => setFormData(prev => ({ ...prev, pricingType: e.target.value as "subscription" }))}
                  className={styles.pricingInput}
                />
                <div className={styles.pricingIcon}>
                  <Users size={24} />
                </div>
                <div className={styles.pricingContent}>
                  <h3 className={styles.pricingTitle}>Subscription Only</h3>
                  <p className={styles.pricingDescription}>For subscribers only</p>
                </div>
              </label>
              
              <label className={`${styles.pricingCard} ${formData.pricingType === "payPerPost" ? styles.selected : ''}`}>
                <input
                  type="radio"
                  value="payPerPost"
                  checked={formData.pricingType === "payPerPost"}
                  onChange={(e) => setFormData(prev => ({ ...prev, pricingType: e.target.value as "payPerPost" }))}
                  className={styles.pricingInput}
                />
                <div className={styles.pricingIcon}>
                  <DollarSign size={24} />
                </div>
                <div className={styles.pricingContent}>
                  <h3 className={styles.pricingTitle}>Pay Per Post</h3>
                  <p className={styles.pricingDescription}>One-time purchase</p>
                </div>
              </label>
            </div>
            
            {formData.pricingType === "payPerPost" && (
              <div className={styles.priceInputSection}>
                <label className={styles.priceLabel}>Price (USD)</label>
                <div className={styles.priceInput}>
                  <DollarSign size={16} />
                  <Input
                    value={formData.payPerPostPrice || ""}
                    onChange={(e) => setFormData(prev => ({ ...prev, payPerPostPrice: parseFloat(e.target.value) || undefined }))}
                    type="number"
                    placeholder="0.00"
                    min="1"
                    max="1000"
                    step="0.01"
                  />
                </div>
                {formErrors.payPerPostPrice && <div className={styles.error}>{formErrors.payPerPostPrice}</div>}
              </div>
            )}
          </div>
        )}

        <div className={`${styles.formSection} ${styles.metadataSection}`}>
          <h2 className={styles.sectionTitle}>
            <Hash size={24} />
            Additional Details
          </h2>
          <p className={styles.sectionDescription}>
            Add hashtags and location to help your post reach the right audience
          </p>
          
          <div className={styles.metadataGrid}>
            <div className={styles.formItem}>
              <label className={styles.label}>Hashtags</label>
              <div className={styles.hashtagInput}>
                <Hash size={16} />
                <Input
                  placeholder="Add hashtags (press Enter to add)"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      const value = e.currentTarget.value.trim();
                      if (value && !formData.hashtags.includes(value)) {
                        setFormData(prev => ({ ...prev, hashtags: [...prev.hashtags, value] }));
                        e.currentTarget.value = '';
                      }
                    }
                  }}
                />
              </div>
              {formData.hashtags.length > 0 && (
                <div className={styles.hashtags}>
                  {formData.hashtags.map((tag, index) => (
                    <Badge key={index} variant="secondary" className={styles.hashtag}>
                      #{tag}
                      <button
                        type="button"
                        onClick={() => setFormData(prev => ({ ...prev, hashtags: prev.hashtags.filter((_, i) => i !== index) }))}
                        className={styles.removeHashtag}
                      >
                        <X size={12} />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            <div className={styles.formItem}>
              <label className={styles.label}>Location</label>
              <div className={styles.locationInput}>
                <MapPin size={16} />
                <Input
                  value={formData.location}
                  onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
                  placeholder="Where are you?"
                />
              </div>
            </div>
          </div>
        </div>

        <div className={styles.formActions}>
          <Button
            type="button"
            variant="outline"
            onClick={handleCancel}
            disabled={isSubmitting}
            className={styles.cancelButton}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={isSubmitting}
            className={styles.submitButton}
          >
            <Save size={16} />
            {isSubmitting ? "Saving Changes..." : "Save Changes"}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default EditPostPage;
