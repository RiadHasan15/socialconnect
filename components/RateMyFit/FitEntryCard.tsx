/**
 * Rate My Fit Entry Card Component
 * Displays a single outfit entry with like button and promo link
 */

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Heart, ExternalLink, MoreVertical, Flag } from 'lucide-react';
import type { FitEntryWithUser } from '../../types/rate-my-fit';
import styles from './FitEntryCard.module.css';

interface FitEntryCardProps {
  entry: FitEntryWithUser;
  showLikeButton?: boolean;
  showPromoLink?: boolean;
  onLike?: (entryId: string) => void;
  onUnlike?: (entryId: string) => void;
  onReport?: (entryId: string) => void;
  isAuthenticated?: boolean;
}

export const FitEntryCard: React.FC<FitEntryCardProps> = ({
  entry,
  showLikeButton = true,
  showPromoLink = true,
  onLike,
  onUnlike,
  onReport,
  isAuthenticated = false,
}) => {
  const [isLiked, setIsLiked] = useState(entry.user_has_liked || false);
  const [likeCount, setLikeCount] = useState(entry.like_count);
  const [isLoading, setIsLoading] = useState(false);
  const [showMenu, setShowMenu] = useState(false);

  const handleLikeClick = async () => {
    if (!isAuthenticated) {
      alert('Please sign in to like entries');
      return;
    }

    if (isLoading) return;

    setIsLoading(true);

    try {
      if (isLiked) {
        // Unlike
        if (onUnlike) {
          await onUnlike(entry.id);
        }
        setIsLiked(false);
        setLikeCount(prev => Math.max(0, prev - 1));
      } else {
        // Like
        if (onLike) {
          await onLike(entry.id);
        }
        setIsLiked(true);
        setLikeCount(prev => prev + 1);
      }
    } catch (error) {
      console.error('Failed to toggle like:', error);
      // Revert on error
      setIsLiked(!isLiked);
    } finally {
      setIsLoading(false);
    }
  };

  const handleReport = () => {
    if (onReport) {
      onReport(entry.id);
    }
    setShowMenu(false);
  };

  return (
    <div className={styles.card}>
      {/* Image */}
      <div className={styles.imageWrapper}>
        <Image
          src={entry.image_url_large}
          alt={`Outfit by ${entry.user.username}`}
          fill
          className={styles.image}
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          loading="lazy"
        />
        
        {/* Status Badge (for pending/moderation) */}
        {entry.status !== 'approved' && (
          <div className={`${styles.statusBadge} ${styles[entry.status]}`}>
            {entry.status}
          </div>
        )}
      </div>

      {/* Content */}
      <div className={styles.content}>
        {/* User Info */}
        <div className={styles.userInfo}>
          <Link href={`/profile/${entry.user.username}`} className={styles.userLink}>
            {entry.user.avatar_url && (
              <Image
                src={entry.user.avatar_url}
                alt={entry.user.username}
                width={32}
                height={32}
                className={styles.avatar}
              />
            )}
            <div className={styles.userDetails}>
              <span className={styles.username}>
                {entry.user.display_name || entry.user.username}
                {entry.user.is_verified && (
                  <span className={styles.verifiedBadge}>✓</span>
                )}
              </span>
              <span className={styles.usernameSmall}>@{entry.user.username}</span>
            </div>
          </Link>

          {/* Menu */}
          <div className={styles.menuWrapper}>
            <button
              className={styles.menuButton}
              onClick={() => setShowMenu(!showMenu)}
              aria-label="More options"
            >
              <MoreVertical size={20} />
            </button>
            {showMenu && (
              <div className={styles.menu}>
                <button onClick={handleReport} className={styles.menuItem}>
                  <Flag size={16} />
                  Report
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className={styles.actions}>
          {/* Like Button */}
          {showLikeButton && (
            <button
              className={`${styles.likeButton} ${isLiked ? styles.liked : ''}`}
              onClick={handleLikeClick}
              disabled={isLoading || !isAuthenticated}
              aria-label={isLiked ? 'Unlike' : 'Like'}
            >
              <Heart
                size={20}
                fill={isLiked ? 'currentColor' : 'none'}
                className={styles.heartIcon}
              />
              <span className={styles.likeCount}>{likeCount}</span>
            </button>
          )}

          {/* Promo Link */}
          {showPromoLink && entry.promo_link && (
            <a
              href={entry.promo_link}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className={styles.promoLink}
            >
              <ExternalLink size={16} />
              Visit Link
            </a>
          )}
        </div>
      </div>
    </div>
  );
};

export default FitEntryCard;

