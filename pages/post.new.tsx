"use client";

import { useState } from "react";
import { Helmet } from "react-helmet";
import { useRouter } from "next/router";
import { UploadCloud, Link2, Image as ImageIcon, Video, Lock, Globe, DollarSign, Users, Eye, EyeOff } from "lucide-react";
import * as z from "zod";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import { Textarea } from "../components/Textarea";
import { Badge } from "../components/Badge";
import { 
  Form, 
  FormItem, 
  FormLabel, 
  FormControl, 
  FormDescription, 
  FormMessage, 
  useForm 
} from "../components/Form";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/Select";
import { useAuth } from "../helpers/useAuth";
import { getFeatureAvailability } from "../helpers/UserPlanUtils";
import styles from "./post.new.module.css";

const postSchema = z.object({
  caption: z.string().min(1, "Caption is required").max(2200, "Caption is too long"),
  mediaUrl: z.string().optional(),
  embedUrl: z.string().url("Please enter a valid URL").optional(),
  pricingType: z.enum(["free", "subscription", "payPerPost"]),
  payPerPostPrice: z.number().min(0.01, "Price must be at least $0.01").max(99.99, "Price cannot exceed $99.99").optional(),
}).refine(data => data.mediaUrl || data.embedUrl, {
  message: "Please upload a file or provide an embed link.",
  path: ["mediaUrl"],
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
  const canCreatePremium = user ? getFeatureAvailability(user.plan, "create_premium") : false;
  const [uploadTab, setUploadTab] = useState<"upload" | "embed">("upload");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  const form = useForm({
    defaultValues: {
      caption: "",
      mediaUrl: "",
      embedUrl: "",
      pricingType: "free" as const,
      payPerPostPrice: undefined,
    },
    schema: postSchema,
  });

  const watchPricingType = form.values.pricingType;
  const watchCaption = form.values.caption;

  const onSubmit = (data: PostFormData) => {
    setIsSubmitting(true);
    console.log("Submitting post:", data);
    // Simulate API call
    setTimeout(() => {
      setIsSubmitting(false);
      // In a real app, you would invalidate queries and navigate
      // to the new post or the user's profile.
      router.push("/");
    }, 1500);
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
                      <ImageIcon size={24} />
                      <span>Media content</span>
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
                    <ImageIcon size={24} />
                    <span>Full media content</span>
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

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className={styles.form}>
            <div className={styles.mediaSection}>
              <div className={styles.tabs}>
                <button type="button" onClick={() => setUploadTab("upload")} className={`${styles.tab} ${uploadTab === 'upload' ? styles.activeTab : ''}`}>
                  <UploadCloud size={16} /> Upload Media
                </button>
                <button type="button" onClick={() => setUploadTab("embed")} className={`${styles.tab} ${uploadTab === 'embed' ? styles.activeTab : ''}`}>
                  <Link2 size={16} /> Embed from URL
                </button>
              </div>

              {uploadTab === 'upload' ? (
                <div className={styles.uploadBox}>
                  <ImageIcon size={48} className={styles.uploadIcon} />
                  <Video size={48} className={styles.uploadIcon} />
                  <p className={styles.uploadText}>Drag & drop or click to upload</p>
                  <p className={styles.uploadSubtext}>Image or Video</p>
                  <Input 
                    type="file" 
                    className={styles.fileInput}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        form.setValues(prev => ({ ...prev, mediaUrl: URL.createObjectURL(file) }));
                      }
                    }}
                  />
                </div>
              ) : (
                <FormItem name="embedUrl">
                  <div className={styles.embedBox}>
                    <FormLabel>Paste URL (TikTok, YouTube, etc.)</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="https://..." 
                        value={form.values.embedUrl}
                        onChange={(e) => form.setValues(prev => ({ ...prev, embedUrl: e.target.value }))}
                      />
                    </FormControl>
                    <FormMessage />
                  </div>
                </FormItem>
              )}
            </div>

            <FormItem name="caption">
              <FormLabel>Caption</FormLabel>
              <FormControl>
                <Textarea 
                  placeholder="Write something about your post..."
                  value={form.values.caption}
                  onChange={(e) => form.setValues(prev => ({ ...prev, caption: e.target.value }))}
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