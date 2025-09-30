"use client";

import React, { useState } from "react";
import Head from "next/head";
import { useRouter } from "next/router";
import { UploadCloud, Link2, Image as ImageIcon, Video, Lock, Globe, DollarSign, Users, Hash, MapPin, Clock, Smartphone, Eye } from "lucide-react";
import * as z from "zod";
import { toast } from "sonner";
import supabase from '../../utils/supabase/client';
import { Button } from "../../components/Button";
import { Input } from "../../components/Input";
import { Badge } from "../../components/Badge";
import { RichTextEditor } from "../../components/RichTextEditor";
import { DraftManager } from "../../components/DatabaseDraftManager";
import { MediaUploader } from "../../components/MediaUploader";
import { SocialMediaEmbed } from "../../components/SocialMediaEmbed";
import { PremiumSchedulingInterface } from "../../components/PremiumSchedulingInterface";
import TipSnapUploader from "../../components/TipSnapUploader";
import { 
  Form, 
  FormItem, 
  FormLabel, 
  FormControl, 
  FormDescription, 
  FormMessage, 
  useForm 
} from "../../components/Form";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/Select";
import { useAuth } from "../../helpers/useAuth";
import { getFeatureAvailability } from "../../helpers/UserPlanUtils";
import { PostCreationService } from "../../helpers/supabaseDataServices";
import styles from "./new.module.css";

interface MediaFile {
  id: string;
  file?: File;
  url: string;
  type: 'image' | 'video';
  name: string;
  size: number;
  thumbnail?: string;
  order: number;
}

const postSchema = z.object({
  caption: z.string().min(1, "Caption is required").max(2200, "Caption is too long"),
  mediaFiles: z.array(z.any()).optional(),
  embedUrl: z.string().optional(),
  pricingType: z.enum(["free", "subscription", "payPerPost"]),
  payPerPostPrice: z.number().min(0.01, "Price must be at least £0.01").max(99.99, "Price cannot exceed £99.99").optional(),
  hashtags: z.array(z.string()).optional(),
  location: z.string().optional(),
  scheduledFor: z.date().optional(),
}).refine((data) => {
  // Allow text-only posts with just a caption
  if (data.caption && data.caption.trim().length > 0) {
    return true;
  }
  
  // If no caption, require media/embed
  const hasMediaFiles = data.mediaFiles && data.mediaFiles.length > 0;
  const hasValidEmbedUrl = data.embedUrl && data.embedUrl.trim() !== "";
  return hasMediaFiles || hasValidEmbedUrl;
}, {
  message: "Please provide a caption or upload media/embeds.",
  path: ["caption"],
}).refine((data) => {
  if (data.pricingType === "payPerPost" && !data.payPerPostPrice) {
    return false;
  }
  return true;
}, {
  message: "Please enter a price for pay-per-post content.",
  path: ["payPerPostPrice"],
});

type PostFormData = z.infer<typeof postSchema>;

