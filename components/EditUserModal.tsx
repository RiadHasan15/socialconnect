/**
 * Edit User Modal Component
 * Allows admins to edit user roles, creator status, and other properties
 * Created: January 3, 2025
 */

import React, { useState, useEffect } from 'react';
import { X, Save, User, Crown, Shield, AlertCircle } from 'lucide-react';
import { Button } from './Button';
import { Input } from './Input';
import { Badge } from './Badge';
import { Avatar, AvatarImage, AvatarFallback } from './Avatar';
import styles from './EditUserModal.module.css';

export interface UserEditData {
  id: string;
  username: string;
  display_name: string;
  email: string;
  plan: 'free' | 'pro' | 'elite';
  is_creator: boolean;
  is_admin: boolean;
  creator_mode_status: 'off' | 'pending' | 'approved';
  monthly_subscription_price?: number;
  coin_balance: number;
  avatar_url?: string;
}

interface EditUserModalProps {
  user: UserEditData | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (userId: string, updates: Partial<UserEditData>) => Promise<{ success: boolean; message: string }>;
  loading?: boolean;
}

export const EditUserModal: React.FC<EditUserModalProps> = ({
  user,
  isOpen,
  onClose,
  onSave,
  loading = false
}) => {
  const [formData, setFormData] = useState<Partial<UserEditData>>({});
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [saving, setSaving] = useState(false);

  // Initialize form data when user changes
  useEffect(() => {
    if (user) {
      setFormData({
        display_name: user.display_name,
        email: user.email,
        plan: user.plan,
        is_creator: user.is_creator,
        is_admin: user.is_admin,
        creator_mode_status: user.creator_mode_status,
        monthly_subscription_price: user.monthly_subscription_price || 0,
        coin_balance: user.coin_balance
      });
      setErrors({});
    }
  }, [user]);

  const handleInputChange = (field: keyof UserEditData, value: any) => {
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

  const validateForm = (): boolean => {
    const newErrors: { [key: string]: string } = {};

    if (!formData.display_name?.trim()) {
      newErrors.display_name = 'Display name is required';
    }

    if (!formData.email?.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (formData.monthly_subscription_price !== undefined && formData.monthly_subscription_price < 0) {
      newErrors.monthly_subscription_price = 'Subscription price cannot be negative';
    }

    if (formData.coin_balance !== undefined && formData.coin_balance < 0) {
      newErrors.coin_balance = 'Coin balance cannot be negative';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!user || !validateForm()) {
      return;
    }

    setSaving(true);
    try {
      const result = await onSave(user.id, formData);
      if (result.success) {
        onClose();
      } else {
        setErrors({ general: result.message });
      }
    } catch (error) {
      setErrors({ general: 'Failed to save user changes' });
    } finally {
      setSaving(false);
    }
  };

  const handleClose = () => {
    if (!saving) {
      onClose();
    }
  };

  if (!isOpen || !user) {
    return null;
  }

  return (
    <div className={styles.modalOverlay} onClick={handleClose}>
      <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <div className={styles.headerInfo}>
            <Avatar className={styles.userAvatar}>
              <AvatarImage src={user.avatar_url || ''} alt={user.display_name} />
              <AvatarFallback>{user.display_name?.charAt(0) || user.username?.charAt(0) || '?'}</AvatarFallback>
            </Avatar>
            <div className={styles.userInfo}>
              <h2 className={styles.modalTitle}>Edit User</h2>
              <p className={styles.userSubtitle}>@{user.username}</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={handleClose}
            disabled={saving}
            className={styles.closeButton}
          >
            <X size={20} />
          </Button>
        </div>

        <div className={styles.modalBody}>
          {errors.general && (
            <div className={styles.errorBanner}>
              <AlertCircle size={16} />
              <span>{errors.general}</span>
            </div>
          )}

          <div className={styles.formGrid}>
            {/* Basic Information */}
            <div className={styles.formSection}>
              <h3 className={styles.sectionTitle}>
                <User size={16} />
                Basic Information
              </h3>
              
              <div className={styles.formField}>
                <label className={styles.fieldLabel}>Display Name</label>
                <Input
                  value={formData.display_name || ''}
                  onChange={(e) => handleInputChange('display_name', e.target.value)}
                  placeholder="Enter display name"
                  className={errors.display_name ? styles.errorInput : ''}
                />
                {errors.display_name && (
                  <span className={styles.fieldError}>{errors.display_name}</span>
                )}
              </div>

              <div className={styles.formField}>
                <label className={styles.fieldLabel}>Email</label>
                <Input
                  type="email"
                  value={formData.email || ''}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  placeholder="Enter email address"
                  className={errors.email ? styles.errorInput : ''}
                />
                {errors.email && (
                  <span className={styles.fieldError}>{errors.email}</span>
                )}
              </div>

              <div className={styles.formField}>
                <label className={styles.fieldLabel}>Plan</label>
                <select
                  value={formData.plan || 'free'}
                  onChange={(e) => handleInputChange('plan', e.target.value)}
                  className={styles.selectInput}
                >
                  <option value="free">Free</option>
                  <option value="pro">Pro</option>
                  <option value="elite">Elite</option>
                </select>
              </div>
            </div>

            {/* Roles & Permissions */}
            <div className={styles.formSection}>
              <h3 className={styles.sectionTitle}>
                <Shield size={16} />
                Roles & Permissions
              </h3>
              
              <div className={styles.checkboxField}>
                <label className={styles.checkboxLabel}>
                  <input
                    type="checkbox"
                    checked={formData.is_admin || false}
                    onChange={(e) => handleInputChange('is_admin', e.target.checked)}
                    className={styles.checkbox}
                  />
                  <span className={styles.checkboxText}>
                    <Shield size={14} />
                    Admin User
                  </span>
                </label>
                <p className={styles.fieldHelp}>Grants full administrative access to the platform</p>
              </div>

              <div className={styles.checkboxField}>
                <label className={styles.checkboxLabel}>
                  <input
                    type="checkbox"
                    checked={formData.is_creator || false}
                    onChange={(e) => handleInputChange('is_creator', e.target.checked)}
                    className={styles.checkbox}
                  />
                  <span className={styles.checkboxText}>
                    <Crown size={14} />
                    Creator Account
                  </span>
                </label>
                <p className={styles.fieldHelp}>Enables creator features and monetization</p>
              </div>

              {formData.is_creator && (
                <div className={styles.formField}>
                  <label className={styles.fieldLabel}>Creator Status</label>
                  <select
                    value={formData.creator_mode_status || 'off'}
                    onChange={(e) => handleInputChange('creator_mode_status', e.target.value)}
                    className={styles.selectInput}
                  >
                    <option value="off">Off</option>
                    <option value="pending">Pending Approval</option>
                    <option value="approved">Approved</option>
                  </select>
                </div>
              )}
            </div>

            {/* Financial Settings */}
            <div className={styles.formSection}>
              <h3 className={styles.sectionTitle}>
                <Crown size={16} />
                Financial Settings
              </h3>
              
              <div className={styles.formField}>
                <label className={styles.fieldLabel}>Coin Balance</label>
                <Input
                  type="number"
                  min="0"
                  value={formData.coin_balance || 0}
                  onChange={(e) => handleInputChange('coin_balance', parseInt(e.target.value) || 0)}
                  placeholder="Enter coin balance"
                  className={errors.coin_balance ? styles.errorInput : ''}
                />
                {errors.coin_balance && (
                  <span className={styles.fieldError}>{errors.coin_balance}</span>
                )}
              </div>

              {formData.is_creator && (
                <div className={styles.formField}>
                  <label className={styles.fieldLabel}>Monthly Subscription Price ($)</label>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.monthly_subscription_price || 0}
                    onChange={(e) => handleInputChange('monthly_subscription_price', parseFloat(e.target.value) || 0)}
                    placeholder="Enter subscription price"
                    className={errors.monthly_subscription_price ? styles.errorInput : ''}
                  />
                  {errors.monthly_subscription_price && (
                    <span className={styles.fieldError}>{errors.monthly_subscription_price}</span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className={styles.modalFooter}>
          <Button
            variant="outline"
            onClick={handleClose}
            disabled={saving}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={saving || loading}
            className={styles.saveButton}
          >
            <Save size={16} />
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </div>
    </div>
  );
};
