import React, { useState, useEffect } from 'react';
import Head from 'next/head';
import { CoinPackage, CoinPackageProps } from '../components/CoinPackage';
import { Button } from '../components/Button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../components/Dialog';
import { Input } from '../components/Input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/Tabs';
import { Coins, Image, Crown, Download, ShoppingCart, Eye, User } from 'lucide-react';
import { useAuth } from '../helpers/useAuth';
import { UserBannerService } from '../helpers/userBannerService';
import { UserAvatarService } from '../helpers/userAvatarService';
import { toast } from 'sonner';
import supabase from '../utils/supabase/client';
import styles from './shop.module.css';

const coinPackages: CoinPackageProps[] = [
  {
    coins: 30,
    price: 0.29,
  },
  {
    coins: 60,
    price: 0.56,
  },
  {
    coins: 90,
    price: 0.85,
  },
  {
    coins: 150,
    price: 1.45,
  },
  {
    coins: 200,
    price: 1.89,
  },
  {
    coins: 250,
    price: 2.39,
  },
  {
    coins: 1000,
    price: 9.45,
    isPopular: true,
  },
];

// Banner templates for download
const bannerTemplates = [
  {
    id: 'gradient-blue',
    name: 'Ocean Gradient',
    description: 'Professional blue gradient banner',
    imageUrl: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjEwMCIgdmlld0JveD0iMCAwIDQwMCAxMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJncmFkIiBncmFkaWVudFVuaXRzPSJ1c2VyU3BhY2VPblVzZSIgeDE9IjAiIHkxPSIwIiB4Mj0iNDAwIiB5Mj0iMTAwIj48c3RvcCBvZmZzZXQ9IjAlIiBzdHlsZT0ic3RvcC1jb2xvcjojNDI4NWY0O3N0b3Atb3BhY2l0eToxIiAvPjxzdG9wIG9mZnNldD0iMTAwJSIgc3R5bGU9InN0b3AtY29sb3I6IzMwNjBkOTtzdG9wLW9wYWNpdHk6MSIgLz48L2xpbmVhckdyYWRpZW50PjwvZGVmcz48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjEwMCIgZmlsbD0idXJsKCNncmFkKSIvPjx0ZXh0IHg9IjIwMCIgeT0iNTUiIGZvbnQtZmFtaWx5PSJBcmlhbCwgc2Fucy1zZXJpZiIgZm9udC1zaXplPSIyNCIgZm9udC13ZWlnaHQ9ImJvbGQiIGZpbGw9IndoaXRlIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj5Zb3VyIE5hbWUgSGVyZTwvdGV4dD48L3N2Zz4=',
    category: 'gradient',
    isPremium: false,
    downloadUrl: '/templates/banners/gradient-blue.png'
  },
  {
    id: 'gradient-purple',
    name: 'Purple Vibes',
    description: 'Vibrant purple gradient banner',
    imageUrl: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjEwMCIgdmlld0JveD0iMCAwIDQwMCAxMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJncmFkIiBncmFkaWVudFVuaXRzPSJ1c2VyU3BhY2VPblVzZSIgeDE9IjAiIHkxPSIwIiB4Mj0iNDAwIiB5Mj0iMTAwIj48c3RvcCBvZmZzZXQ9IjAlIiBzdHlsZT0ic3RvcC1jb2xvcjojOWE0NGZmO3N0b3Atb3BhY2l0eToxIiAvPjxzdG9wIG9mZnNldD0iMTAwJSIgc3R5bGU9InN0b3AtY29sb3I6IzY5MTZmZjtzdG9wLW9wYWNpdHk6MSIgLz48L2xpbmVhckdyYWRpZW50PjwvZGVmcz48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjEwMCIgZmlsbD0idXJsKCNncmFkKSIvPjx0ZXh0IHg9IjIwMCIgeT0iNTUiIGZvbnQtZmFtaWx5PSJBcmlhbCwgc2Fucy1zZXJpZiIgZm9udC1zaXplPSIyNCIgZm9udC13ZWlnaHQ9ImJvbGQiIGZpbGw9IndoaXRlIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj5Zb3VyIE5hbWUgSGVyZTwvdGV4dD48L3N2Zz4=',
    category: 'gradient',
    isPremium: false,
    downloadUrl: '/templates/banners/gradient-purple.png'
  },
  {
    id: 'minimalist-dark',
    name: 'Dark Minimalist',
    description: 'Clean dark professional banner',
    imageUrl: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjEwMCIgdmlld0JveD0iMCAwIDQwMCAxMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHJlY3Qgd2lkdGg9IjQwMCIgaGVpZ2h0PSIxMDAiIGZpbGw9IiMxODE4MWIiLz48dGV4dCB4PSIyMDAiIHk9IjU1IiBmb250LWZhbWlseT0iQXJpYWwsIHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMjQiIGZvbnQtd2VpZ2h0PSJib2xkIiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSI+WW91ciBOYW1lIEhlcmU8L3RleHQ+PC9zdmc+',
    category: 'minimalist',
    isPremium: false,
    downloadUrl: '/templates/banners/minimalist-dark.png'
  },
  {
    id: 'neon-cyberpunk',
    name: 'Neon Cyberpunk',
    description: 'Futuristic neon cyberpunk style',
    imageUrl: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjEwMCIgdmlld0JveD0iMCAwIDQwMCAxMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJncmFkIiBncmFkaWVudFVuaXRzPSJ1c2VyU3BhY2VPblVzZSIgeDE9IjAiIHkxPSIwIiB4Mj0iNDAwIiB5Mj0iMTAwIj48c3RvcCBvZmZzZXQ9IjAlIiBzdHlsZT0ic3RvcC1jb2xvcjojMDQwNDA3O3N0b3Atb3BhY2l0eToxIiAvPjxzdG9wIG9mZnNldD0iMTAwJSIgc3R5bGU9InN0b3AtY29sb3I6IzEwZjRkMDtzdG9wLW9wYWNpdHk6MSIgLz48L2xpbmVhckdyYWRpZW50PjwvZGVmcz48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjEwMCIgZmlsbD0idXJsKCNncmFkKSIvPjx0ZXh0IHg9IjIwMCIgeT0iNTUiIGZvbnQtZmFtaWx5PSJBcmlhbCwgc2Fucy1zZXJpZiIgZm9udC1zaXplPSIyNCIgZm9udC13ZWlnaHQ9ImJvbGQiIGZpbGw9IiMxMGY0ZDAiIHRleHQtYW5jaG9yPSJtaWRkbGUiPllvdXIgTmFtZSBIZXJlPC90ZXh0Pjwvc3ZnPg==',
    category: 'creative',
    isPremium: true,
    downloadUrl: '/templates/banners/neon-cyberpunk.png'
  },
  {
    id: 'golden-luxury',
    name: 'Golden Luxury',
    description: 'Premium gold gradient banner',
    imageUrl: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjEwMCIgdmlld0JveD0iMCAwIDQwMCAxMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJncmFkIiBncmFkaWVudFVuaXRzPSJ1c2VyU3BhY2VPblVzZSIgeDE9IjAiIHkxPSIwIiB4Mj0iNDAwIiB5Mj0iMTAwIj48c3RvcCBvZmZzZXQ9IjAlIiBzdHlsZT0ic3RvcC1jb2xvcjojZmZkNzAwO3N0b3Atb3BhY2l0eToxIiAvPjxzdG9wIG9mZnNldD0iMTAwJSIgc3R5bGU9InN0b3AtY29sb3I6I2ZmOTUwMDtzdG9wLW9wYWNpdHk6MSIgLz48L2xpbmVhckdyYWRpZW50PjwvZGVmcz48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjEwMCIgZmlsbD0idXJsKCNncmFkKSIvPjx0ZXh0IHg9IjIwMCIgeT0iNTUiIGZvbnQtZmFtaWx5PSJBcmlhbCwgc2Fucy1zZXJpZiIgZm9udC1zaXplPSIyNCIgZm9udC13ZWlnaHQ9ImJvbGQiIGZpbGw9IndoaXRlIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj5Zb3VyIE5hbWUgSGVyZTwvdGV4dD48L3N2Zz4=',
    category: 'luxury',
    isPremium: true,
    downloadUrl: '/templates/banners/golden-luxury.png'
  },
  {
    id: 'forest-green',
    name: 'Forest Nature',
    description: 'Natural green forest banner',
    imageUrl: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjEwMCIgdmlld0JveD0iMCAwIDQwMCAxMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJncmFkIiBncmFkaWVudFVuaXRzPSJ1c2VyU3BhY2VPblVzZSIgeDE9IjAiIHkxPSIwIiB4Mj0iNDAwIiB5Mj0iMTAwIj48c3RvcCBvZmZzZXQ9IjAlIiBzdHlsZT0ic3RvcC1jb2xvcjojMjJjNTVlO3N0b3Atb3BhY2l0eToxIiAvPjxzdG9wIG9mZnNldD0iMTAwJSIgc3R5bGU9InN0b3AtY29sb3I6IzE2NjUzNDtzdG9wLW9wYWNpdHk6MSIgLz48L2xpbmVhckdyYWRpZW50PjwvZGVmcz48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjEwMCIgZmlsbD0idXJsKCNncmFkKSIvPjx0ZXh0IHg9IjIwMCIgeT0iNTUiIGZvbnQtZmFtaWx5PSJBcmlhbCwgc2Fucy1zZXJpZiIgZm9udC1zaXplPSIyNCIgZm9udC13ZWlnaHQ9ImJvbGQiIGZpbGw9IndoaXRlIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj5Zb3VyIE5hbWUgSGVyZTwvdGV4dD48L3N2Zz4=',
    category: 'nature',
    isPremium: false,
    downloadUrl: '/templates/banners/forest-green.png'
  }
];

