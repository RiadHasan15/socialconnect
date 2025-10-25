import React, { useEffect, useState } from 'react';
import { fetchProfileComments, postProfileComment, deleteProfileComment } from '../helpers/profileCommentsService';
import { useAuth } from '../helpers/useAuth';
import { formatCommentTimestamp } from '../helpers/timeUtils';

interface ProfileCommentsProps {
  profileId: string;
}

export const ProfileComments: React.FC<ProfileCommentsProps> = ({ profileId }) => {
  const auth = useAuth();
  const currentUser = auth?.user;
  const [comments, setComments] = useState<any[]>([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(false);

  const loadComments = async () => {
    setLoading(true);
    const { data } = await fetchProfileComments(profileId);
    setComments(data || []);
    setLoading(false);
  };

  useEffect(() => {
    loadComments();
    // TODO: Add Supabase real-time subscription for comments
  }, [profileId]);

  const handlePostComment = async () => {
    if (!newComment.trim() || !currentUser?.id) return;
    await postProfileComment(profileId, currentUser.id, newComment);
    setNewComment('');
    loadComments();
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!currentUser?.id) return;
    await deleteProfileComment(commentId, currentUser.id);
    loadComments();
  };

  return (
    <div className="profile-comments">
      <h3>Comments</h3>
      {loading ? <div>Loading...</div> : null}
      <div>
        {comments.length === 0 && <div>No comments yet.</div>}
        {comments.map(comment => (
          <div key={comment.id} className="comment">
            <div><b>{comment.user_id}</b> <span>{formatCommentTimestamp(comment.created_at)}</span></div>
            <div>{comment.content}</div>
            {comment.user_id === currentUser?.id && (
              <button onClick={() => handleDeleteComment(comment.id)}>Delete</button>
            )}
          </div>
        ))}
      </div>
      <div className="comment-form">
        <textarea
          value={newComment}
          onChange={e => setNewComment(e.target.value)}
          placeholder="Write a comment..."
        />
        <button onClick={handlePostComment} disabled={!newComment.trim()}>Post</button>
      </div>
    </div>
  );
};
