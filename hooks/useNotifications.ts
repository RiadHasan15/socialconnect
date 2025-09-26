import { useState, useEffect, useCallback } from 'react';
import { notificationService, NotificationPermission } from '../helpers/notificationService';

export interface UseNotificationsReturn {
  isSupported: boolean;
  permission: NotificationPermission;
  isRequesting: boolean;
  requestPermission: () => Promise<boolean>;
  showMessageNotification: (senderName: string, messageContent: string, conversationId: string) => Promise<void>;
  showConversationNotification: (senderName: string, messageContent: string, conversationId: string) => Promise<void>;
}

export const useNotifications = (): UseNotificationsReturn => {
  const [permission, setPermission] = useState<NotificationPermission>({
    granted: false,
    denied: false,
    default: false
  });
  const [isRequesting, setIsRequesting] = useState(false);

  // Update permission status on mount
  useEffect(() => {
    setPermission(notificationService.getPermissionStatus());
  }, []);

  // Request permission
  const requestPermission = useCallback(async (): Promise<boolean> => {
    setIsRequesting(true);
    try {
      const granted = await notificationService.requestPermission();
      setPermission(notificationService.getPermissionStatus());
      return granted;
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      return false;
    } finally {
      setIsRequesting(false);
    }
  }, []);

  // Show message notification
  const showMessageNotification = useCallback(async (
    senderName: string, 
    messageContent: string, 
    conversationId: string
  ): Promise<void> => {
    try {
      await notificationService.showMessageNotification(senderName, messageContent, conversationId);
    } catch (error) {
      console.error('Error showing message notification:', error);
    }
  }, []);

  // Show conversation notification
  const showConversationNotification = useCallback(async (
    senderName: string, 
    messageContent: string, 
    conversationId: string
  ): Promise<void> => {
    try {
      await notificationService.showConversationNotification(senderName, messageContent, conversationId);
    } catch (error) {
      console.error('Error showing conversation notification:', error);
    }
  }, []);

  return {
    isSupported: notificationService.isNotificationSupported(),
    permission,
    isRequesting,
    requestPermission,
    showMessageNotification,
    showConversationNotification
  };
};
