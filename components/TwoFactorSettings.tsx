import React, { useState, useEffect } from 'react';
import { supabase } from '../helpers/supabaseClient';
import { TwoFactorService } from '../helpers/twoFactorService';
import TwoFactorSetup from './TwoFactorSetup';

export default function TwoFactorSettings() {
  const [is2FAEnabled, setIs2FAEnabled] = useState<boolean>(false);
  const [loading, setLoading] = useState(true);
  const [showSetup, setShowSetup] = useState(false);
  const [showDisableConfirm, setShowDisableConfirm] = useState(false);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    check2FAStatus();
  }, []);

  const check2FAStatus = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const enabled = await TwoFactorService.is2FAEnabled(user.id);
      setIs2FAEnabled(enabled);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to check 2FA status');
    } finally {
      setLoading(false);
    }
  };

  const handleDisable2FA = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      await TwoFactorService.disable2FA(user.id);
      setIs2FAEnabled(false);
      setShowDisableConfirm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to disable 2FA');
    }
  };

  const handleSetupComplete = () => {
    setShowSetup(false);
    check2FAStatus();
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="h-10 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  if (showSetup) {
    return (
      <div className="p-6">
        <TwoFactorSetup 
          onComplete={handleSetupComplete}
          onCancel={() => setShowSetup(false)}
        />
      </div>
    );
  }

  return (
    <div className="p-6">
      <h3 className="text-lg font-semibold mb-4">Two-Factor Authentication</h3>
      
      {error && (
        <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
          {error}
        </div>
      )}

      <div className="bg-white border rounded-lg p-4">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="font-medium">2FA Status</h4>
            <p className="text-sm text-gray-600">
              {is2FAEnabled ? (
                <span className="text-green-600">✓ Enabled</span>
              ) : (
                <span className="text-red-600">✗ Disabled</span>
              )}
            </p>
          </div>
          
          <div className="flex space-x-2">
            {!is2FAEnabled ? (
              <button
                onClick={() => setShowSetup(true)}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                Enable 2FA
              </button>
            ) : (
              <button
                onClick={() => setShowDisableConfirm(true)}
                className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
              >
                Disable 2FA
              </button>
            )}
          </div>
        </div>

        {is2FAEnabled && (
          <div className="mt-4 pt-4 border-t">
            <h5 className="font-medium mb-2">2FA Benefits</h5>
            <ul className="text-sm text-gray-600 space-y-1">
              <li>• Extra security for your account</li>
              <li>• Protection against unauthorized access</li>
              <li>• Required for admin accounts</li>
              <li>• Backup codes for account recovery</li>
            </ul>
          </div>
        )}
      </div>

      {showDisableConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md mx-4">
            <h3 className="text-lg font-semibold mb-4">Disable Two-Factor Authentication?</h3>
            <p className="text-gray-600 mb-6">
              This will make your account less secure. Are you sure you want to disable 2FA?
            </p>
            
            <div className="flex space-x-3">
              <button
                onClick={handleDisable2FA}
                className="flex-1 bg-red-600 text-white py-2 px-4 rounded-md hover:bg-red-700"
              >
                Yes, Disable
              </button>
              <button
                onClick={() => setShowDisableConfirm(false)}
                className="flex-1 bg-gray-300 text-gray-700 py-2 px-4 rounded-md hover:bg-gray-400"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
