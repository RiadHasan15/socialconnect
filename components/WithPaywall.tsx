"use client";

import React from 'react';

interface WithPaywallProps {
  children: React.ReactNode;
  contentType: string;
  contentId: string;
  className?: string;
  blurContent?: boolean;
  showPreview?: boolean;
  enabled?: boolean;
  fallback?: React.ReactNode;
}

export const WithPaywall: React.FC<WithPaywallProps> = ({ children }) => {
  return <>{children}</>;
};

// Convenience wrapper for posts
export const PaywalledPost: React.FC<{
  postId: string;
  children: React.ReactNode;
  className?: string;
}> = ({ postId, children, className }) => (
  <WithPaywall
    contentType="post"
    contentId={postId}
    className={className}
    blurContent={true}
    showPreview={true}
  >
    {children}
  </WithPaywall>
);

// Convenience wrapper for photos
export const PaywalledPhoto: React.FC<{
  photoUrl: string;
  children: React.ReactNode;
  className?: string;
}> = ({ photoUrl, children, className }) => (
  <WithPaywall
    contentType="photo"
    contentId={photoUrl}
    className={className}
    blurContent={true}
    showPreview={true}
  >
    {children}
  </WithPaywall>
);

// Convenience wrapper for videos
export const PaywalledVideo: React.FC<{
  videoUrl: string;
  children: React.ReactNode;
  className?: string;
}> = ({ children }) => (
  <>{children}</>
);

// Convenience wrapper for highlights
export const PaywalledHighlight: React.FC<{
  highlightId: string;
  children: React.ReactNode;
  className?: string;
}> = ({ children }) => (
  <>{children}</>
);

// Convenience wrapper for profile sections
export const PaywalledProfileSection: React.FC<{
  sectionId: string;
  children: React.ReactNode;
  className?: string;
  showPreview?: boolean;
}> = ({ children }) => (
  <>{children}</>
);

export default WithPaywall;
