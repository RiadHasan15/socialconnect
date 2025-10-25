"use client";

import { useState } from 'react';
import { useAuth } from '../helpers/useAuth';
import { LoginRequiredModal } from '../components/LoginRequiredModal';

interface UseAuthActionOptions {
  action?: string;
  title?: string;
  description?: string;
}

export const useAuthAction = (options: UseAuthActionOptions = {}) => {
  const auth = useAuth();
  const { user } = auth || {};
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);

  const requireAuth = (callback: () => void) => {
    if (!user) {
      setIsLoginModalOpen(true);
      return;
    }
    callback();
  };

  const showLoginModal = () => {
    setIsLoginModalOpen(true);
  };

  const closeLoginModal = () => {
    setIsLoginModalOpen(false);
  };

  const LoginModal = () => (
    <LoginRequiredModal
      isOpen={isLoginModalOpen}
      onClose={closeLoginModal}
      title={options.title}
      description={options.description}
      action={options.action}
    />
  );

  return {
    requireAuth,
    showLoginModal,
    closeLoginModal,
    LoginModal,
    isAuthenticated: !!user,
    user
  };
};

export default useAuthAction;
