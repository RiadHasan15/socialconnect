"use client";

import React from 'react';
import { PaywallOverlay } from './PaywallOverlay';
import { usePaywall } from '../hooks/usePaywall';
import { Skeleton } from './Skeleton';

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

export const WithPaywall: React.FC<WithPaywallProps> = ({
  children,
  contentType,
  contentId,
  className = '',
  blurContent = true,
  showPreview = true,
  enabled = true,
  fallback
}) => {
  const {
    hasAccess,
    paywall,
    requiresSubscription,
    requiresTip,
    minimumTipAmount,
    isLoading,
    error
  } = usePaywall({ contentType, contentId, enabled });

  // Show loading state
  if (isLoading && enabled) {
    return fallback || <Skeleton className="w-full h-40" />;
  }

  // Show error state (fail open)
  if (error) {
    console.warn('Paywall error, showing content:', error);
    return <>{children}</>;
  }

  // If no paywall exists or user has access, show content normally
  if (!paywall || hasAccess) {
    return <>{children}</>;
  }

  // Show paywall overlay
  return (
    <PaywallOverlay
      contentType={contentType}
      contentId={contentId}
      paywall={paywall}
      hasAccess={hasAccess}
      requiresSubscription={requiresSubscription}
      requiresTip={requiresTip}
      minimumTipAmount={minimumTipAmount}
      className={className}
      blurContent={blurContent}
      showPreview={showPreview}
    >
      {children}
    </PaywallOverlay>
  );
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

// Convenience wrapper for highlights
export const PaywalledHighlight: React.FC<{
  highlightId: string;
  children: React.ReactNode;
  className?: string;
}> = ({ highlightId, children, className }) => (
  <WithPaywall
    contentType="tiphighlight"
    contentId={highlightId}
    className={className}
    blurContent={true}
    showPreview={true}
  >
    {children}
  </WithPaywall>
);

// Convenience wrapper for profile sections
export const PaywalledProfileSection: React.FC<{
  sectionId: string;
  children: React.ReactNode;
  className?: string;
  showPreview?: boolean;
}> = ({ sectionId, children, className, showPreview = false }) => (
  <WithPaywall
    contentType="profile_section"
    contentId={sectionId}
    className={className}
    blurContent={false}
    showPreview={showPreview}
  >
    {children}
  </WithPaywall>
);

export default WithPaywall;
