/**
 * Edit User Modal Tests
 * Tests for the admin edit user functionality
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { EditUserModal, UserEditData } from '../EditUserModal';

// Mock user data
const mockUser: UserEditData = {
  id: 'test-user-1',
  username: 'testuser',
  display_name: 'Test User',
  email: 'test@example.com',
  plan: 'free',
  is_creator: false,
  is_admin: false,
  creator_mode_status: 'off',
  monthly_subscription_price: 0,
  coin_balance: 100,
  avatar_url: 'https://example.com/avatar.jpg'
};

const mockOnSave = jest.fn();
const mockOnClose = jest.fn();

describe('EditUserModal', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders user information correctly', () => {
    render(
      <EditUserModal
        user={mockUser}
        isOpen={true}
        onClose={mockOnClose}
        onSave={mockOnSave}
      />
    );

    expect(screen.getByText('Edit User')).toBeInTheDocument();
    expect(screen.getByText('@testuser')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Test User')).toBeInTheDocument();
    expect(screen.getByDisplayValue('test@example.com')).toBeInTheDocument();
  });

  it('allows editing user roles', () => {
    render(
      <EditUserModal
        user={mockUser}
        isOpen={true}
        onClose={mockOnClose}
        onSave={mockOnSave}
      />
    );

    const adminCheckbox = screen.getByLabelText(/Admin User/i);
    const creatorCheckbox = screen.getByLabelText(/Creator Account/i);

    expect(adminCheckbox).not.toBeChecked();
    expect(creatorCheckbox).not.toBeChecked();

    fireEvent.click(adminCheckbox);
    fireEvent.click(creatorCheckbox);

    expect(adminCheckbox).toBeChecked();
    expect(creatorCheckbox).toBeChecked();
  });

  it('validates required fields', async () => {
    render(
      <EditUserModal
        user={mockUser}
        isOpen={true}
        onClose={mockOnClose}
        onSave={mockOnSave}
      />
    );

    const displayNameInput = screen.getByDisplayValue('Test User');
    const saveButton = screen.getByText('Save Changes');

    // Clear required field
    fireEvent.change(displayNameInput, { target: { value: '' } });
    fireEvent.click(saveButton);

    await waitFor(() => {
      expect(screen.getByText('Display name is required')).toBeInTheDocument();
    });
  });

  it('calls onSave with correct data when form is valid', async () => {
    mockOnSave.mockResolvedValue({ success: true, message: 'Success' });

    render(
      <EditUserModal
        user={mockUser}
        isOpen={true}
        onClose={mockOnClose}
        onSave={mockOnSave}
      />
    );

    const displayNameInput = screen.getByDisplayValue('Test User');
    const adminCheckbox = screen.getByLabelText(/Admin User/i);
    const saveButton = screen.getByText('Save Changes');

    // Make changes
    fireEvent.change(displayNameInput, { target: { value: 'Updated Name' } });
    fireEvent.click(adminCheckbox);
    fireEvent.click(saveButton);

    await waitFor(() => {
      expect(mockOnSave).toHaveBeenCalledWith('test-user-1', {
        display_name: 'Updated Name',
        email: 'test@example.com',
        plan: 'free',
        is_creator: false,
        is_admin: true,
        creator_mode_status: 'off',
        monthly_subscription_price: 0,
        coin_balance: 100
      });
    });
  });

  it('closes modal when save is successful', async () => {
    mockOnSave.mockResolvedValue({ success: true, message: 'Success' });

    render(
      <EditUserModal
        user={mockUser}
        isOpen={true}
        onClose={mockOnClose}
        onSave={mockOnSave}
      />
    );

    const saveButton = screen.getByText('Save Changes');
    fireEvent.click(saveButton);

    await waitFor(() => {
      expect(mockOnClose).toHaveBeenCalled();
    });
  });

  it('shows error message when save fails', async () => {
    mockOnSave.mockResolvedValue({ success: false, message: 'Save failed' });

    render(
      <EditUserModal
        user={mockUser}
        isOpen={true}
        onClose={mockOnClose}
        onSave={mockOnSave}
      />
    );

    const saveButton = screen.getByText('Save Changes');
    fireEvent.click(saveButton);

    await waitFor(() => {
      expect(screen.getByText('Save failed')).toBeInTheDocument();
    });
  });
});
