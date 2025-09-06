/**
 * Creator Status Utilities
 * Centralized logic for determining creator access across the application
 */

export interface User {
  id: string;
  email?: string;
  [key: string]: any;
}

export interface UserProfile {
  id: string;
  username: string;
  display_name: string;
  is_creator: boolean;
  plan: string;
  creator_mode_status: 'off' | 'pending' | 'approved';
  [key: string]: any;
}

/**
 * Check if a user has creator access
 * This is the single source of truth for creator status checking
 */
export function isUserCreator(user: User | null, userProfile: UserProfile | null): boolean {
  if (!user || !userProfile) {
    console.log('🔍 isUserCreator: Missing user or userProfile', { hasUser: !!user, hasUserProfile: !!userProfile });
    return false;
  }

  // Check multiple conditions for creator access:
  // 1. Explicitly marked as creator in profile
  // 2. Has creator-tier plan (pro, elite, creator)
  // 3. Has approved creator mode status
  const isCreator = (
    userProfile.is_creator === true ||
    (userProfile.plan && ['pro', 'elite', 'creator'].includes(userProfile.plan.toLowerCase())) ||
    userProfile.creator_mode_status === 'approved'
  );

  console.log('🔍 isUserCreator: Detailed check', {
    is_creator: userProfile.is_creator,
    plan: userProfile.plan,
    creator_mode_status: userProfile.creator_mode_status,
    result: isCreator
  });

  return isCreator;
}

/**
 * Temporary comprehensive creator check for debugging
 * This function checks all possible ways a user could be considered a creator
 */
export function isUserCreatorComprehensive(user: User | null, userProfile: UserProfile | null): boolean {
  if (!user || !userProfile) {
    console.log('🔍 Comprehensive Creator Check: Missing user or userProfile', { 
      hasUser: !!user, 
      hasUserProfile: !!userProfile 
    });
    return false;
  }

  // Check all possible creator conditions
  const checks = {
    is_creator_flag: userProfile.is_creator === true,
    has_pro_plan: userProfile.plan === 'pro',
    has_elite_plan: userProfile.plan === 'elite', 
    has_creator_plan: userProfile.plan === 'creator',
    creator_mode_approved: userProfile.creator_mode_status === 'approved',
    is_admin: userProfile.is_admin === true,
    non_free_plan: userProfile.plan && userProfile.plan !== 'free'
  };

  const result = Object.values(checks).some(check => check === true);

  console.log('🔍 Comprehensive Creator Check Results:', {
    ...checks,
    finalResult: result,
    userProfile: {
      id: userProfile.id,
      username: userProfile.username,
      plan: userProfile.plan,
      is_creator: userProfile.is_creator,
      creator_mode_status: userProfile.creator_mode_status,
      is_admin: userProfile.is_admin
    }
  });

  return result;
}

/**
 * Check if a user has admin access
 */
export function isUserAdmin(user: User | null, userProfile: UserProfile | null): boolean {
  if (!user || !userProfile) {
    return false;
  }

  return userProfile.is_admin === true;
}

/**
 * Get user's plan level for feature access
 */
export function getUserPlanLevel(userProfile: UserProfile | null): 'free' | 'pro' | 'elite' | 'creator' {
  if (!userProfile?.plan) {
    return 'free';
  }

  const plan = userProfile.plan.toLowerCase();
  if (['pro', 'elite', 'creator'].includes(plan)) {
    return plan as 'pro' | 'elite' | 'creator';
  }

  return 'free';
}

/**
 * Check if user can access premium features
 */
export function canAccessPremiumFeatures(userProfile: UserProfile | null): boolean {
  const planLevel = getUserPlanLevel(userProfile);
  return planLevel !== 'free';
}

/**
 * Check if user can create premium posts
 */
export function canCreatePremiumPosts(userProfile: UserProfile | null): boolean {
  const planLevel = getUserPlanLevel(userProfile);
  return ['pro', 'elite', 'creator'].includes(planLevel);
}

/**
 * Get creator status message for UI
 */
export function getCreatorStatusMessage(userProfile: UserProfile | null): string {
  if (!userProfile) {
    return 'No profile found';
  }

  if (userProfile.is_creator) {
    return 'Verified Creator';
  }

  if (userProfile.creator_mode_status === 'pending') {
    return 'Creator Application Pending';
  }

  if (userProfile.creator_mode_status === 'approved') {
    return 'Creator Approved';
  }

  const planLevel = getUserPlanLevel(userProfile);
  if (planLevel !== 'free') {
    return `${planLevel.charAt(0).toUpperCase() + planLevel.slice(1)} Plan`;
  }

  return 'Free Plan';
}

/**
 * Debug creator status for troubleshooting
 */
export function debugCreatorStatus(user: User | null, userProfile: UserProfile | null): object {
  return {
    hasUser: !!user,
    hasUserProfile: !!userProfile,
    userId: user?.id,
    userProfileId: userProfile?.id,
    userEmail: user?.email,
    userProfileUsername: userProfile?.username,
    userProfileDisplayName: userProfile?.display_name,
    isCreator: userProfile?.is_creator,
    plan: userProfile?.plan,
    creatorModeStatus: userProfile?.creator_mode_status,
    isAdmin: userProfile?.is_admin,
    calculatedIsCreator: isUserCreator(user, userProfile),
    planLevel: getUserPlanLevel(userProfile),
    canAccessPremium: canAccessPremiumFeatures(userProfile),
    canCreatePremium: canCreatePremiumPosts(userProfile),
    statusMessage: getCreatorStatusMessage(userProfile),
    // Raw data for debugging
    rawUser: user,
    rawUserProfile: userProfile
  };
}
