import React from 'react';
import { Palette } from 'lucide-react';

interface BackgroundIconProps {
  onClick: () => void;
  className?: string;
  isActive?: boolean;
}

export const BackgroundIcon: React.FC<BackgroundIconProps> = ({
  onClick,
  className = '',
  isActive = false
}) => {
  return (
    <button
      onClick={onClick}
      className={`p-2 rounded-full transition-all duration-200 hover:bg-gray-100 dark:hover:bg-gray-700 ${
        isActive 
          ? 'bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-400' 
          : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
      } ${className}`}
      title="Change chat background"
    >
      <Palette size={20} />
    </button>
  );
};

export default BackgroundIcon;
