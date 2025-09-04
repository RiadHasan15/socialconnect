import React, { useState, useEffect } from 'react';
import { Save, User, Mail, Crown, Banknote } from 'lucide-react';
import { Button } from './Button';
import { Input } from './Input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './Dialog';
import { formatDisplayCurrency } from '../helpers/currencyUtils';
import { toast } from 'sonner';
import styles from './EditCreatorModal.module.css';

interface Creator {
  id: string;
  username: string;
  display_name: string;
  email: string;
  plan: 'free' | 'pro' | 'elite';
  creator_mode_status: 'off' | 'pending' | 'approved';
  monthly_subscription_price: number;
  subscriber_count: number;
  monthly_revenue: number;
  total_revenue: number;
  churn_rate: number;
  avatar_url?: string;
}

interface EditCreatorModalProps {
  creator: Creator | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (creatorId: string, updates: Partial<Creator>) => Promise<void>;
  loading?: boolean;
}

export const EditCreatorModal: React.FC<EditCreatorModalProps> = ({
  creator,
  isOpen,
  onClose,
  onSave,
  loading = false
}) => {
  const [formData, setFormData] = useState({
    display_name: '',
    email: '',
    plan: 'free' as 'free' | 'pro' | 'elite',
    creator_mode_status: 'off' as 'off' | 'pending' | 'approved',
    monthly_subscription_price: 0
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (creator) {
      setFormData({
        display_name: creator.display_name || '',
        email: creator.email || '',
        plan: creator.plan || 'free',
        creator_mode_status: creator.creator_mode_status || 'off',
        monthly_subscription_price: creator.monthly_subscription_price || 0
      });
      setErrors({});
    }
  }, [creator]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.display_name.trim()) {
      newErrors.display_name = 'Display name is required';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (formData.monthly_subscription_price < 0) {
      newErrors.monthly_subscription_price = 'Price cannot be negative';
    }

    if (formData.monthly_subscription_price > 999.99) {
      newErrors.monthly_subscription_price = 'Price cannot exceed £999.99';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm() || !creator) {
      return;
    }

    try {
      await onSave(creator.id, formData);
      toast.success('Creator updated successfully');
      onClose();
    } catch (error) {
      console.error('Error updating creator:', error);
      toast.error('Failed to update creator');
    }
  };

  const handleInputChange = (field: string, value: string | number) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: ''
      }));
    }
  };


  const handlePlanSelect = (plan: 'free' | 'pro' | 'elite') => {
    console.log('Plan selected:', plan);
    console.log('Current formData before:', formData);
    setFormData(prev => {
      const newData = {
        ...prev,
        plan
      };
      console.log('New formData after:', newData);
      return newData;
    });
  };

  const handleStatusSelect = (status: 'off' | 'pending' | 'approved') => {
    console.log('Status selected:', status);
    console.log('Current formData before:', formData);
    setFormData(prev => {
      const newData = {
        ...prev,
        creator_mode_status: status
      };
      console.log('New formData after:', newData);
      return newData;
    });
  };

  if (!creator) return null;

  console.log('Rendering with formData:', formData);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className={styles.modalContent}>
        <DialogHeader>
          <DialogTitle className={styles.title}>
            <User size={20} />
            Edit Creator: {creator.username}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.formGrid}>
            {/* Display Name */}
            <div className={styles.formGroup}>
              <label className={styles.label}>
                <User size={16} />
                Display Name
              </label>
              <Input
                value={formData.display_name}
                onChange={(e) => handleInputChange('display_name', e.target.value)}
                placeholder="Enter display name"
                className={errors.display_name ? styles.errorInput : ''}
              />
              {errors.display_name && (
                <span className={styles.errorText}>{errors.display_name}</span>
              )}
            </div>

            {/* Email */}
            <div className={styles.formGroup}>
              <label className={styles.label}>
                <Mail size={16} />
                Email
              </label>
              <Input
                type="email"
                value={formData.email}
                onChange={(e) => handleInputChange('email', e.target.value)}
                placeholder="Enter email address"
                className={errors.email ? styles.errorInput : ''}
              />
              {errors.email && (
                <span className={styles.errorText}>{errors.email}</span>
              )}
            </div>

            {/* Plan */}
            <div className={styles.formGroup}>
              <label className={styles.label}>
                <Crown size={16} />
                Plan
              </label>
              <div className={styles.planSelector}>
                {(['free', 'pro', 'elite'] as const).map((plan) => (
                  <button
                    key={`${plan}-${formData.plan}`}
                    type="button"
                    className={`${styles.planOption} ${
                      formData.plan === plan ? styles.planOptionActive : ''
                    }`}
                    data-plan={plan}
                    data-selected={formData.plan === plan}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      console.log('Button clicked!', plan);
                      handlePlanSelect(plan);
                    }}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      console.log('Button mousedown!', plan);
                    }}
                  >
                    {plan.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            {/* Creator Status */}
            <div className={styles.formGroup}>
              <label className={styles.label}>
                <Crown size={16} />
                Creator Status
              </label>
              <div className={styles.statusSelector}>
                {(['off', 'pending', 'approved'] as const).map((status) => (
                  <button
                    key={`${status}-${formData.creator_mode_status}`}
                    type="button"
                    className={`${styles.statusOption} ${
                      formData.creator_mode_status === status ? styles.statusOptionActive : ''
                    }`}
                    data-status={status}
                    data-selected={formData.creator_mode_status === status}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      console.log('Status button clicked!', status);
                      handleStatusSelect(status);
                    }}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      console.log('Status button mousedown!', status);
                    }}
                  >
                    {status === 'off' ? 'Disabled' : 
                     status === 'pending' ? 'Pending' : 'Approved'}
                  </button>
                ))}
              </div>
            </div>

            {/* Monthly Subscription Price */}
            <div className={styles.formGroup}>
              <label className={styles.label}>
                <Banknote size={16} />
                Monthly Subscription Price
              </label>
              <div className={styles.priceInput}>
                <span className={styles.currencySymbol}>£</span>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  max="999.99"
                  value={formData.monthly_subscription_price}
                  onChange={(e) => handleInputChange('monthly_subscription_price', parseFloat(e.target.value) || 0)}
                  placeholder="0.00"
                  className={errors.monthly_subscription_price ? styles.errorInput : ''}
                />
              </div>
              {errors.monthly_subscription_price && (
                <span className={styles.errorText}>{errors.monthly_subscription_price}</span>
              )}
            </div>
          </div>

          {/* Creator Stats (Read-only) */}
          <div className={styles.statsSection}>
            <h3 className={styles.statsTitle}>Creator Statistics</h3>
            <div className={styles.statsGrid}>
              <div className={styles.statItem}>
                <span className={styles.statLabel}>Subscribers</span>
                <span className={styles.statValue}>{creator.subscriber_count.toLocaleString()}</span>
              </div>
              <div className={styles.statItem}>
                <span className={styles.statLabel}>Monthly Revenue</span>
                <span className={styles.statValue}>{formatDisplayCurrency(creator.monthly_revenue)}</span>
              </div>
              <div className={styles.statItem}>
                <span className={styles.statLabel}>Total Revenue</span>
                <span className={styles.statValue}>{formatDisplayCurrency(creator.total_revenue)}</span>
              </div>
              <div className={styles.statItem}>
                <span className={styles.statLabel}>Churn Rate</span>
                <span className={styles.statValue}>{creator.churn_rate}%</span>
              </div>
            </div>
          </div>

          {/* Form Actions */}
          <div className={styles.formActions}>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className={styles.saveButton}
            >
              <Save size={16} />
              {loading ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
