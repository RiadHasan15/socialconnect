/**
 * System Settings Component
 * Comprehensive system configuration interface for admins
 * Created: January 3, 2025
 */

import React, { useState, useEffect } from 'react';
import { 
  Settings, 
  Shield, 
  Bell, 
  Globe, 
  Database, 
  Zap, 
  AlertTriangle, 
  Save, 
  RefreshCw,
  CheckCircle,
  XCircle,
  Info,
  DollarSign
} from 'lucide-react';
import { Button } from './Button';
import { Input } from './Input';
import { Badge } from './Badge';
import { Switch } from './Switch';
import { Textarea } from './Textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './Card';
import { Alert, AlertDescription } from './Alert';
import { useSystemSettings, useSystemActions } from '../helpers/useSystemSettings';
import { PlatformFeeManager } from './PlatformFeeManager';
import styles from './SystemSettings.module.css';

interface SystemSettingsData {
  // Feature Flags
  maintenance_mode: boolean;
  registration_enabled: boolean;
  creator_applications_enabled: boolean;
  premium_features_enabled: boolean;
  real_time_notifications: boolean;
  advanced_analytics: boolean;
  payments_platform_managed: boolean;
  
  // System Limits
  max_file_size_mb: number;
  max_posts_per_day: number;
  max_followers_per_user: number;
  max_coin_balance: number;
  
  // Security Settings
  session_timeout_minutes: number;
  max_login_attempts: number;
  require_email_verification: boolean;
  two_factor_required: boolean;
  
  // Notification Settings
  email_notifications_enabled: boolean;
  push_notifications_enabled: boolean;
  sms_notifications_enabled: boolean;
  
  // Content Settings
  auto_moderation_enabled: boolean;
  content_scanning_enabled: boolean;
  profanity_filter_enabled: boolean;
  
  // Financial Settings
  platform_fee_percentage: number;
  minimum_tip_amount: number;
  maximum_tip_amount: number;
  withdrawal_minimum: number;
  
  // System Messages
  maintenance_message: string;
  welcome_message: string;
  terms_of_service_url: string;
  privacy_policy_url: string;
}

