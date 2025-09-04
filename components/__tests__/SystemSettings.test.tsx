/**
 * System Settings Tests
 * Tests for the system settings functionality
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { SystemSettings } from '../SystemSettings';

// Mock the hooks
jest.mock('../../helpers/useSystemSettings', () => ({
  useSystemSettings: () => ({
    settings: {
      maintenance_mode: false,
      registration_enabled: true,
      creator_applications_enabled: true,
      premium_features_enabled: true,
      real_time_notifications: true,
      advanced_analytics: true,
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
    },
    loading: false,
    error: null,
    refetch: jest.fn()
  }),
  useSystemActions: () => ({
    saveSettings: jest.fn().mockResolvedValue({ success: true, message: 'Settings saved!' }),
    resetSettings: jest.fn().mockResolvedValue({ success: true, message: 'Settings reset!' }),
    toggleMaintenanceMode: jest.fn().mockResolvedValue({ success: true, message: 'Maintenance mode toggled!' }),
    updateFeatureFlag: jest.fn().mockResolvedValue({ success: true, message: 'Feature flag updated!' }),
    loading: false,
    error: null
  })
}));

describe('SystemSettings', () => {
  it('renders system settings interface', () => {
    render(<SystemSettings />);
    
    expect(screen.getByText('System Settings')).toBeInTheDocument();
    expect(screen.getByText('Feature Flags')).toBeInTheDocument();
    expect(screen.getByText('System Limits')).toBeInTheDocument();
    expect(screen.getByText('Security Settings')).toBeInTheDocument();
    expect(screen.getByText('Financial Settings')).toBeInTheDocument();
    expect(screen.getByText('System Messages')).toBeInTheDocument();
  });

  it('displays current settings values', () => {
    render(<SystemSettings />);
    
    expect(screen.getByDisplayValue('10')).toBeInTheDocument(); // max_file_size_mb
    expect(screen.getByDisplayValue('50')).toBeInTheDocument(); // max_posts_per_day
    expect(screen.getByDisplayValue('5.0')).toBeInTheDocument(); // platform_fee_percentage
    expect(screen.getByDisplayValue('We are currently performing scheduled maintenance. Please check back soon.')).toBeInTheDocument();
  });

  it('allows toggling feature flags', () => {
    render(<SystemSettings />);
    
    const maintenanceSwitch = screen.getByLabelText(/Maintenance Mode/i);
    expect(maintenanceSwitch).not.toBeChecked();
    
    fireEvent.click(maintenanceSwitch);
    expect(maintenanceSwitch).toBeChecked();
  });

  it('allows editing numeric values', () => {
    render(<SystemSettings />);
    
    const fileSizeInput = screen.getByDisplayValue('10');
    fireEvent.change(fileSizeInput, { target: { value: '20' } });
    
    expect(fileSizeInput).toHaveValue(20);
  });

  it('allows editing text areas', () => {
    render(<SystemSettings />);
    
    const maintenanceMessage = screen.getByDisplayValue('We are currently performing scheduled maintenance. Please check back soon.');
    fireEvent.change(maintenanceMessage, { target: { value: 'New maintenance message' } });
    
    expect(maintenanceMessage).toHaveValue('New maintenance message');
  });

  it('shows save button when changes are made', async () => {
    render(<SystemSettings />);
    
    const saveButton = screen.getByText('Save Changes');
    expect(saveButton).toBeDisabled();
    
    const fileSizeInput = screen.getByDisplayValue('10');
    fireEvent.change(fileSizeInput, { target: { value: '20' } });
    
    await waitFor(() => {
      expect(saveButton).not.toBeDisabled();
    });
  });

  it('handles save operation', async () => {
    render(<SystemSettings />);
    
    const fileSizeInput = screen.getByDisplayValue('10');
    fireEvent.change(fileSizeInput, { target: { value: '20' } });
    
    const saveButton = screen.getByText('Save Changes');
    fireEvent.click(saveButton);
    
    await waitFor(() => {
      expect(screen.getByText('Saving...')).toBeInTheDocument();
    });
  });

  it('handles reset operation', async () => {
    // Mock window.confirm
    window.confirm = jest.fn(() => true);
    
    render(<SystemSettings />);
    
    const resetButton = screen.getByText('Reset to Defaults');
    fireEvent.click(resetButton);
    
    expect(window.confirm).toHaveBeenCalledWith('Are you sure you want to reset all settings to their default values?');
  });
});
