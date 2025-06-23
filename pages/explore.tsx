"use client";

import { useQuery } from "@tanstack/react-query";
import { Helmet } from "react-helmet";
import { Compass, Globe, Lock, Star, Users } from "lucide-react";
import { PostCard } from "../components/PostCard";
import { Skeleton } from "../components/Skeleton";
import { Button } from "../components/Button";
import { useAuth } from "../helpers/useAuth";
import { UserPlan } from "../helpers/UserPlanUtils";
import styles from "./explore.module.css";

// Dummy data for posts and creators
const dummyCreators = [
  { id: 1, username: "creatorqueen", displayName: "Creator Queen", plan: "elite" as UserPlan, avatarUrl: "/avatars/queen.jpg" },
  { id: 2, username: "digitalnomad", displayName: "Digital Nomad", plan: "pro" as UserPlan, avatarUrl: "/avatars/nomad.jpg" },
  { id: 3, username: "fitguru", displayName: "Fit Guru", plan: "pro" as UserPlan, avatarUrl: "/avatars/guru.jpg" },
  { id: 4, username: "artbyalex", displayName: "Alex Ray", plan: "elite" as UserPlan, avatarUrl: "/avatars/alex.jpg" },
  { id: 5, username: "codewizard", displayName: "Code Wizard", plan: "pro" as UserPlan, avatarUrl: "/avatars/wizard.jpg" },
  { id: 6, username: "foodiegal", displayName: "Foodie Gal", plan: "free" as UserPlan, avatarUrl: "/avatars/foodie.jpg" },
];

const dummyPosts = [
  { id: "p1", userId: 1, caption: "Behind the scenes of my latest shoot! ✨", mediaUrl: "/uploads/post1.jpg", contentType: "subscription" as const, location: "Los Angeles, CA", timestamp: "2025-06-23T12:00:00Z", likes: 1200, comments: 85 },
  { id: "p2", userId: 2, caption: "Exploring the beautiful landscapes of Bali.", mediaUrl: "/uploads/post2.jpg", contentType: "free" as const, location: "Bali, Indonesia", timestamp: "2025-06-23T11:30:00Z", likes: 850, comments: 42 },
  { id: "p3", userId: 3, caption: "My new workout routine is here! PRO members get early access.", mediaUrl: "/uploads/post3.jpg", contentType: "subscription" as const, location: "Miami, FL", timestamp: "2025-06-23T10:00:00Z", likes: 2300, comments: 150 },
  { id: "p4", userId: 4, caption: "Final touches on my new masterpiece. ELITE members get the full timelapse.", mediaUrl: "/uploads/post4.jpg", contentType: "pay-per-post" as const, postPrice: 75, location: "Paris, France", timestamp: "2025-06-22T18:45:00Z", likes: 5600, comments: 320 },
  { id: "p5", userId: 6, caption: "Just baked the most delicious cake! Recipe in the comments.", mediaUrl: "/uploads/post5.jpg", contentType: "free" as const, location: "New York, NY", timestamp: "2025-06-22T15:20:00Z", likes: 450, comments: 98 },
  { id: "p6", userId: 5, caption: "Just launched a new open-source project. Check it out on my profile!", mediaUrl: "/uploads/post6.jpg", contentType: "free" as const, location: "Berlin, Germany", timestamp: "2025-06-21T20:00:00Z", likes: 980, comments: 112 },
];

const fetchExploreFeed = async () => {
  await new Promise(resolve => setTimeout(resolve, 1200));
  const postsWithCreators = dummyPosts.map(post => {
    const creator = dummyCreators.find(c => c.id === post.userId)!;
    return {
      ...post,
      creator: {
        ...creator,
        monthlySubscriptionPrice: creator.plan === "pro" ? 9.99 : creator.plan === "elite" ? 19.99 : undefined,
      },
    };
  });
  return postsWithCreators;
};

const ExplorePage = () => {
  const { user: currentUser } = useAuth();
  const { data: feed, isLoading, isError } = useQuery({
    queryKey: ["exploreFeed"],
    queryFn: fetchExploreFeed,
  });

  return (
    <>
      <Helmet>
        <title>Explore | Tip</title>
        <meta name="description" content="Discover new creators and content on Tip." />
      </Helmet>
      <div className={styles.container}>
        <header className={styles.header}>
          <Compass size={32} className={styles.headerIcon} />
          <h1 className={styles.title}>Discover</h1>
          <p className={styles.subtitle}>Find new creators and content tailored for you.</p>
        </header>

        <div className={styles.filters}>
          <Button variant="primary"><Globe size={16} /> All</Button>
          <Button variant="outline"><Users size={16} /> Nearby</Button>
          <Button variant="outline"><Lock size={16} /> Premium Only</Button>
          <Button variant="outline"><Star size={16} /> PRO Creators</Button>
          <Button variant="outline"><Star size={16} /> ELITE Creators</Button>
        </div>

        <div className={styles.feedGrid}>
          {isLoading && (
            Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className={styles.skeletonCard}>
                <div className={styles.skeletonHeader}>
                  <Skeleton className={styles.skeletonAvatar} />
                  <div className={styles.skeletonUserInfo}>
                    <Skeleton style={{ width: '100px', height: '1rem' }} />
                    <Skeleton style={{ width: '70px', height: '0.8rem' }} />
                  </div>
                </div>
                <Skeleton className={styles.skeletonMedia} />
                <div className={styles.skeletonCaption}>
                  <Skeleton style={{ width: '90%', height: '0.9rem' }} />
                  <Skeleton style={{ width: '70%', height: '0.9rem' }} />
                </div>
              </div>
            ))
          )}

          {isError && (
            <div className={styles.errorState}>
              <p>Could not load the feed. Please try again later.</p>
            </div>
          )}

          {feed?.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              creator={post.creator}
            />
          ))}
        </div>
      </div>
    </>
  );
};

export default ExplorePage;