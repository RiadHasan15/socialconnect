"use client";

import Head from "next/head";
import { useRouter } from "next/router";
import { UserProfile } from "../../components/UserProfile";
import { Skeleton } from "../../components/Skeleton";
import { useProfile } from "../../helpers/useProfile";
import styles from "./[username].module.css";

const ProfileSkeleton = () => (
  <div className={styles.skeletonContainer}>
    <Skeleton className={styles.skeletonBanner} />
    <div className={styles.skeletonHeader}>
      <Skeleton className={styles.skeletonAvatar} />
      <div className={styles.skeletonInfo}>
        <Skeleton style={{ width: '200px', height: '2rem' }} />
        <Skeleton style={{ width: '150px', height: '1rem', marginTop: '0.5rem' }} />
      </div>
    </div>
    <div className={styles.skeletonTabs}>
      <Skeleton style={{ width: '80px', height: '2.5rem' }} />
      <Skeleton style={{ width: '80px', height: '2.5rem' }} />
      <Skeleton style={{ width: '80px', height: '2.5rem' }} />
    </div>
    <div className={styles.skeletonContent}>
      <Skeleton style={{ height: '200px' }} />
    </div>
  </div>
);

export default function ProfilePage() {
  const router = useRouter();
  const { username } = router.query;

  if (!username || typeof username !== "string") {
    return <ProfileSkeleton />;
  }

  const { data: user, isLoading, error } = useProfile(username);

  if (isLoading) {
    return <ProfileSkeleton />;
  }

  if (error) {
    return (
      <div className={styles.errorState}>
        <h2>Could not load profile</h2>
        <p>The user "{username}" may not exist or there was a server error.</p>
      </div>
    );
  }

  if (!user) {
    return (
       <div className={styles.errorState}>
        <h2>User not found</h2>
        <p>The user profile for "{username}" could not be found.</p>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>{user?.displayName || user?.username || 'Profile'} - Tip</title>
        <meta name="description" content={`View ${user?.displayName || user?.username || 'this user'}'s profile on Tip`} />
      </Head>
      <UserProfile user={user as any} />
    </>
  );
} 