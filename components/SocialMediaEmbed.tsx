"use client";

import { useState, useEffect } from "react";
import { AlertCircle, ExternalLink, Instagram, Music, Youtube } from "lucide-react";
import { Button } from "./Button";
import { Badge } from "./Badge";
import LinkPreview from "./LinkPreview";
import styles from "./SocialMediaEmbed.module.css";

// Extend window interface for TikTok embed
declare global {
  interface Window {
    tiktokEmbed?: {
      load: () => void;
    };
  }
}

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
  videoId?: string;
  originalUrl?: string;
  authorUrl?: string;
  embedHtml?: string;
  width?: number;
  height?: number;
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

  // Debug logging for Instagram URLs
  if (url && url.includes('instagram.com')) {
    console.log('SocialMediaEmbed received Instagram URL:', url);
  }

  // Platform detection patterns (only TikTok now)
  const platformPatterns = {
    tiktok: [
      /(?:https?:\/\/)?(?:www\.)?tiktok\.com\/@[\w.-]+\/video\/(\d+)/,
      /(?:https?:\/\/)?(?:vm\.)?tiktok\.com\/[\w.-]+/,
      /(?:https?:\/\/)?(?:www\.)?tiktok\.com\/t\/[\w.-]+/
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

  const extractTikTokVideoId = (url: string): string | null => {
    const match = url.match(/(?:https?:\/\/)?(?:www\.)?tiktok\.com\/@[\w.-]+\/video\/(\d+)/);
    return match ? match[1] : null;
  };

  const fetchTikTokMetadata = async (url: string) => {
    try {
      console.log('Fetching metadata for URL:', url);
      const response = await fetch(`/api/tiktok-metadata?url=${encodeURIComponent(url)}`);
      console.log('API response status:', response.status);
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        console.error('API error response:', errorData);
        throw new Error(`Failed to fetch metadata: ${errorData.error || response.statusText}`);
      }
      
      const result = await response.json();
      console.log('API response data:', result);
      return result.success ? result.data : null;
    } catch (error) {
      console.error('Error fetching metadata:', error);
      return null;
    }
  };

  const generateTikTokThumbnailUrl = (videoId: string): string => {
    // Create a TikTok-style placeholder thumbnail as fallback
    return `data:image/svg+xml;base64,${btoa(`
      <svg width="300" height="533" viewBox="0 0 300 533" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="300" height="533" fill="url(#gradient)"/>
        <defs>
          <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" style="stop-color:#ff0050;stop-opacity:1" />
            <stop offset="50%" style="stop-color:#00f2ea;stop-opacity:1" />
            <stop offset="100%" style="stop-color:#ff0050;stop-opacity:1" />
          </linearGradient>
        </defs>
        <circle cx="150" cy="200" r="40" fill="rgba(255,255,255,0.2)" stroke="rgba(255,255,255,0.5)" stroke-width="2"/>
        <path d="M135 185 L135 215 L165 200 Z" fill="white"/>
        <text x="150" y="280" text-anchor="middle" fill="white" font-family="Arial, sans-serif" font-size="18" font-weight="bold">TikTok</text>
        <text x="150" y="300" text-anchor="middle" fill="rgba(255,255,255,0.8)" font-family="Arial, sans-serif" font-size="12">Video Preview</text>
      </svg>
    `)}`;
  };

  const generateEmbedCode = (url: string, platform: string, embedHtml?: string): string => {
    const cleanUrl = url.trim();
    
    switch (platform) {
      case 'tiktok':
        // Return the actual TikTok embed HTML if available
        return embedHtml || 'TIKTOK_THUMBNAIL_PLACEHOLDER';
        
      default:
        return '';
    }
    
    return '';
  };

  // Extract the first valid URL from any string (defensive against accidental log strings)
  const extractValidUrl = (input: string): string | null => {
    if (!input) return null;
    const urlRegex = /(https?:\/\/[^\s"'<>]+)/i;
    const match = input.match(urlRegex);
    return match ? match[1] : null;
  };

  const validateAndProcessUrl = async (url: string) => {
    console.log('SocialMediaEmbed validateAndProcessUrl called with:', url);
    
    const candidate = extractValidUrl(url || '');
    if (!candidate) {
      console.log('URL is empty, clearing embed data');
      setEmbedData(null);
      setError("");
      onValidUrl?.(false);
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      // Normalize URL
      let normalizedUrl = candidate.trim();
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

      let embedCode = '';
      let tiktokMetadata = null;

      // Handle social media data fetching for TikTok only
      if (platform === 'tiktok') {
        tiktokMetadata = await fetchTikTokMetadata(normalizedUrl);
        // If metadata fetch fails, still generate embed code with null metadata
        embedCode = generateEmbedCode(normalizedUrl, platform, tiktokMetadata?.embed_html);
      } else {
        embedCode = generateEmbedCode(normalizedUrl, platform);
      }
      
      if (!embedCode) {
        throw new Error(`Unable to generate embed code for this ${platform} URL.`);
      }

      const newEmbedData: EmbedData = {
        platform,
        embedCode,
        isValid: true,
        title: tiktokMetadata?.title || `${platform.charAt(0).toUpperCase() + platform.slice(1)} Post`,
        author: tiktokMetadata?.author_name || "External Content",
        originalUrl: normalizedUrl,
        authorUrl: tiktokMetadata?.author_url,
        width: tiktokMetadata?.width,
        height: tiktokMetadata?.height
      };

      // Handle TikTok-specific data
      if (platform === 'tiktok') {
        const videoId = extractTikTokVideoId(normalizedUrl);
        if (videoId) {
          newEmbedData.videoId = videoId;
          // Use real thumbnail if available, otherwise fallback to generated one
          newEmbedData.thumbnail = tiktokMetadata?.thumbnail_url || generateTikTokThumbnailUrl(videoId);
        }
      }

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
    if (embedData?.platform === 'tiktok' && embedData.isValid && embedData.embedHtml) {
      console.log('Loading TikTok embed script...');
      
      // Check if script is already loaded
      const existingScript = document.querySelector('script[src="https://www.tiktok.com/embed.js"]');
      
      if (!existingScript) {
        // Load TikTok embed script
        const script = document.createElement('script');
        script.src = 'https://www.tiktok.com/embed.js';
        script.async = true;
        script.onload = () => {
          console.log('TikTok embed script loaded successfully');
          // Wait a bit for the DOM to be ready, then force re-initialization
          setTimeout(() => {
            if (window.tiktokEmbed) {
              window.tiktokEmbed.load();
            }
          }, 100);
        };
        script.onerror = () => {
          console.error('Failed to load TikTok embed script');
        };
        document.head.appendChild(script);
      } else {
        console.log('TikTok embed script already loaded');
        // Wait a bit for the DOM to be ready, then force re-initialization
        setTimeout(() => {
          if (window.tiktokEmbed) {
            window.tiktokEmbed.load();
          }
        }, 100);
      }
    }
  }, [embedData]);

  // Handle validation for Instagram, YouTube, Twitch, and Facebook URLs
  useEffect(() => {
    if (url && url.trim() && (url.includes('instagram.com') || url.includes('youtube.com') || url.includes('youtu.be') || url.includes('twitch.tv') || url.includes('facebook.com') || url.includes('fb.com'))) {
      const platform = url.includes('instagram.com') ? 'instagram' : 
                      url.includes('youtube.com') || url.includes('youtu.be') ? 'youtube' :
                      url.includes('twitch.tv') ? 'twitch' :
                      url.includes('facebook.com') || url.includes('fb.com') ? 'facebook' : 'unknown';
      onValidUrl?.(true, platform);
    }
  }, [url, onValidUrl]);

  // For Instagram, YouTube, Twitch, and Facebook URLs, use the new generic LinkPreview component
  const cleanForPreview = extractValidUrl(url || '');
  if (cleanForPreview && (cleanForPreview.includes('instagram.com') || cleanForPreview.includes('youtube.com') || cleanForPreview.includes('youtu.be') || cleanForPreview.includes('twitch.tv') || cleanForPreview.includes('facebook.com') || cleanForPreview.includes('fb.com'))) {
    return <LinkPreview url={cleanForPreview} showPreview={showPreview} className={className} />;
  }

  const getPlatformIcon = (platform: string) => {
    switch (platform) {
      case 'tiktok':
        return <Music size={16} />;
      case 'instagram':
        return <Instagram size={16} />;
      case 'youtube':
        return <Youtube size={16} />;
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
      case 'youtube':
        return '#FF0000';
      default:
        return '#6b7280';
    }
  };


  if (!url.trim()) {
    return (
      <div className={`${styles.embedContainer} ${className || ''}`}>
        <div className={styles.placeholderState}>
          <ExternalLink size={32} />
          <p>Paste a link from TikTok, Instagram, or YouTube to embed</p>
          <div className={styles.supportedPlatforms}>
            <Badge variant="outline" className={styles.platformBadge}>
              <Music size={12} /> TikTok
            </Badge>
            <Badge variant="outline" className={styles.platformBadge}>
              <Instagram size={12} /> Instagram
            </Badge>
            <Badge variant="outline" className={styles.platformBadge}>
              <Youtube size={12} /> YouTube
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
              <Youtube size={12} /> YouTube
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
            {embedData.platform === 'tiktok' && embedData.embedHtml ? (
              // TikTok embed with real video - no overlay to allow direct interaction
              <div className={styles.embedContent}>
                <div className={styles.tiktokEmbedContainer}>
                  <div 
                    dangerouslySetInnerHTML={{ __html: embedData.embedCode }}
                  />
                </div>
              </div>
            ) : embedData.platform === 'instagram' ? (
              // Instagram thumbnail preview
              <div className={styles.instagramThumbnailPreview}>
                <div className={styles.instagramThumbnailContainer}>
                  <img 
                    src={embedData.thumbnail || 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjQwMCIgdmlld0JveD0iMCAwIDQwMCA0MDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSI0MDAiIGhlaWdodD0iNDAwIiBmaWxsPSJ1cmwoI2dyYWRpZW50KSIvPgo8ZGVmcz4KPGxpbmVhckdyYWRpZW50IGlkPSJncmFkaWVudCIgeDE9IjAlIiB5MT0iMCUiIHgyPSIxMDAlIiB5Mj0iMTAwJSI+CjxzdG9wIG9mZnNldD0iMCUiIHN0eWxlPSJzdG9wLWNvbG9yOiNmZjAwNTA7c3RvcC1vcGFjaXR5OjEiIC8+CjxzdG9wIG9mZnNldD0iNTAlIiBzdHlsZT0ic3RvcC1jb2xvcjojZmY0MDAwO3N0b3Atb3BhY2l0eToxIiAvPgo8c3RvcCBvZmZzZXQ9IjEwMCUiIHN0eWxlPSJzdG9wLWNvbG9yOiNmZmM5MDA7c3RvcC1vcGFjaXR5OjEiIC8+CjwvbGluZWFyR3JhZGllbnQ+CjwvZGVmcz4KPGNpcmNsZSBjeD0iMjAwIiBjeT0iMTgwIiByPSI0MCIgZmlsbD0icmdiYSgyNTUsMjU1LDI1NSwwLjIpIiBzdHJva2U9InJnYmEoMjU1LDI1NSwyNTUsMC41KSIgc3Ryb2tlLXdpZHRoPSIyIi8+CjxwYXRoIGQ9Ik0xODUgMTY1IEwxODUgMTk1IEwyMTUgMTgwIFoiIGZpbGw9IndoaXRlIi8+Cjx0ZXh0IHg9IjIwMCIgeT0iMjgwIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSJ3aGl0ZSIgZm9udC1mYW1pbHk9IkFyaWFsLCBzYW5zLXNlcmlmIiBmb250LXNpemU9IjE4IiBmb250LXdlaWdodD0iYm9sZCI+SW5zdGFncmFtPC90ZXh0Pgo8dGV4dCB4PSIyMDAiIHk9IjMwMCIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZmlsbD0icmdiYSgyNTUsMjU1LDI1NSwwLjgpIiBmb250LWZhbWlseT0iQXJpYWwsIHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTIiPkltYWdlIFByZXZpZXc8L3RleHQ+Cjwvc3ZnPg=='} 
                    alt="Instagram Post Thumbnail"
                    className={styles.instagramThumbnailImage}
                    onError={(e) => {
                      // Fallback to placeholder if image fails to load
                      e.currentTarget.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjQwMCIgdmlld0JveD0iMCAwIDQwMCA0MDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSI0MDAiIGhlaWdodD0iNDAwIiBmaWxsPSJ1cmwoI2dyYWRpZW50KSIvPgo8ZGVmcz4KPGxpbmVhckdyYWRpZW50IGlkPSJncmFkaWVudCIgeDE9IjAlIiB5MT0iMCUiIHgyPSIxMDAlIiB5Mj0iMTAwJSI+CjxzdG9wIG9mZnNldD0iMCUiIHN0eWxlPSJzdG9wLWNvbG9yOiNmZjAwNTA7c3RvcC1vcGFjaXR5OjEiIC8+CjxzdG9wIG9mZnNldD0iNTAlIiBzdHlsZT0ic3RvcC1jb2xvcjojZmY0MDAwO3N0b3Atb3BhY2l0eToxIiAvPgo8c3RvcCBvZmZzZXQ9IjEwMCUiIHN0eWxlPSJzdG9wLWNvbG9yOiNmZmM5MDA7c3RvcC1vcGFjaXR5OjEiIC8+CjwvbGluZWFyR3JhZGllbnQ+CjwvZGVmcz4KPGNpcmNsZSBjeD0iMjAwIiBjeT0iMTgwIiByPSI0MCIgZmlsbD0icmdiYSgyNTUsMjU1LDI1NSwwLjIpIiBzdHJva2U9InJnYmEoMjU1LDI1NSwyNTUsMC41KSIgc3Ryb2tlLXdpZHRoPSIyIi8+CjxwYXRoIGQ9Ik0xODUgMTY1IEwxODUgMTk1IEwyMTUgMTgwIFoiIGZpbGw9IndoaXRlIi8+Cjx0ZXh0IHg9IjIwMCIgeT0iMjgwIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSJ3aGl0ZSIgZm9udC1mYW1pbHk9IkFyaWFsLCBzYW5zLXNlcmlmIiBmb250LXNpemU9IjE4IiBmb250LXdlaWdodD0iYm9sZCI+SW5zdGFncmFtPC90ZXh0Pgo8dGV4dCB4PSIyMDAiIHk9IjMwMCIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZmlsbD0icmdiYSgyNTUsMjU1LDI1NSwwLjgpIiBmb250LWZhbWlseT0iQXJpYWwsIHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTIiPkltYWdlIFByZXZpZXc8L3RleHQ+Cjwvc3ZnPg==';
                    }}
                  />
                  <div className={styles.instagramPlayOverlay}>
                    <div className={styles.instagramPlayButton}>
                      <Instagram size={32} />
                    </div>
                  </div>
                </div>
                <div className={styles.instagramInfo}>
                  <p className={styles.instagramText}>Instagram Post</p>
                  <p className={styles.instagramSubtext}>Click "View Original" to see on Instagram</p>
                </div>
              </div>
            ) : embedData.platform === 'tiktok' ? (
              // TikTok thumbnail preview (fallback when embed fails)
              <div className={styles.tiktokThumbnailPreview}>
                <div className={styles.tiktokThumbnailContainer}>
                  <img 
                    src={embedData.thumbnail || 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzAwIiBoZWlnaHQ9IjUzMyIgdmlld0JveD0iMCAwIDMwMCA1MzMiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSIzMDAiIGhlaWdodD0iNTMzIiBmaWxsPSJ1cmwoI2dyYWRpZW50KSIvPgo8ZGVmcz4KPGxpbmVhckdyYWRpZW50IGlkPSJncmFkaWVudCIgeDE9IjAlIiB5MT0iMCUiIHgyPSIxMDAlIiB5Mj0iMTAwJSI+CjxzdG9wIG9mZnNldD0iMCUiIHN0eWxlPSJzdG9wLWNvbG9yOiNmZjAwNTA7c3RvcC1vcGFjaXR5OjEiIC8+CjxzdG9wIG9mZnNldD0iNTAlIiBzdHlsZT0ic3RvcC1jb2xvcjojMDBmMmVhO3N0b3Atb3BhY2l0eToxIiAvPgo8c3RvcCBvZmZzZXQ9IjEwMCUiIHN0eWxlPSJzdG9wLWNvbG9yOiNmZjAwNTA7c3RvcC1vcGFjaXR5OjEiIC8+CjwvbGluZWFyR3JhZGllbnQ+CjwvZGVmcz4KPGNpcmNsZSBjeD0iMTUwIiBjeT0iMjAwIiByPSI0MCIgZmlsbD0icmdiYSgyNTUsMjU1LDI1NSwwLjIpIiBzdHJva2U9InJnYmEoMjU1LDI1NSwyNTUsMC41KSIgc3Ryb2tlLXdpZHRoPSIyIi8+CjxwYXRoIGQ9Ik0xMzUgMTg1IEwxMzUgMjE1IEwxNjUgMjAwIFoiIGZpbGw9IndoaXRlIi8+Cjx0ZXh0IHg9IjE1MCIgeT0iMjgwIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSJ3aGl0ZSIgZm9udC1mYW1pbHk9IkFyaWFsLCBzYW5zLXNlcmlmIiBmb250LXNpemU9IjE4IiBmb250LXdlaWdodD0iYm9sZCI+VGlrVG9rPC90ZXh0Pgo8dGV4dCB4PSIxNTAiIHk9IjMwMCIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZmlsbD0icmdiYSgyNTUsMjU1LDI1NSwwLjgpIiBmb250LWZhbWlseT0iQXJpYWwsIHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTIiPlZpZGVvIFByZXZpZXc8L3RleHQ+Cjwvc3ZnPg=='} 
                    alt="TikTok Video Thumbnail"
                    className={styles.tiktokThumbnailImage}
                  />
                  <div className={styles.tiktokPlayOverlay}>
                    <div className={styles.tiktokPlayButton}>
                      <Music size={32} />
                    </div>
                  </div>
                </div>
                <div className={styles.tiktokInfo}>
                  <p className={styles.tiktokText}>TikTok Video</p>
                  <p className={styles.tiktokSubtext}>Click "View Original" to watch on TikTok</p>
                </div>
              </div>
            ) : (
              // Regular embed for other platforms
              <div 
                className={styles.embedContent}
                dangerouslySetInnerHTML={{ __html: embedData.embedCode }}
              />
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
              {embedData.platform === 'tiktok' ? (embedData.embedHtml ? 'Embedded from TikTok' : 'Preview from TikTok') : 
               embedData.platform === 'instagram' ? 'Preview from Instagram' : 
               `Embedded from ${embedData.platform.charAt(0).toUpperCase() + embedData.platform.slice(1)}`}
            </Badge>
          </div>
        </div>
      )}
    </div>
  );
};
