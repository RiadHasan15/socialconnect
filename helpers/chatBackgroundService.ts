export interface ChatBackground {
  id: string;
  name: string;
  preview: string;
  background: string;
  isPremium: boolean;
  category: 'default' | 'premium' | 'creator';
  price?: number;
  currency?: string;
}

export class ChatBackgroundService {
  private static readonly STORAGE_KEY = 'chat-background-preference';
  
  // Default backgrounds (free for all users)
  private static readonly DEFAULT_BACKGROUNDS: ChatBackground[] = [
    {
      id: 'default-1',
      name: 'Classic Blue',
      preview: '/backgrounds/classic-blue-preview.svg',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      isPremium: false,
      category: 'default'
    },
    {
      id: 'default-2',
      name: 'Ocean Waves',
      preview: '/backgrounds/ocean-waves-preview.svg',
      background: 'linear-gradient(135deg, #74b9ff 0%, #0984e3 100%)',
      isPremium: false,
      category: 'default'
    }
  ];

  // Premium backgrounds (Pro, Elite, Creator members)
  private static readonly PREMIUM_BACKGROUNDS: ChatBackground[] = [
    {
      id: 'premium-1',
      name: 'Sunset Glow',
      preview: '/backgrounds/sunset-glow-preview.svg',
      background: 'linear-gradient(135deg, #ff9a9e 0%, #fecfef 50%, #fecfef 100%)',
      isPremium: true,
      category: 'premium',
      price: 5,
      currency: '£'
    },
    {
      id: 'premium-2',
      name: 'Forest Mist',
      preview: '/backgrounds/forest-mist-preview.svg',
      background: 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)',
      isPremium: true,
      category: 'premium',
      price: 5,
      currency: '£'
    },
    {
      id: 'premium-3',
      name: 'Cosmic Night',
      preview: '/backgrounds/cosmic-night-preview.jpg',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      isPremium: true,
      category: 'premium',
      price: 7,
      currency: '£'
    },
    {
      id: 'premium-4',
      name: 'Aurora Borealis',
      preview: '/backgrounds/aurora-preview.jpg',
      background: 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)',
      isPremium: true,
      category: 'premium',
      price: 8,
      currency: '£'
    }
  ];

  // Creator backgrounds (Creator members only)
  private static readonly CREATOR_BACKGROUNDS: ChatBackground[] = [
    {
      id: 'creator-1',
      name: 'Creator Studio',
      preview: '/backgrounds/creator-studio-preview.jpg',
      background: 'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)',
      isPremium: true,
      category: 'creator',
      price: 10,
      currency: '£'
    },
    {
      id: 'creator-2',
      name: 'Gold Rush',
      preview: '/backgrounds/gold-rush-preview.jpg',
      background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
      isPremium: true,
      category: 'creator',
      price: 12,
      currency: '£'
    }
  ];

  /**
   * Get all available backgrounds for a user based on their membership
   */
  static getAvailableBackgrounds(userMembership: 'free' | 'pro' | 'elite' | 'creator'): ChatBackground[] {
    const backgrounds = [...this.DEFAULT_BACKGROUNDS];
    
    if (userMembership === 'pro' || userMembership === 'elite' || userMembership === 'creator') {
      backgrounds.push(...this.PREMIUM_BACKGROUNDS);
    }
    
    if (userMembership === 'creator') {
      backgrounds.push(...this.CREATOR_BACKGROUNDS);
    }
    
    return backgrounds;
  }

  /**
   * Get default backgrounds (free for all users)
   */
  static getDefaultBackgrounds(): ChatBackground[] {
    return [...this.DEFAULT_BACKGROUNDS];
  }

  /**
   * Get premium backgrounds
   */
  static getPremiumBackgrounds(): ChatBackground[] {
    return [...this.PREMIUM_BACKGROUNDS];
  }

  /**
   * Get creator backgrounds
   */
  static getCreatorBackgrounds(): ChatBackground[] {
    return [...this.CREATOR_BACKGROUNDS];
  }

  /**
   * Get background by ID
   */
  static getBackgroundById(id: string): ChatBackground | null {
    const allBackgrounds = [
      ...this.DEFAULT_BACKGROUNDS,
      ...this.PREMIUM_BACKGROUNDS,
      ...this.CREATOR_BACKGROUNDS
    ];
    
    return allBackgrounds.find(bg => bg.id === id) || null;
  }

  /**
   * Save user's background preference
   */
  static saveBackgroundPreference(backgroundId: string): void {
    try {
      localStorage.setItem(this.STORAGE_KEY, backgroundId);
    } catch (error) {
      console.warn('Failed to save background preference:', error);
    }
  }

  /**
   * Get user's saved background preference
   */
  static getBackgroundPreference(): string | null {
    try {
      return localStorage.getItem(this.STORAGE_KEY);
    } catch (error) {
      console.warn('Failed to get background preference:', error);
      return null;
    }
  }

  /**
   * Get user's current background (with fallback to default)
   */
  static getCurrentBackground(userMembership: 'free' | 'pro' | 'elite' | 'creator'): ChatBackground {
    const savedId = this.getBackgroundPreference();
    const availableBackgrounds = this.getAvailableBackgrounds(userMembership);
    
    if (savedId) {
      const savedBackground = availableBackgrounds.find(bg => bg.id === savedId);
      if (savedBackground) {
        return savedBackground;
      }
    }
    
    // Fallback to first default background
    return this.DEFAULT_BACKGROUNDS[0];
  }

  /**
   * Check if user can access a background
   */
  static canAccessBackground(backgroundId: string, userMembership: 'free' | 'pro' | 'elite' | 'creator'): boolean {
    const background = this.getBackgroundById(backgroundId);
    if (!background) return false;
    
    if (!background.isPremium) return true; // Default backgrounds are free
    
    if (background.category === 'premium') {
      return userMembership === 'pro' || userMembership === 'elite' || userMembership === 'creator';
    }
    
    if (background.category === 'creator') {
      return userMembership === 'creator';
    }
    
    return false;
  }

  /**
   * Get background CSS for application
   */
  static getBackgroundCSS(background: ChatBackground): string {
    return background.background;
  }
}
