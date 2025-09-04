"use client";

import { useMemo } from "react";

export type UserPlan = "free" | "pro" | "elite";

export interface User {
  id: number;
  username: string;
  displayName: string;
  plan: UserPlan;
  avatarUrl: string;
}

/**
 * Checks if a user can access premium content based on their subscription plan
 */
export const canAccessPremiumContent = (userPlan: UserPlan, contentLevel: "free" | "pro" | "elite"): boolean => {
  if (contentLevel === "free") return true;
  if (contentLevel === "pro") return userPlan === "pro" || userPlan === "elite";
  if (contentLevel === "elite") return userPlan === "elite";
  return false;
};

/**
 * Returns the appropriate badge for a user's subscription plan
 */
export const getUserPlanBadge = (userPlan: UserPlan): { label: string; variant: "default" | "secondary" } => {
  switch (userPlan) {
    case "pro":
      return { label: "PRO", variant: "secondary" };
    case "elite":
      return { label: "ELITE", variant: "default" };
    default:
      return { label: "", variant: "default" };
  }
};

/**
 * Determines if a specific feature is available for a user's subscription plan
 */
export const getFeatureAvailability = (
  userPlan: UserPlan,
  feature: "premium_content" | "messaging" | "location_search" | "create_premium" | "homepage_carousel" | "custom_banner"
): boolean => {
  const featureMatrix: Record<string, Record<UserPlan, boolean>> = {
    premium_content: { free: false, pro: true, elite: true },
    messaging: { free: false, pro: true, elite: true },
    location_search: { free: false, pro: true, elite: true },
    create_premium: { free: false, pro: true, elite: true },
    homepage_carousel: { free: false, pro: false, elite: true },
    custom_banner: { free: false, pro: true, elite: true },
  };

  return featureMatrix[feature][userPlan];
};

/**
 * Custom hook to check if current user can access specific content
 */
export const useContentAccess = (currentUserPlan: UserPlan, contentCreatorPlan: UserPlan) => {
  const canAccess = useMemo(() => {
    if (contentCreatorPlan === "free") return true;
    if (contentCreatorPlan === "pro") return currentUserPlan === "pro" || currentUserPlan === "elite";
    if (contentCreatorPlan === "elite") return currentUserPlan === "elite";
    return false;
  }, [currentUserPlan, contentCreatorPlan]);

  return canAccess;
};