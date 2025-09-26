"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "./Tabs";
import { PostCard } from "./PostCard";
import { Lock } from "lucide-react";
import { canAccessPremiumContent } from "../helpers/UserPlanUtils";

import { useAuth } from "../helpers/useAuth";
import styles from "./ProfileTabs.module.css";

interface User {
  id: number;
  username: string;
  displayName: string;
  avatarUrl: string;
  bannerUrl: string;
  plan: "free" | "pro" | "elite";
  bio?: string;
  location?: string;
  joinedDate: string;
  interests: string[];
  socialLinks: {
    instagram?: string;
    tiktok?: string;
    youtube?: string;
    twitter?: string;
  };
}

interface ProfileTabsProps {
  user: User;
  currentUser: ReturnType<typeof useAuth>['user'];
  className?: string;
}

const posts = [
  {
    id: "p1",
    caption: "Behind the scenes of my latest photoshoot in downtown LA! 📸✨ #photography #behindthescenes",
    mediaUrl: "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1764&q=80",
    contentType: "subscription" as const,
    location: "Los Angeles, CA",
    timestamp: "2023-06-23T12:00:00Z",
    likes: 245,
    comments: 32,
  },
  {
    id: "p2",
    caption: "Just finished this new artwork! What do you think? 🎨 #art #digitalart",
    mediaUrl: "https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1745&q=80",
    contentType: "free" as const,
    location: "New York, NY",
    timestamp: "2023-06-22T15:30:00Z",
    likes: 189,
    comments: 27,
  },
  {
    id: "p3",
    caption: "Exclusive travel tips for my ELITE subscribers! This hidden beach in Bali is absolutely magical 🏝️ #travel #bali #exclusive",
    mediaUrl: "https://images.unsplash.com/photo-1520454974749-611b7248ffdb?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1887&q=80",
    contentType: "pay-per-post" as const,
    postPrice: 25,
    location: "Bali, Indonesia",
    timestamp: "2023-06-21T09:15:00Z",
    likes: 312,
    comments: 45,
  }
];

const PremiumPaywall = () => (
  <div className={styles.paywall}>
    <Lock size={48} className={styles.paywallIcon} />
    <h3 className={styles.paywallTitle}>This content is for subscribers</h3>
    <p className={styles.paywallText}>Upgrade your plan to view premium posts and photos from this creator.</p>
  </div>
);

export const ProfileTabs = ({ user, currentUser, className }: ProfileTabsProps) => {
  if (!currentUser) return null;

  const canAccess = canAccessPremiumContent(currentUser.plan, user.plan);

  const creatorForPost = {
    id: String(user.id),
    username: user.username,
    displayName: user.displayName,
    plan: user.plan,
    avatarUrl: user.avatarUrl,
    monthlySubscriptionPrice: user.plan === "pro" ? 9.99 : user.plan === "elite" ? 19.99 : undefined,
  };

  // All posts are valid with the new contentType format
  const validPosts = posts;

  return (
    <Tabs defaultValue="posts" className={`${styles.container} ${className}`}>
      <TabsList>
        <TabsTrigger value="posts">Posts</TabsTrigger>
        <TabsTrigger value="photos">Photos</TabsTrigger>
        <TabsTrigger value="premium">Premium</TabsTrigger>
        <TabsTrigger value="about">About</TabsTrigger>
      </TabsList>
      <TabsContent value="posts" className={styles.content}>
        <div className={styles.grid}>
          {validPosts.filter(p => p.contentType === "free").map(post => (
            <PostCard key={post.id} post={post} creator={creatorForPost} />
          ))}
        </div>
      </TabsContent>
      <TabsContent value="photos" className={styles.content}>
        <div className={styles.grid}>
          {/* Filter for photo-type posts */}
          <p className={styles.comingSoon}>Photo grid coming soon.</p>
        </div>
      </TabsContent>
      <TabsContent value="premium" className={styles.content}>
        {canAccess ? (
          <div className={styles.grid}>
            {validPosts.filter(p => p.contentType !== "free").map(post => (
              <PostCard key={post.id} post={post} creator={creatorForPost} />
            ))}
          </div>
        ) : (
          <PremiumPaywall />
        )}
      </TabsContent>
      <TabsContent value="about" className={styles.content}>
        <div className={styles.aboutSection}>
          <h3 className={styles.aboutTitle}>About {user.displayName}</h3>
          <p>{user.bio}</p>
          <div className={styles.aboutDetails}>
            <p><strong>Location:</strong> {user.location || 'Not specified'}</p>
            <p><strong>Joined:</strong> {user.joinedDate}</p>
            <p><strong>Interests:</strong> {user.interests.join(', ')}</p>
          </div>
        </div>
      </TabsContent>
    </Tabs>
  );
};
