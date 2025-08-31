"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuth, requestCreatorModeApproval } from "../helpers/useAuth";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import { Textarea } from "../components/Textarea";
import { Switch } from "../components/Switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/Tabs";
import { PricingTiers } from "../components/PricingTiers";
import { Separator } from "../components/Separator";
import { toast } from "sonner";
import { useState, useRef } from "react";
import { DollarSign, Users, Eye, TrendingUp, Award, Settings } from "lucide-react";
import styles from "./settings.module.css";

const profileSchema = z.object({
  displayName: z.string().min(2, "Display name must be at least 2 characters"),
  username: z.string().min(3, "Username must be at least 3 characters"),
  bio: z.string().max(160, "Bio cannot exceed 160 characters").optional(),
  location: z.string().optional(),
});

const socialLinksSchema = z.object({
  instagram: z.string().url().or(z.literal("")).optional(),
  tiktok: z.string().url().or(z.literal("")).optional(),
  youtube: z.string().url().or(z.literal("")).optional(),
  twitter: z.string().url().or(z.literal("")).optional(),
  linkedin: z.string().url().or(z.literal("")).optional(),
  facebook: z.string().url().or(z.literal("")).optional(),
  twitch: z.string().url().or(z.literal("")).optional(),
  snapchat: z.string().url().or(z.literal("")).optional(),
  pinterest: z.string().url().or(z.literal("")).optional(),
  discord: z.string().url().or(z.literal("")).optional(),
});

const creatorSettingsSchema = z.object({
  monthlySubscriptionPrice: z.number().min(0.99, "Minimum price is $0.99").max(99.99, "Maximum price is $99.99"),
  creatorBio: z.string().max(300, "Creator bio cannot exceed 300 characters").optional(),
  isVerifiedCreator: z.boolean(),
  enableSubscriptions: z.boolean(),
});

type ProfileFormValues = z.infer<typeof profileSchema>;
type SocialLinksFormValues = z.infer<typeof socialLinksSchema>;
type CreatorSettingsFormValues = z.infer<typeof creatorSettingsSchema>;

