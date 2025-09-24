"use client";

import React, { useState, useEffect } from 'react';
import { Button } from './Button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './Dialog';
import { Input } from './Input';
import { Textarea } from './Textarea';
import { Select } from './Select';
import { Switch } from './Switch';
import { Badge } from './Badge';
import { Skeleton } from './Skeleton';
import { 
  Lock, 
  Plus, 
  Edit, 
  Trash2, 
  Eye, 
  Users, 
  Coins,
  Calendar,
  TrendingUp,
  AlertCircle,
  Settings
} from 'lucide-react';
import { useAuth } from '../helpers/useAuth';
import { PaywallService } from '../helpers/paywallService';
import { toast } from 'sonner';
import styles from './PaywallManagement.module.css';

interface Paywall {
  id: string;
  content_type: 'post' | 'photo' | 'tiphighlight' | 'profile_section';
  content_id: string;
  unlock_type: 'subscription' | 'tip' | 'both';
  tip_amount?: number;
  is_active: boolean;
  created_at: string;
  content_title?: string;
}

interface PaywallAnalytics {
  total_views: number;
  total_unlocks: number;
  conversion_rate: number;
  total_revenue: number;
  subscription_unlocks: number;
  tip_unlocks: number;
}

const PaywallManagement: React.FC = () => {
  const { user } = useAuth();
  const [paywalls, setPaywalls] = useState<Paywall[]>([]);
  const [analytics, setAnalytics] = useState<PaywallAnalytics | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingPaywall, setEditingPaywall] = useState<Paywall | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    content_type: 'post' as const,
    content_id: '',
    unlock_type: 'subscription' as const,
    tip_amount: 10,
    is_active: true
  });

  const loadPaywalls = async () => {
    try {
      const response = await fetch('/api/paywall/manage');
      if (!response.ok) throw new Error('Failed to fetch paywalls');
      const data = await response.json();
      setPaywalls(data.paywalls || []);
    } catch (error) {
      console.error('Error loading paywalls:', error);
      toast.error('Failed to load paywalls');
    }
  };

  const loadAnalytics = async () => {
    try {
      const response = await fetch('/api/paywall/analytics');
      if (!response.ok) throw new Error('Failed to fetch analytics');
      const data = await response.json();
      setAnalytics(data.analytics);
    } catch (error) {
      console.error('Error loading analytics:', error);
    }
  };

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      await Promise.all([loadPaywalls(), loadAnalytics()]);
      setIsLoading(false);
    };
    
    if (user) {
      loadData();
    }
  }, [user]);

  const handleCreatePaywall = async () => {
    if (!formData.content_id.trim()) {
      toast.error('Please enter a content ID');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch('/api/paywall/manage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      if (!response.ok) throw new Error('Failed to create paywall');
      
      toast.success('Paywall created successfully');
      setIsCreateModalOpen(false);
      setFormData({
        content_type: 'post',
        content_id: '',
        unlock_type: 'subscription',
        tip_amount: 10,
        is_active: true
      });
      await loadPaywalls();
    } catch (error) {
      console.error('Error creating paywall:', error);
      toast.error('Failed to create paywall');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdatePaywall = async () => {
    if (!editingPaywall) return;

    setIsSubmitting(true);
    try {
      const response = await fetch('/api/paywall/manage', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paywall_id: editingPaywall.id,
          ...formData
        })
      });

      if (!response.ok) throw new Error('Failed to update paywall');
      
      toast.success('Paywall updated successfully');
      setEditingPaywall(null);
      await loadPaywalls();
    } catch (error) {
      console.error('Error updating paywall:', error);
      toast.error('Failed to update paywall');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeletePaywall = async (paywallId: string) => {
    if (!confirm('Are you sure you want to delete this paywall?')) return;

    try {
      const response = await fetch('/api/paywall/manage', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paywall_id: paywallId })
      });

      if (!response.ok) throw new Error('Failed to delete paywall');
      
      toast.success('Paywall deleted successfully');
      await loadPaywalls();
    } catch (error) {
      console.error('Error deleting paywall:', error);
      toast.error('Failed to delete paywall');
    }
  };

  const openEditModal = (paywall: Paywall) => {
    setEditingPaywall(paywall);
    setFormData({
      content_type: paywall.content_type,
      content_id: paywall.content_id,
      unlock_type: paywall.unlock_type,
      tip_amount: paywall.tip_amount || 10,
      is_active: paywall.is_active
    });
  };

  const formatContentType = (type: string) => {
    const types = {
      post: 'Post',
      photo: 'Photo',
      tiphighlight: 'Video Highlight',
      profile_section: 'Profile Section'
    };
    return types[type] || type;
  };

  const formatUnlockType = (type: string) => {
    const types = {
      subscription: 'Subscription Only',
      tip: 'One-time Tip',
      both: 'Subscription or Tip'
    };
    return types[type] || type;
  };

  if (isLoading) {
    return (
      <div className={styles.container}>
        <div className={styles.header}>
          <Skeleton style={{ width: '200px', height: '2rem' }} />
          <Skeleton style={{ width: '120px', height: '2.5rem' }} />
        </div>
        <div className={styles.analyticsGrid}>
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} style={{ height: '100px' }} />
          ))}
        </div>
        <div className={styles.paywallsList}>
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} style={{ height: '80px' }} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.headerContent}>
          <h2 className={styles.title}>
            <Lock size={24} />
            Paywall Management
          </h2>
          <p className={styles.subtitle}>
            Control access to your premium content and track performance
          </p>
        </div>
        <Button onClick={() => setIsCreateModalOpen(true)}>
          <Plus size={16} />
          Create Paywall
        </Button>
      </div>

      {/* Analytics Overview */}
      {analytics && (
        <div className={styles.analyticsGrid}>
          <div className={styles.analyticsCard}>
            <div className={styles.analyticsIcon}>
              <Eye size={20} />
            </div>
            <div className={styles.analyticsContent}>
              <h3>{analytics.total_views.toLocaleString()}</h3>
              <p>Total Views</p>
            </div>
          </div>
          <div className={styles.analyticsCard}>
            <div className={styles.analyticsIcon}>
              <Users size={20} />
            </div>
            <div className={styles.analyticsContent}>
              <h3>{analytics.total_unlocks.toLocaleString()}</h3>
              <p>Content Unlocked</p>
            </div>
          </div>
          <div className={styles.analyticsCard}>
            <div className={styles.analyticsIcon}>
              <TrendingUp size={20} />
            </div>
            <div className={styles.analyticsContent}>
              <h3>{analytics.conversion_rate.toFixed(1)}%</h3>
              <p>Conversion Rate</p>
            </div>
          </div>
          <div className={styles.analyticsCard}>
            <div className={styles.analyticsIcon}>
              <Coins size={20} />
            </div>
            <div className={styles.analyticsContent}>
              <h3>£{analytics.total_revenue.toFixed(2)}</h3>
              <p>Total Revenue</p>
            </div>
          </div>
        </div>
      )}

      {/* Paywalls List */}
      <div className={styles.paywallsList}>
        <h3 className={styles.sectionTitle}>Your Paywalls ({paywalls.length})</h3>
        
        {paywalls.length === 0 ? (
          <div className={styles.emptyState}>
            <Lock size={48} />
            <h4>No paywalls created yet</h4>
            <p>Create your first paywall to start monetizing your content</p>
            <Button onClick={() => setIsCreateModalOpen(true)}>
              <Plus size={16} />
              Create First Paywall
            </Button>
          </div>
        ) : (
          <div className={styles.paywallsGrid}>
            {paywalls.map((paywall) => (
              <div key={paywall.id} className={styles.paywallCard}>
                <div className={styles.paywallHeader}>
                  <div className={styles.paywallMeta}>
                    <Badge variant={paywall.is_active ? "default" : "secondary"}>
                      {paywall.is_active ? "Active" : "Inactive"}
                    </Badge>
                    <span className={styles.contentType}>
                      {formatContentType(paywall.content_type)}
                    </span>
                  </div>
                  <div className={styles.paywallActions}>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openEditModal(paywall)}
                    >
                      <Edit size={14} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeletePaywall(paywall.id)}
                      className={styles.deleteButton}
                    >
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </div>
                <div className={styles.paywallContent}>
                  <p className={styles.contentId}>
                    Content ID: <code>{paywall.content_id}</code>
                  </p>
                  <p className={styles.unlockType}>
                    {formatUnlockType(paywall.unlock_type)}
                    {paywall.tip_amount && ` - £${paywall.tip_amount}`}
                  </p>
                  <p className={styles.createdDate}>
                    Created {new Date(paywall.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create/Edit Paywall Modal */}
      <Dialog 
        open={isCreateModalOpen || editingPaywall !== null} 
        onOpenChange={(open) => {
          if (!open) {
            setIsCreateModalOpen(false);
            setEditingPaywall(null);
          }
        }}
      >
        <DialogContent className={styles.modalContent}>
          <DialogHeader>
            <DialogTitle>
              {editingPaywall ? 'Edit Paywall' : 'Create New Paywall'}
            </DialogTitle>
          </DialogHeader>
          
          <div className={styles.form}>
            <div className={styles.formGroup}>
              <label className={styles.label}>Content Type</label>
              <Select
                value={formData.content_type}
                onValueChange={(value) => setFormData(prev => ({ ...prev, content_type: value as any }))}
              >
                <option value="post">Post</option>
                <option value="photo">Photo</option>
                <option value="tiphighlight">Video Highlight</option>
                <option value="profile_section">Profile Section</option>
              </Select>
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>Content ID</label>
              <Input
                value={formData.content_id}
                onChange={(e) => setFormData(prev => ({ ...prev, content_id: e.target.value }))}
                placeholder="Enter the ID of the content to protect"
              />
              <p className={styles.hint}>
                You can find content IDs in your posts, photos, or highlights
              </p>
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>Unlock Method</label>
              <Select
                value={formData.unlock_type}
                onValueChange={(value) => setFormData(prev => ({ ...prev, unlock_type: value as any }))}
              >
                <option value="subscription">Subscription Only</option>
                <option value="tip">One-time Tip</option>
                <option value="both">Subscription or Tip</option>
              </Select>
            </div>

            {(formData.unlock_type === 'tip' || formData.unlock_type === 'both') && (
              <div className={styles.formGroup}>
                <label className={styles.label}>Tip Amount (£)</label>
                <Input
                  type="number"
                  min="1"
                  max="100"
                  value={formData.tip_amount}
                  onChange={(e) => setFormData(prev => ({ ...prev, tip_amount: Number(e.target.value) }))}
                />
              </div>
            )}

            <div className={styles.formGroup}>
              <div className={styles.switchGroup}>
                <Switch
                  checked={formData.is_active}
                  onCheckedChange={(checked) => setFormData(prev => ({ ...prev, is_active: checked }))}
                />
                <label className={styles.label}>Active</label>
              </div>
              <p className={styles.hint}>
                Only active paywalls will protect content
              </p>
            </div>

            <div className={styles.formActions}>
              <Button
                variant="outline"
                onClick={() => {
                  setIsCreateModalOpen(false);
                  setEditingPaywall(null);
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={editingPaywall ? handleUpdatePaywall : handleCreatePaywall}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Saving...' : editingPaywall ? 'Update' : 'Create'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PaywallManagement;
