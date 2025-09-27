import React from 'react';

interface OnlineStatusProps {
  isOnline: boolean;
  lastSeen?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const OnlineStatus: React.FC<OnlineStatusProps> = ({ 
  isOnline, 
  lastSeen, 
  size = 'md',
  className = '' 
}) => {
  const getSizeClasses = () => {
    switch (size) {
      case 'sm':
        return 'w-2 h-2';
      case 'lg':
        return 'w-4 h-4';
      default:
        return 'w-3 h-3';
    }
  };

  const getPositionClasses = () => {
    switch (size) {
      case 'sm':
        return '-bottom-0.5 -right-0.5';
      case 'lg':
        return '-bottom-1 -right-1';
      default:
        return '-bottom-0.5 -right-0.5';
    }
  };

  if (isOnline) {
    return (
      <div 
        className={`absolute ${getPositionClasses()} ${getSizeClasses()} bg-green-500 rounded-full border-2 border-white ${className}`}
        title="Online"
      />
    );
  }

  if (lastSeen) {
    const lastSeenDate = new Date(lastSeen);
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - lastSeenDate.getTime()) / (1000 * 60));
    
    let statusColor = 'bg-gray-400';
    let title = 'Offline';
    
    if (diffInMinutes < 5) {
      statusColor = 'bg-green-400';
      title = 'Just now';
    } else if (diffInMinutes < 60) {
      statusColor = 'bg-yellow-400';
      title = `${diffInMinutes}m ago`;
    } else if (diffInMinutes < 1440) {
      const hours = Math.floor(diffInMinutes / 60);
      statusColor = 'bg-orange-400';
      title = `${hours}h ago`;
    }
    
    return (
      <div 
        className={`absolute ${getPositionClasses()} ${getSizeClasses()} ${statusColor} rounded-full border-2 border-white ${className}`}
        title={title}
      />
    );
  }

  return (
    <div 
      className={`absolute ${getPositionClasses()} ${getSizeClasses()} bg-gray-400 rounded-full border-2 border-white ${className}`}
      title="Offline"
    />
  );
};

export default OnlineStatus;
