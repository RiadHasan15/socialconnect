import React from "react";
import { Spinner } from "./Spinner";
import styles from "./Loading.module.css";

interface LoadingProps {
  variant?: "spinner" | "skeleton" | "inline" | "overlay";
  size?: "sm" | "md" | "lg";
  className?: string;
  children?: React.ReactNode;
  message?: string;
}

const SkeletonLine: React.FC<{ width?: string; height?: string; className?: string }> = ({ 
  width = "100%", 
  height = "1rem", 
  className = "" 
}) => (
  <div 
    className={`${styles.skeletonLine} ${className}`}
    style={{ width, height }}
  />
);

const SkeletonCard: React.FC = () => (
  <div className={styles.skeletonCard}>
    <SkeletonLine width="100%" height="12rem" className={styles.skeletonImage} />
    <div className={styles.skeletonContent}>
      <SkeletonLine width="80%" height="1.25rem" />
      <SkeletonLine width="60%" height="1rem" />
      <SkeletonLine width="90%" height="1rem" />
    </div>
  </div>
);

const SkeletonProfile: React.FC = () => (
  <div className={styles.skeletonProfile}>
    <SkeletonLine width="4rem" height="4rem" className={styles.skeletonAvatar} />
    <div className={styles.skeletonProfileContent}>
      <SkeletonLine width="8rem" height="1.5rem" />
      <SkeletonLine width="6rem" height="1rem" />
    </div>
  </div>
);

const SkeletonPost: React.FC = () => (
  <div className={styles.skeletonPost}>
    <SkeletonProfile />
    <SkeletonLine width="100%" height="20rem" className={styles.skeletonPostImage} />
    <div className={styles.skeletonPostContent}>
      <SkeletonLine width="95%" height="1rem" />
      <SkeletonLine width="85%" height="1rem" />
      <SkeletonLine width="70%" height="1rem" />
    </div>
  </div>
);

export const Loading: React.FC<LoadingProps> = ({ 
  variant = "spinner", 
  size = "md", 
  className = "",
  children,
  message = "Loading..."
}) => {
  if (variant === "skeleton") {
    return (
      <div className={`${styles.skeletonContainer} ${className}`}>
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>
    );
  }

  if (variant === "inline") {
    return (
      <div className={`${styles.inlineLoading} ${className}`}>
        <Spinner size={size} />
        {message && <span className={styles.loadingMessage}>{message}</span>}
      </div>
    );
  }

  if (variant === "overlay") {
    return (
      <div className={`${styles.overlay} ${className}`}>
        <div className={styles.overlayContent}>
          <Spinner size={size} />
          {message && <span className={styles.loadingMessage}>{message}</span>}
        </div>
        {children}
      </div>
    );
  }

  // Default spinner variant
  return (
    <div className={`${styles.loading} ${className}`}>
      <Spinner size={size} />
      {message && <span className={styles.loadingMessage}>{message}</span>}
    </div>
  );
};

// Pre-built skeleton components for specific use cases
export const LoadingCard: React.FC<{ className?: string }> = ({ className = "" }) => (
  <div className={className}>
    <SkeletonCard />
  </div>
);

export const LoadingProfile: React.FC<{ className?: string }> = ({ className = "" }) => (
  <div className={className}>
    <SkeletonProfile />
  </div>
);

export const LoadingPost: React.FC<{ className?: string }> = ({ className = "" }) => (
  <div className={className}>
    <SkeletonPost />
  </div>
);

export const LoadingFeed: React.FC<{ className?: string; count?: number }> = ({ 
  className = "", 
  count = 3 
}) => (
  <div className={`${styles.skeletonFeed} ${className}`}>
    {Array.from({ length: count }).map((_, i) => (
      <SkeletonPost key={i} />
    ))}
  </div>
);