import React, { useState, useEffect } from 'react';
import { X, Crown, Star, Palette } from 'lucide-react';
import { ChatBackgroundService, ChatBackground } from '../helpers/chatBackgroundService';

interface ChatBackgroundModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectBackground: (background: ChatBackground) => void;
  userMembership: 'free' | 'pro' | 'elite' | 'creator';
  currentBackgroundId?: string;
}

export const ChatBackgroundModal: React.FC<ChatBackgroundModalProps> = ({
  isOpen,
  onClose,
  onSelectBackground,
  userMembership,
  currentBackgroundId
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'default' | 'premium' | 'creator'>('all');
  const [availableBackgrounds, setAvailableBackgrounds] = useState<ChatBackground[]>([]);

  useEffect(() => {
    if (isOpen) {
      const backgrounds = ChatBackgroundService.getAvailableBackgrounds(userMembership);
      setAvailableBackgrounds(backgrounds);
    }
  }, [isOpen, userMembership]);

  const getFilteredBackgrounds = (): ChatBackground[] => {
    if (selectedCategory === 'all') {
      return availableBackgrounds;
    }
    return availableBackgrounds.filter(bg => bg.category === selectedCategory);
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'default':
        return <Palette size={16} className="text-blue-500" />;
      case 'premium':
        return <Star size={16} className="text-yellow-500" />;
      case 'creator':
        return <Crown size={16} className="text-purple-500" />;
      default:
        return <Palette size={16} className="text-gray-500" />;
    }
  };

  const getCategoryLabel = (category: string) => {
    switch (category) {
      case 'default':
        return 'Free';
      case 'premium':
        return 'Premium';
      case 'creator':
        return 'Creator';
      default:
        return 'All';
    }
  };

  const getMembershipBadge = (membership: string) => {
    switch (membership) {
      case 'pro':
        return <span className="bg-blue-500 text-white text-xs px-2 py-1 rounded-full">PRO</span>;
      case 'elite':
        return <span className="bg-gradient-to-r from-yellow-400 to-orange-500 text-white text-xs px-2 py-1 rounded-full">ELITE</span>;
      case 'creator':
        return <span className="bg-purple-500 text-white text-xs px-2 py-1 rounded-full">CREATOR</span>;
      default:
        return <span className="bg-gray-500 text-white text-xs px-2 py-1 rounded-full">FREE</span>;
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-3">
            <Palette size={24} className="text-blue-500" />
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
              Chat Backgrounds
            </h2>
            {getMembershipBadge(userMembership)}
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors"
          >
            <X size={20} className="text-gray-500" />
          </button>
        </div>

        {/* Category Tabs */}
        <div className="flex border-b border-gray-200 dark:border-gray-700">
          {[
            { key: 'all', label: 'All' },
            { key: 'default', label: 'Free' },
            { key: 'premium', label: 'Premium' },
            { key: 'creator', label: 'Creator' }
          ].map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setSelectedCategory(key as any)}
              className={`flex items-center gap-2 px-6 py-3 font-medium transition-colors ${
                selectedCategory === key
                  ? 'text-blue-500 border-b-2 border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              {getCategoryIcon(key)}
              {label}
            </button>
          ))}
        </div>

        {/* Background Grid */}
        <div className="p-6 overflow-y-auto max-h-[60vh]">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {getFilteredBackgrounds().map((background) => (
              <div
                key={background.id}
                className={`relative group cursor-pointer rounded-xl overflow-hidden border-2 transition-all ${
                  currentBackgroundId === background.id
                    ? 'border-blue-500 ring-2 ring-blue-200'
                    : 'border-gray-200 dark:border-gray-700 hover:border-blue-300'
                }`}
                onClick={() => onSelectBackground(background)}
              >
                {/* Background Preview */}
                <div
                  className="h-24 w-full"
                  style={{ background: background.background }}
                >
                  {/* Overlay for better text visibility */}
                  <div className="absolute inset-0 bg-black bg-opacity-20" />
                  
                  {/* Background Name */}
                  <div className="absolute bottom-2 left-2 right-2">
                    <p className="text-white text-sm font-medium truncate">
                      {background.name}
                    </p>
                  </div>

                  {/* Premium Badge */}
                  {background.isPremium && (
                    <div className="absolute top-2 right-2">
                      {background.category === 'creator' ? (
                        <Crown size={16} className="text-purple-400" />
                      ) : (
                        <Star size={16} className="text-yellow-400" />
                      )}
                    </div>
                  )}

                  {/* Price */}
                  {background.price && (
                    <div className="absolute top-2 left-2">
                      <span className="bg-black bg-opacity-50 text-white text-xs px-2 py-1 rounded-full">
                        {background.currency}{background.price}
                      </span>
                    </div>
                  )}

                  {/* Selected Indicator */}
                  {currentBackgroundId === background.id && (
                    <div className="absolute inset-0 bg-blue-500 bg-opacity-20 flex items-center justify-center">
                      <div className="bg-blue-500 text-white rounded-full p-1">
                        <X size={16} className="rotate-45" />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Empty State */}
          {getFilteredBackgrounds().length === 0 && (
            <div className="text-center py-12">
              <Palette size={48} className="text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 dark:text-gray-400">
                No backgrounds available in this category
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-600 dark:text-gray-400">
              {userMembership === 'free' && (
                <p>Upgrade to Pro, Elite, or Creator to access premium backgrounds!</p>
              )}
              {userMembership === 'pro' && (
                <p>You have access to premium backgrounds. Upgrade to Creator for exclusive backgrounds!</p>
              )}
              {userMembership === 'elite' && (
                <p>You have access to premium backgrounds. Upgrade to Creator for exclusive backgrounds!</p>
              )}
              {userMembership === 'creator' && (
                <p>You have access to all backgrounds including exclusive creator themes!</p>
              )}
            </div>
            <button
              onClick={onClose}
              className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatBackgroundModal;
