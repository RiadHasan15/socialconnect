// Client hook for toggling like with optimistic UI
import { useState } from 'react';
import supabase from '../../utils/supabase/client';
import { toast } from 'sonner';
// No server action import needed

type UseToggleLikeProps = {
  postId: string;
  initialLiked: boolean;
  initialLikeCount: number;
};

import { useAuth } from '../../helpers/useAuth';

export function useToggleLike({ postId, initialLiked, initialLikeCount }: UseToggleLikeProps) {
  const [liked, setLiked] = useState(initialLiked);
  const [likeCount, setLikeCount] = useState(initialLikeCount);
  const [isPending, setIsPending] = useState(false);
  const auth = useAuth();
  const user = auth?.user;

  const handleToggle = async () => {
    if (!user) {
      toast.error('Please sign in to like posts');
      return;
    }

    setIsPending(true);
    
    // Optimistic update
    const wasLiked = liked;
    const oldCount = likeCount;
    setLiked(!wasLiked);
    setLikeCount(prev => wasLiked ? Math.max(0, prev - 1) : prev + 1);

    try {
      // Get current session to access token
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        throw new Error('No valid session found');
      }

      const res = await fetch('/api/toggleLike', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ postId }),
      });

      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || 'Failed to toggle like');
      }

      // Update with server response
      setLiked(data.liked);
      if (data.likeCount !== undefined) {
        setLikeCount(data.likeCount);
      }

    } catch (error) {
      console.error('Like toggle error:', error);
      // Revert optimistic update
      setLiked(wasLiked);
      setLikeCount(oldCount);
      toast.error(error.message || 'Failed to update like');
    } finally {
      setIsPending(false);
    }
  };

  return { liked, likeCount, isPending, handleToggle };
}
