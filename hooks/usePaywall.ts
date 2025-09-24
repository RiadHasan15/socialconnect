import { useState, useEffect } from 'react';
import { PaywallService, PaywallCheckResult } from '../helpers/paywallService';
import { useAuth } from '../helpers/useAuth';

export interface UsePaywallOptions {
  contentType: string;
  contentId: string;
  enabled?: boolean;
}

export interface UsePaywallResult extends PaywallCheckResult {
  isLoading: boolean;
  error: string | null;
  refresh: () => void;
}

export const usePaywall = ({ 
  contentType, 
  contentId, 
  enabled = true 
}: UsePaywallOptions): UsePaywallResult => {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [paywallResult, setPaywallResult] = useState<PaywallCheckResult>({
    hasAccess: true,
    requiresSubscription: false,
    requiresTip: false,
    minimumTipAmount: 0
  });

  const checkAccess = async () => {
    if (!enabled) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);
      
      const result = await PaywallService.checkContentAccess(
        contentType,
        contentId,
        user?.id
      );
      
      setPaywallResult(result);
    } catch (err: any) {
      console.error('Error checking paywall access:', err);
      setError(err.message || 'Failed to check access');
      // Fail open - allow access on error
      setPaywallResult({
        hasAccess: true,
        requiresSubscription: false,
        requiresTip: false,
        minimumTipAmount: 0
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    checkAccess();
  }, [contentType, contentId, user?.id, enabled]);

  return {
    ...paywallResult,
    isLoading,
    error,
    refresh: checkAccess
  };
};

// Hook for batch checking multiple content items
export interface UseBatchPaywallOptions {
  contents: Array<{ type: string; id: string }>;
  enabled?: boolean;
}

export interface UseBatchPaywallResult {
  accessStatus: { [key: string]: PaywallCheckResult };
  isLoading: boolean;
  error: string | null;
  refresh: () => void;
}

export const useBatchPaywall = ({ 
  contents, 
  enabled = true 
}: UseBatchPaywallOptions): UseBatchPaywallResult => {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [accessStatus, setAccessStatus] = useState<{ [key: string]: PaywallCheckResult }>({});

  const checkBatchAccess = async () => {
    if (!enabled || contents.length === 0) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);
      
      const result = await PaywallService.getContentAccessStatus(
        contents,
        user?.id
      );
      
      setAccessStatus(result);
    } catch (err: any) {
      console.error('Error checking batch paywall access:', err);
      setError(err.message || 'Failed to check access');
      // Fail open - allow access on error
      const defaultAccess: { [key: string]: PaywallCheckResult } = {};
      contents.forEach(content => {
        const key = `${content.type}:${content.id}`;
        defaultAccess[key] = {
          hasAccess: true,
          requiresSubscription: false,
          requiresTip: false,
          minimumTipAmount: 0
        };
      });
      setAccessStatus(defaultAccess);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    checkBatchAccess();
  }, [JSON.stringify(contents), user?.id, enabled]);

  return {
    accessStatus,
    isLoading,
    error,
    refresh: checkBatchAccess
  };
};

export default usePaywall;
