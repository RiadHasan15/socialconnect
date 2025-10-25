import supabase from '../utils/supabase/client';

// Type-safe wrapper for supabase operations
const supabaseClient = supabase as any;

export async function fetchProfileComments(profileId: string) {
  const { data, error } = await supabaseClient
    .from('profile_comments')
    .select('*')
    .eq('profile_id', profileId)
    .order('created_at', { ascending: true });
  return { data, error };
}

export async function postProfileComment(profileId: string, userId: string, content: string, parentCommentId?: string) {
  const { data, error } = await supabaseClient
    .from('profile_comments')
    .insert([
      {
        profile_id: profileId,
        user_id: userId,
        content,
        parent_comment_id: parentCommentId || null,
      },
    ])
    .select();

  // Create notification for the profile owner (if not commenting on own profile)
  // Run notification creation in parallel without blocking the response
  if (!error && data && (data as any[]).length > 0 && profileId !== userId) {
    const notificationPromise = (async () => {
      try {
        // Get commenter's profile
        const { data: commenterProfile } = await supabaseClient
          .from('profiles')
          .select('username, display_name')
          .eq('id', userId)
          .single();

        // Import NotificationService dynamically
        const { NotificationService } = await import('./notificationService');
        
        // Create notification without waiting for completion
        NotificationService.createNotification(
          profileId,
          'comment',
          '💬 New Profile Comment',
          `${(commenterProfile as any)?.display_name || (commenterProfile as any)?.username || 'Someone'} commented on your profile`,
          { profileId, commentId: (data as any[])[0].id, commenterName: (commenterProfile as any)?.display_name || (commenterProfile as any)?.username || 'Someone' }
        ).catch(notificationError => {
          console.error('Error creating profile comment notification:', notificationError);
        });
      } catch (notificationError) {
        console.error('Error creating profile comment notification:', notificationError);
      }
    })();

    // Don't wait for notification to complete - fire and forget
  }

  return { data, error };
}

export async function deleteProfileComment(commentId: string, userId: string) {
  const { error } = await supabase
    .from('profile_comments' as any)
    .delete()
    .eq('id', commentId)
    .eq('user_id', userId);
  return { error };
}
