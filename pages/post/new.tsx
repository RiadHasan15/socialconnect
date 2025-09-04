"use client";

import { useState } from "react";
import { Helmet } from "react-helmet";
import { useRouter } from "next/router";
import { UploadCloud, Link2, Image as ImageIcon, Video, Lock, Globe, DollarSign, Users, Eye, EyeOff, Hash, MapPin, Clock } from "lucide-react";
import * as z from "zod";
import { toast } from "sonner";
import { supabase } from "../../helpers/_publicConfigs";
import { Button } from "../../components/Button";
import { Input } from "../../components/Input";
import { Badge } from "../../components/Badge";
import { RichTextEditor } from "../../components/RichTextEditor";
import { DraftManager } from "../../components/DraftManager";
import { MediaUploader } from "../../components/MediaUploader";
import { SocialMediaEmbed } from "../../components/SocialMediaEmbed";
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
  caption: z.string().max(2200, "Caption is too long").optional(),
  mediaFiles: z.array(z.any()).optional(),
  embedUrl: z.string().optional(),
  pricingType: z.enum(["free", "subscription", "payPerPost"]),
  payPerPostPrice: z.number().min(0.01, "Price must be at least $0.01").max(99.99, "Price cannot exceed $99.99").optional(),
  hashtags: z.array(z.string()).optional(),
  location: z.string().optional(),
  scheduledFor: z.date().optional(),
}).refine(data => {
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
}).refine(data => {
  if (data.pricingType === "payPerPost" && !data.payPerPostPrice) {
    return false;
  }
  return true;
}, {
  message: "Pay-per-post price is required when using pay-per-post pricing.",
  path: ["payPerPostPrice"],
});

type PostFormData = z.infer<typeof postSchema>;

