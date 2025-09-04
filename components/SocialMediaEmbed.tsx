"use client";

import { useState, useEffect } from "react";
import { AlertCircle, ExternalLink, Instagram, Music, Facebook } from "lucide-react";
import { Button } from "./Button";
import { Badge } from "./Badge";
import styles from "./SocialMediaEmbed.module.css";

interface SocialMediaEmbedProps {
  url: string;
  onValidUrl?: (isValid: boolean, platform?: string) => void;
  showPreview?: boolean;
  className?: string;
}

interface EmbedData {
  platform: string;
  embedCode: string;
  isValid: boolean;
  error?: string;
  thumbnail?: string;
  title?: string;
  author?: string;
}

export const SocialMediaEmbed = ({ 
  url, 
  onValidUrl, 
  showPreview = true, 
  className 
}: SocialMediaEmbedProps) => {
  const [embedData, setEmbedData] = useState<EmbedData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string>("");

  // Platform detection patterns
  const platformPatterns = {
    tiktok: [
      /(?:https?:\/\/)?(?:www\.)?tiktok\.com\/@[\w.-]+\/video\/(\d+)/,
      /(?:https?:\/\/)?(?:vm\.)?tiktok\.com\/[\w.-]+/,
      /(?:https?:\/\/)?(?:www\.)?tiktok\.com\/t\/[\w.-]+/
    ],
    instagram: [
      /(?:https?:\/\/)?(?:www\.)?instagram\.com\/p\/[\w.-]+/,
      /(?:https?:\/\/)?(?:www\.)?instagram\.com\/reel\/[\w.-]+/,
      /(?:https?:\/\/)?(?:www\.)?instagram\.com\/tv\/[\w.-]+/
    ],
    facebook: [
      /(?:https?:\/\/)?(?:www\.)?facebook\.com\/[\w.-]+\/posts\/[\w.-]+/,
      /(?:https?:\/\/)?(?:www\.)?facebook\.com\/[\w.-]+\/videos\/[\w.-]+/,
      /(?:https?:\/\/)?(?:www\.)?fb\.watch\/[\w.-]+/
    ]
  };

  const detectPlatform = (url: string): string | null => {
    for (const [platform, patterns] of Object.entries(platformPatterns)) {
      if (patterns.some(pattern => pattern.test(url))) {
        return platform;
      }
    }
    return null;
  };

  const generateEmbedCode = (url: string, platform: string): string => {
    const cleanUrl = url.trim();
    
    switch (platform) {
      case 'tiktok':
        // TikTok embed using oEmbed
        const tiktokMatch = cleanUrl.match(/(?:https?:\/\/)?(?:www\.)?tiktok\.com\/@[\w.-]+\/video\/(\d+)/);
        if (tiktokMatch) {
          return `<blockquote class="tiktok-embed" cite="${cleanUrl}" data-video-id="${tiktokMatch[1]}" style="max-width: 605px;min-width: 325px;"><section></section></blockquote>`;
        }
        break;
        
      case 'instagram':
        // Instagram embed
        const instagramMatch = cleanUrl.match(/(?:https?:\/\/)?(?:www\.)?instagram\.com\/(p|reel|tv)\/([\w.-]+)/);
        if (instagramMatch) {
          return `<blockquote class="instagram-media" data-instgrm-permalink="${cleanUrl}" data-instgrm-version="14" style="max-width:540px; min-width:326px; width:99.375%; width:-webkit-calc(100% - 2px); width:calc(100% - 2px);"><div style="padding:16px;"><div style="display: flex; flex-direction: row; align-items: center;"><div style="background-color: #F4F4F4; border-radius: 50%; flex-grow: 0; height: 40px; margin-right: 14px; width: 40px;"></div><div style="display: flex; flex-direction: column; flex-grow: 1; justify-content: center;"><div style="background-color: #F4F4F4; border-radius: 4px; flex-grow: 0; height: 14px; margin-bottom: 6px; width: 100px;"></div><div style="background-color: #F4F4F4; border-radius: 4px; flex-grow: 0; height: 14px; width: 60px;"></div></div></div><div style="padding: 19% 0;"></div><div style="display:block; height:50px; margin:0 auto 12px; width:50px;"></div><div style="padding-top: 8px;"><div style="color:#3897f0; font-family:Arial,sans-serif; font-size:14px; font-style:normal; font-weight:550; line-height:18px;">View this post on Instagram</div></div><div style="padding: 12.5% 0;"></div></blockquote><script async src="//www.instagram.com/embed.js"></script>`;
        }
        break;
        
      case 'facebook':
        // Facebook embed
        return `<div id="fb-root"></div><script async defer crossorigin="anonymous" src="https://connect.facebook.net/en_US/sdk.js#xfbml=1&version=v18.0"></script><div class="fb-post" data-href="${cleanUrl}" data-width="500" data-show-text="true"></div>`;
        
      default:
        return '';
    }
    
    return '';
  };

  const validateAndProcessUrl = async (url: string) => {
    if (!url.trim()) {
      setEmbedData(null);
      setError("");
      onValidUrl?.(false);
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      // Normalize URL
      let normalizedUrl = url.trim();
      if (!normalizedUrl.startsWith('http')) {
        normalizedUrl = 'https://' + normalizedUrl;
      }

      const platform = detectPlatform(normalizedUrl);
      
      if (!platform) {
        throw new Error("Unsupported platform. Please use TikTok, Instagram, or Facebook links.");
      }

      // Validate URL format more strictly
      try {
        new URL(normalizedUrl);
      } catch {
        throw new Error("Invalid URL format. Please check your link.");
      }

      const embedCode = generateEmbedCode(normalizedUrl, platform);
      
      if (!embedCode) {
        throw new Error(`Unable to generate embed code for this ${platform} URL.`);
      }

      const newEmbedData: EmbedData = {
        platform,
        embedCode,
        isValid: true,
        title: `${platform.charAt(0).toUpperCase() + platform.slice(1)} Post`,
        author: "External Content"
      };

      setEmbedData(newEmbedData);
      onValidUrl?.(true, platform);

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to process URL";
      setError(errorMessage);
      setEmbedData(null);
      onValidUrl?.(false);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      validateAndProcessUrl(url);
    }, 500); // Debounce URL validation

    return () => clearTimeout(timeoutId);
  }, [url]);

  // Load TikTok embed script when TikTok embed is present
  useEffect(() => {
    if (embedData?.platform === 'tiktok' && embedData.isValid) {
      // Check if script is already loaded
      const existingScript = document.querySelector('script[src="https://www.tiktok.com/embed.js"]');
      
      if (!existingScript) {
        // Load TikTok embed script
        const script = document.createElement('script');
        script.src = 'https://www.tiktok.com/embed.js';
        script.async = true;
        document.head.appendChild(script);
      }

      // TikTok embeds are automatically initialized when the script loads
      // No manual initialization needed
    }
  }, [embedData]);

  const getPlatformIcon = (platform: string) => {
    switch (platform) {
      case 'tiktok':
        return <Music size={16} />;
      case 'instagram':
        return <Instagram size={16} />;
      case 'facebook':
        return <Facebook size={16} />;
      default:
        return <ExternalLink size={16} />;
    }
  };

  const getPlatformColor = (platform: string) => {
    switch (platform) {
      case 'tiktok':
        return '#ff0050';
      case 'instagram':
        return '#e4405f';
      case 'facebook':
        return '#1877f2';
      default:
        return '#6b7280';
    }
  };

  if (!url.trim()) {
    return (
      <div className={`${styles.embedContainer} ${className || ''}`}>
        <div className={styles.placeholderState}>
          <ExternalLink size={32} />
          <p>Paste a link from TikTok, Instagram, or Facebook to embed</p>
          <div className={styles.supportedPlatforms}>
            <Badge variant="outline" className={styles.platformBadge}>
              <Music size={12} /> TikTok
            </Badge>
            <Badge variant="outline" className={styles.platformBadge}>
              <Instagram size={12} /> Instagram
            </Badge>
            <Badge variant="outline" className={styles.platformBadge}>
              <Facebook size={12} /> Facebook
            </Badge>
          </div>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className={`${styles.embedContainer} ${className || ''}`}>
        <div className={styles.loadingState}>
          <div className={styles.spinner}></div>
          <p>Processing embed link...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`${styles.embedContainer} ${className || ''}`}>
        <div className={styles.errorState}>
          <AlertCircle size={24} />
          <p>{error}</p>
          <div className={styles.supportedPlatforms}>
            <span className={styles.supportedText}>Supported platforms:</span>
            <Badge variant="outline" className={styles.platformBadge}>
              <Music size={12} /> TikTok
            </Badge>
            <Badge variant="outline" className={styles.platformBadge}>
              <Instagram size={12} /> Instagram
            </Badge>
            <Badge variant="outline" className={styles.platformBadge}>
              <Facebook size={12} /> Facebook
            </Badge>
          </div>
        </div>
      </div>
    );
  }

  if (!embedData || !embedData.isValid) {
    return null;
  }

  return (
    <div className={`${styles.embedContainer} ${className || ''}`}>
      <div className={styles.embedHeader}>
        <div className={styles.platformInfo}>
          <div 
            className={styles.platformIcon}
            style={{ backgroundColor: getPlatformColor(embedData.platform) }}
          >
            {getPlatformIcon(embedData.platform)}
          </div>
          <div className={styles.embedMeta}>
            <h4 className={styles.embedTitle}>{embedData.title}</h4>
            <span className={styles.embedAuthor}>
              {embedData.platform.charAt(0).toUpperCase() + embedData.platform.slice(1)} • {embedData.author}
            </span>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => window.open(url, '_blank')}
          className={styles.viewOriginalBtn}
        >
          <ExternalLink size={14} />
          View Original
        </Button>
      </div>

      {showPreview && (
        <div className={styles.embedPreview}>
          <div className={styles.embedFrame}>
            <div 
              className={styles.embedContent}
              dangerouslySetInnerHTML={{ __html: embedData.embedCode }}
            />
            {embedData.platform === 'tiktok' && (
              <div className={styles.tiktokFallback}>
                <div className={styles.tiktokThumbnail}>
                  <div className={styles.tiktokPlayButton}>
                    <Music size={24} />
                  </div>
                </div>
                <div className={styles.tiktokInfo}>
                  <p className={styles.tiktokText}>TikTok Video Preview</p>
                  <p className={styles.tiktokSubtext}>Click "View Original" to watch the full video</p>
                </div>
              </div>
            )}
          </div>
          <div className={styles.embedFooter}>
            <Badge 
              variant="secondary" 
              className={styles.embedBadge}
              style={{ 
                backgroundColor: `${getPlatformColor(embedData.platform)}20`,
                color: getPlatformColor(embedData.platform),
                border: `1px solid ${getPlatformColor(embedData.platform)}40`
              }}
            >
              {getPlatformIcon(embedData.platform)}
              Embedded from {embedData.platform.charAt(0).toUpperCase() + embedData.platform.slice(1)}
            </Badge>
          </div>
        </div>
      )}
    </div>
  );
};
