/**
 * Platform Fee Manager Tests
 * Tests for the platform fee management functionality
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { PlatformFeeManager } from '../PlatformFeeManager';

// Mock the hooks
jest.mock('../../helpers/usePlatformFee', () => ({
  usePlatformFee: () => ({
    currentConfig: {
      id: 'test-config-1',
      fee_percentage: 5.0,
      minimum_fee: 0,
      maximum_fee: 1000,
      is_active: true,
      effective_date: '2025-01-03T00:00:00Z',
      created_by: null
    },
    loading: false,
    error: null,
    updating: false,
    updateFeeConfig: jest.fn().mockResolvedValue({ success: true, message: 'Fee updated!' }),
    calculateFee: jest.fn(),
    getFeePreview: jest.fn(),
    getImpactAnalysis: jest.fn().mockResolvedValue({
      currentRevenue: 1000,
      projectedRevenue: 1200,
      revenueChange: 200,
      percentageChange: 20
    }),
    refetch: jest.fn()
  }),
  useFeeHistory: () => ({
    history: [
      {
        id: 'config-1',
        fee_percentage: 5.0,
        minimum_fee: 0,
        maximum_fee: 1000,
        is_active: true,
        effective_date: '2025-01-03T00:00:00Z',
        created_by: null
      }
    ],
    loading: false,
    error: null,
    refetch: jest.fn()
  })
}));

describe('PlatformFeeManager', () => {
  it('renders platform fee management interface', () => {
    render(<PlatformFeeManager />);
    
    expect(screen.getByText('Platform Fee Management')).toBeInTheDocument();
    expect(screen.getByText('Fee Configuration')).toBeInTheDocument();
    expect(screen.getByText('Fee Preview')).toBeInTheDocument();
    expect(screen.getByText('Revenue Impact')).toBeInTheDocument();
    expect(screen.getByText('Fee History')).toBeInTheDocument();
  });

  it('displays current fee configuration', () => {
    render(<PlatformFeeManager />);
    
    expect(screen.getByText('Current Fee: 5%')).toBeInTheDocument();
    expect(screen.getByDisplayValue('5')).toBeInTheDocument(); // fee percentage
    expect(screen.getByDisplayValue('0')).toBeInTheDocument(); // minimum fee
    expect(screen.getByDisplayValue('1000')).toBeInTheDocument(); // maximum fee
  });

  it('shows fee preview with £ currency', () => {
    render(<PlatformFeeManager />);
    
    // Check that £ symbols are displayed in the fee preview
    expect(screen.getByText('£10.00')).toBeInTheDocument();
    expect(screen.getByText('£50.00')).toBeInTheDocument();
    expect(screen.getByText('£100.00')).toBeInTheDocument();
  });

  it('allows editing fee percentage', () => {
    render(<PlatformFeeManager />);
    
    const feeInput = screen.getByDisplayValue('5');
    fireEvent.change(feeInput, { target: { value: '7' } });
    
    expect(feeInput).toHaveValue(7);
  });

  it('shows save button when changes are made', async () => {
    render(<PlatformFeeManager />);
    
    const saveButton = screen.getByText('Update Fee Configuration');
    expect(saveButton).toBeInTheDocument();
    
    const feeInput = screen.getByDisplayValue('5');
    fireEvent.change(feeInput, { target: { value: '7' } });
    
    // Button should become enabled when changes are made
    await waitFor(() => {
      expect(saveButton).not.toBeDisabled();
    });
  });

  it('displays revenue impact analysis', async () => {
    render(<PlatformFeeManager />);
    
    // Wait for impact analysis to load
    await waitFor(() => {
      expect(screen.getByText('Revenue Impact Analysis (30 days)')).toBeInTheDocument();
    });
    
    // Check that £ symbols are used in revenue display
    expect(screen.getByText('£1,000.00')).toBeInTheDocument(); // Current revenue
    expect(screen.getByText('£1,200.00')).toBeInTheDocument(); // Projected revenue
  });

  it('shows fee history', () => {
    render(<PlatformFeeManager />);
    
    expect(screen.getByText('Fee History')).toBeInTheDocument();
    expect(screen.getByText('5%')).toBeInTheDocument(); // Historical fee
    expect(screen.getByText('Active')).toBeInTheDocument(); // Status badge
  });
});
