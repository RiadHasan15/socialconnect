"use client";

import React from 'react';
import { useRouter } from 'next/router';
import { Lock, LogIn, UserPlus } from 'lucide-react';
import { Button } from './Button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './Dialog';

interface LoginRequiredModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  action?: string;
}

export const LoginRequiredModal: React.FC<LoginRequiredModalProps> = ({
  isOpen,
  onClose,
  title = "Login Required",
  description = "You need to be logged in to perform this action.",
  action = "this action"
}) => {
  const router = useRouter();

  const handleLogin = () => {
    onClose();
    router.push('/login');
  };

  const handleSignUp = () => {
    onClose();
    router.push('/register');
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center justify-center w-12 h-12 mx-auto mb-4 bg-blue-100 rounded-full">
            <Lock className="w-6 h-6 text-blue-600" />
          </div>
          <DialogTitle className="text-center text-xl font-semibold text-gray-900">
            {title}
          </DialogTitle>
          <DialogDescription className="text-center text-gray-600">
            {description}
          </DialogDescription>
        </DialogHeader>
        
        <div className="mt-6 space-y-3">
          <Button
            onClick={handleLogin}
            className="w-full flex items-center justify-center gap-2"
            variant="primary"
          >
            <LogIn className="w-4 h-4" />
            Login to Continue
          </Button>
          
          <Button
            onClick={handleSignUp}
            className="w-full flex items-center justify-center gap-2"
            variant="outline"
          >
            <UserPlus className="w-4 h-4" />
            Create Account
          </Button>
        </div>
        
        <div className="mt-4 text-center">
          <p className="text-sm text-gray-500">
            Don't have an account? Sign up to get started!
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default LoginRequiredModal;