const NewPostPage = () => {
  const router = useRouter();
  const auth = useAuth();
  const { user, userProfile } = auth || {};
  const canCreatePremium = userProfile ? getFeatureAvailability(userProfile.plan, "create_premium") : false;
  
  // Check if this is a scheduled post request
  const isScheduledPost = router.query.schedule === 'true';
  
  // Check if TipSnap tab should be selected
  const initialTab = router.query.tab === 'tipsnap' ? 'tipsnap' : 'upload';
  
  // Debug logging
  console.log('🔍 Create Post Debug:', {
    user: user?.email,
    userProfile: userProfile ? {
      username: userProfile.username,
      plan: userProfile.plan,
      is_creator: userProfile.is_creator
    } : null,
    canCreatePremium,
    isScheduledPost
  });
  const [uploadTab, setUploadTab] = useState<"upload" | "embed" | "tipsnap">(initialTab as "upload" | "embed" | "tipsnap");
  const [showTipSnapUploader, setShowTipSnapUploader] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mediaFiles, setMediaFiles] = useState<MediaFile[]>([]);
  const [hashtags, setHashtags] = useState<string[]>([]);
  const [location, setLocation] = useState<string>('');
  const [scheduledFor, setScheduledFor] = useState<Date | undefined>();
  const [isEmbedValid, setIsEmbedValid] = useState(false);
  const [embedPlatform, setEmbedPlatform] = useState<string>("");
  const [schedulingOptions, setSchedulingOptions] = useState({
    scheduled_at: undefined as Date | undefined,
    expires_at: undefined as Date | undefined,
    offer_type: 'none' as 'none' | 'early_bird' | 'flash_sale' | 'limited_time',
    discount_percentage: 0,
    offer_starts_at: undefined as Date | undefined,
    offer_ends_at: undefined as Date | undefined,
  });
  const [currentDraftId, setCurrentDraftId] = useState<string | undefined>();

  const form = useForm({
    defaultValues: {
      caption: "",
      mediaFiles: [],
      embedUrl: "",
      pricingType: "free" as const,
      payPerPostPrice: undefined,
      hashtags: [],
      location: "",
      scheduledFor: undefined,
    },
    schema: postSchema,
  });

  const watchPricingType = form.values.pricingType;
  const watchCaption = form.values.caption;

  const onSubmit = async (data: PostFormData) => {
    if (isSubmitting) return;
    
    setIsSubmitting(true);
    
    try {
      console.log('🚀 Submitting post:', data);
      
      if (!user?.id) {
        toast.error('Please log in to create a post');
        return;
      }

      if (!data.caption?.trim() && (!mediaFiles || mediaFiles.length === 0) && !data.embedUrl?.trim()) {
        toast.error('Please add a caption, upload media, or embed content');
        return;
      }

      // Validate premium content tier
      if (data.pricingType !== "free" && !canCreatePremium) {
        toast.error('Premium posts require Pro or Elite membership');
        return;
      }

      // Process media files
      let mediaUrls: string[] = [];
      let mediaTypes: string[] = [];

      if (mediaFiles && mediaFiles.length > 0) {
        // Here you would upload files to storage
        // For now, we'll use placeholder URLs
        mediaUrls = mediaFiles.map(file => file.url);
        mediaTypes = mediaFiles.map(file => file.type);
      }

      const postData = {
        caption: data.caption,
        mediaUrls: mediaUrls.length > 0 ? mediaUrls : undefined,
        mediaTypes: mediaTypes.length > 0 ? mediaTypes : undefined,
        embedUrl: data.embedUrl || undefined,
        embedPlatform: embedPlatform || undefined,
        isPremium: data.pricingType !== "free",
        payPerPostPrice: data.pricingType === "payPerPost" ? data.payPerPostPrice : undefined,
        hashtags: hashtags,
        location: location || undefined,
        schedulingOptions: isScheduledPost ? schedulingOptions : undefined,
      };

      console.log('📝 Creating post with data:', postData);

      const result = await PostCreationService.createPost(postData, user.id);

      if (result.success) {
        toast.success(result.message);
        
        // Reset form manually
        form.setValues({
          caption: '',
          pricingType: 'free',
          mediaFiles: [],
          embedUrl: '',
          payPerPostPrice: undefined,
          hashtags: [],
          location: '',
          scheduledFor: undefined,
        });
        setMediaFiles([]);
        setHashtags([]);
        setLocation('');
        setSchedulingOptions({
          scheduled_at: undefined,
          expires_at: undefined,
          offer_type: 'none',
          discount_percentage: 0,
          offer_starts_at: undefined,
          offer_ends_at: undefined,
        });

        // Redirect to feed
        router.push('/feed');
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      console.error('❌ Error creating post:', error);
      toast.error('Failed to create post. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveDraft = async () => {
    // This will be handled automatically by the DatabaseDraftManager
    console.log('💾 Draft save triggered by DatabaseDraftManager');
  };

  const handleLoadDraft = async (draftData: any) => {
    console.log('� Loading draft:', draftData);
    
    // Update form values
    form.setValues({
      caption: draftData.caption || draftData.content_text || '',
      embedUrl: draftData.embed_url || '',
      pricingType: draftData.is_premium ? 'subscription' : 'free',
      payPerPostPrice: draftData.pay_per_post_price || 0,
      hashtags: draftData.hashtags || [],
      location: draftData.location || '',
      scheduledFor: draftData.scheduled_for ? new Date(draftData.scheduled_for) : undefined,
    });
    
    // Update other state
    setHashtags(draftData.hashtags || []);
    setLocation(draftData.location || '');
    setScheduledFor(draftData.scheduled_for ? new Date(draftData.scheduled_for) : undefined);
    
    // Handle media files if any
    if (draftData.media_urls && draftData.media_urls.length > 0) {
      const mediaFilesFromDraft = draftData.media_urls.map((url: string, index: number) => ({
        id: `draft-${index}`,
        url: url,
        type: draftData.media_types?.[index] || 'image',
        name: `Draft Media ${index + 1}`,
        size: 0,
        order: index
      }));
      setMediaFiles(mediaFilesFromDraft);
    }
  };

  const handleHashtagAdd = (hashtag: string) => {
    if (hashtag && !hashtags.includes(hashtag)) {
      setHashtags([...hashtags, hashtag]);
    }
  };

  const handleHashtagRemove = (hashtag: string) => {
    setHashtags(hashtags.filter(tag => tag !== hashtag));
  };

  const getPricingIcon = (type: string) => {
    switch (type) {
      case "free": return <Globe size={20} />;
      case "subscription": return <Users size={20} />;
      case "payPerPost": return <DollarSign size={20} />;
      default: return <Globe size={20} />;
    }
  };

  const getPricingText = (type: string) => {
    switch (type) {
      case "free": return "Free for everyone";
      case "subscription": return "Subscription required";
      case "payPerPost": return `Pay £${form.values.payPerPostPrice || "0.00"} to view`;
      default: return "Free for everyone";
    }
  };


  return (
    <>
      <Head>
        <title>{isScheduledPost ? 'Schedule Post' : 'New Post'} | Tip</title>
        <meta name="description" content={isScheduledPost ? "Schedule a post for later publication on Tip." : "Create and share a new post on Tip."} />
      </Head>
      <TipSnapUploader
        isOpen={showTipSnapUploader}
        onClose={() => setShowTipSnapUploader(false)}
        onSuccess={(tipSnap) => {
          console.log('TipSnap created successfully:', tipSnap);
          toast.success('TipSnap created! Redirecting to your feed...');
          setTimeout(() => {
            router.push('/tipsnaps');
          }, 1500);
        }}
      />

      <div className={styles.container}>
        <h1 className={styles.title}>
          {isScheduledPost ? 'Schedule a Post' : 'Create a New Post'}
        </h1>
        <p className={styles.subtitle}>
          {isScheduledPost 
            ? 'Plan your content ahead of time and schedule posts for optimal engagement'
            : 'Share your thoughts, moments, and creativity with your audience'
          }
        </p>

        <DraftManager
          currentDraft={{
            title: form.values.caption?.substring(0, 50) || 'Untitled Draft',
            caption: form.values.caption,
            content_text: form.values.caption,
            media_urls: mediaFiles.map(file => file.url),
            media_types: mediaFiles.map(file => file.type),
            is_premium: form.values.pricingType !== 'free',
            pay_per_post_price: form.values.payPerPostPrice,
            hashtags: hashtags,
            location: location,
            scheduled_for: scheduledFor,
            embed_url: form.values.embedUrl,
          }}
          onLoadDraft={handleLoadDraft}
          onSaveDraft={handleSaveDraft}
          autoSave={true}
          autoSaveInterval={30000}
          currentDraftId={currentDraftId}
        />

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className={styles.form}>
            <div className={`${styles.formSection} ${styles.mediaSection}`}>
              <h2 className={styles.sectionTitle}>
                <ImageIcon size={24} />
                Add Your Content
              </h2>
              <p className={styles.sectionDescription}>
                Upload images, videos, or embed content from social media platforms to make your post engaging
              </p>
              
              <div className={styles.tabsContainer}>
                <div className={styles.tabs}>
                  <button type="button" onClick={() => setUploadTab("upload")} className={`${styles.tab} ${uploadTab === 'upload' ? styles.active : ''}`}>
                    <UploadCloud size={16} />
                    <div className={styles.tabContent}>
                      <span className={styles.tabTitle}>Upload New Media</span>
                      <span className={styles.tabDescription}>Add fresh images/videos from your device</span>
                    </div>
                  </button>
                  <button type="button" onClick={() => setUploadTab("embed")} className={`${styles.tab} ${uploadTab === 'embed' ? styles.active : ''}`}>
                    <Link2 size={16} />
                    <div className={styles.tabContent}>
                      <span className={styles.tabTitle}>Social Embed</span>
                      <span className={styles.tabDescription}>Share from TikTok, Instagram, Facebook</span>
                    </div>
                  </button>
                  <button type="button" onClick={() => setUploadTab("tipsnap")} className={`${styles.tab} ${uploadTab === 'tipsnap' ? styles.active : ''}`}>
                    <Smartphone size={16} />
                    <div className={styles.tabContent}>
                      <span className={styles.tabTitle}>TipSnaps {!canCreatePremium && '🔒'}</span>
                      <span className={styles.tabDescription}>Create vertical videos for your audience</span>
                    </div>
                  </button>
                </div>
              </div>

              {uploadTab === 'upload' ? (
                <MediaUploader
                  files={mediaFiles}
                  onFilesChange={(files) => {
                    setMediaFiles(files);
                    form.setValues(prev => ({ ...prev, mediaFiles: files }));
                    // Clear other media types when uploading files
                    if (files.length > 0) {
                      form.setValues(prev => ({ ...prev, embedUrl: "" }));
                    }
                  }}
                  maxFiles={10}
                  maxFileSize={100}
                  allowedTypes={['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/mov', 'video/avi']}
                  showArrangement={true}
                  showEditingTools={true}
                />
              ) : uploadTab === 'embed' ? (
                <FormItem name="embedUrl">
                  <FormLabel>
                    <Link2 size={16} />
                    Social Media URL
                  </FormLabel>
                  <FormDescription>
                    Paste a link from TikTok, Instagram, Facebook, YouTube, or other social platforms
                  </FormDescription>
                  <div className={styles.embedInputContainer}>
                    <FormControl>
                      <Input
                        placeholder="https://www.tiktok.com/@user/video/..."
                        value={form.values.embedUrl || ""}
                        onChange={(e) => {
                          const newUrl = e.target.value;
                          form.setValues(prev => ({ ...prev, embedUrl: newUrl }));
                          // Clear other media types when entering embed URL
                          if (newUrl.trim() !== "" && mediaFiles.length > 0) {
                            setMediaFiles([]);
                            form.setValues(prev => ({ ...prev, mediaFiles: [] }));
                          }
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                    
                    <SocialMediaEmbed
                      url={form.values.embedUrl || ""}
                      onValidUrl={(isValid, platform) => {
                        setIsEmbedValid(isValid);
                        setEmbedPlatform(platform || "");
                      }}
                      showPreview={true}
                      className={styles.embedPreview}
                    />
                  </div>
                </FormItem>
              ) : uploadTab === 'tipsnap' ? (
                <div className={styles.tipSnapSection}>
                  {!canCreatePremium ? (
                    <div className={styles.upgradePrompt}>
                      <div className={styles.upgradeIcon}>
                        <Smartphone size={48} />
                      </div>
                      <h3>TipSnaps - Premium Feature</h3>
                      <p>Create engaging vertical videos and reach more audiences with TipSnaps! This feature is exclusive to Pro and Elite members.</p>
                      <div className={styles.upgradeFeatures}>
                        <div className={styles.feature}>
                          <Video size={16} />
                          <span>Upload vertical videos</span>
                        </div>
                        <div className={styles.feature}>
                          <Link2 size={16} />
                          <span>Import from TikTok & Instagram</span>
                        </div>
                        <div className={styles.feature}>
                          <Eye size={16} />
                          <span>Dedicated TipSnaps feed</span>
                        </div>
                      </div>
                      <Button 
                        onClick={() => router.push('/premium')}
                        className={styles.upgradeButton}
                      >
                        <Lock size={16} />
                        Upgrade to Pro
                      </Button>
                    </div>
                  ) : (
                    <div className={styles.tipSnapContent}>
                      <div className={styles.tipSnapInfo}>
                        <h3>Create a TipSnap</h3>
                        <p>Share vertical videos that captivate your audience. Perfect for quick tips, behind-the-scenes content, and engaging stories.</p>
                      </div>
                      <Button
                        type="button"
                        onClick={() => setShowTipSnapUploader(true)}
                        className={styles.createTipSnapButton}
                        size="lg"
                      >
                        <Smartphone size={20} />
                        Create TipSnap
                      </Button>
                    </div>
                  )}
                </div>
              ) : null}
            </div>

            <div className={styles.formSection}>
              <div className={styles.sectionHeader}>
                <h2 className={styles.sectionTitle}>
                  <Hash size={24} />
                  Write Your Caption
                </h2>
                <div className={styles.captionTips}>
                  <span className={styles.tip}>💡 Pro tip: Use hashtags to reach more people</span>
                </div>
              </div>
              <p className={styles.sectionDescription}>
                Share your thoughts, tell a story, or add context to your content. Make it engaging and authentic!
              </p>
              
              <FormItem name="caption">
                <FormControl>
                  <RichTextEditor
                    value={form.values.caption || ""}
                    onChange={(value) => form.setValues(prev => ({ ...prev, caption: value }))}
                    placeholder="Write something about your post..."
                    maxLength={2200}
                    showHashtagSuggestions={true}
                    showLocationTags={true}
                    showScheduling={canCreatePremium}
                    onSaveDraft={handleSaveDraft}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            </div>

            {/* Premium Post Section */}
            <div className={`${styles.formSection} ${styles.pricingSection}`}>
              <h2 className={styles.sectionTitle}>
                <DollarSign size={24} />
                Monetization Settings
              </h2>
              <p className={styles.sectionDescription}>
                Choose how you want to monetize this post. Premium features require Pro or Elite membership.
              </p>

              <FormItem name="pricingType">
                <FormLabel>Post Visibility</FormLabel>
                <FormControl>
                  <Select
                    value={form.values.pricingType}
                    onValueChange={(value) => {
                      form.setValues(prev => ({ ...prev, pricingType: value as any }));
                      if (value === "free") {
                        form.setValues(prev => ({ ...prev, payPerPostPrice: undefined }));
                      }
                    }}
                    disabled={!canCreatePremium && form.values.pricingType === "free"}
                  >
                    <SelectTrigger className={styles.cleanSelect}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className={styles.cleanSelectContent}>
                      <SelectItem value="free" className={styles.cleanSelectItem}>
                        <div className={styles.selectOption}>
                          <Globe size={16} />
                          <div>
                            <span className={styles.selectItemTitle}>Free Post</span>
                            <small className={styles.selectItemDesc}>Visible to everyone</small>
                          </div>
                        </div>
                      </SelectItem>
                      {canCreatePremium && (
                        <>
                          <SelectItem value="subscription" className={styles.cleanSelectItem}>
                            <div className={styles.selectOption}>
                              <Users size={16} />
                              <div>
                                <span className={styles.selectItemTitle}>Subscription Only</span>
                                <small className={styles.selectItemDesc}>Only your subscribers can see</small>
                              </div>
                            </div>
                          </SelectItem>
                          <SelectItem value="payPerPost" className={styles.cleanSelectItem}>
                            <div className={styles.selectOption}>
                              <DollarSign size={16} />
                              <div>
                                <span className={styles.selectItemTitle}>Pay-Per-Post</span>
                                <small className={styles.selectItemDesc}>Users pay to unlock this post</small>
                              </div>
                            </div>
                          </SelectItem>
                        </>
                      )}
                    </SelectContent>
                  </Select>
                </FormControl>
                <FormMessage />
                
                {!canCreatePremium && (
                  <div className={styles.upgradeNotice}>
                    <div className={styles.upgradeContent}>
                      <div className={styles.upgradeIcon}>
                        <Lock size={24} />
                      </div>
                      <div className={styles.upgradeText}>
                        <h4>Unlock Premium Monetization</h4>
                        <p>Upgrade to Pro or Elite to monetize your content with subscriptions and pay-per-post options.</p>
                      </div>
                    </div>
                    <Button onClick={() => router.push('/premium')} variant="outline" size="sm">
                      Upgrade Now
                    </Button>
                  </div>
                )}
              </FormItem>

              {form.values.pricingType === "payPerPost" && (
                <FormItem name="payPerPostPrice">
                  <FormLabel>Price (£)</FormLabel>
                  <FormDescription>
                    Set the price users need to pay to unlock this post. Minimum £0.01, maximum £99.99.
                  </FormDescription>
                  <FormControl>
                    <Input
                      type="number"
                      step="0.01"
                      min="0.01"
                      max="99.99"
                      placeholder="1.99"
                      value={form.values.payPerPostPrice || ""}
                      onChange={(e) => {
                        const value = parseFloat(e.target.value);
                        form.setValues(prev => ({ ...prev, payPerPostPrice: isNaN(value) ? undefined : value }));
                      }}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}

              {canCreatePremium && (watchPricingType === "payPerPost" || watchPricingType === "subscription") && (
                <div className={styles.schedulingSection}>
                  <PremiumSchedulingInterface
                    initialPrice={form.values.payPerPostPrice || 0}
                    onSchedulingChange={(options) => setSchedulingOptions({
                      scheduled_at: options.scheduled_at,
                      expires_at: options.expires_at,
                      offer_type: options.offer_type || 'none',
                      discount_percentage: options.discount_percentage || 0,
                      offer_starts_at: options.offer_starts_at,
                      offer_ends_at: options.offer_ends_at,
                    })}
                    className={styles.schedulingInterface}
                  />
                </div>
              )}

              {canCreatePremium && (
                <div className={styles.pricingPreview}>
                  <div className={styles.pricingPreviewIcon}>
                    {getPricingIcon(watchPricingType)}
                  </div>
                  <div>
                    <h4>{getPricingText(watchPricingType)}</h4>
                    <p className={styles.pricingDescription}>
                      {watchPricingType === "free" && "This post will be visible to all users on the platform."}
                      {watchPricingType === "subscription" && "Only users who subscribe to you will see this post."}
                      {watchPricingType === "payPerPost" && `Users will pay £${form.values.payPerPostPrice || "0.00"} to unlock this content.`}
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className={styles.formActions}>
              <div className={styles.actionButtons}>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => router.back()}
                  disabled={isSubmitting}
                  className={styles.cancelButton}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={isSubmitting}
                  className={styles.publishButton}
                >
                  {isSubmitting ? 'Publishing...' : (isScheduledPost ? 'Schedule Post' : 'Publish Post')}
                </Button>
              </div>
            </div>
          </form>
        </Form>
      </div>
    </>
  );
};

export default NewPostPage;
