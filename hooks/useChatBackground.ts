import { useState, useEffect, useCallback } from 'react';
import { ChatBackgroundService, ChatBackground } from '../helpers/chatBackgroundService';

interface UseChatBackgroundProps {
  userMembership: 'free' | 'pro' | 'elite' | 'creator';
}

export const useChatBackground = ({ userMembership }: UseChatBackgroundProps) => {
  const [currentBackground, setCurrentBackground] = useState<ChatBackground | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Load current background on mount
  useEffect(() => {
    const background = ChatBackgroundService.getCurrentBackground(userMembership);
    setCurrentBackground(background);
  }, [userMembership]);

  // Handle background selection
  const selectBackground = useCallback((background: ChatBackground) => {
    // Check if user can access this background
    if (!ChatBackgroundService.canAccessBackground(background.id, userMembership)) {
      console.warn('User does not have access to this background');
      return;
    }

    // Save preference and update state
    ChatBackgroundService.saveBackgroundPreference(background.id);
    setCurrentBackground(background);
    setIsModalOpen(false);
  }, [userMembership]);

  // Open background modal
  const openBackgroundModal = useCallback(() => {
    setIsModalOpen(true);
  }, []);

  // Close background modal
  const closeBackgroundModal = useCallback(() => {
    setIsModalOpen(false);
  }, []);

  // Get background CSS
  const getBackgroundCSS = useCallback(() => {
    if (!currentBackground) return '';
    return ChatBackgroundService.getBackgroundCSS(currentBackground);
  }, [currentBackground]);

  // Get available backgrounds
  const getAvailableBackgrounds = useCallback(() => {
    return ChatBackgroundService.getAvailableBackgrounds(userMembership);
  }, [userMembership]);

  return {
    currentBackground,
    isModalOpen,
    selectBackground,
    openBackgroundModal,
    closeBackgroundModal,
    getBackgroundCSS,
    getAvailableBackgrounds
  };
};
