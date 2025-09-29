import React, { useState, useEffect } from 'react';
import { Shield, Eye, Check, X, Clock, User, FileImage } from 'lucide-react';
import { Button } from './Button';
import { Badge } from './Badge';
import { Avatar, AvatarImage, AvatarFallback } from './Avatar';
import supabase from '../utils/supabase/client';
// Removed the invalid local supabase declaration
import { toast } from 'sonner';
import styles from './AdminVerificationRequests.module.css';

interface VerificationRequest {
  id: string;
  user_id: string;
  status: 'pending' | 'approved' | 'denied';
  submitted_at: string;
  verification_documents: string[];
  personal_info: {
    full_name?: string;
    email?: string;
  };
  user_profile: {
    username: string;
    display_name: string;
    avatar_url: string;
    email: string;
  };
}

export const AdminVerificationRequests = () => {
  const [requests, setRequests] = useState<VerificationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  useEffect(() => {
    fetchVerificationRequests();
  }, []);

  const fetchVerificationRequests = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('creator_verifications')
        .select(`
          *,
          user_profile:profiles!creator_verifications_user_id_fkey(
            username,
            display_name,
            avatar_url,
            email
          )
        `)
        .eq('status', 'pending')
        .order('submitted_at', { ascending: false });

      if (error) throw error;
      setRequests(
        (data || []).map((item: any) => ({
          ...item,
          status: item.status as 'pending' | 'approved' | 'denied',
        }))
      );
    } catch (error) {
      console.error('Error fetching verification requests:', error);
      toast.error('Failed to load verification requests');
    } finally {
      setLoading(false);
    }
  };

  const handleVerificationAction = async (requestId: string, userId: string, action: 'approve' | 'deny') => {
    try {
      setActionLoading(requestId);
      
      // Update verification status
      const { error: verificationError } = await (supabase as any)
        .from('creator_verifications')
        .update({
          status: action === 'approve' ? 'approved' : 'denied',
          reviewed_at: new Date().toISOString(),
          review_notes: action === 'approve' ? 'Approved by admin' : 'Denied by admin'
        })
        .eq('id', requestId);

      if (verificationError) throw verificationError;

      // Update user profile
      const { error: profileError } = await (supabase as any)
        .from('profiles')
        .update({
          creator_mode_status: action === 'approve' ? 'approved' : 'off',
          is_creator: action === 'approve'
        })
        .eq('id', userId);

      if (profileError) throw profileError;

      // Create notification for user
      const { error: notificationError } = await (supabase as any)
        .from('notifications')
        .insert({
          user_id: userId,
          type: 'verification',
          title: action === 'approve' ? 'Verification Approved' : 'Verification Denied',
          content: action === 'approve' 
            ? 'Congratulations! Your verification request has been approved. You now have access to creator features.'
            : 'Your verification request has been denied. Please review the requirements and try again.',
          data: {
            action,
            verification_id: requestId
          }
        });

      if (notificationError) {
        console.error('Error creating notification:', notificationError);
      }

      toast.success(`Verification ${action === 'approve' ? 'approved' : 'denied'} successfully`);
      fetchVerificationRequests(); // Refresh the list
      
    } catch (error) {
      console.error(`Error ${action}ing verification:`, error);
      toast.error(`Failed to ${action} verification request`);
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) {
    return (
      <div className={styles.container}>
        <div className={styles.header}>
          <h3 className={styles.title}>
            <Shield size={20} />
            Verification Requests
          </h3>
        </div>
        <div className={styles.loading}>
          <div className={styles.skeleton}></div>
          <div className={styles.skeleton}></div>
          <div className={styles.skeleton}></div>
        </div>
      </div>
    );
  }

  if (requests.length === 0) {
    return (
      <div className={styles.container}>
        <div className={styles.header}>
          <h3 className={styles.title}>
            <Shield size={20} />
            Verification Requests
          </h3>
        </div>
        <div className={styles.emptyState}>
          <Shield size={48} className={styles.emptyIcon} />
          <h4>No Pending Requests</h4>
          <p>All verification requests have been reviewed.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h3 className={styles.title}>
          <Shield size={20} />
          Verification Requests ({requests.length})
        </h3>
      </div>

      <div className={styles.requestsList}>
        {requests.map((request) => (
          <div key={request.id} className={styles.requestCard}>
            <div className={styles.requestHeader}>
              <div className={styles.userInfo}>
                <Avatar className={styles.avatar}>
                  <AvatarImage src={request.user_profile.avatar_url} alt={request.user_profile.display_name} />
                  <AvatarFallback>
                    {request.user_profile.display_name?.charAt(0) || request.user_profile.username?.charAt(0) || 'U'}
                  </AvatarFallback>
                </Avatar>
                <div className={styles.userDetails}>
                  <h4 className={styles.userName}>{request.user_profile.display_name}</h4>
                  <p className={styles.userHandle}>@{request.user_profile.username}</p>
                  <p className={styles.userEmail}>{request.user_profile.email}</p>
                </div>
              </div>
              <div className={styles.requestMeta}>
                <Badge variant="outline" className={styles.statusBadge}>
                  <Clock size={12} />
                  Pending
                </Badge>
                <span className={styles.submittedDate}>
                  {new Date(request.submitted_at).toLocaleDateString()}
                </span>
              </div>
            </div>

            <div className={styles.verificationDocuments}>
              <h5 className={styles.documentsTitle}>Verification Documents:</h5>
              <div className={styles.documentsGrid}>
                {request.verification_documents.map((docUrl, index) => (
                  <div key={index} className={styles.documentItem}>
                    <div className={styles.documentPreview}>
                      <img 
                        src={docUrl} 
                        alt={`Verification document ${index + 1}`}
                        className={styles.documentImage}
                        onClick={() => window.open(docUrl, '_blank')}
                      />
                      <div className={styles.documentOverlay}>
                        <Eye size={20} />
                        <span>Click to view full size</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className={styles.requestActions}>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleVerificationAction(request.id, request.user_id, 'deny')}
                disabled={actionLoading === request.id}
                className={styles.denyButton}
              >
                <X size={16} />
                {actionLoading === request.id ? 'Processing...' : 'Deny'}
              </Button>
              <Button
                size="sm"
                onClick={() => handleVerificationAction(request.id, request.user_id, 'approve')}
                disabled={actionLoading === request.id}
                className={styles.approveButton}
              >
                <Check size={16} />
                {actionLoading === request.id ? 'Processing...' : 'Approve'}
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
