"use client";

import { useQuery } from "@tanstack/react-query";
import { Helmet } from "react-helmet";
import Link from "next/link";
import { Trophy } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "../components/Avatar";
import { Badge } from "../components/Badge";
import { Skeleton } from "../components/Skeleton";
import { getUserPlanBadge, UserPlan } from "../helpers/UserPlanUtils";
import { FeedDataService } from "../helpers/supabaseDataServices";
import styles from "./leaderboard.module.css";

type LeaderboardEntry = {
  rank: number;
  user: {
    id: string;
    username: string;
    displayName: string;
    avatarUrl: string;
    plan: UserPlan;
  };
  tipsEarned: number;
};

// Real Supabase leaderboard fetching
const fetchLeaderboard = async (): Promise<LeaderboardEntry[]> => {
  return await FeedDataService.getLeaderboard(20);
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
                  <AvatarFallback>{entry.user.displayName?.charAt(0) || entry.user.username?.charAt(0) || '?'}</AvatarFallback>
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