const CustomCoinInput = () => {
  const { user } = useAuth() as any;
  const [customAmount, setCustomAmount] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const calculatePrice = (coins: number) => {
    // TikTok-style pricing: roughly £0.0095 per coin
    return Math.round(coins * 0.0095 * 100) / 100;
  };

  const handleCustomPurchase = () => {
    const coins = parseInt(customAmount);
    if (isNaN(coins) || coins < 30 || coins > 2500000) {
      toast.error('Invalid amount', { description: 'Please enter between 30 and 2,500,000 coins' });
      return;
    }
    setIsDialogOpen(true);
  };

  const startStripeCheckout = async () => {
    try {
      setIsLoading(true);
      const coins = parseInt(customAmount);
      const amount_minor = Math.round(calculatePrice(coins) * 100);
      const resp = await fetch('/api/payments/coins/stripe-checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: user?.id, coins, amount_minor, currency: 'GBP' }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Failed to create Stripe checkout');
      window.location.href = json.url;
    } catch (e: any) {
      toast.error('Stripe checkout failed', { description: e.message || 'Try again' });
    } finally {
      setIsLoading(false);
    }
  };

  const startPayPalCheckout = async () => {
    try {
      setIsLoading(true);
      const coins = parseInt(customAmount);
      const amount_minor = Math.round(calculatePrice(coins) * 100);
      const resp = await fetch('/api/payments/coins/paypal-checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: user?.id, coins, amount_minor, currency: 'GBP' }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Failed to create PayPal order');
      if (json.approve_url) {
        window.location.href = json.approve_url;
      } else {
        toast.error('PayPal checkout failed', { description: 'No approval URL returned' });
      }
    } catch (e: any) {
      toast.error('PayPal checkout failed', { description: e.message || 'Try again' });
    } finally {
      setIsLoading(false);
    }
  };

  const price = customAmount ? calculatePrice(parseInt(customAmount) || 0) : 0;

  return (
    <div className={styles.customInputContainer}>
      <div className={styles.coinInfo}>
        <div className={styles.coinIconWrapper}>
          <Coins className={styles.coinIcon} size={48} />
        </div>
        <div className={styles.coinAmount}>
          <Input
            type="number"
            placeholder="Enter amount"
            value={customAmount}
            onChange={(e) => setCustomAmount(e.target.value)}
            min="30"
            max="2500000"
            className={styles.customInput}
          />
        </div>
        <div className={styles.coinLabel}>Coins</div>
        <div className={styles.rangeText}>30-2,500,000</div>
      </div>

      <div className={styles.purchaseSection}>
        <Button
          size="lg"
          className={styles.purchaseButton}
          onClick={handleCustomPurchase}
          disabled={isLoading || !customAmount || parseInt(customAmount) < 30}
        >
          {isLoading ? 'Processing...' : `£${price.toFixed(2)}`}
        </Button>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className={styles.purchaseModal}>
          <DialogHeader>
            <DialogTitle>Confirm Purchase</DialogTitle>
            <DialogDescription>
              You are about to purchase {parseInt(customAmount || '0').toLocaleString()} coins for £{price.toFixed(2)}.
            </DialogDescription>
          </DialogHeader>
          <div className={styles.confirmationDetails}>
            <div className={styles.confirmationRow}>
              <span>Coins:</span>
              <span>{parseInt(customAmount || '0').toLocaleString()}</span>
            </div>
            <div className={`${styles.confirmationRow} ${styles.total}`}>
              <span>Total:</span>
              <span>£{price.toFixed(2)}</span>
            </div>
          </div>
          <DialogFooter className={styles.dialogFooter}>
            <Button 
              variant="outline" 
              onClick={() => setIsDialogOpen(false)} 
              disabled={isLoading}
              className={styles.cancelButton}
            >
              Cancel
            </Button>
            <Button 
              onClick={startPayPalCheckout} 
              disabled={isLoading || !user?.id}
              className={styles.paypalButton}
            >
              {isLoading ? 'Processing...' : (
                <>
                  <img src="/blue-paypal-circle-rounded-symbol-19602.svg" alt="PayPal" className={styles.paypalIcon} />
                  Pay with PayPal
                </>
              )}
            </Button>
            <Button 
              onClick={startStripeCheckout} 
              disabled={isLoading || !user?.id}
              className={styles.stripeButton}
            >
              {isLoading ? 'Processing...' : 'Pay with Credit/Debit Card'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

const MyBannersSection = () => {
  const { userProfile } = useAuth() || {};
  const [myBanners, setMyBanners] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadMyBanners();
  }, []);

  const loadMyBanners = async () => {
    setLoading(true);
    try {
      // Get all banners that user has access to (free + purchased + tier-based)
      const allBanners = await UserBannerService.getUserBanners();
      const accessibleBanners = allBanners.filter(banner => banner.hasAccess);
      setMyBanners(accessibleBanners);
    } catch (error) {
      console.error('Error loading my banners:', error);
      toast.error('Failed to load your banners');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (banner: any) => {
    try {
      await UserBannerService.trackDownload(banner.id);
      UserBannerService.downloadBanner(
        banner.image_url, 
        `${banner.name.toLowerCase().replace(/\s+/g, '-')}-banner.png`
      );
      toast.success(`Downloaded ${banner.name} banner!`);
    } catch (error) {
      console.error('Download error:', error);
      toast.error('Download failed');
    }
  };

  const handleApplyToProfile = async (banner: any) => {
    try {
      await UserBannerService.applyBannerToProfile(banner.image_url);
      toast.success('Banner applied to your profile!');
    } catch (error) {
      console.error('Apply banner error:', error);
      toast.error('Failed to apply banner');
    }
  };

  return (
    <div className={styles.myBannersSection}>
      <div className={styles.assetsHeader}>
        <h2 className={styles.assetsTitle}>My Banner Collection</h2>
        <p className={styles.assetsDescription}>
          Download and manage your accessible banner templates. Includes free banners, purchased banners, and tier-based templates.
        </p>
      </div>

      {loading ? (
        <div className={styles.loadingState}>Loading your banners...</div>
      ) : (
        <>
          {myBanners.length > 0 ? (
            <div className={styles.myBannersGrid}>
              {myBanners.map((banner) => (
                <div key={banner.id} className={styles.myBannerCard}>
                  <div className={styles.templatePreview}>
                    <img 
                      src={banner.image_url} 
                      alt={banner.name}
                      className={styles.templateImage}
                    />
                    
                    <div className={styles.bannerBadges}>
                      {banner.is_featured && (
                        <div className={styles.featuredBadge}>
                          <Crown size={12} />
                          Featured
                        </div>
                      )}
                      {banner.isPurchased && (
                        <div className={styles.ownedBadge}>
                          Purchased
                        </div>
                      )}
                      {banner.is_free && !banner.isPurchased && (
                        <div className={styles.freeBadge}>
                          Free
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div className={styles.myBannerInfo}>
                    <h3 className={styles.templateName}>{banner.name}</h3>
                    <p className={styles.templateDescription}>{banner.description}</p>
                    
                    <div className={styles.bannerMeta}>
                      <span className={styles.categoryBadge}>{banner.category}</span>
                      <span className={styles.accessBadge}>
                        {banner.access_level === 'all' ? 'All Users' : 
                         banner.access_level === 'pro' ? 'Pro+' :
                         banner.access_level === 'elite' ? 'Elite+' : 'Creator Only'}
                      </span>
                    </div>

                    <div className={styles.bannerActions}>
                      <Button
                        size="sm"
                        onClick={() => handleDownload(banner)}
                        className={styles.downloadButton}
                      >
                        <Download size={14} />
                        Download
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleApplyToProfile(banner)}
                        className={styles.applyButton}
                      >
                        <Eye size={14} />
                        Apply to Profile
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className={styles.emptyState}>
              <Download size={48} />
              <h3>No banners available</h3>
              <p>You don't have any accessible banner templates yet. Browse the template gallery to find banners you can use or purchase.</p>
              <Button onClick={() => {
                // This would switch to the assets tab - we'll implement this
                const assetsTab = document.querySelector('[value="assets"]') as HTMLElement;
                assetsTab?.click();
              }}>
                Browse Templates
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

const AvatarsSection = () => {
  const { user, userProfile } = useAuth() || {};
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [avatars, setAvatars] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState<string | null>(null);

  useEffect(() => {
    loadAvatars();
  }, [selectedCategory]);

  const loadAvatars = async () => {
    setLoading(true);
    try {
      // Use UserAvatarService for access control and filtering
      const [avatarsData, categoriesData] = await Promise.all([
        UserAvatarService.getUserAvatars(selectedCategory),
        UserAvatarService.getAvatarCategories()
      ]);

      setAvatars(avatarsData);
      setCategories(categoriesData);
    } catch (error) {
      console.error('Error loading avatars:', error);
      toast.error('Failed to load avatars');
    } finally {
      setLoading(false);
    }
  };

  const handlePurchase = async (avatar: any) => {
    if (!user) {
      toast.error('Please sign in to purchase avatars');
      return;
    }

    if (avatar.isPurchased) {
      toast.success('Avatar already owned!');
      return;
    }

    // Check if user has access (Pro/Elite users might get it for free)
    if (avatar.hasAccess && avatar.price_coins === 0 && avatar.price_rubies === 0) {
      toast.success('Avatar already accessible!');
      return;
    }

    setPurchasing(avatar.id);
    
    try {
      // Determine payment method (prefer coins, then rubies)
      let paymentMethod: 'coins' | 'rubies' = 'coins';
      
      if (avatar.price_coins > 0 && (userProfile?.coin_balance || 0) >= avatar.price_coins) {
        paymentMethod = 'coins';
      } else if (avatar.price_rubies > 0 && (userProfile?.ruby_balance || 0) >= avatar.price_rubies) {
        paymentMethod = 'rubies';
      } else {
        // Check which currency is needed and show appropriate error
        if (avatar.price_coins > 0 && avatar.price_rubies > 0) {
          toast.error('Insufficient currency', {
            description: `You need either ${avatar.price_coins} coins or ${avatar.price_rubies} rubies to purchase this avatar.`
          });
        } else if (avatar.price_coins > 0) {
          toast.error('Insufficient coins', {
            description: `You need ${avatar.price_coins} coins to purchase this avatar.`
          });
        } else if (avatar.price_rubies > 0) {
          toast.error('Insufficient rubies', {
            description: `You need ${avatar.price_rubies} rubies to purchase this avatar.`
          });
        }
        return;
      }

      // Use UserAvatarService for purchase
      await UserAvatarService.purchaseAvatar(avatar.id, paymentMethod);

      toast.success('Avatar purchased successfully!');
      loadAvatars(); // Reload to show purchased state
      
    } catch (error) {
      console.error('Error purchasing avatar:', error);
      toast.error('Failed to purchase avatar');
    } finally {
      setPurchasing(null);
    }
  };

  const handleSetAvatar = async (avatar: any) => {
    if (!user) return;

    try {
      const { error } = await (supabase as any)
        .from('profiles')
        .update({ avatar_url: avatar.image_url })
        .eq('id', user.id);

      if (error) throw error;

      toast.success('Avatar updated!');
    } catch (error) {
      console.error('Error setting avatar:', error);
      toast.error('Failed to set avatar');
    }
  };

  const handleDownloadAvatar = async (avatar: any) => {
    if (!avatar.hasAccess) {
      toast.error('Access denied', {
        description: 'You need to purchase this avatar or upgrade your plan to download it.',
      });
      return;
    }

    try {
      // Track download using UserAvatarService
      await UserAvatarService.trackDownload(avatar.id);

      // Download the avatar using UserAvatarService
      UserAvatarService.downloadAvatar(
        avatar.image_url, 
        `${avatar.name.replace(/[^a-zA-Z0-9]/g, '_')}_avatar.jpg`
      );

      toast.success('Avatar downloaded!');
    } catch (error) {
      console.error('Error downloading avatar:', error);
      toast.error('Failed to download avatar');
    }
  };

  const handleDownloadFreeAvatar = async (avatar: any) => {
    if (!user) {
      toast.error('Please sign in to download avatars');
      return;
    }

    if (!avatar.hasAccess) {
      toast.error('Access denied', {
        description: 'You need to upgrade your plan to access this avatar.',
      });
      return;
    }

    setPurchasing(avatar.id);

    try {
      // For free/accessible avatars, track the download
      await UserAvatarService.trackDownload(avatar.id);

      // Download the avatar using UserAvatarService
      UserAvatarService.downloadAvatar(
        avatar.image_url, 
        `${avatar.name.replace(/[^a-zA-Z0-9]/g, '_')}_avatar.jpg`
      );

      toast.success('Avatar downloaded!');
      loadAvatars(); // Reload to show updated state
      
    } catch (error) {
      console.error('Error downloading free avatar:', error);
      toast.error('Failed to download avatar');
    } finally {
      setPurchasing(null);
    }
  };

  const getRarityColor = (rarity: string) => {
    switch (rarity) {
      case 'legendary': return '#ff6b35';
      case 'epic': return '#9c27b0';
      case 'rare': return '#2196f3';
      default: return '#4caf50';
    }
  };

  return (
    <div className={styles.avatarsSection}>
      <div className={styles.sectionHeader}>
        <h2 className={styles.sectionTitle}>Avatar Collection</h2>
        <p className={styles.sectionDescription}>
          Customize your profile with unique avatars. Free users get access to basic avatars, while Pro and Elite users can download premium designs.
        </p>
        <div className={styles.dimensionsInfo}>
          <strong>Dimensions:</strong> 400×400px (1:1 ratio) • Perfect for profile pictures
        </div>
      </div>

      {/* Categories */}
      <div className={styles.categoryFilter}>
        <Button
          variant={selectedCategory === 'all' ? 'primary' : 'outline'}
          size="sm"
          onClick={() => setSelectedCategory('all')}
          className={styles.categoryButton}
        >
          All Avatars
        </Button>
        {categories.map((category) => (
          <Button
            key={category.id}
            variant={selectedCategory === category.name ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setSelectedCategory(category.name)}
            className={styles.categoryButton}
          >
            {category.name}
          </Button>
        ))}
      </div>

      {/* Avatars Grid */}
      {loading ? (
        <div className={styles.templatesGrid}>
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className={styles.templateSkeleton} />
          ))}
        </div>
      ) : (
        <div className={styles.templatesGrid}>
          {avatars.map((avatar) => (
            <div key={avatar.id} className={styles.templateCard}>
              <div className={styles.templatePreview}>
                <img
                  src={avatar.thumbnail_url || avatar.image_url}
                  alt={avatar.name}
                  className={styles.templateImage}
                />
                
                {/* Featured badge */}
                {avatar.is_featured && (
                  <div className={styles.featuredBadge}>
                    <Crown size={12} />
                    Featured
                  </div>
                )}
                
                {/* Premium badge */}
                {avatar.is_premium && (
                  <div className={styles.premiumBadge}>Pro+</div>
                )}

                {/* Access Level badge */}
                {avatar.access_level && avatar.access_level !== 'all' && (
                  <div className={`${styles.accessBadge} ${styles[avatar.access_level]}`}>
                    {avatar.access_level === 'pro' && 'Pro+'}
                    {avatar.access_level === 'elite' && 'Elite+'}
                    {avatar.access_level === 'creator' && 'Creator Only'}
                  </div>
                )}
                
                {/* Purchased overlay */}
                {avatar.isPurchased && (
                  <div className={styles.ownedOverlay}>
                    <span>Owned</span>
                  </div>
                )}
              </div>
              
              <div className={styles.templateInfo}>
                <div className={styles.templateHeader}>
                  <h3 className={styles.templateName}>{avatar.name}</h3>
                  <div className={styles.templateToggle}>
                    <span className={`${styles.rarityBadge} ${styles[avatar.rarity]}`}>
                      {avatar.rarity.toUpperCase()}
                    </span>
                  </div>
                </div>
                
                {avatar.description && (
                  <p className={styles.templateDescription}>{avatar.description}</p>
                )}
                
                <div className={styles.templateStats}>
                  <span className={styles.statItem}>
                    <Download size={16} />
                    {avatar.download_count}
                  </span>
                  <span className={styles.statItem}>
                    <ShoppingCart size={16} />
                    {avatar.purchase_count}
                  </span>
                </div>
                
                <div className={styles.templateActions}>
                  {avatar.hasAccess ? (
                    // User has access (purchased, free, or tier-based access)
                    <>
                      <Button
                        onClick={() => handleSetAvatar(avatar)}
                        variant="outline"
                        size="sm"
                        className={styles.applyButton}
                      >
                        <User size={16} />
                        Apply
                      </Button>
                      <Button
                        onClick={() => handleDownloadAvatar(avatar)}
                        size="sm"
                        className={styles.downloadButton}
                      >
                        <Download size={16} />
                        Download
                      </Button>
                    </>
                  ) : (
                    // User needs to purchase or doesn't have access
                    <>
                      <span className={styles.templatePrice}>
                        {avatar.price_coins === 0 && avatar.price_rubies === 0 ? (
                          <span className={styles.freePrice}>Free</span>
                        ) : (
                          <>
                            {avatar.price_coins > 0 && (
                              <span className={styles.coinPrice}>
                                <Coins size={16} />
                                {avatar.price_coins}
                              </span>
                            )}
                            {avatar.price_rubies > 0 && (
                              <span className={styles.rubyPrice}>
                                <Crown size={16} />
                                {avatar.price_rubies}
                              </span>
                            )}
                          </>
                        )}
                      </span>
                      <Button
                        onClick={() => 
                          avatar.price_coins === 0 && avatar.price_rubies === 0 
                            ? handleDownloadFreeAvatar(avatar)
                            : handlePurchase(avatar)
                        }
                        disabled={purchasing === avatar.id}
                        size="sm"
                        className={avatar.price_coins === 0 && avatar.price_rubies === 0 
                          ? styles.downloadButton 
                          : styles.purchaseButton
                        }
                      >
                        {avatar.price_coins === 0 && avatar.price_rubies === 0 ? (
                          <>
                            <Download size={16} />
                            Download
                          </>
                        ) : (
                          <>
                            <ShoppingCart size={16} />
                            {purchasing === avatar.id ? 'Purchasing...' : 'Purchase'}
                          </>
                        )}
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      
      {avatars.length === 0 && !loading && (
        <div className={styles.emptyState}>
          <User size={48} />
          <h3>No avatars available</h3>
          <p>Check back later for new avatar releases!</p>
        </div>
      )}
    </div>
  );
};

const AssetsSection = () => {
  const { userProfile } = useAuth() || {};
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [banners, setBanners] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadBanners();
  }, [selectedCategory]);

  const loadBanners = async () => {
    setLoading(true);
    try {
      const [bannersData, categoriesData] = await Promise.all([
        UserBannerService.getUserBanners(selectedCategory === 'all' ? undefined : selectedCategory),
        UserBannerService.getBannerCategories()
      ]);
      
      setBanners(bannersData);
      setCategories(categoriesData);
    } catch (error) {
      console.error('Error loading banners:', error);
      toast.error('Failed to load banner templates');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (banner: any) => {
    if (!banner.hasAccess) {
      if (banner.is_free) {
        toast.error('Access denied', {
          description: 'You do not meet the access requirements for this banner.',
        });
      } else {
        toast.error('Purchase required', {
          description: `This banner costs ${banner.price_coins} coins.`,
        });
      }
      return;
    }

    try {
      // Track download
      await UserBannerService.trackDownload(banner.id);
      
      // Download the banner
      UserBannerService.downloadBanner(
        banner.image_url, 
        `${banner.name.toLowerCase().replace(/\s+/g, '-')}-banner.png`
      );
      
      toast.success(`Downloaded ${banner.name} banner!`, {
        description: 'Banner template ready to use in your profile settings.',
      });
    } catch (error) {
      console.error('Download error:', error);
      toast.error('Download failed', {
        description: 'Please try again.',
      });
    }
  };

  const handlePurchase = async (banner: any) => {
    if (banner.is_free || banner.isPurchased) {
      return;
    }

    try {
      const result = await UserBannerService.purchaseBanner(banner.id);
      
      if (result.success) {
        toast.success(result.message, {
          description: `New balance: ${result.newBalance} coins`,
        });
        
        // Reload banners to update purchase status
        loadBanners();
      }
    } catch (error: any) {
      console.error('Purchase error:', error);
      toast.error('Purchase failed', {
        description: error.message || 'Please try again.',
      });
    }
  };

  const handleApplyToProfile = async (banner: any) => {
    if (!banner.hasAccess) {
      toast.error('Access denied', {
        description: 'You need to purchase this banner first.',
      });
      return;
    }

    try {
      await UserBannerService.applyBannerToProfile(banner.image_url);
      toast.success('Banner applied to your profile!', {
        description: 'Your profile banner has been updated.',
      });
    } catch (error) {
      console.error('Apply banner error:', error);
      toast.error('Failed to apply banner', {
        description: 'Please try again.',
      });
    }
  };

  const allCategories = [
    { id: 'all', name: 'All Templates' },
    ...categories.map(cat => ({ id: cat.name, name: cat.name.charAt(0).toUpperCase() + cat.name.slice(1) }))
  ];

  const filteredTemplates = banners;

  return (
    <div className={styles.assetsSection}>
      <div className={styles.assetsHeader}>
        <h2 className={styles.assetsTitle}>Banner Templates</h2>
        <p className={styles.assetsDescription}>
          Download professional banner templates for your profile. Free users get access to basic templates, 
          while Pro and Elite users can download premium designs.
        </p>
        <p className={styles.assetsDimensions}>
          <strong>Dimensions:</strong> 1200×300px (4:1 ratio) • Perfect for profile banners
        </p>
      </div>

      <div className={styles.categoryFilter}>
        {allCategories.map((category) => (
          <Button
            key={category.id}
            variant={selectedCategory === category.id ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setSelectedCategory(category.id)}
            className={styles.categoryButton}
          >
            {category.name}
          </Button>
        ))}
      </div>

      {loading ? (
        <div className={styles.loadingState}>Loading banner templates...</div>
      ) : (
        <div className={styles.templatesGrid}>
          {filteredTemplates.map((banner) => (
            <div key={banner.id} className={styles.templateCard}>
              <div className={styles.templatePreview}>
                <img 
                  src={banner.image_url} 
                  alt={banner.name}
                  className={styles.templateImage}
                />
                
                <div className={styles.bannerBadges}>
                  {banner.is_featured && (
                    <div className={styles.featuredBadge}>
                      <Crown size={12} />
                      Featured
                    </div>
                  )}
                  {!banner.is_free && (
                    <div className={styles.premiumBadge}>
                      <Crown size={12} />
                      {banner.price_coins} coins
                    </div>
                  )}
                  {banner.isPurchased && (
                    <div className={styles.ownedBadge}>
                      Owned
                    </div>
                  )}
                </div>

                {banner.access_level !== 'all' && (
                  <div className={styles.accessLevel}>
                    {banner.access_level === 'pro' && 'Pro+'}
                    {banner.access_level === 'elite' && 'Elite+'}
                    {banner.access_level === 'creator' && 'Creator Only'}
                  </div>
                )}
              </div>
              
              <div className={styles.templateInfo}>
                <h3 className={styles.templateName}>{banner.name}</h3>
                <p className={styles.templateDescription}>{banner.description}</p>
                
                <div className={styles.bannerStats}>
                  <div className={styles.stat}>
                    <Download size={12} />
                    <span>{banner.download_count}</span>
                  </div>
                  <div className={styles.stat}>
                    <ShoppingCart size={12} />
                    <span>{banner.purchase_count}</span>
                  </div>
                </div>

                <div className={styles.bannerActions}>
                  {banner.hasAccess ? (
                    <>
                      <Button
                        size="sm"
                        onClick={() => handleDownload(banner)}
                        className={styles.downloadButton}
                      >
                        <Download size={14} />
                        Download
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleApplyToProfile(banner)}
                        className={styles.applyButton}
                      >
                        <Eye size={14} />
                        Apply
                      </Button>
                    </>
                  ) : (
                    <>
                      {banner.is_free ? (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled
                          className={styles.restrictedButton}
                        >
                          Access Restricted
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          onClick={() => handlePurchase(banner)}
                          className={styles.purchaseButton}
                        >
                          <ShoppingCart size={14} />
                          Buy for {banner.price_coins} coins
                        </Button>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && filteredTemplates.length === 0 && (
        <div className={styles.emptyState}>
          <Image size={48} />
          <h3>No banner templates found</h3>
          <p>Try selecting a different category or check back later for new templates.</p>
        </div>
      )}

      {userProfile?.plan === 'free' && (
        <div className={styles.upgradePrompt}>
          <div className={styles.upgradeContent}>
            <div className={styles.upgradeIcon}>
              <Crown size={24} />
            </div>
            <div className={styles.upgradeText}>
              <h3>Unlock Premium Templates</h3>
              <p>Upgrade to Pro or Elite to access exclusive premium banner templates</p>
            </div>
            <Button className={styles.upgradeButton}>
              Upgrade Now
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default function ShopPage() {
  return (
    <>
      <Head>
        <title>Shop - Tip</title>
        <meta name="description" content="Purchase coins, download banner templates, and get digital assets for your Tip profile." />
      </Head>
      <div className={styles.pageContainer}>
        <header className={styles.header}>
          <h1 className={styles.title}>Shop</h1>
          <p className={styles.subtitle}>
            Purchase coins, download templates, and enhance your profile
          </p>
        </header>
        
        <Tabs defaultValue="coins" className={styles.shopTabs}>
          <TabsList className={styles.tabsList}>
            <TabsTrigger value="coins" className={styles.tabsTrigger}>
              <Coins size={18} />
              Coins
            </TabsTrigger>
            <TabsTrigger value="avatars" className={styles.tabsTrigger}>
              <User size={18} />
              Avatars
            </TabsTrigger>
            <TabsTrigger value="assets" className={styles.tabsTrigger}>
              <Image size={18} />
              Browse Templates
            </TabsTrigger>
            <TabsTrigger value="my-banners" className={styles.tabsTrigger}>
              <Download size={18} />
              My Banners
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="coins" className={styles.tabsContent}>
            <div className={styles.coinsSection}>
              <div className={styles.coinsSectionHeader}>
                <h2 className={styles.sectionTitle}>Purchase Coins</h2>
                <p className={styles.sectionDescription}>
                  Get coins to tip your favorite creators and unlock premium features
                </p>
              </div>
              <div className={styles.packagesGrid}>
                {coinPackages.map((pkg) => (
                  <CoinPackage key={pkg.coins} {...pkg} />
                ))}
                <CustomCoinInput />
              </div>
            </div>
          </TabsContent>
          
          <TabsContent value="avatars" className={styles.tabsContent}>
            <AvatarsSection />
          </TabsContent>
          
          <TabsContent value="assets" className={styles.tabsContent}>
            <AssetsSection />
          </TabsContent>
          
          <TabsContent value="my-banners" className={styles.tabsContent}>
            <MyBannersSection />
          </TabsContent>
        </Tabs>
      </div>
    </>
  );
}