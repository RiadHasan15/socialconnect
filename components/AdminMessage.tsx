import React from 'react';
import { Shield, AlertTriangle, Info, XCircle, Reply } from 'lucide-react';
import { formatMessageTime } from '../helpers/timeUtils';

interface AdminMessageProps {
  message: any;
  isOwnMessage: boolean;
  onReply?: () => void;
  className?: string;
}

export const AdminMessage: React.FC<AdminMessageProps> = ({
  message,
  isOwnMessage,
  onReply,
  className = ''
}) => {
  const getAdminIcon = () => {
    if (!message.admin_data) return <Shield size={16} />;
    
    switch (message.admin_data.notification_type) {
      case 'post_rejection':
        return <XCircle size={16} className="text-red-500" />;
      case 'warning':
        return <AlertTriangle size={16} className="text-yellow-500" />;
      case 'info':
        return <Info size={16} className="text-blue-500" />;
      default:
        return <Shield size={16} className="text-purple-500" />;
    }
  };

  const getAdminBadgeColor = () => {
    if (!message.admin_data) return 'bg-purple-500';
    
    switch (message.admin_data.notification_type) {
      case 'post_rejection':
        return 'bg-red-500';
      case 'warning':
        return 'bg-yellow-500';
      case 'info':
        return 'bg-blue-500';
      default:
        return 'bg-purple-500';
    }
  };

  const getAdminBadgeText = () => {
    if (!message.admin_data) return 'ADMIN';
    
    switch (message.admin_data.notification_type) {
      case 'post_rejection':
        return 'REJECTED';
      case 'warning':
        return 'WARNING';
      case 'info':
        return 'INFO';
      default:
        return 'ADMIN';
    }
  };

  return (
    <div className={`relative ${className}`}>
      {/* Admin Badge */}
      <div className="flex items-center justify-center mb-2">
        <div className={`${getAdminBadgeColor()} text-white px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1`}>
          {getAdminIcon()}
          {getAdminBadgeText()}
        </div>
      </div>

      {/* Message Content */}
      <div className={`max-w-xs lg:max-w-md rounded-2xl px-4 py-3 relative ${
        isOwnMessage 
          ? 'bg-blue-500 text-white ml-auto' 
          : 'bg-white dark:bg-gray-800 text-gray-900 dark:text-white border-2 border-purple-200 dark:border-purple-700'
      }`}>
        {/* Admin Message Header */}
        {!isOwnMessage && (
          <div className="flex items-center gap-2 mb-2 pb-2 border-b border-gray-200 dark:border-gray-600">
            <Shield size={14} className="text-purple-500" />
            <span className="text-xs font-semibold text-purple-600 dark:text-purple-400">
              Admin Message
            </span>
          </div>
        )}

        {/* Message Text */}
        <div className="text-sm whitespace-pre-wrap">
          {message.content}
        </div>

        {/* Admin Data (for post rejections) */}
        {message.admin_data?.post_id && (
          <div className="mt-2 pt-2 border-t border-gray-200 dark:border-gray-600">
            <div className="text-xs text-gray-600 dark:text-gray-400">
              <div>Post ID: {message.admin_data.post_id}</div>
              {message.admin_data.rejection_reason && (
                <div>Reason: {message.admin_data.rejection_reason}</div>
              )}
            </div>
          </div>
        )}

        {/* Message Footer */}
        <div className="flex items-center justify-between mt-2 gap-2">
          <span className={`text-xs ${
            isOwnMessage ? 'text-blue-100' : 'text-gray-500 dark:text-gray-400'
          }`}>
            {formatMessageTime(message.created_at)}
          </span>
          
          {/* Reply Button for Admin Messages */}
          {!isOwnMessage && onReply && (
            <button
              onClick={onReply}
              className="flex items-center gap-1 text-xs text-purple-600 dark:text-purple-400 hover:text-purple-800 dark:hover:text-purple-300 transition-colors"
            >
              <Reply size={12} />
              Reply
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminMessage;
