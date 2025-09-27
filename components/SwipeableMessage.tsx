import React, { useState, useRef, useEffect } from 'react';
import { Reply, Trash2, Copy, MoreVertical } from 'lucide-react';
import { useIsMobile } from '../hooks/use-mobile';

interface SwipeableMessageProps {
  children: React.ReactNode;
  onReply?: () => void;
  onDelete?: () => void;
  onCopy?: () => void;
  onMore?: () => void;
  isOwnMessage?: boolean;
  className?: string;
}

export const SwipeableMessage: React.FC<SwipeableMessageProps> = ({
  children,
  onReply,
  onDelete,
  onCopy,
  onMore,
  isOwnMessage = false,
  className = ''
}) => {
  const [isSwipeOpen, setIsSwipeOpen] = useState(false);
  const [startX, setStartX] = useState(0);
  const [currentX, setCurrentX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const isMobile = useIsMobile();

  // Only enable swipe gestures on mobile
  if (!isMobile) {
    return <div className={className}>{children}</div>;
  }

  const handleTouchStart = (e: React.TouchEvent) => {
    setStartX(e.touches[0].clientX);
    setIsDragging(true);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging) return;
    
    const currentTouchX = e.touches[0].clientX;
    const deltaX = currentTouchX - startX;
    
    // Only allow swiping in the appropriate direction
    if (isOwnMessage && deltaX > 0) return; // Own messages can only swipe left
    if (!isOwnMessage && deltaX < 0) return; // Others' messages can only swipe right
    
    setCurrentX(deltaX);
  };

  const handleTouchEnd = () => {
    if (!isDragging) return;
    
    const threshold = 80; // Minimum swipe distance to trigger action
    const maxSwipe = 120; // Maximum swipe distance
    
    if (Math.abs(currentX) > threshold) {
      setIsSwipeOpen(true);
      setCurrentX(currentX > 0 ? maxSwipe : -maxSwipe);
    } else {
      setIsSwipeOpen(false);
      setCurrentX(0);
    }
    
    setIsDragging(false);
  };

  const closeSwipe = () => {
    setIsSwipeOpen(false);
    setCurrentX(0);
  };

  const handleAction = (action: () => void) => {
    action();
    closeSwipe();
  };

  // Close swipe when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        closeSwipe();
      }
    };

    if (isSwipeOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isSwipeOpen]);

  const getActionButtons = () => {
    const buttons: Array<{
      icon: React.ReactNode;
      action: () => void;
      color: string;
      label: string;
    }> = [];
    
    if (!isOwnMessage && onReply) {
      buttons.push({
        icon: <Reply size={16} />,
        action: () => handleAction(onReply),
        color: 'bg-blue-500',
        label: 'Reply'
      });
    }
    
    if (onCopy) {
      buttons.push({
        icon: <Copy size={16} />,
        action: () => handleAction(onCopy),
        color: 'bg-gray-500',
        label: 'Copy'
      });
    }
    
    if (onDelete) {
      buttons.push({
        icon: <Trash2 size={16} />,
        action: () => handleAction(onDelete),
        color: 'bg-red-500',
        label: 'Delete'
      });
    }
    
    if (onMore) {
      buttons.push({
        icon: <MoreVertical size={16} />,
        action: () => handleAction(onMore),
        color: 'bg-gray-600',
        label: 'More'
      });
    }
    
    return buttons;
  };

  const actionButtons = getActionButtons();
  const swipeDirection = isOwnMessage ? 'left' : 'right';

  return (
    <div 
      ref={containerRef}
      className={`relative overflow-hidden ${className}`}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Action buttons background */}
      {isSwipeOpen && actionButtons.length > 0 && (
        <div className={`absolute inset-y-0 ${swipeDirection === 'right' ? 'left-0' : 'right-0'} flex items-center bg-gray-100 dark:bg-gray-800`}>
          {actionButtons.map((button, index) => (
            <button
              key={index}
              onClick={button.action}
              className={`${button.color} text-white p-3 rounded-full mx-1 transition-transform hover:scale-110`}
              title={button.label}
            >
              {button.icon}
            </button>
          ))}
        </div>
      )}
      
      {/* Message content */}
      <div 
        className="relative bg-transparent transition-transform duration-200 ease-out"
        style={{
          transform: `translateX(${currentX}px)`,
          zIndex: 1
        }}
      >
        {children}
      </div>
    </div>
  );
};

export default SwipeableMessage;
