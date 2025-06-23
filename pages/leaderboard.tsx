"use client";

import { useQuery } from "@tanstack/react-query";
import { Helmet } from "react-helmet";
import Link from "next/link";
import { Trophy } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "../components/Avatar";
import { Badge } from "../components/Badge";
import { Skeleton } from "../components/Skeleton";
import { getUserPlanBadge, UserPlan } from "../helpers/UserPlanUtils";
import styles from "./leaderboard.module.css";

type LeaderboardEntry = {
  rank: number;
  user: {
    id: number;
    username: string;
    displayName: string;
    avatarUrl: string;
    plan: UserPlan;
  };
  tipsEarned: number;
};

// Dummy data simulating an API response
const dummyLeaderboardData: LeaderboardEntry[] = [
  { rank: 1, user: { id: 1, username: "creatorqueen", displayName: "Creator Queen", avatarUrl: "/avatars/queen.jpg", plan: "elite" }, tipsEarned: 12500 },
  { rank: 2, user: { id: 2, username: "digitalnomad", displayName: "Digital Nomad", avatarUrl: "/avatars/nomad.jpg", plan: "pro" }, tipsEarned: 9800 },
  { rank: 3, user: { id: 3, username: "fitguru", displayName: "Fit Guru", avatarUrl: "/avatars/guru.jpg", plan: "pro" }, tipsEarned: 8200 },
  { rank: 4, user: { id: 4, username: "artbyalex", displayName: "Alex Ray", avatarUrl: "/avatars/alex.jpg", plan: "elite" }, tipsEarned: 7500 },
  { rank: 5, user: { id: 5, username: "codewizard", displayName: "Code Wizard", avatarUrl: "/avatars/wizard.jpg", plan: "pro" }, tipsEarned: 6100 },
  { rank: 6, user: { id: 6, username: "foodiegal", displayName: "Foodie Gal", avatarUrl: "/avatars/foodie.jpg", plan: "free" }, tipsEarned: 4500 },
  { rank: 7, user: { id: 7, username: "travelbug", displayName: "Travel Bug", avatarUrl: "/avatars/travel.jpg", plan: "pro" }, tipsEarned: 3200 },
  { rank: 8, user: { id: 8, username: "musicianmax", displayName: "Max Power", avatarUrl: "/avatars/max.jpg", plan: "elite" }, tipsEarned: 2800 },
];

const fetchLeaderboard = async (): Promise<LeaderboardEntry[]> => {
  // Simulate network delay
  await new Promise(resolve => setTimeout(resolve, 1000));
  return dummyLeaderboardData;
};

const LeaderboardPage = () => {
  const { data: leaderboard, isLoading, isError } = useQuery({
    queryKey: ["leaderboard"],
    queryFn: fetchLeaderboard,
  });

  const renderRankBadge = (rank: number) => {
    let className = styles.rankBadge;
    if (rank === 1) className += ` ${styles.gold}`;
    if (rank === 2) className += ` ${styles.silver}`;
    if (rank === 3) className += ` ${styles.bronze}`;
    return <div className={className}>{rank}</div>;
  };

  return (
    <>
      <Helmet>
        <title>Leaderboard | Tip</title>
        <meta name="description" content="See the top earning creators on Tip this week." />
      </Helmet>
      <div className={styles.container}>
        <header className={styles.header}>
          <Trophy size={32} className={styles.headerIcon} />
          <h1 className={styles.title}>Top Earners</h1>
          <p className={styles.subtitle}>This week's most tipped creators</p>
        </header>

        <div className={styles.leaderboardList}>
          {isLoading && (
            Array.from({ length: 8 }).map((_, index) => (
              <div key={index} className={styles.skeletonItem}>
                <Skeleton className={styles.skeletonRank} />
                <Skeleton className={styles.skeletonAvatar} />
                <div className={styles.skeletonInfo}>
                  <Skeleton style={{ width: '120px', height: '1.2rem' }} />
                  <Skeleton style={{ width: '80px', height: '1rem' }} />
                </div>
                <Skeleton className={styles.skeletonTips} />
              </div>
            ))
          )}

          {isError && (
            <div className={styles.errorState}>
              <p>Could not load the leaderboard. Please try again later.</p>
            </div>
          )}

          {leaderboard?.map((entry) => {
            const planBadge = getUserPlanBadge(entry.user.plan);
            return (
              <Link href={`/profile/${entry.user.username}`} key={entry.rank} className={styles.leaderboardItem}>
                {renderRankBadge(entry.rank)}
                <Avatar className={styles.avatar}>
                  <AvatarImage src={entry.user.avatarUrl} alt={entry.user.displayName} />
                  <AvatarFallback>{entry.user.displayName.charAt(0)}</AvatarFallback>
                </Avatar>
                <div className={styles.userInfo}>
                  <span className={styles.displayName}>{entry.user.displayName}</span>
                  <span className={styles.username}>@{entry.user.username}</span>
                </div>
                <div className={styles.badges}>
                  {planBadge.label && (
                    <Badge 
                      variant={planBadge.variant} 
                      className={`${styles.planBadge} ${entry.user.plan === 'elite' ? styles.eliteBadge : ''}`}
                    >
                      {planBadge.label}
                    </Badge>
                  )}
                </div>
                <div className={styles.tipsInfo}>
                  <span className={styles.tipsAmount}>
                    ${entry.tipsEarned.toLocaleString()}
                  </span>
                  <span className={styles.tipsLabel}>earned</span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </>
  );
};

export default LeaderboardPage;