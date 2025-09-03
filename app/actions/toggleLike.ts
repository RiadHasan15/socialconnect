// Next.js 14 Server Action for toggling a like
import { cookies } from 'next/headers';
import { createServerActionClient } from '@supabase/auth-helpers-nextjs';
import { Database } from '@/types/supabase';

export type ToggleLikeResult =
  | { liked: true }
  | { liked: false }
  | { error: string };

export async function toggleLike(postId: string): Promise<ToggleLikeResult> {
  const supabase = createServerActionClient<Database>({ cookies });
  const { data: { user }, error: userError } = await supabase.auth.getUser();

  if (userError || !user) {
    // RLS: auth.uid() is null, so insert/delete will fail
    return { error: 'User not signed in' };
  }

  // Check if like exists
  const { data: like, error: selectError } = await supabase
    .from('post_likes')
    .select('id')
    .eq('post_id', postId)
    .eq('user_id', user.id)
    .maybeSingle();

  if (selectError) return { error: selectError.message };

  if (like) {
    // Like exists, delete it
    const { error: deleteError } = await supabase
      .from('post_likes')
      .delete()
      .eq('id', like.id);

    if (deleteError) {
      // RLS: Only owner can delete
      return { error: deleteError.message };
    }
    return { liked: false };
  } else {
    // Like does not exist, insert it
    const { error: insertError } = await supabase
      .from('post_likes')
      .insert({ post_id: postId }); // user_id defaults to auth.uid() via RLS

    if (insertError) {
      // RLS: Only auth.uid() can insert
      return { error: insertError.message };
    }
    return { liked: true };
  }
}