const NewPostPage = () => {
  const router = useRouter();
  const { user, userProfile } = useAuth();
  const canCreatePremium = user ? getFeatureAvailability(user.plan, "create_premium") : false;
  const [uploadTab, setUploadTab] = useState<"upload" | "embed">("upload");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [mediaFiles, setMediaFiles] = useState<MediaFile[]>([]);
  const [hashtags, setHashtags] = useState<string[]>([]);
  const [location, setLocation] = useState<string>('');
  const [scheduledFor, setScheduledFor] = useState<Date | undefined>();
  const [isEmbedValid, setIsEmbedValid] = useState(false);
  const [embedPlatform, setEmbedPlatform] = useState<string>("");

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
    console.log("Form submission started with data:", data);
    
    if (!user) {
      toast.error("Authentication required", {
        description: "Please log in to create a post.",
        duration: 3000,
      });
      return;
    }

    // Prevent multiple submissions
    if (isSubmitting) {
      console.log("Already submitting, ignoring duplicate submission");
      return;
    }

    setIsSubmitting(true);
    console.log("Set isSubmitting to true");
    
    // Skip session validation since we already have user from auth context
    console.log("Skipping session validation, using existing user data");
    
    try {
      // Process media files and uploads
      const mediaUrls: string[] = [];
      const mediaTypes: string[] = [];
      
      // Handle uploaded media files
      if (mediaFiles && mediaFiles.length > 0) {
        for (const mediaFile of mediaFiles) {
          if (mediaFile.file) {
            const uploadResult = await PostCreationService.uploadMedia(mediaFile.file, user.id);
            if (uploadResult.success && uploadResult.url) {
              mediaUrls.push(uploadResult.url);
              mediaTypes.push(mediaFile.type);
            } else {
              toast.error(`Failed to upload ${mediaFile.name}`, {
                description: uploadResult.message,
                duration: 5000,
              });
              return;
            }
          } else if (mediaFile.url) {
            // Already uploaded or profile image
            mediaUrls.push(mediaFile.url);
            mediaTypes.push(mediaFile.type);
          }
        }
      }

      // Handle embed URL - improved validation logic
      console.log("Processing embed URL:", data.embedUrl);
      if (data.embedUrl && data.embedUrl.trim() !== "") {
        const isInstagramUrl = data.embedUrl.includes('instagram.com');
        const isTikTokUrl = data.embedUrl.includes('tiktok.com');
        const isYouTubeUrl = data.embedUrl.includes('youtube.com') || data.embedUrl.includes('youtu.be');
        
        console.log("Embed URL analysis:", { 
          isInstagramUrl, 
          isTikTokUrl, 
          isYouTubeUrl, 
          isEmbedValid, 
          embedPlatform 
        });
        
        // Allow creation for all supported platforms
        // The SocialMediaEmbed component now provides immediate validation
        const shouldIncludeEmbed = isEmbedValid || isTikTokUrl || isYouTubeUrl || isInstagramUrl;
        
        if (shouldIncludeEmbed) {
          // For embeds, we'll store the URL in a special way
          // Check if it's already in the array to avoid duplicates
          if (!mediaUrls.includes(data.embedUrl)) {
            mediaUrls.push(data.embedUrl);
            mediaTypes.push('embed');
            console.log("Added embed URL to mediaUrls:", data.embedUrl);
          }
        } else {
          console.log("Embed URL not included - unsupported platform");
        }
      }

      // Determine if post is premium
      const isPremium = data.pricingType === "subscription" || data.pricingType === "payPerPost";
      
      // Create the post data
      const postData = {
        caption: data.caption || '',
        mediaUrls,
        mediaTypes,
        isPremium,
        location: location || data.location || undefined,
        hashtags: hashtags.length > 0 ? hashtags : (data.hashtags || []),
        scheduledAt: scheduledFor ? scheduledFor.toISOString() : (data.scheduledFor ? data.scheduledFor.toISOString() : undefined),
        payPerPostPrice: data.pricingType === "payPerPost" ? data.payPerPostPrice : undefined,
        embedUrl: data.embedUrl && (isEmbedValid || (data.embedUrl.includes('instagram.com') && embedPlatform === 'instagram')) ? data.embedUrl : undefined,
        embedPlatform: embedPlatform || undefined
      };

      console.log("About to call PostCreationService.createPost with:", postData);
      
      // Add a small delay to ensure UI updates are visible
      await new Promise(resolve => setTimeout(resolve, 100));
      
      console.log("Calling PostCreationService.createPost...");
      
      // Add timeout to prevent hanging
      const createPostPromise = PostCreationService.createPost(postData, user.id);
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Post creation timeout')), 30000)
      );
      
      const result = await Promise.race([createPostPromise, timeoutPromise]);
      console.log("PostCreationService.createPost result:", result);
      
      if (result.success) {
        // Clear form data manually
        form.setValues({
          caption: "",
          mediaFiles: [],
          embedUrl: "",
          pricingType: "free",
          payPerPostPrice: undefined,
          hashtags: [],
          location: "",
          scheduledFor: undefined,
        });
        
        // Clear component state
        setMediaFiles([]);
        setHashtags([]);
        setLocation('');
        setScheduledFor(undefined);
        setIsEmbedValid(false);
        setEmbedPlatform('');
        
        // Show success message
        toast.success("Post created successfully! 🎉", {
          description: "Your post has been published and is now visible to your followers.",
          duration: 4000,
        });
        
        // Navigate to the user's profile to see the new post
        if (userProfile?.username) {
          router.push(`/profile/${userProfile.username}`);
        } else {
          // Fallback to feed if username is not available
          router.push("/feed");
        }
      } else {
        console.error("Failed to create post:", result.message);
        
        // Provide more specific error messages
        let errorMessage = result.message;
        if (result.message.includes('session') || result.message.includes('authentication')) {
          errorMessage = "Your session has expired. Please refresh the page and try again.";
        } else if (result.message.includes('RLS') || result.message.includes('policy')) {
          errorMessage = "Permission denied. Please refresh the page and try again.";
        }
        
        toast.error("Failed to create post", {
          description: errorMessage,
          duration: 5000,
        });
      }
    } catch (error) {
      console.error("Error creating post:", error);
      console.error("Error stack:", error.stack);
      toast.error("Error creating post", {
        description: error.message || "An unexpected error occurred. Please try again.",
        duration: 5000,
      });
    } finally {
      console.log("Setting isSubmitting to false");
      // Add a small delay to ensure UI updates are visible
      setTimeout(() => {
        setIsSubmitting(false);
      }, 100);
    }
  };

  // Test function to create a simple post
  const handleTestPost = async () => {
    if (!user) {
      alert("Please log in first");
      return;
    }

    console.log("Creating test post...");
    setIsSubmitting(true);
    
    try {
      const testPostData = {
        caption: "Test post created at " + new Date().toLocaleString(),
        mediaUrls: [],
        mediaTypes: [],
        isPremium: false,
        location: "",
        hashtags: ["test"],
        scheduledAt: undefined
      };

      console.log("Test post data:", testPostData);
      const result = await PostCreationService.createPost(testPostData, user.id);
      console.log("Test post result:", result);
      
      if (result.success) {
        alert("Test post created successfully!");
        router.push(`/profile/${user.username}`);
      } else {
        alert("Test post failed: " + result.message);
      }
    } catch (error) {
      console.error("Test post error:", error);
      alert("Test post error: " + error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLoadDraft = (draftContent: any) => {
    form.setValues({
      caption: draftContent.caption || "",
      embedUrl: draftContent.embedUrl || "",
      pricingType: draftContent.pricingType || "free",
      payPerPostPrice: draftContent.payPerPostPrice,
      mediaFiles: draftContent.mediaUrl ? [{
        id: `draft-media-${Date.now()}`,
        url: draftContent.mediaUrl,
        type: 'image' as const,
        name: 'Draft Media',
        size: 0,
        order: 0
      }] : [],
      hashtags: draftContent.hashtags || [],
      location: draftContent.location || "",
      scheduledFor: draftContent.scheduledFor
    });
    
    if (draftContent.mediaUrl) {
      setMediaFiles([{
        id: `draft-media-${Date.now()}`,
        url: draftContent.mediaUrl,
        type: 'image' as const,
        name: 'Draft Media',
        size: 0,
        order: 0
      }]);
    }
    if (draftContent.hashtags) {
      setHashtags(draftContent.hashtags);
    }
    if (draftContent.location) {
      setLocation(draftContent.location);
    }
    if (draftContent.scheduledFor) {
      setScheduledFor(new Date(draftContent.scheduledFor));
    }
    
    // Set the appropriate tab based on content
    if (draftContent.embedUrl && draftContent.embedUrl.trim() !== "") {
      setUploadTab("embed");
    } else if (draftContent.mediaUrl) {
      setUploadTab("upload");
    }
  };

  const handleSaveDraft = () => {
    // The DraftManager component handles the actual saving
  };

  const getCurrentDraft = () => ({
    caption: form.values.caption,
    embedUrl: form.values.embedUrl,
    pricingType: form.values.pricingType,
    payPerPostPrice: form.values.payPerPostPrice,
    mediaUrl: mediaFiles.length > 0 ? mediaFiles[0].url : undefined,
    hashtags,
    location,
    scheduledFor
  });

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
      case "payPerPost": return `Pay $${form.values.payPerPostPrice || "0.00"} to view`;
      default: return "Free for everyone";
    }
  };

  const renderPreview = () => {
    if (!showPreview) return null;

    return (
      <div className={styles.previewSection}>
        <h3 className={styles.previewTitle}>
          <Eye size={16} /> Post Preview
        </h3>
        
        <div className={styles.previewGrid}>
          {/* Free User View */}
          <div className={styles.previewCard}>
            <div className={styles.previewHeader}>
              <span className={styles.previewUserType}>Free User View</span>
              <Badge variant="outline">FREE</Badge>
            </div>
            <div className={styles.previewContent}>
              <div className={styles.previewPost}>
                <div className={styles.previewMedia}>
                  {watchPricingType !== "free" ? (
                    <div className={styles.previewPaywall}>
                      <Lock size={24} />
                      <p>{getPricingText(watchPricingType)}</p>
                      <Button size="sm" variant="primary">
                        {watchPricingType === "subscription" ? "Subscribe" : "Purchase"}
                      </Button>
                    </div>
                  ) : (
                    <div className={styles.previewMediaPlaceholder}>
                      {form.values.embedUrl && isEmbedValid ? (
                        <>
                          <Link2 size={24} />
                          <span>{embedPlatform.charAt(0).toUpperCase() + embedPlatform.slice(1)} Embed</span>
                        </>
                      ) : mediaFiles.length > 0 ? (
                        <>
                          <ImageIcon size={24} />
                          <span>Media content ({mediaFiles.length} files)</span>
                        </>
                      ) : (
                        <>
                          <ImageIcon size={24} />
                          <span>Media content</span>
                        </>
                      )}
                    </div>
                  )}
                </div>
                <div className={styles.previewCaption}>
                  {watchCaption || "Your caption will appear here..."}
                </div>
              </div>
            </div>
          </div>

          {/* Subscriber/Purchaser View */}
          <div className={styles.previewCard}>
            <div className={styles.previewHeader}>
              <span className={styles.previewUserType}>
                {watchPricingType === "subscription" ? "Subscriber" : "Purchaser"} View
              </span>
              <Badge variant="default">
                {watchPricingType === "subscription" ? "SUBSCRIBER" : "PURCHASED"}
              </Badge>
            </div>
            <div className={styles.previewContent}>
              <div className={styles.previewPost}>
                <div className={styles.previewMedia}>
                  <div className={styles.previewMediaPlaceholder}>
                    {form.values.embedUrl && isEmbedValid ? (
                      <>
                        <Link2 size={24} />
                        <span>Full {embedPlatform} Embed</span>
                      </>
                    ) : mediaFiles.length > 0 ? (
                      <>
                        <ImageIcon size={24} />
                        <span>Full media content ({mediaFiles.length} files)</span>
                      </>
                    ) : (
                      <>
                        <ImageIcon size={24} />
                        <span>Full media content</span>
                      </>
                    )}
                  </div>
                </div>
                <div className={styles.previewCaption}>
                  {watchCaption || "Your caption will appear here..."}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      <Helmet>
        <title>New Post | Tip</title>
        <meta name="description" content="Create and share a new post on Tip." />
      </Helmet>
      <div className={styles.container}>
        <h1 className={styles.title}>Create a New Post</h1>
        <p className={styles.subtitle}>
          Share your content, connect with your audience, and grow your community with engaging posts
        </p>
        
        {user?.isCreator && (
          <div className={styles.creatorInfo}>
            <div className={styles.creatorHeader}>
              <Users size={20} />
              <span>Creator Dashboard</span>
            </div>
            <div className={styles.creatorStats}>
              <div className={styles.stat}>
                <span className={styles.statLabel}>Monthly Subscription</span>
                <span className={styles.statValue}>${user.monthlySubscriptionPrice?.toFixed(2) || "0.00"}</span>
              </div>
              <div className={styles.stat}>
                <span className={styles.statLabel}>Subscription Revenue</span>
                <span className={styles.statValue}>${user.subscriptionRevenue?.toFixed(2) || "0.00"}</span>
              </div>
            </div>
          </div>
        )}

        <DraftManager
          currentDraft={getCurrentDraft()}
          onLoadDraft={handleLoadDraft}
          onSaveDraft={handleSaveDraft}
          autoSave={true}
          autoSaveInterval={30000}
          userId={user?.id}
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
                  showArrangement={true}
                  showEditingTools={true}
                />
              ) : (
                <FormItem name="embedUrl">
                  <div className={styles.embedBox}>
                    <FormLabel>Social Media Embed</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Paste TikTok, Instagram, or Facebook link..." 
                        value={form.values.embedUrl}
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
              )}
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

            {canCreatePremium && (
              <div className={`${styles.formSection} ${styles.pricingSection}`}>
                <h2 className={styles.sectionTitle}>
                  <DollarSign size={24} />
                  Monetization Settings
                </h2>
                <p className={styles.sectionDescription}>
                  Choose how you want to monetize this content and set pricing options
                </p>
                <FormItem name="pricingType">
                  <FormLabel>Post Visibility & Pricing</FormLabel>
                  <FormControl>
                    <Select 
                      value={form.values.pricingType}
                      onValueChange={(value) => form.setValues(prev => ({ 
                        ...prev, 
                        pricingType: value as "free" | "subscription" | "payPerPost"
                      }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="free">
                          <div className={styles.selectItemContent}>
                            <Globe size={16} />
                            <div>
                              <div className={styles.selectItemTitle}>Free</div>
                              <div className={styles.selectItemDesc}>Visible to everyone</div>
                            </div>
                          </div>
                        </SelectItem>
                        <SelectItem value="subscription">
                          <div className={styles.selectItemContent}>
                            <Users size={16} />
                            <div>
                              <div className={styles.selectItemTitle}>Subscription Only</div>
                              <div className={styles.selectItemDesc}>Only your subscribers can view</div>
                            </div>
                          </div>
                        </SelectItem>
                        <SelectItem value="payPerPost">
                          <div className={styles.selectItemContent}>
                            <DollarSign size={16} />
                            <div>
                              <div className={styles.selectItemTitle}>Pay-per-Post</div>
                              <div className={styles.selectItemDesc}>Users pay once to view this post</div>
                            </div>
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormDescription>
                    Choose how users can access your content
                  </FormDescription>
                  <FormMessage />
                </FormItem>

                {watchPricingType === "payPerPost" && (
                  <FormItem name="payPerPostPrice">
                    <FormLabel>Pay-per-Post Price</FormLabel>
                    <FormControl>
                      <div className={styles.priceInput}>
                        <span className={styles.pricePrefix}>$</span>
                        <Input 
                          type="number"
                          min="0.01"
                          max="99.99"
                          step="0.01"
                          placeholder="0.00"
                          value={form.values.payPerPostPrice || ""}
                          onChange={(e) => form.setValues(prev => ({ 
                            ...prev, 
                            payPerPostPrice: e.target.value ? parseFloat(e.target.value) : undefined
                          }))}
                        />
                      </div>
                    </FormControl>
                    <FormDescription>
                      Set a price between $0.01 and $99.99
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}

                <div className={styles.pricingPreview}>
                  <div className={styles.pricingPreviewIcon}>
                    {getPricingIcon(watchPricingType)}
                  </div>
                  <div>
                    <div className={styles.pricingPreviewTitle}>
                      {getPricingText(watchPricingType)}
                    </div>
                    <div className={styles.pricingPreviewDesc}>
                      {watchPricingType === "free" && "Anyone can view this post for free"}
                      {watchPricingType === "subscription" && `Only users subscribed to you ($${user?.monthlySubscriptionPrice?.toFixed(2) || "0.00"}/month) can view`}
                      {watchPricingType === "payPerPost" && "Users pay once to permanently access this post"}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className={styles.formSection}>
              <div className={styles.previewToggle}>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setShowPreview(!showPreview)}
                >
                  {showPreview ? <EyeOff size={16} /> : <Eye size={16} />}
                  {showPreview ? "Hide Preview" : "Show Preview"}
                </Button>
              </div>

              {renderPreview()}
            </div>

            <div className={styles.actions}>
              <div className={styles.actionsLeft}>
                <Button type="button" variant="outline" onClick={() => router.back()} disabled={isSubmitting}>
                  Cancel
                </Button>
                <Button type="button" variant="outline" onClick={handleTestPost} disabled={isSubmitting}>
                  Test Post
                </Button>
              </div>
              <div className={styles.actionsRight}>
                <Button 
                  type="submit" 
                  disabled={isSubmitting}
                  className={styles.createButton}
                >
                  {isSubmitting ? "Creating..." : "🚀 Create Post"}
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