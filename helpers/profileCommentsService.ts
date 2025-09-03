import { supabase } from '../supabase/client';

export async function fetchProfileComments(profileId: string) {
  const { data, error } = await supabase
    .from('profile_comments')
    .select('*')
    .eq('profile_id', profileId)
    .order('created_at', { ascending: true });
  return { data, error };
}

export async function postProfileComment(profileId: string, userId: string, content: string, parentCommentId?: string) {
  const { data, error } = await supabase
    .from('profile_comments' as any)
    .insert([
      {
        profile_id: profileId,
        user_id: userId,
        content,
        parent_comment_id: parentCommentId || null,
      },
    ] as any)
    .select();
  return { data, error };
}

export async function deleteProfileComment(commentId: string, userId: string) {
  const { error } = await supabase
    .from('profile_comments')
    .delete()
    .eq('id', commentId)
    .eq('user_id', userId);
  return { error };
}