export const SystemSettings: React.FC = () => {
  const [settings, setSettings] = useState<SystemSettingsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [hasChanges, setHasChanges] = useState(false);

  // Mock data for now - will be replaced with real API calls
  useEffect(() => {
    // Simulate loading system settings
    setTimeout(() => {
      setSettings({
        // Feature Flags
        maintenance_mode: false,
        registration_enabled: true,
        creator_applications_enabled: true,
        premium_features_enabled: true,
        real_time_notifications: true,
        advanced_analytics: true,
        payments_platform_managed: true,
        
        // System Limits
        max_file_size_mb: 10,
        max_posts_per_day: 50,
        max_followers_per_user: 10000,
        max_coin_balance: 100000,
        
        // Security Settings
        session_timeout_minutes: 60,
        max_login_attempts: 5,
        require_email_verification: true,
        two_factor_required: false,
        
        // Notification Settings
        email_notifications_enabled: true,
        push_notifications_enabled: true,
        sms_notifications_enabled: false,
        
        // Content Settings
        auto_moderation_enabled: true,
        content_scanning_enabled: true,
        profanity_filter_enabled: true,
        
        // Financial Settings
        platform_fee_percentage: 5.0,
        minimum_tip_amount: 1.0,
        maximum_tip_amount: 1000.0,
        withdrawal_minimum: 10.0,
        
        // System Messages
        maintenance_message: 'We are currently performing scheduled maintenance. Please check back soon.',
        welcome_message: 'Welcome to SocialConnect! Start connecting with creators and supporters.',
        terms_of_service_url: 'https://socialconnect.com/terms',
        privacy_policy_url: 'https://socialconnect.com/privacy'
      });
      setLoading(false);
    }, 1000);
  }, []);

  const handleSettingChange = (key: keyof SystemSettingsData, value: any) => {
    if (!settings) return;
    
    setSettings(prev => ({
      ...prev!,
      [key]: value
    }));
    setHasChanges(true);
    setError(null);
    setSuccess(null);
  };

  const handleSave = async () => {
    if (!settings) return;
    
    setSaving(true);
    setError(null);
    
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      setSuccess('System settings saved successfully!');
      setHasChanges(false);
      
      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError('Failed to save system settings. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    if (window.confirm('Are you sure you want to reset all settings to their default values?')) {
      setSettings(null);
      setLoading(true);
      setHasChanges(false);
      setError(null);
      setSuccess(null);
      
      // Reload settings
      setTimeout(() => {
        setSettings({
          maintenance_mode: false,
          registration_enabled: true,
          creator_applications_enabled: true,
          premium_features_enabled: true,
          real_time_notifications: true,
          advanced_analytics: true,
          payments_platform_managed: true,
          max_file_size_mb: 10,
          max_posts_per_day: 50,
          max_followers_per_user: 10000,
          max_coin_balance: 100000,
          session_timeout_minutes: 60,
          max_login_attempts: 5,
          require_email_verification: true,
          two_factor_required: false,
          email_notifications_enabled: true,
          push_notifications_enabled: true,
          sms_notifications_enabled: false,
          auto_moderation_enabled: true,
          content_scanning_enabled: true,
          profanity_filter_enabled: true,
          platform_fee_percentage: 5.0,
          minimum_tip_amount: 1.0,
          maximum_tip_amount: 1000.0,
          withdrawal_minimum: 10.0,
          maintenance_message: 'We are currently performing scheduled maintenance. Please check back soon.',
          welcome_message: 'Welcome to SocialConnect! Start connecting with creators and supporters.',
          terms_of_service_url: 'https://socialconnect.com/terms',
          privacy_policy_url: 'https://socialconnect.com/privacy'
        });
        setLoading(false);
      }, 1000);
    }
  };

  if (loading) {
    return (
      <div className={styles.loadingContainer}>
        <div className={styles.loadingSpinner}>
          <RefreshCw size={24} className={styles.spinning} />
        </div>
        <p>Loading system settings...</p>
      </div>
    );
  }

  if (!settings) {
    return (
      <div className={styles.errorContainer}>
        <XCircle size={48} className={styles.errorIcon} />
        <h3>Failed to load system settings</h3>
        <p>Please try refreshing the page or contact support if the problem persists.</p>
        <Button onClick={() => window.location.reload()}>
          <RefreshCw size={16} />
          Refresh Page
        </Button>
      </div>
    );
  }

  return (
    <div className={styles.settingsContainer}>
      <div className={styles.settingsHeader}>
        <div className={styles.headerInfo}>
          <Settings size={24} className={styles.headerIcon} />
          <div>
            <h2 className={styles.headerTitle}>System Settings</h2>
            <p className={styles.headerDescription}>
              Configure platform-wide settings, feature flags, and system behavior
            </p>
          </div>
        </div>
        
        <div className={styles.headerActions}>
          <Button
            variant="outline"
            onClick={handleReset}
            disabled={saving}
          >
            <RefreshCw size={16} />
            Reset to Defaults
          </Button>
          <Button
            onClick={handleSave}
            disabled={saving || !hasChanges}
            className={styles.saveButton}
          >
            <Save size={16} />
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </div>

      {error && (
        <Alert className={styles.alert}>
          <XCircle size={16} />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert className={styles.successAlert}>
          <CheckCircle size={16} />
          <AlertDescription>{success}</AlertDescription>
        </Alert>
      )}

      <div className={styles.settingsGrid}>
        {/* Feature Flags */}
        <Card className={styles.settingsCard}>
          <CardHeader>
            <CardTitle className={styles.cardTitle}>
              <Zap size={20} />
              Feature Flags
            </CardTitle>
            <CardDescription>
              Enable or disable platform features
            </CardDescription>
          </CardHeader>
          <CardContent className={styles.cardContent}>
            <div className={styles.settingItem}>
              <div className={styles.settingInfo}>
                <label className={styles.settingLabel}>Maintenance Mode</label>
                <p className={styles.settingDescription}>
                  Temporarily disable the platform for maintenance
                </p>
              </div>
              <Switch
                checked={settings.maintenance_mode}
                onCheckedChange={(checked) => handleSettingChange('maintenance_mode', checked)}
              />
            </div>

            <div className={styles.settingItem}>
              <div className={styles.settingInfo}>
                <label className={styles.settingLabel}>User Registration</label>
                <p className={styles.settingDescription}>
                  Allow new users to register accounts
                </p>
              </div>
              <Switch
                checked={settings.registration_enabled}
                onCheckedChange={(checked) => handleSettingChange('registration_enabled', checked)}
              />
            </div>

            <div className={styles.settingItem}>
              <div className={styles.settingInfo}>
                <label className={styles.settingLabel}>Creator Applications</label>
                <p className={styles.settingDescription}>
                  Allow users to apply for creator status
                </p>
              </div>
              <Switch
                checked={settings.creator_applications_enabled}
                onCheckedChange={(checked) => handleSettingChange('creator_applications_enabled', checked)}
              />
            </div>

            <div className={styles.settingItem}>
              <div className={styles.settingInfo}>
                <label className={styles.settingLabel}>Premium Features</label>
                <p className={styles.settingDescription}>
                  Enable premium subscription features
                </p>
              </div>
              <Switch
                checked={settings.premium_features_enabled}
                onCheckedChange={(checked) => handleSettingChange('premium_features_enabled', checked)}
              />
            </div>

            <div className={styles.settingItem}>
              <div className={styles.settingInfo}>
                <label className={styles.settingLabel}>Real-time Notifications</label>
                <p className={styles.settingDescription}>
                  Enable real-time push notifications
                </p>
              </div>
              <Switch
                checked={settings.real_time_notifications}
                onCheckedChange={(checked) => handleSettingChange('real_time_notifications', checked)}
              />
            </div>

            <div className={styles.settingItem}>
              <div className={styles.settingInfo}>
                <label className={styles.settingLabel}>Platform-Managed Payments</label>
                <p className={styles.settingDescription}>
                  Route payments to Tip's Stripe account and record manual PayPal payouts
                </p>
              </div>
              <Switch
                checked={settings.payments_platform_managed}
                onCheckedChange={(checked) => handleSettingChange('payments_platform_managed', checked)}
              />
            </div>

            <div className={styles.settingItem}>
              <div className={styles.settingInfo}>
                <label className={styles.settingLabel}>Advanced Analytics</label>
                <p className={styles.settingDescription}>
                  Enable detailed analytics and reporting
                </p>
              </div>
              <Switch
                checked={settings.advanced_analytics}
                onCheckedChange={(checked) => handleSettingChange('advanced_analytics', checked)}
              />
            </div>
          </CardContent>
        </Card>

        {/* System Limits */}
        <Card className={styles.settingsCard}>
          <CardHeader>
            <CardTitle className={styles.cardTitle}>
              <Database size={20} />
              System Limits
            </CardTitle>
            <CardDescription>
              Configure platform usage limits
            </CardDescription>
          </CardHeader>
          <CardContent className={styles.cardContent}>
            <div className={styles.settingItem}>
              <div className={styles.settingInfo}>
                <label className={styles.settingLabel}>Max File Size (MB)</label>
                <p className={styles.settingDescription}>
                  Maximum file size for uploads
                </p>
              </div>
              <Input
                type="number"
                value={settings.max_file_size_mb}
                onChange={(e) => handleSettingChange('max_file_size_mb', parseInt(e.target.value) || 0)}
                className={styles.numberInput}
              />
            </div>

            <div className={styles.settingItem}>
              <div className={styles.settingInfo}>
                <label className={styles.settingLabel}>Max Posts Per Day</label>
                <p className={styles.settingDescription}>
                  Maximum posts a user can create daily
                </p>
              </div>
              <Input
                type="number"
                value={settings.max_posts_per_day}
                onChange={(e) => handleSettingChange('max_posts_per_day', parseInt(e.target.value) || 0)}
                className={styles.numberInput}
              />
            </div>

            <div className={styles.settingItem}>
              <div className={styles.settingInfo}>
                <label className={styles.settingLabel}>Max Followers Per User</label>
                <p className={styles.settingDescription}>
                  Maximum followers a user can have
                </p>
              </div>
              <Input
                type="number"
                value={settings.max_followers_per_user}
                onChange={(e) => handleSettingChange('max_followers_per_user', parseInt(e.target.value) || 0)}
                className={styles.numberInput}
              />
            </div>

            <div className={styles.settingItem}>
              <div className={styles.settingInfo}>
                <label className={styles.settingLabel}>Max Coin Balance</label>
                <p className={styles.settingDescription}>
                  Maximum coins a user can hold
                </p>
              </div>
              <Input
                type="number"
                value={settings.max_coin_balance}
                onChange={(e) => handleSettingChange('max_coin_balance', parseInt(e.target.value) || 0)}
                className={styles.numberInput}
              />
            </div>
          </CardContent>
        </Card>

        {/* Security Settings */}
        <Card className={styles.settingsCard}>
          <CardHeader>
            <CardTitle className={styles.cardTitle}>
              <Shield size={20} />
              Security Settings
            </CardTitle>
            <CardDescription>
              Configure security and authentication
            </CardDescription>
          </CardHeader>
          <CardContent className={styles.cardContent}>
            <div className={styles.settingItem}>
              <div className={styles.settingInfo}>
                <label className={styles.settingLabel}>Session Timeout (minutes)</label>
                <p className={styles.settingDescription}>
                  How long before users are logged out
                </p>
              </div>
              <Input
                type="number"
                value={settings.session_timeout_minutes}
                onChange={(e) => handleSettingChange('session_timeout_minutes', parseInt(e.target.value) || 0)}
                className={styles.numberInput}
              />
            </div>

            <div className={styles.settingItem}>
              <div className={styles.settingInfo}>
                <label className={styles.settingLabel}>Max Login Attempts</label>
                <p className={styles.settingDescription}>
                  Maximum failed login attempts before lockout
                </p>
              </div>
              <Input
                type="number"
                value={settings.max_login_attempts}
                onChange={(e) => handleSettingChange('max_login_attempts', parseInt(e.target.value) || 0)}
                className={styles.numberInput}
              />
            </div>

            <div className={styles.settingItem}>
              <div className={styles.settingInfo}>
                <label className={styles.settingLabel}>Require Email Verification</label>
                <p className={styles.settingDescription}>
                  Users must verify their email address
                </p>
              </div>
              <Switch
                checked={settings.require_email_verification}
                onCheckedChange={(checked) => handleSettingChange('require_email_verification', checked)}
              />
            </div>

            <div className={styles.settingItem}>
              <div className={styles.settingInfo}>
                <label className={styles.settingLabel}>Require Two-Factor Authentication</label>
                <p className={styles.settingDescription}>
                  Force all users to enable 2FA
                </p>
              </div>
              <Switch
                checked={settings.two_factor_required}
                onCheckedChange={(checked) => handleSettingChange('two_factor_required', checked)}
              />
            </div>
          </CardContent>
        </Card>

        {/* Platform Fee Management */}
        <div className={styles.fullWidthCard}>
          <PlatformFeeManager />
        </div>

        {/* Other Financial Settings */}
        <Card className={styles.settingsCard}>
          <CardHeader>
            <CardTitle className={styles.cardTitle}>
              <DollarSign size={20} />
              Transaction Limits
            </CardTitle>
            <CardDescription>
              Configure transaction amount limits
            </CardDescription>
          </CardHeader>
          <CardContent className={styles.cardContent}>
            <div className={styles.settingItem}>
              <div className={styles.settingInfo}>
                <label className={styles.settingLabel}>Minimum Tip Amount (£)</label>
                <p className={styles.settingDescription}>
                  Minimum amount for tips
                </p>
              </div>
              <Input
                type="number"
                step="0.01"
                value={settings.minimum_tip_amount}
                onChange={(e) => handleSettingChange('minimum_tip_amount', parseFloat(e.target.value) || 0)}
                className={styles.numberInput}
              />
            </div>

            <div className={styles.settingItem}>
              <div className={styles.settingInfo}>
                <label className={styles.settingLabel}>Maximum Tip Amount (£)</label>
                <p className={styles.settingDescription}>
                  Maximum amount for tips
                </p>
              </div>
              <Input
                type="number"
                step="0.01"
                value={settings.maximum_tip_amount}
                onChange={(e) => handleSettingChange('maximum_tip_amount', parseFloat(e.target.value) || 0)}
                className={styles.numberInput}
              />
            </div>

            <div className={styles.settingItem}>
              <div className={styles.settingInfo}>
                <label className={styles.settingLabel}>Withdrawal Minimum (£)</label>
                <p className={styles.settingDescription}>
                  Minimum amount for creator withdrawals
                </p>
              </div>
              <Input
                type="number"
                step="0.01"
                value={settings.withdrawal_minimum}
                onChange={(e) => handleSettingChange('withdrawal_minimum', parseFloat(e.target.value) || 0)}
                className={styles.numberInput}
              />
            </div>
          </CardContent>
        </Card>

        {/* System Messages */}
        <Card className={styles.settingsCard}>
          <CardHeader>
            <CardTitle className={styles.cardTitle}>
              <Globe size={20} />
              System Messages
            </CardTitle>
            <CardDescription>
              Configure platform messages and URLs
            </CardDescription>
          </CardHeader>
          <CardContent className={styles.cardContent}>
            <div className={styles.settingItem}>
              <div className={styles.settingInfo}>
                <label className={styles.settingLabel}>Maintenance Message</label>
                <p className={styles.settingDescription}>
                  Message shown during maintenance mode
                </p>
              </div>
              <Textarea
                value={settings.maintenance_message}
                onChange={(e) => handleSettingChange('maintenance_message', e.target.value)}
                className={styles.textareaInput}
                rows={3}
              />
            </div>

            <div className={styles.settingItem}>
              <div className={styles.settingInfo}>
                <label className={styles.settingLabel}>Welcome Message</label>
                <p className={styles.settingDescription}>
                  Message shown to new users
                </p>
              </div>
              <Textarea
                value={settings.welcome_message}
                onChange={(e) => handleSettingChange('welcome_message', e.target.value)}
                className={styles.textareaInput}
                rows={3}
              />
            </div>

            <div className={styles.settingItem}>
              <div className={styles.settingInfo}>
                <label className={styles.settingLabel}>Terms of Service URL</label>
                <p className={styles.settingDescription}>
                  Link to terms of service page
                </p>
              </div>
              <Input
                type="url"
                value={settings.terms_of_service_url}
                onChange={(e) => handleSettingChange('terms_of_service_url', e.target.value)}
                className={styles.urlInput}
              />
            </div>

            <div className={styles.settingItem}>
              <div className={styles.settingInfo}>
                <label className={styles.settingLabel}>Privacy Policy URL</label>
                <p className={styles.settingDescription}>
                  Link to privacy policy page
                </p>
              </div>
              <Input
                type="url"
                value={settings.privacy_policy_url}
                onChange={(e) => handleSettingChange('privacy_policy_url', e.target.value)}
                className={styles.urlInput}
              />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
