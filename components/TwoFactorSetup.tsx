import React, { useState, useEffect } from 'react';
import { supabase } from '../helpers/supabaseClient';
import { TwoFactorService } from '../helpers/twoFactorService';

interface TwoFactorSetupProps {
  onComplete?: () => void;
  onCancel?: () => void;
}

export default function TwoFactorSetup({ onComplete, onCancel }: TwoFactorSetupProps) {
  const [step, setStep] = useState<'setup' | 'verify' | 'backup-codes'>('setup');
  const [secret, setSecret] = useState<string>('');
  const [qrCodeURL, setQrCodeURL] = useState<string>('');
  const [userEmail, setUserEmail] = useState<string>('');
  const [verificationCode, setVerificationCode] = useState<string>('');
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    initializeSetup();
  }, []);

  const initializeSetup = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user?.email) throw new Error('User not authenticated');

      setUserEmail(user.email);
      
      // Generate new secret and QR code
      const newSecret = TwoFactorService.generateSecret();
      const qrURL = TwoFactorService.generateQRCodeDataURL(user.email, newSecret);
      
      setSecret(newSecret);
      setQrCodeURL(qrURL);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to initialize 2FA setup');
    }
  };

  const handleVerifyCode = async () => {
    if (!verificationCode || verificationCode.length !== 6) {
      setError('Please enter a valid 6-digit code');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      // Verify the code
      if (!TwoFactorService.verifyTOTPCode(secret, verificationCode)) {
        setError('Invalid verification code. Please try again.');
        setLoading(false);
        return;
      }

      // Generate backup codes
      const codes = TwoFactorService.generateBackupCodes();
      
      // Setup 2FA in database
      await TwoFactorService.setup2FA(user.id, secret, codes);
      await TwoFactorService.enable2FA(user.id);

      setBackupCodes(codes);
      setStep('backup-codes');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to verify code');
    } finally {
      setLoading(false);
    }
  };

  const handleComplete = () => {
    onComplete?.();
  };

  const handleCancel = () => {
    onCancel?.();
  };

  if (step === 'setup') {
    return (
      <div className="max-w-md mx-auto p-6 bg-white rounded-lg shadow-lg">
        <h2 className="text-2xl font-bold mb-4">Enable Two-Factor Authentication</h2>
        
        <div className="mb-6">
          <p className="text-gray-600 mb-4">
            Scan this QR code with your authenticator app (Google Authenticator, Authy, etc.):
          </p>
          
          {qrCodeURL && (
            <div className="text-center">
              <img src={qrCodeURL} alt="2FA QR Code" className="mx-auto mb-4" />
              <p className="text-sm text-gray-500">
                Or manually enter this secret: <code className="bg-gray-100 px-2 py-1 rounded">{secret}</code>
              </p>
            </div>
          )}
        </div>

        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Enter the 6-digit code from your app:
          </label>
          <input
            type="text"
            value={verificationCode}
            onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="123456"
            maxLength={6}
          />
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
            {error}
          </div>
        )}

        <div className="flex space-x-3">
          <button
            onClick={handleVerifyCode}
            disabled={loading || verificationCode.length !== 6}
            className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Verifying...' : 'Verify & Enable'}
          </button>
          <button
            onClick={handleCancel}
            className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  if (step === 'backup-codes') {
    return (
      <div className="max-w-md mx-auto p-6 bg-white rounded-lg shadow-lg">
        <h2 className="text-2xl font-bold mb-4">Save Your Backup Codes</h2>
        
        <div className="mb-6">
          <p className="text-gray-600 mb-4">
            These backup codes can be used to access your account if you lose your authenticator device. 
            Save them in a secure location:
          </p>
          
          <div className="bg-gray-50 p-4 rounded-md">
            <div className="grid grid-cols-2 gap-2 font-mono text-sm">
              {backupCodes.map((code, index) => (
                <div key={index} className="p-2 bg-white rounded border">
                  {code}
                </div>
              ))}
            </div>
          </div>
          
          <p className="text-sm text-red-600 mt-2">
            ⚠️ Each backup code can only be used once. Store them securely!
          </p>
        </div>

        <button
          onClick={handleComplete}
          className="w-full bg-green-600 text-white py-2 px-4 rounded-md hover:bg-green-700"
        >
          I've Saved My Backup Codes
        </button>
      </div>
    );
  }

  return null;
}
