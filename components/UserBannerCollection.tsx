"use client";

import React, { useState, useEffect } from 'react';
import { Button } from './Button';
import { Badge } from './Badge';
import { UserBannerService } from '../helpers/userBannerService';
import { 
  Download, 
  Eye, 
  Crown,
  ExternalLink,
  ShoppingCart
} from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/router';
import styles from './UserBannerCollection.module.css';

interface UserBannerCollectionProps {}

export const UserBannerCollection: React.FC<UserBannerCollectionProps> = () => {
  const router = useRouter();
  const [banners, setBanners] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadMyBanners();
  }, []);

  const loadMyBanners = async () => {
    setLoading(true);
    try {
      const allBanners = await UserBannerService.getUserBanners();
      const accessibleBanners = allBanners.filter(banner => banner.hasAccess);
      setBanners(accessibleBanners);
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

  const handleBrowseMore = () => {
    router.push('/shop?tab=assets');
  };

  if (loading) {
    return (
      <div className={styles.container}>
        <div className={styles.loading}>Loading your banner collection...</div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.headerContent}>
          <h3 className={styles.title}>My Banner Collection</h3>
          <p className={styles.description}>
            Manage your accessible banner templates. Download, apply to your profile, or browse for more.
          </p>
        </div>
        
        <Button 
          onClick={handleBrowseMore}
          className={styles.browseButton}
          variant="outline"
        >
          <ShoppingCart size={16} />
          Browse More Templates
        </Button>
      </div>

      {banners.length > 0 ? (
        <div className={styles.bannersGrid}>
          {banners.map((banner) => (
            <div key={banner.id} className={styles.bannerCard}>
              <div className={styles.bannerPreview}>
                <img 
                  src={banner.image_url} 
                  alt={banner.name}
                  className={styles.bannerImage}
                />
                
                <div className={styles.bannerBadges}>
                  {banner.is_featured && (
                    <Badge className={styles.featuredBadge}>
                      <Crown size={10} />
                      Featured
                    </Badge>
                  )}
                  {banner.isPurchased && (
                    <Badge className={styles.ownedBadge}>
                      Purchased
                    </Badge>
                  )}
                  {banner.is_free && !banner.isPurchased && (
                    <Badge className={styles.freeBadge}>
                      Free
                    </Badge>
                  )}
                </div>

                <div className={styles.bannerOverlay}>
                  <div className={styles.bannerActions}>
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => handleDownload(banner)}
                    >
                      <Download size={14} />
                    </Button>
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => handleApplyToProfile(banner)}
                    >
                      <Eye size={14} />
                    </Button>
                  </div>
                </div>
              </div>
              
              <div className={styles.bannerInfo}>
                <h4 className={styles.bannerName}>{banner.name}</h4>
                <p className={styles.bannerDescription}>{banner.description}</p>
                
                <div className={styles.bannerMeta}>
                  <Badge variant="outline" className={styles.categoryBadge}>
                    {banner.category}
                  </Badge>
                  <Badge variant="secondary" className={styles.accessBadge}>
                    {banner.access_level === 'all' ? 'All Users' : 
                     banner.access_level === 'pro' ? 'Pro+' :
                     banner.access_level === 'elite' ? 'Elite+' : 'Creator Only'}
                  </Badge>
                </div>

                <div className={styles.bannerControls}>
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
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className={styles.emptyState}>
          <div className={styles.emptyIcon}>
            <Download size={48} />
          </div>
          <h3>No banners in your collection</h3>
          <p>You don't have any accessible banner templates yet. Browse our template gallery to find banners you can use or purchase.</p>
          <Button onClick={handleBrowseMore} className={styles.browseCta}>
            <ExternalLink size={16} />
            Browse Banner Templates
          </Button>
        </div>
      )}

      {banners.length > 0 && (
        <div className={styles.footer}>
          <p className={styles.footerText}>
            Want more templates? <button onClick={handleBrowseMore} className={styles.footerLink}>Browse our full collection</button>
          </p>
        </div>
      )}
    </div>
  );
};

export default UserBannerCollection;
