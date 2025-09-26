import React, { useState, useEffect } from 'react';
import { useNotifications } from '../hooks/useNotifications';
import { Bell, BellOff, Settings, Check, X } from 'lucide-react';

interface NotificationSettingsProps {
  isOpen: boolean;
  onClose: () => void;
}

const NotificationSettings: React.FC<NotificationSettingsProps> = ({ isOpen, onClose }) => {
  console.log('NotificationSettings rendered, isOpen:', isOpen);
  const [localSettings, setLocalSettings] = useState({
    messageNotifications: true,
    conversationNotifications: true,
    soundEnabled: true
  });

  // Load settings from localStorage on mount (with SSR check)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedSettings = localStorage.getItem('notificationSettings');
      if (savedSettings) {
        try {
          setLocalSettings(JSON.parse(savedSettings));
        } catch (error) {
          console.error('Error loading notification settings:', error);
        }
      }
    }
  }, []);

  // Safe notification service access
  const [notificationData, setNotificationData] = useState({
    isSupported: false,
    permission: { granted: false, denied: false, default: true },
    isRequesting: false
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const { useNotifications } = require('../hooks/useNotifications');
        // This is a workaround to avoid SSR issues
        setNotificationData({
          isSupported: true,
          permission: { granted: false, denied: false, default: true },
          isRequesting: false
        });
      } catch (error) {
        console.error('Error loading notifications:', error);
      }
    }
  }, []);

  // Save settings to localStorage
  const saveSettings = (newSettings: typeof localSettings) => {
    setLocalSettings(newSettings);
    localStorage.setItem('notificationSettings', JSON.stringify(newSettings));
  };

  const handlePermissionRequest = async () => {
    try {
      if (typeof window !== 'undefined' && 'Notification' in window) {
        const permission = await Notification.requestPermission();
        setNotificationData(prev => ({
          ...prev,
          permission: {
            granted: permission === 'granted',
            denied: permission === 'denied',
            default: permission === 'default'
          }
        }));
        console.log('Notification permission:', permission);
      }
    } catch (error) {
      console.error('Error requesting permission:', error);
    }
  };

  const handleSettingChange = (key: keyof typeof localSettings, value: boolean) => {
    const newSettings = { ...localSettings, [key]: value };
    saveSettings(newSettings);
  };

  if (!isOpen) return null;

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000
    }}>
      <div style={{
        backgroundColor: 'white',
        borderRadius: '12px',
        padding: '24px',
        maxWidth: '500px',
        width: '90%',
        maxHeight: '80vh',
        overflow: 'auto',
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)'
      }}>
        {/* Header */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '24px',
          paddingBottom: '16px',
          borderBottom: '1px solid #e5e7eb'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Settings size={24} style={{ color: '#6b7280' }} />
            <h2 style={{
              fontSize: '20px',
              fontWeight: '600',
              margin: 0,
              color: '#111827'
            }}>
              Notification Settings
            </h2>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: '8px',
              borderRadius: '6px',
              color: '#6b7280',
              transition: 'background-color 0.2s ease'
            }}
            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f3f4f6'}
            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
          >
            <X size={20} />
          </button>
        </div>

        {/* Browser Support Check */}
        {!notificationData.isSupported && (
          <div style={{
            backgroundColor: '#fef3c7',
            border: '1px solid #f59e0b',
            borderRadius: '8px',
            padding: '16px',
            marginBottom: '24px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <BellOff size={20} style={{ color: '#f59e0b' }} />
              <h3 style={{
                fontSize: '16px',
                fontWeight: '600',
                margin: 0,
                color: '#92400e'
              }}>
                Notifications Not Supported
              </h3>
            </div>
            <p style={{
              fontSize: '14px',
              color: '#92400e',
              margin: 0,
              lineHeight: '1.5'
            }}>
              Your browser doesn't support push notifications. Please use a modern browser like Chrome, Firefox, or Safari.
            </p>
          </div>
        )}

        {/* Permission Status */}
        {notificationData.isSupported && (
          <div style={{ marginBottom: '24px' }}>
            <h3 style={{
              fontSize: '16px',
              fontWeight: '600',
              margin: '0 0 12px 0',
              color: '#111827'
            }}>
              Browser Permission
            </h3>
            
            {notificationData.permission.granted ? (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '12px 16px',
                backgroundColor: '#d1fae5',
                border: '1px solid #10b981',
                borderRadius: '8px'
              }}>
                <Check size={20} style={{ color: '#10b981' }} />
                <span style={{ color: '#065f46', fontWeight: '500' }}>
                  Notifications are enabled
                </span>
              </div>
            ) : notificationData.permission.denied ? (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '12px 16px',
                backgroundColor: '#fee2e2',
                border: '1px solid #ef4444',
                borderRadius: '8px'
              }}>
                <X size={20} style={{ color: '#ef4444' }} />
                <span style={{ color: '#991b1b', fontWeight: '500' }}>
                  Notifications are blocked
                </span>
              </div>
            ) : (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '12px 16px',
                backgroundColor: '#fef3c7',
                border: '1px solid #f59e0b',
                borderRadius: '8px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Bell size={20} style={{ color: '#f59e0b' }} />
                  <span style={{ color: '#92400e', fontWeight: '500' }}>
                    Enable notifications to receive message alerts
                  </span>
                </div>
                <button
                  onClick={handlePermissionRequest}
                  disabled={notificationData.isRequesting}
                  style={{
                    backgroundColor: '#f59e0b',
                    color: 'white',
                    border: 'none',
                    borderRadius: '6px',
                    padding: '8px 16px',
                    fontSize: '14px',
                    fontWeight: '500',
                    cursor: notificationData.isRequesting ? 'not-allowed' : 'pointer',
                    opacity: notificationData.isRequesting ? 0.6 : 1,
                    transition: 'background-color 0.2s ease'
                  }}
                  onMouseEnter={(e) => {
                    if (!notificationData.isRequesting) {
                      e.currentTarget.style.backgroundColor = '#d97706';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!notificationData.isRequesting) {
                      e.currentTarget.style.backgroundColor = '#f59e0b';
                    }
                  }}
                >
                  {notificationData.isRequesting ? 'Requesting...' : 'Enable'}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Notification Preferences */}
        {notificationData.isSupported && notificationData.permission.granted && (
          <div>
            <h3 style={{
              fontSize: '16px',
              fontWeight: '600',
              margin: '0 0 16px 0',
              color: '#111827'
            }}>
              Notification Preferences
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {/* Message Notifications */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '16px',
                backgroundColor: '#f9fafb',
                borderRadius: '8px',
                border: '1px solid #e5e7eb'
              }}>
                <div>
                  <h4 style={{
                    fontSize: '14px',
                    fontWeight: '600',
                    margin: '0 0 4px 0',
                    color: '#111827'
                  }}>
                    New Message Notifications
                  </h4>
                  <p style={{
                    fontSize: '12px',
                    color: '#6b7280',
                    margin: 0,
                    lineHeight: '1.4'
                  }}>
                    Get notified when you receive new messages
                  </p>
                </div>
                <label style={{
                  position: 'relative',
                  display: 'inline-block',
                  width: '44px',
                  height: '24px'
                }}>
                  <input
                    type="checkbox"
                    checked={localSettings.messageNotifications}
                    onChange={(e) => handleSettingChange('messageNotifications', e.target.checked)}
                    style={{ opacity: 0, width: 0, height: 0 }}
                  />
                  <span style={{
                    position: 'absolute',
                    cursor: 'pointer',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backgroundColor: localSettings.messageNotifications ? '#10b981' : '#d1d5db',
                    borderRadius: '24px',
                    transition: 'background-color 0.2s ease'
                  }}>
                    <span style={{
                      position: 'absolute',
                      content: '""',
                      height: '18px',
                      width: '18px',
                      left: localSettings.messageNotifications ? '22px' : '3px',
                      bottom: '3px',
                      backgroundColor: 'white',
                      borderRadius: '50%',
                      transition: 'left 0.2s ease'
                    }} />
                  </span>
                </label>
              </div>

              {/* Conversation Notifications */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '16px',
                backgroundColor: '#f9fafb',
                borderRadius: '8px',
                border: '1px solid #e5e7eb'
              }}>
                <div>
                  <h4 style={{
                    fontSize: '14px',
                    fontWeight: '600',
                    margin: '0 0 4px 0',
                    color: '#111827'
                  }}>
                    New Conversation Notifications
                  </h4>
                  <p style={{
                    fontSize: '12px',
                    color: '#6b7280',
                    margin: 0,
                    lineHeight: '1.4'
                  }}>
                    Get notified when someone starts a new conversation with you
                  </p>
                </div>
                <label style={{
                  position: 'relative',
                  display: 'inline-block',
                  width: '44px',
                  height: '24px'
                }}>
                  <input
                    type="checkbox"
                    checked={localSettings.conversationNotifications}
                    onChange={(e) => handleSettingChange('conversationNotifications', e.target.checked)}
                    style={{ opacity: 0, width: 0, height: 0 }}
                  />
                  <span style={{
                    position: 'absolute',
                    cursor: 'pointer',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backgroundColor: localSettings.conversationNotifications ? '#10b981' : '#d1d5db',
                    borderRadius: '24px',
                    transition: 'background-color 0.2s ease'
                  }}>
                    <span style={{
                      position: 'absolute',
                      content: '""',
                      height: '18px',
                      width: '18px',
                      left: localSettings.conversationNotifications ? '22px' : '3px',
                      bottom: '3px',
                      backgroundColor: 'white',
                      borderRadius: '50%',
                      transition: 'left 0.2s ease'
                    }} />
                  </span>
                </label>
              </div>

              {/* Sound Notifications */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '16px',
                backgroundColor: '#f9fafb',
                borderRadius: '8px',
                border: '1px solid #e5e7eb'
              }}>
                <div>
                  <h4 style={{
                    fontSize: '14px',
                    fontWeight: '600',
                    margin: '0 0 4px 0',
                    color: '#111827'
                  }}>
                    Sound Notifications
                  </h4>
                  <p style={{
                    fontSize: '12px',
                    color: '#6b7280',
                    margin: 0,
                    lineHeight: '1.4'
                  }}>
                    Play a sound when notifications appear
                  </p>
                </div>
                <label style={{
                  position: 'relative',
                  display: 'inline-block',
                  width: '44px',
                  height: '24px'
                }}>
                  <input
                    type="checkbox"
                    checked={localSettings.soundEnabled}
                    onChange={(e) => handleSettingChange('soundEnabled', e.target.checked)}
                    style={{ opacity: 0, width: 0, height: 0 }}
                  />
                  <span style={{
                    position: 'absolute',
                    cursor: 'pointer',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backgroundColor: localSettings.soundEnabled ? '#10b981' : '#d1d5db',
                    borderRadius: '24px',
                    transition: 'background-color 0.2s ease'
                  }}>
                    <span style={{
                      position: 'absolute',
                      content: '""',
                      height: '18px',
                      width: '18px',
                      left: localSettings.soundEnabled ? '22px' : '3px',
                      bottom: '3px',
                      backgroundColor: 'white',
                      borderRadius: '50%',
                      transition: 'left 0.2s ease'
                    }} />
                  </span>
                </label>
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div style={{
          marginTop: '24px',
          paddingTop: '16px',
          borderTop: '1px solid #e5e7eb',
          display: 'flex',
          justifyContent: 'flex-end'
        }}>
          <button
            onClick={onClose}
            style={{
              backgroundColor: '#6b7280',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              padding: '10px 20px',
              fontSize: '14px',
              fontWeight: '500',
              cursor: 'pointer',
              transition: 'background-color 0.2s ease'
            }}
            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#4b5563'}
            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#6b7280'}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

export default NotificationSettings;
