import { useState } from 'react';
import supabase from '../../utils/supabase/client';
import { toast } from 'sonner';

interface UseCommentLikeProps {
  commentId: string;
  initialLiked: boolean;
  initialLikeCount: number;
}

export function useCommentLike({ commentId, initialLiked, initialLikeCount }: UseCommentLikeProps) {
  const [liked, setLiked] = useState(initialLiked);
  const [likeCount, setLikeCount] = useState(initialLikeCount);
  const [isPending, setIsPending] = useState(false);

  const handleToggle = async () => {
    if (isPending) return;
    
    setIsPending(true);
    const wasLiked = liked;
    
    // Optimistic update
    setLiked(!liked);
    setLikeCount(prev => liked ? prev - 1 : prev + 1);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        throw new Error('No session token');
      }

      const res = await fetch('/api/comment-likes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ 
          commentId,
          action: liked ? 'unlike' : 'like'
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      // Update with actual server response
      setLiked(data.isLiked);
      setLikeCount(data.likeCount);
    } catch (err: any) {
      // Revert optimistic update on error
      setLiked(wasLiked);
      setLikeCount(prev => wasLiked ? prev + 1 : prev - 1);
      toast.error(err.message || 'Failed to update like');
    } finally {
      setIsPending(false);
    }
  };

  return { liked, likeCount, isPending, handleToggle };
}
