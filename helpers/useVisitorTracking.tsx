import { useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import { visitorTracker } from './visitorTrackingService';
import { useAuth } from './useAuth';

export const useVisitorTracking = () => {
  const router = useRouter();
  const auth = useAuth();
  const user = auth?.user;
  const hasTrackedInitialVisit = useRef(false);

  // Track initial visitor session
  useEffect(() => {
    if (!hasTrackedInitialVisit.current) {
      visitorTracker.trackVisitor(user?.id);
      hasTrackedInitialVisit.current = true;
    }
  }, [user?.id]);

  // Track page views on route changes
  useEffect(() => {
    const handleRouteChange = (url: string) => {
      visitorTracker.trackPageView(url, document.title, user?.id);
    };

    // Track initial page view
    if (router.isReady) {
      visitorTracker.trackPageView(router.asPath, document.title, user?.id);
    }

    // Track subsequent page views
    router.events.on('routeChangeComplete', handleRouteChange);

    return () => {
      router.events.off('routeChangeComplete', handleRouteChange);
    };
  }, [router, user?.id]);

  // Track when user logs in (conversion event)
  useEffect(() => {
    if (user && hasTrackedInitialVisit.current) {
      visitorTracker.trackConversion('registration', {
        user_id: user.id,
        username: user.email?.split('@')[0] || 'unknown',
        plan: 'free', // Default plan since not available on User type
      }, user.id);
    }
  }, [user]);

  return {
    trackConversion: visitorTracker.trackConversion.bind(visitorTracker),
    trackPageView: visitorTracker.trackPageView.bind(visitorTracker),
    trackVisitor: visitorTracker.trackVisitor.bind(visitorTracker),
  };
};

// Hook for tracking specific conversion events
export const useConversionTracking = () => {
  const auth = useAuth();
  const user = auth?.user;

  const trackSubscription = (subscriptionData: {
    creator_id: string;
    creator_username: string;
    amount: number;
    plan: string;
  }) => {
    visitorTracker.trackConversion('subscription', subscriptionData, user?.id);
  };

  const trackTip = (tipData: {
    creator_id: string;
    creator_username: string;
    amount: number;
    message?: string;
  }) => {
    visitorTracker.trackConversion('tip', tipData, user?.id);
  };

  const trackProfileView = (profileData: {
    profile_id: string;
    profile_username: string;
  }) => {
    visitorTracker.trackConversion('profile_view', profileData, user?.id);
  };

  const trackFollow = (followData: {
    target_user_id: string;
    target_username: string;
  }) => {
    visitorTracker.trackConversion('follow', followData, user?.id);
  };

  const trackUnfollow = (unfollowData: {
    target_user_id: string;
    target_username: string;
  }) => {
    visitorTracker.trackConversion('unfollow', unfollowData, user?.id);
  };

  return {
    trackSubscription,
    trackTip,
    trackProfileView,
    trackFollow,
    trackUnfollow,
  };
};
