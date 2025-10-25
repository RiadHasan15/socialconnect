import { useState, useCallback } from 'react';
import { useAuth } from '../helpers/useAuth';

export interface BlockedUser {
  id: string;
  blockerId: string;
  blockedId: string;
  reason: string;
  category: 'harassment' | 'spam' | 'inappropriate_content' | 'fake_account' | 'other';
  evidence?: string[];
  createdAt: string;
  status: 'active' | 'appealed' | 'overturned' | 'expired';
}

export interface UseUserBlockingReturn {
  isBlocking: boolean;
  isUnblocking: boolean;
  blockedUsers: BlockedUser[];
  isLoadingBlockedUsers: boolean;
  blockUser: (targetUserId: string, reason: string, category: BlockedUser['category'], evidence?: string[]) => Promise<boolean>;
  unblockUser: (targetUserId: string) => Promise<boolean>;
  checkIsBlocked: (targetUserId: string) => Promise<boolean>;
  getBlockedUsers: () => Promise<void>;
}

export function useUserBlocking(): UseUserBlockingReturn {
  const [isBlocking, setIsBlocking] = useState(false);
  const [isUnblocking, setIsUnblocking] = useState(false);
  const [blockedUsers, setBlockedUsers] = useState<BlockedUser[]>([]);
  const [isLoadingBlockedUsers, setIsLoadingBlockedUsers] = useState(false);
  
  const auth = useAuth();

  const blockUser = useCallback(async (
    targetUserId: string,
    reason: string,
    category: BlockedUser['category'],
    evidence?: string[]
  ): Promise<boolean> => {
    if (!auth?.user) return false;
    
    setIsBlocking(true);
    try {
      // Get the current session to include auth token
      const supabase = (await import('../utils/supabase/client')).default;
      const { data: { session } } = await supabase.auth.getSession();
      
      const response = await fetch('/api/users/block', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(session?.access_token && {
            'Authorization': `Bearer ${session.access_token}`
          })
        },
        body: JSON.stringify({
          targetUserId,
          reason,
          category,
          evidence
        })
      });

      const result = await response.json();
      
      if (!response.ok) {
        console.error('Block user error:', result.error);
        return false;
      }

      // Refresh blocked users list
      await getBlockedUsers();
      return true;
    } catch (error) {
      console.error('Error blocking user:', error);
      return false;
    } finally {
      setIsBlocking(false);
    }
  }, [auth?.user]);

  const unblockUser = useCallback(async (targetUserId: string): Promise<boolean> => {
    if (!auth?.user) return false;
    
    setIsUnblocking(true);
    try {
      // Get the current session to include auth token
      const supabase = (await import('../utils/supabase/client')).default;
      const { data: { session } } = await supabase.auth.getSession();
      
      const response = await fetch('/api/users/block', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          ...(session?.access_token && {
            'Authorization': `Bearer ${session.access_token}`
          })
        },
        body: JSON.stringify({
          targetUserId
        })
      });

      const result = await response.json();
      
      if (!response.ok) {
        console.error('Unblock user error:', result.error);
        return false;
      }

      // Update local state
      setBlockedUsers(prev => prev.filter(blocked => blocked.blockedId !== targetUserId));
      return true;
    } catch (error) {
      console.error('Error unblocking user:', error);
      return false;
    } finally {
      setIsUnblocking(false);
    }
  }, [auth?.user]);

  const checkIsBlocked = useCallback(async (targetUserId: string): Promise<boolean> => {
    if (!auth?.user) return false;
    
    return blockedUsers.some(blocked => blocked.blockedId === targetUserId);
  }, [auth?.user, blockedUsers]);

  const getBlockedUsers = useCallback(async (): Promise<void> => {
    if (!auth?.user) return;
    
    setIsLoadingBlockedUsers(true);
    try {
      // Get the current session to include auth token
      const supabase = (await import('../utils/supabase/client')).default;
      const { data: { session } } = await supabase.auth.getSession();
      
      const response = await fetch('/api/users/block', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...(session?.access_token && {
            'Authorization': `Bearer ${session.access_token}`
          })
        }
      });

      const result = await response.json();
      
      if (response.ok && result.success) {
        setBlockedUsers(result.data || []);
      } else {
        console.error('Get blocked users error:', result.error);
        setBlockedUsers([]);
      }
    } catch (error) {
      console.error('Error fetching blocked users:', error);
      setBlockedUsers([]);
    } finally {
      setIsLoadingBlockedUsers(false);
    }
  }, [auth?.user]);

  return {
    isBlocking,
    isUnblocking,
    blockedUsers,
    isLoadingBlockedUsers,
    blockUser,
    unblockUser,
    checkIsBlocked,
    getBlockedUsers
  };
}