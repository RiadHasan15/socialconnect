"use client";

import { useState } from "react";
import { Helmet } from "react-helmet";
import { useRouter } from "next/router";
import { UploadCloud, Link2, Image as ImageIcon, Video, Lock, Globe, DollarSign, Users, Eye, EyeOff, Hash, MapPin, Clock } from "lucide-react";
import * as z from "zod";
import { toast } from "sonner";
import { Button } from "../../components/Button";
import { Input } from "../../components/Input";
import { Badge } from "../../components/Badge";
import { RichTextEditor } from "../../components/RichTextEditor";
import { DraftManager } from "../../components/DraftManager";
import { MediaUploader } from "../../components/MediaUploader";
import { SocialMediaEmbed } from "../../components/SocialMediaEmbed";
import { ProfileImageSelector } from "../../components/ProfileImageSelector";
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
  profileImages: z.array(z.any()).optional(),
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
  
  // If no caption, require media/embed/profile images
  const hasMediaFiles = data.mediaFiles && data.mediaFiles.length > 0;
  const hasValidEmbedUrl = data.embedUrl && data.embedUrl.trim() !== "";
  const hasProfileImages = data.profileImages && data.profileImages.length > 0;
  return hasMediaFiles || hasValidEmbedUrl || hasProfileImages;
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
  const { user } = useAuth();
  console.log("NewPostPage: Current user:", user);
  const canCreatePremium = user ? getFeatureAvailability(user.plan, "create_premium") : false;
  const [uploadTab, setUploadTab] = useState<"upload" | "embed" | "profile">("upload");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [mediaFiles, setMediaFiles] = useState<MediaFile[]>([]);
  const [hashtags, setHashtags] = useState<string[]>([]);
  const [location, setLocation] = useState<string>('');
  const [scheduledFor, setScheduledFor] = useState<Date | undefined>();
  const [isEmbedValid, setIsEmbedValid] = useState(false);
  const [embedPlatform, setEmbedPlatform] = useState<string>("");
  const [selectedProfileImages, setSelectedProfileImages] = useState<any[]>([]);

  const form = useForm({
    defaultValues: {
      caption: "",
      mediaFiles: [],
      embedUrl: "",
      profileImages: [],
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
    console.log("onSubmit called with data:", data);
    
    if (!user) {
      console.error("User not authenticated");
      toast.error("Authentication required", {
        description: "Please log in to create a post.",
        duration: 3000,
      });
      return;
    }

    console.log("User authenticated:", user.id, user.username);
    setIsSubmitting(true);
    
    try {
      // Process media files and uploads
      const mediaUrls: string[] = [];
      const mediaTypes: string[] = [];
      
      // Handle uploaded media files
      if (mediaFiles && mediaFiles.length > 0) {
        console.log("Processing", mediaFiles.length, "media files");
        for (const mediaFile of mediaFiles) {
          if (mediaFile.file) {
            console.log("Uploading media file:", mediaFile.name);
            const uploadResult = await PostCreationService.uploadMedia(mediaFile.file, user.id);
            if (uploadResult.success && uploadResult.url) {
              mediaUrls.push(uploadResult.url);
              mediaTypes.push(mediaFile.type);
              console.log("Media uploaded successfully:", uploadResult.url);
            } else {
              console.error("Failed to upload media:", uploadResult.message);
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

      // Handle profile images
      if (selectedProfileImages && selectedProfileImages.length > 0) {
        console.log("Adding", selectedProfileImages.length, "profile images");
        selectedProfileImages.forEach(img => {
          mediaUrls.push(img.url);
          mediaTypes.push('image');
        });
      }

      // Handle embed URL
      if (data.embedUrl && data.embedUrl.trim() !== "" && isEmbedValid) {
        console.log("Adding embed URL:", data.embedUrl);
        // For embeds, we'll store the URL in a special way
        mediaUrls.push(data.embedUrl);
        mediaTypes.push('embed');
      }

      // Determine if post is premium
      const isPremium = data.pricingType === "subscription" || data.pricingType === "payPerPost";
      
      // Create the post data
      const postData = {
        caption: data.caption || '',
        mediaUrls,
        mediaTypes,
        isPremium,
        location: location || data.location || null,
        hashtags: hashtags.length > 0 ? hashtags : (data.hashtags || []),
        scheduledAt: scheduledFor ? scheduledFor.toISOString() : (data.scheduledFor ? data.scheduledFor.toISOString() : undefined),
        payPerPostPrice: data.pricingType === "payPerPost" ? data.payPerPostPrice : undefined,
        embedUrl: data.embedUrl && isEmbedValid ? data.embedUrl : undefined,
        embedPlatform: embedPlatform || undefined
      };

      console.log("Creating post with enhanced data:", postData);
      const result = await PostCreationService.createPost(postData, user.id);
      console.log("Post creation result:", result);
      
      if (result.success) {
        console.log("Post created successfully:", result.post);
        
        // Clear form data manually
        form.setValues({
          caption: "",
          mediaFiles: [],
          embedUrl: "",
          profileImages: [],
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
        setSelectedProfileImages([]);
        setIsEmbedValid(false);
        setEmbedPlatform('');
        
        // Show success message
        toast.success("Post created successfully! 🎉", {
          description: "Your post has been published and is now visible to your followers.",
          duration: 4000,
        });
        
        // Navigate to the main feed to see the new post
        router.push("/feed");
      } else {
        console.error("Failed to create post:", result.message);
        toast.error("Failed to create post", {
          description: result.message,
          duration: 5000,
        });
      }
    } catch (error) {
      console.error("Error creating post:", error);
      toast.error("Error creating post", {
        description: "An unexpected error occurred. Please try again.",
        duration: 5000,
      });
    } finally {
      setIsSubmitting(false);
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
      profileImages: draftContent.profileImages || [],
      pricingType: draftContent.pricingType || "free",
      payPerPostPrice: draftContent.payPerPostPrice,
      mediaFiles: draftContent.mediaFiles || [],
      hashtags: draftContent.hashtags || [],
      location: draftContent.location || "",
      scheduledFor: draftContent.scheduledFor
    });
    
    if (draftContent.mediaFiles) {
      setMediaFiles(draftContent.mediaFiles);
    }
    if (draftContent.profileImages) {
      setSelectedProfileImages(draftContent.profileImages);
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
    } else if (draftContent.profileImages && draftContent.profileImages.length > 0) {
      setUploadTab("profile");
    } else if (draftContent.mediaFiles && draftContent.mediaFiles.length > 0) {
      setUploadTab("upload");
    }
  };

  const handleSaveDraft = () => {
    console.log("Draft saved!");
    // The DraftManager component handles the actual saving
  };

  const getCurrentDraft = () => ({
    caption: form.values.caption,
    embedUrl: form.values.embedUrl,
    profileImages: selectedProfileImages,
    pricingType: form.values.pricingType,
    payPerPostPrice: form.values.payPerPostPrice,
    mediaFiles,
    hashtags,
    location,
    scheduledFor,
    embedPlatform,
    isEmbedValid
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
                      ) : selectedProfileImages.length > 0 ? (
                        <>
                          <ImageIcon size={24} />
                          <span>Profile Images ({selectedProfileImages.length} selected)</span>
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
                    ) : selectedProfileImages.length > 0 ? (
                      <>
                        <ImageIcon size={24} />
                        <span>Full Profile Images ({selectedProfileImages.length} images)</span>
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
        
        {/* Debug/Test Section */}
        <div style={{ marginBottom: "20px", padding: "10px", border: "1px solid #ccc", borderRadius: "5px" }}>
          <h3>Debug Tools</h3>
          <p>User: {user ? `${user.username} (${user.id})` : "Not logged in"}</p>
          <Button 
            type="button" 
            onClick={handleTestPost} 
            disabled={isSubmitting || !user}
            style={{ marginRight: "10px" }}
          >
            {isSubmitting ? "Creating..." : "Create Test Post"}
          </Button>
        </div>
        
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
        />

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className={styles.form}>
            <div className={styles.mediaSection}>
              <div className={styles.tabs}>
                <button type="button" onClick={() => setUploadTab("upload")} className={`${styles.tab} ${uploadTab === 'upload' ? styles.activeTab : ''}`}>
                  <UploadCloud size={16} /> Upload Media
                </button>
                <button type="button" onClick={() => setUploadTab("profile")} className={`${styles.tab} ${uploadTab === 'profile' ? styles.activeTab : ''}`}>
                  <ImageIcon size={16} /> Profile Images
                </button>
                <button type="button" onClick={() => setUploadTab("embed")} className={`${styles.tab} ${uploadTab === 'embed' ? styles.activeTab : ''}`}>
                  <Link2 size={16} /> Social Media Embed
                </button>
              </div>

              {uploadTab === 'upload' ? (
                <MediaUploader
                  files={mediaFiles}
                  onFilesChange={(files) => {
                    setMediaFiles(files);
                    form.setValues(prev => ({ ...prev, mediaFiles: files }));
                    // Clear other media types when uploading files
                    if (files.length > 0) {
                      form.setValues(prev => ({ ...prev, embedUrl: "", profileImages: [] }));
                      setSelectedProfileImages([]);
                    }
                  }}
                  maxFiles={10}
                  maxFileSize={100}
                  showArrangement={true}
                  showEditingTools={true}
                />
              ) : uploadTab === 'profile' ? (
                <ProfileImageSelector
                  selectedImages={selectedProfileImages}
                  onImagesSelected={(images) => {
                    setSelectedProfileImages(images);
                    form.setValues(prev => ({ ...prev, profileImages: images }));
                    // Clear other media types when selecting profile images
                    if (images.length > 0) {
                      setMediaFiles([]);
                      form.setValues(prev => ({ ...prev, mediaFiles: [], embedUrl: "" }));
                    }
                  }}
                  maxSelection={5}
                  className={styles.profileImageSelector}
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
                          if (newUrl.trim() !== "" && (mediaFiles.length > 0 || selectedProfileImages.length > 0)) {
                            setMediaFiles([]);
                            setSelectedProfileImages([]);
                            form.setValues(prev => ({ ...prev, mediaFiles: [], profileImages: [] }));
                          }
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                    
                    <SocialMediaEmbed
                      url={form.values.embedUrl}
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

            <FormItem name="caption">
              <FormLabel>Caption</FormLabel>
              <FormControl>
                <RichTextEditor
                  value={form.values.caption}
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

            {canCreatePremium && (
              <div className={styles.pricingSection}>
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

            <div className={styles.actions}>
              <Button type="button" variant="outline" onClick={() => router.back()} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button 
                type="button" 
                variant="outline" 
                onClick={async () => {
                  // Direct database test
                  console.log("Testing database connection...");
                  try {
                    const { supabase } = await import('../../supabase/client');
                    console.log("Supabase client imported successfully");
                    
                    // Test if user is authenticated
                    const { data: { user }, error: authError } = await supabase.auth.getUser();
                    console.log("Current user:", user, "Auth error:", authError);
                    
                    if (user) {
                      // Try to create a test post directly
                      const testPost = {
                        user_id: user.id,
                        caption: 'Test post from button',
                        media_urls: [],
                        media_types: [],
                        is_premium: false,
                        location: null,
                        hashtags: [],
                        scheduled_at: null
                      };
                      
                      console.log("Attempting to insert test post:", testPost);
                      const { data, error } = await supabase
                        .from('posts')
                        .insert([testPost])
                        .select()
                        .single();
                      
                      console.log("Insert result:", { data, error });
                      if (error) {
                        alert("Database error: " + error.message);
                      } else {
                        alert("Test post created successfully!");
                      }
                    } else {
                      alert("User not authenticated");
                    }
                  } catch (err) {
                    console.error("Error in test:", err);
                    alert("Error: " + err.message);
                  }
                }} 
                disabled={isSubmitting}
              >
                Direct DB Test
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Posting..." : "Create Post"}
              </Button>
            </div>
          </form>
        </Form>
      </div>
    </>
  );
};

export default NewPostPage;