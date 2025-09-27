import React from 'react';
import { Check, CheckCheck, Clock, AlertCircle } from 'lucide-react';

interface MessageStatusProps {
  status: 'sending' | 'sent' | 'delivered' | 'read' | 'failed';
  timestamp?: string;
  className?: string;
}

export const MessageStatus: React.FC<MessageStatusProps> = ({ 
  status, 
  timestamp, 
  className = '' 
}) => {
  const getStatusIcon = () => {
    switch (status) {
      case 'sending':
        return <Clock size={12} className="text-gray-400 animate-pulse" />;
      case 'sent':
        return <Check size={12} className="text-gray-400" />;
      case 'delivered':
        return <CheckCheck size={12} className="text-gray-400" />;
      case 'read':
        return <CheckCheck size={12} className="text-blue-500" />;
      case 'failed':
        return <AlertCircle size={12} className="text-red-500" />;
      default:
        return <Check size={12} className="text-gray-400" />;
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case 'read':
        return 'text-blue-500';
      case 'failed':
        return 'text-red-500';
      default:
        return 'text-gray-400';
    }
  };

  return (
    <div className={`flex items-center gap-1 ${className}`}>
      {timestamp && (
        <span className="text-xs opacity-70">
          {timestamp}
        </span>
      )}
      <div className={getStatusColor()}>
        {getStatusIcon()}
      </div>
    </div>
  );
};

export default MessageStatus;