export default function SettingsPage() {
  const { user, updateCreatorPricing, updateSocialLinks } = useAuth();
  const [isCreatorMode, setIsCreatorMode] = useState(user?.isCreator || false);
  const [isUpdatingPricing, setIsUpdatingPricing] = useState(false);
  const [verificationStatus, setVerificationStatus] = useState<'none' | 'pending' | 'verified'>(user?.verificationStatus || 'none');
  const [verificationFile, setVerificationFile] = useState<File | null>(null);
  const [isSubmittingVerification, setIsSubmittingVerification] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const profileForm = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      displayName: user?.displayName || "",
      username: user?.username || "",
      bio: user?.bio || "",
      location: user?.location || "",
    },
  });

  const socialLinksForm = useForm<SocialLinksFormValues>({
    resolver: zodResolver(socialLinksSchema),
    defaultValues: {
      instagram: user?.social_links?.instagram || "",
      tiktok: user?.social_links?.tiktok || "",
      youtube: user?.social_links?.youtube || "",
      twitter: user?.social_links?.twitter || "",
      linkedin: user?.social_links?.linkedin || "",
      facebook: user?.social_links?.facebook || "",
      twitch: user?.social_links?.twitch || "",
      snapchat: user?.social_links?.snapchat || "",
      pinterest: user?.social_links?.pinterest || "",
      discord: user?.social_links?.discord || "",
    },
  });

  const creatorSettingsForm = useForm<CreatorSettingsFormValues>({
    resolver: zodResolver(creatorSettingsSchema),
    defaultValues: {
      monthlySubscriptionPrice: user?.monthlySubscriptionPrice || 9.99,
      creatorBio: user?.bio || "",
      isVerifiedCreator: false, // This would come from backend
      enableSubscriptions: user?.isCreator || false,
    },
  });

  const onProfileSubmit = (data: ProfileFormValues) => {
    console.log("Profile updated:", data);
    toast.success("Profile updated successfully!");
  };

  const onSocialLinksSubmit = async (data: SocialLinksFormValues) => {
    try {
      const result = await updateSocialLinks(data);
      if (result.success) {
        toast.success("Social links updated successfully!");
      } else {
        toast.error(result.message || "Failed to update social links");
      }
    } catch (error) {
      console.error("Error updating social links:", error);
      toast.error("Failed to update social links");
    }
  };

  const onCreatorSettingsSubmit = async (data: CreatorSettingsFormValues) => {
    setIsUpdatingPricing(true);
    try {
      const result = await updateCreatorPricing(data.monthlySubscriptionPrice);
      if (result.success) {
        toast.success("Creator settings updated successfully!");
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      toast.error("Failed to update creator settings");
    } finally {
      setIsUpdatingPricing(false);
    }
  };

  const handleCreatorModeToggle = async (enabled: boolean) => {
    setIsCreatorMode(enabled);
    if (enabled) {
      if (user) {
        const result = await requestCreatorModeApproval(user.id, user.username) as { success: boolean; message: string };
        toast.info(result.message);
      }
      console.log("Creator mode: request sent for approval");
    } else {
      toast.success("Creator mode disabled!");
      console.log("Creator mode: disabled");
    }
  };

  if (!user) {
    return <div>Loading...</div>;
  }

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <h1 className={styles.title}>Settings</h1>
        <p className={styles.subtitle}>Manage your account and preferences</p>
      </header>

      <Tabs defaultValue="profile" className={styles.tabs}>
        <TabsList className={styles.tabsList}>
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="socials">Social Links</TabsTrigger>
          <TabsTrigger value="creator">Creator</TabsTrigger>
          <TabsTrigger value="subscription">Subscription</TabsTrigger>
          <TabsTrigger value="privacy">Privacy</TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className={styles.tabContent}>
          <form onSubmit={profileForm.handleSubmit(onProfileSubmit)} className={styles.form}>
            <div className={styles.formSection}>
              <h2 className={styles.sectionTitle}>Public Profile</h2>
              <p className={styles.sectionDescription}>This information will be displayed on your profile.</p>
            </div>
            <div className={styles.formField}>
              <label htmlFor="displayName">Display Name</label>
              <Input id="displayName" {...profileForm.register("displayName")} />
              {profileForm.formState.errors.displayName && <p className={styles.error}>{profileForm.formState.errors.displayName.message}</p>}
            </div>
            <div className={styles.formField}>
              <label htmlFor="username">Username</label>
              <Input id="username" {...profileForm.register("username")} />
              {profileForm.formState.errors.username && <p className={styles.error}>{profileForm.formState.errors.username.message}</p>}
            </div>
            <div className={styles.formField}>
              <label htmlFor="bio">Bio</label>
              <Textarea id="bio" {...profileForm.register("bio")} />
              {profileForm.formState.errors.bio && <p className={styles.error}>{profileForm.formState.errors.bio.message}</p>}
            </div>
            <div className={styles.formField}>
              <label htmlFor="location">Location</label>
              <Input id="location" {...profileForm.register("location")} />
              {profileForm.formState.errors.location && <p className={styles.error}>{profileForm.formState.errors.location.message}</p>}
            </div>
            <div className={styles.formSection}>
              <h2 className={styles.sectionTitle}>Request Verification</h2>
              <p className={styles.sectionDescription}>Upload a selfie with your government-issued ID to request verification. This will be reviewed by our admin team. (TODO: Integrate with Supabase for real file storage and admin review)</p>
              {verificationStatus === 'verified' ? (
                <div className={styles.verifiedBadge}>
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="10" cy="10" r="10" fill="#21cbf3"/><path d="M6 10.5l3 3 5-5" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  Verified &mdash; Withdraw limitations lifted
                </div>
              ) : verificationStatus === 'pending' ? (
                <div className={styles.pendingBadge}>Verification Pending (Withdraw limitations in place)</div>
              ) : (
                <>
                  <input
                    type="file"
                    accept="image/*"
                    ref={fileInputRef}
                    style={{ display: 'none' }}
                    onChange={e => {
                      if (e.target.files && e.target.files[0]) {
                        setVerificationFile(e.target.files[0]);
                      }
                    }}
                  />
                  <Button type="button" onClick={() => fileInputRef.current?.click()} className={styles.uploadButton}>
                    {verificationFile ? 'Change File' : 'Upload Selfie with ID'}
                  </Button>
                  {verificationFile && <span className={styles.fileName}>{verificationFile.name}</span>}
                  <Button
                    type="button"
                    onClick={async () => {
                      if (!verificationFile) return;
                      setIsSubmittingVerification(true);
                      // MOCK: Simulate sending to admin
                      setTimeout(() => {
                        setVerificationStatus('pending');
                        setIsSubmittingVerification(false);
                        setVerificationFile(null);
                        toast.info('Verification request sent to admin.');
                      }, 1200);
                    }}
                    disabled={!verificationFile || isSubmittingVerification}
                    className={styles.submitButton}
                  >
                    {isSubmittingVerification ? 'Submitting...' : 'Submit for Verification'}
                  </Button>
                </>
              )}
            </div>
            <div className={styles.formActions}>
              <Button type="submit" disabled={profileForm.formState.isSubmitting}>
                {profileForm.formState.isSubmitting ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </form>
        </TabsContent>

        <TabsContent value="socials" className={styles.tabContent}>
          <form onSubmit={socialLinksForm.handleSubmit(onSocialLinksSubmit)} className={styles.form}>
            <div className={styles.formSection}>
              <h2 className={styles.sectionTitle}>Social Media Links</h2>
              <p className={styles.sectionDescription}>Add your social media profiles to your page.</p>
            </div>
            <div className={styles.formField}>
              <label htmlFor="instagram">Instagram</label>
              <Input id="instagram" placeholder="https://instagram.com/username" {...socialLinksForm.register("instagram")} />
              {socialLinksForm.formState.errors.instagram && <p className={styles.error}>{socialLinksForm.formState.errors.instagram.message}</p>}
            </div>
            <div className={styles.formField}>
              <label htmlFor="tiktok">TikTok</label>
              <Input id="tiktok" placeholder="https://tiktok.com/@username" {...socialLinksForm.register("tiktok")} />
              {socialLinksForm.formState.errors.tiktok && <p className={styles.error}>{socialLinksForm.formState.errors.tiktok.message}</p>}
            </div>
            <div className={styles.formField}>
              <label htmlFor="youtube">YouTube</label>
              <Input id="youtube" placeholder="https://youtube.com/c/channel" {...socialLinksForm.register("youtube")} />
              {socialLinksForm.formState.errors.youtube && <p className={styles.error}>{socialLinksForm.formState.errors.youtube.message}</p>}
            </div>
            <div className={styles.formField}>
              <label htmlFor="twitter">Twitter / X</label>
              <Input id="twitter" placeholder="https://twitter.com/username" {...socialLinksForm.register("twitter")} />
              {socialLinksForm.formState.errors.twitter && <p className={styles.error}>{socialLinksForm.formState.errors.twitter.message}</p>}
            </div>
            <div className={styles.formField}>
              <label htmlFor="linkedin">LinkedIn</label>
              <Input id="linkedin" placeholder="https://linkedin.com/in/username" {...socialLinksForm.register("linkedin")} />
              {socialLinksForm.formState.errors.linkedin && <p className={styles.error}>{socialLinksForm.formState.errors.linkedin.message}</p>}
            </div>
            <div className={styles.formField}>
              <label htmlFor="facebook">Facebook</label>
              <Input id="facebook" placeholder="https://facebook.com/username" {...socialLinksForm.register("facebook")} />
              {socialLinksForm.formState.errors.facebook && <p className={styles.error}>{socialLinksForm.formState.errors.facebook.message}</p>}
            </div>
            <div className={styles.formField}>
              <label htmlFor="twitch">Twitch</label>
              <Input id="twitch" placeholder="https://twitch.tv/username" {...socialLinksForm.register("twitch")} />
              {socialLinksForm.formState.errors.twitch && <p className={styles.error}>{socialLinksForm.formState.errors.twitch.message}</p>}
            </div>
            <div className={styles.formField}>
              <label htmlFor="snapchat">Snapchat</label>
              <Input id="snapchat" placeholder="https://snapchat.com/add/username" {...socialLinksForm.register("snapchat")} />
              {socialLinksForm.formState.errors.snapchat && <p className={styles.error}>{socialLinksForm.formState.errors.snapchat.message}</p>}
            </div>
            <div className={styles.formField}>
              <label htmlFor="pinterest">Pinterest</label>
              <Input id="pinterest" placeholder="https://pinterest.com/username" {...socialLinksForm.register("pinterest")} />
              {socialLinksForm.formState.errors.pinterest && <p className={styles.error}>{socialLinksForm.formState.errors.pinterest.message}</p>}
            </div>
            <div className={styles.formField}>
              <label htmlFor="discord">Discord</label>
              <Input id="discord" placeholder="https://discord.gg/serverid" {...socialLinksForm.register("discord")} />
              {socialLinksForm.formState.errors.discord && <p className={styles.error}>{socialLinksForm.formState.errors.discord.message}</p>}
            </div>
            <div className={styles.formActions}>
              <Button type="submit" disabled={socialLinksForm.formState.isSubmitting}>
                {socialLinksForm.formState.isSubmitting ? "Saving..." : "Save Links"}
              </Button>
            </div>
          </form>
        </TabsContent>

        <TabsContent value="creator" className={styles.tabContent}>
          <div className={styles.formSection}>
            <h2 className={styles.sectionTitle}>Creator Settings</h2>
            <p className={styles.sectionDescription}>Manage your creator profile and monetization settings.</p>
          </div>

          {/* Creator Mode Toggle */}
          <div className={styles.creatorToggle}>
            <div className={styles.toggleField}>
              <div className={styles.toggleInfo}>
                <h3>Creator Mode</h3>
                <p>Enable creator mode to start monetizing your content and build a subscriber base.</p>
              </div>
              <Switch checked={isCreatorMode} onCheckedChange={handleCreatorModeToggle} />
            </div>
            {user.creatorModeStatus === 'pending' && (
              <div className={styles.creatorStatusPending}>Pending admin approval</div>
            )}
            {user.creatorModeStatus === 'approved' && (
              <div className={styles.creatorStatusApproved}>Creator mode approved</div>
            )}
          </div>

          {isCreatorMode && (
            <>
              <Separator className={styles.separator} />

              {/* Earnings Overview */}
              <div className={styles.earningsOverview}>
                <h3 className={styles.overviewTitle}>Earnings Overview</h3>
                <div className={styles.statsGrid}>
                  <div className={styles.statCard}>
                    <div className={styles.statIcon}>
                      <DollarSign size={20} />
                    </div>
                    <div className={styles.statContent}>
                      <p className={styles.statLabel}>Total Revenue</p>
                      <p className={styles.statValue}>${user.subscriptionRevenue?.toFixed(2) || "0.00"}</p>
                    </div>
                  </div>
                  <div className={styles.statCard}>
                    <div className={styles.statIcon}>
                      <Users size={20} />
                    </div>
                    <div className={styles.statContent}>
                      <p className={styles.statLabel}>Active Subscribers</p>
                      <p className={styles.statValue}>12</p>
                    </div>
                  </div>
                  <div className={styles.statCard}>
                    <div className={styles.statIcon}>
                      <Eye size={20} />
                    </div>
                    <div className={styles.statContent}>
                      <p className={styles.statLabel}>Profile Views</p>
                      <p className={styles.statValue}>1,234</p>
                    </div>
                  </div>
                  <div className={styles.statCard}>
                    <div className={styles.statIcon}>
                      <TrendingUp size={20} />
                    </div>
                    <div className={styles.statContent}>
                      <p className={styles.statLabel}>Growth Rate</p>
                      <p className={styles.statValue}>+15%</p>
                    </div>
                  </div>
                </div>
              </div>

              <Separator className={styles.separator} />

              {/* Creator Settings Form */}
              <form onSubmit={creatorSettingsForm.handleSubmit(onCreatorSettingsSubmit)} className={styles.form}>
                <div className={styles.formSection}>
                  <h3 className={styles.sectionTitle}>Monetization Settings</h3>
                  <p className={styles.sectionDescription}>Configure your subscription pricing and creator profile.</p>
                </div>

                <div className={styles.formField}>
                  <label htmlFor="monthlySubscriptionPrice">Monthly Subscription Price (USD)</label>
                  <Input 
                    id="monthlySubscriptionPrice" 
                    type="number" 
                    step="0.01"
                    min="0.99"
                    max="99.99"
                    {...creatorSettingsForm.register("monthlySubscriptionPrice", { valueAsNumber: true })} 
                  />
                  {creatorSettingsForm.formState.errors.monthlySubscriptionPrice && 
                    <p className={styles.error}>{creatorSettingsForm.formState.errors.monthlySubscriptionPrice.message}</p>
                  }
                  <p className={styles.fieldHint}>Set your monthly subscription price. Minimum $0.99, maximum $99.99.</p>
                </div>

                <div className={styles.formField}>
                  <label htmlFor="creatorBio">Creator Bio</label>
                  <Textarea 
                    id="creatorBio" 
                    placeholder="Tell your audience what makes your content special..."
                    {...creatorSettingsForm.register("creatorBio")} 
                  />
                  {creatorSettingsForm.formState.errors.creatorBio && 
                    <p className={styles.error}>{creatorSettingsForm.formState.errors.creatorBio.message}</p>
                  }
                  <p className={styles.fieldHint}>This will be displayed prominently on your creator profile.</p>
                </div>

                <div className={styles.toggleField}>
                  <div className={styles.toggleInfo}>
                    <h4>Enable Subscriptions</h4>
                    <p>Allow users to subscribe to your content for exclusive access.</p>
                  </div>
                  <Switch {...creatorSettingsForm.register("enableSubscriptions")} />
                </div>

                <Separator className={styles.separator} />

                <div className={styles.formSection}>
                  <h3 className={styles.sectionTitle}>Creator Verification</h3>
                  <p className={styles.sectionDescription}>Verification helps build trust with your audience.</p>
                </div>

                <div className={styles.verificationCard}>
                  <div className={styles.verificationIcon}>
                    <Award size={24} />
                  </div>
                  <div className={styles.verificationContent}>
                    <h4>Creator Verification Badge</h4>
                    <p>Get verified to show your audience that you're a legitimate creator. Verification requires meeting certain criteria and may take 3-5 business days to process.</p>
                    <Button variant="outline" size="sm">
                      Apply for Verification
                    </Button>
                  </div>
                </div>

                <div className={styles.formActions}>
                  <Button type="submit" disabled={isUpdatingPricing}>
                    {isUpdatingPricing ? "Updating..." : "Save Creator Settings"}
                  </Button>
                </div>
              </form>
            </>
          )}
        </TabsContent>

        <TabsContent value="subscription" className={styles.tabContent}>
           <div className={styles.formSection}>
              <h2 className={styles.sectionTitle}>Your Subscription</h2>
              <p className={styles.sectionDescription}>Manage your current plan and billing details.</p>
            </div>
            <div className={styles.currentPlan}>
              <h3>Your current plan is <span className={styles.planName}>{user.plan ? user.plan.toUpperCase() : "Unknown"}</span>.</h3>
              <p>You can upgrade your plan below to unlock more features.</p>
            </div>
            <Separator className={styles.separator} />
            <PricingTiers />
        </TabsContent>

        <TabsContent value="privacy" className={styles.tabContent}>
          <div className={styles.formSection}>
            <h2 className={styles.sectionTitle}>Privacy Settings</h2>
            <p className={styles.sectionDescription}>Control your privacy on the platform.</p>
          </div>
          <div className={styles.comingSoon}>
            <p>Privacy settings are coming soon!</p>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}