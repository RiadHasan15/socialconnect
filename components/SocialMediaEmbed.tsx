"use client";

import { useState, useEffect } from "react";
import { AlertCircle, ExternalLink, Instagram, Music, Youtube } from "lucide-react";
import { Button } from "./Button";
import { Badge } from "./Badge";
import LinkPreview from "./LinkPreview";
import styles from "./SocialMediaEmbed.module.css";

// TypeScript declarations for social media embeds
declare global {
  interface Window {
    instgrm?: {
      Embeds: {
        process: () => void;
      };
    };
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
  const [instagramLoading, setInstagramLoading] = useState(false);
  const [instagramRetryCount, setInstagramRetryCount] = useState(0);

  // Debug logging for Instagram URLs
  if (url && url.includes('instagram.com')) {
    console.log('SocialMediaEmbed received Instagram URL:', url);
  }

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
    youtube: [
      /(?:https?:\/\/)?(?:www\.)?youtube\.com\/watch\?v=([\w-]+)/,
      /(?:https?:\/\/)?(?:www\.)?youtu\.be\/([\w-]+)/,
      /(?:https?:\/\/)?(?:www\.)?youtube\.com\/embed\/([\w-]+)/,
      /(?:https?:\/\/)?(?:www\.)?youtube\.com\/v\/([\w-]+)/,
      /(?:https?:\/\/)?(?:www\.)?youtube\.com\/shorts\/([\w-]+)/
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
    // Try different TikTok URL patterns
    const patterns = [
      /(?:https?:\/\/)?(?:www\.)?tiktok\.com\/@[\w.-]+\/video\/(\d+)/,
      /(?:https?:\/\/)?(?:vm\.)?tiktok\.com\/(\w+)/,
      /(?:https?:\/\/)?(?:www\.)?tiktok\.com\/t\/(\w+)/
    ];
    
    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) return match[1];
    }
    return null;
  };

  const extractYouTubeVideoId = (url: string): string | null => {
    const patterns = [
      /(?:https?:\/\/)?(?:www\.)?youtube\.com\/watch\?v=([\w-]+)/,
      /(?:https?:\/\/)?(?:www\.)?youtu\.be\/([\w-]+)/,
      /(?:https?:\/\/)?(?:www\.)?youtube\.com\/embed\/([\w-]+)/,
      /(?:https?:\/\/)?(?:www\.)?youtube\.com\/v\/([\w-]+)/,
      /(?:https?:\/\/)?(?:www\.)?youtube\.com\/shorts\/([\w-]+)/
    ];
    
    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) return match[1];
    }
    return null;
  };

  const retryInstagramEmbed = () => {
    if (window.instgrm && embedData?.platform === 'instagram') {
      console.log('Manual retry of Instagram embed...');
      setInstagramRetryCount(prev => prev + 1);
      window.instgrm.Embeds.process();
    }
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
        // Generate TikTok embed using their official embed script
        const tiktokVideoId = extractTikTokVideoId(cleanUrl);
        if (tiktokVideoId) {
          // Use TikTok's official embed format with blockquote
          const tiktokEmbed = `<blockquote class="tiktok-embed" cite="${cleanUrl}" data-video-id="${tiktokVideoId}" style="max-width: 605px; min-width: 325px;" ><section> <a target="_blank" title="@tiktok" href="${cleanUrl}">@tiktok</a> </section></blockquote>`;
          console.log('Using TikTok embed:', tiktokEmbed);
          return tiktokEmbed;
        }
        return '';
        
      case 'instagram':
        // Generate Instagram embed code using their oEmbed API
        if (embedHtml) {
          console.log('Using Instagram oEmbed HTML:', embedHtml);
          return embedHtml;
        }
        // Fallback: create a simple Instagram embed blockquote
        const fallbackEmbed = `<blockquote class="instagram-media" data-instgrm-permalink="${cleanUrl}" data-instgrm-version="14"></blockquote>`;
        console.log('Using Instagram fallback embed:', fallbackEmbed);
        return fallbackEmbed;
        
      case 'youtube':
        // Generate YouTube embed code
        const videoId = extractYouTubeVideoId(cleanUrl);
        if (videoId) {
          const youtubeEmbed = `<iframe width="100%" height="315" src="https://www.youtube.com/embed/${videoId}" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen style="border-radius: 12px;"></iframe>`;
          console.log('Using YouTube embed:', youtubeEmbed);
          return youtubeEmbed;
        }
        return '';
        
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
        throw new Error("Unsupported platform. Please use TikTok, Instagram, or YouTube links for embeds, or Twitch/Facebook for link previews.");
      }

      // Validate URL format more strictly
      try {
        new URL(normalizedUrl);
      } catch {
        throw new Error("Invalid URL format. Please check your link.");
      }

      let embedCode = '';

      // Handle social media data fetching for Instagram and YouTube
      // TikTok now uses direct iframe embeds, no metadata fetching needed
      if (platform === 'instagram') {
        // Try to fetch Instagram metadata for better embed
        try {
          console.log('Fetching Instagram metadata for:', normalizedUrl);
          const instagramResponse = await fetch(`/api/link-preview?url=${encodeURIComponent(normalizedUrl)}`);
          if (instagramResponse.ok) {
            const instagramData = await instagramResponse.json();
            console.log('Instagram metadata response:', instagramData);
            embedCode = generateEmbedCode(normalizedUrl, platform, instagramData.embedHtml);
          } else {
            console.log('Instagram metadata fetch failed, using fallback embed');
            embedCode = generateEmbedCode(normalizedUrl, platform);
          }
        } catch (error) {
          console.log('Instagram metadata fetch failed, using fallback embed:', error);
          embedCode = generateEmbedCode(normalizedUrl, platform);
        }
      } else if (platform === 'youtube') {
        // YouTube doesn't need metadata fetching, just generate embed code
        console.log('Generating YouTube embed for:', normalizedUrl);
        embedCode = generateEmbedCode(normalizedUrl, platform);
      } else if (platform === 'tiktok') {
        // TikTok doesn't need metadata fetching, just generate embed code
        console.log('Generating TikTok embed for:', normalizedUrl);
        embedCode = generateEmbedCode(normalizedUrl, platform);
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
        title: `${platform.charAt(0).toUpperCase() + platform.slice(1)} Post`,
        author: "External Content",
        originalUrl: normalizedUrl,
        authorUrl: undefined,
        width: undefined,
        height: undefined
      };

      // Handle TikTok-specific data
      if (platform === 'tiktok') {
        const videoId = extractTikTokVideoId(normalizedUrl);
        if (videoId) {
          newEmbedData.videoId = videoId;
          // Generate a simple thumbnail for TikTok
          newEmbedData.thumbnail = generateTikTokThumbnailUrl(videoId);
        }
      }

      setEmbedData(newEmbedData);
      // Call onValidUrl immediately for all platforms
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
    // Immediate validation for known platforms
    const candidate = extractValidUrl(url || '');
    if (candidate) {
      const platform = detectPlatform(candidate);
      if (platform) {
        // Immediately set valid for known platforms, then do full validation
        onValidUrl?.(true, platform);
      }
    }

    const timeoutId = setTimeout(() => {
      validateAndProcessUrl(url);
    }, 500); // Debounce URL validation

    return () => clearTimeout(timeoutId);
  }, [url]);

  // TikTok iframe scrollbar removal
  useEffect(() => {
    if (embedData?.platform === 'tiktok' && embedData.isValid) {
      // Wait for iframe to load, then try to remove scrollbars
      const timer = setTimeout(() => {
        const tiktokIframes = document.querySelectorAll('iframe[src*="tiktok.com/embed"]');
        tiktokIframes.forEach(iframe => {
          // Try to access iframe content and remove scrollbars
          try {
            const iframeElement = iframe as HTMLIFrameElement;
            if (iframeElement.contentDocument) {
              iframeElement.contentDocument.body.style.overflow = 'hidden';
              if (iframeElement.contentDocument.documentElement) {
                iframeElement.contentDocument.documentElement.style.overflow = 'hidden';
              }
            }
          } catch (e) {
            // Cross-origin restrictions, that's expected
            console.log('Cannot access iframe content due to CORS');
          }
          
          // Apply additional styles to the iframe itself
          const iframeElement = iframe as HTMLIFrameElement;
          iframeElement.style.overflow = 'hidden';
          iframeElement.style.scrollbarWidth = 'none';
        });
      }, 1000);
      
      return () => clearTimeout(timer);
    }
  }, [embedData]);

  // Load Instagram embed script when Instagram embed is present
  useEffect(() => {
    if (embedData?.platform === 'instagram' && embedData.isValid) {
      console.log('Loading Instagram embed script...');
      setInstagramLoading(true);
      
      // Set a timeout to handle cases where Instagram takes too long to load
      const timeoutId = setTimeout(() => {
        console.log('Instagram embed loading timeout');
        setInstagramLoading(false);
      }, 10000); // 10 second timeout
      
      // Check if script is already loaded
      const existingScript = document.querySelector('script[src="//www.instagram.com/embed.js"]');
      
      if (!existingScript) {
        const script = document.createElement('script');
        script.src = '//www.instagram.com/embed.js';
        script.async = true;
        script.onload = () => {
          console.log('Instagram embed script loaded');
          clearTimeout(timeoutId);
          // Process embeds after script loads with a small delay
          setTimeout(() => {
            if (window.instgrm) {
              window.instgrm.Embeds.process();
              setInstagramLoading(false);
            }
          }, 100);
        };
        script.onerror = () => {
          console.error('Failed to load Instagram embed script');
          clearTimeout(timeoutId);
          setInstagramLoading(false);
        };
        document.head.appendChild(script);
      } else {
        // Script already exists, just process embeds with a delay
        setTimeout(() => {
          clearTimeout(timeoutId);
          if (window.instgrm) {
            window.instgrm.Embeds.process();
            setInstagramLoading(false);
          }
        }, 100);
      }
      
      return () => clearTimeout(timeoutId);
    }
  }, [embedData]);

  // Load TikTok embed script when TikTok embed is ready
  useEffect(() => {
    if (embedData?.platform === 'tiktok' && embedData.isValid) {
      console.log('Loading TikTok embed script...');
      
      // Check if TikTok embed script is already loaded
      if (!document.querySelector('script[src*="tiktok.com/embed.js"]')) {
        const script = document.createElement('script');
        script.src = 'https://www.tiktok.com/embed.js';
        script.async = true;
        script.onload = () => {
          console.log('TikTok embed script loaded');
          // Process embeds after script loads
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
        // Script already exists, just process embeds
        setTimeout(() => {
          if (window.tiktokEmbed) {
            window.tiktokEmbed.load();
          }
        }, 100);
      }
    }
  }, [embedData]);

  // Additional effect to reprocess Instagram embeds when component mounts
  useEffect(() => {
    if (embedData?.platform === 'instagram' && embedData.isValid) {
      // Wait a bit longer for the DOM to be ready
      const timer = setTimeout(() => {
        if (window.instgrm) {
          console.log('Reprocessing Instagram embeds...');
          window.instgrm.Embeds.process();
        }
      }, 500);
      
      return () => clearTimeout(timer);
    }
  }, [embedData]);

  // Retry mechanism for Instagram embeds
  useEffect(() => {
    if (embedData?.platform === 'instagram' && embedData.isValid) {
      const retryTimer = setTimeout(() => {
        // Check if Instagram embeds are still empty/not loaded
        const instagramEmbeds = document.querySelectorAll('.instagram-media');
        let needsRetry = false;
        
        instagramEmbeds.forEach(embed => {
          if (embed.children.length === 0 || embed.innerHTML.trim() === '') {
            needsRetry = true;
          }
        });
        
        if (needsRetry && window.instgrm) {
          console.log('Retrying Instagram embed processing...');
          window.instgrm.Embeds.process();
        }
      }, 2000);
      
      return () => clearTimeout(retryTimer);
    }
  }, [embedData]);

  // Handle validation for Twitch and Facebook URLs (Instagram and YouTube now handled by embed)
  useEffect(() => {
    if (url && url.trim() && (url.includes('twitch.tv') || url.includes('facebook.com') || url.includes('fb.com'))) {
      const platform = url.includes('twitch.tv') ? 'twitch' :
                      url.includes('facebook.com') || url.includes('fb.com') ? 'facebook' : 'unknown';
      onValidUrl?.(true, platform);
    }
  }, [url, onValidUrl]);

  // For Twitch and Facebook URLs, use the new generic LinkPreview component
  const cleanForPreview = extractValidUrl(url || '');
  if (cleanForPreview && (cleanForPreview.includes('twitch.tv') || cleanForPreview.includes('facebook.com') || cleanForPreview.includes('fb.com'))) {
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
            {embedData.platform === 'tiktok' ? (
              // TikTok embed with direct iframe playback
              <div className={styles.embedContent}>
                <div className={styles.tiktokEmbedContainer}>
                  <div 
                    dangerouslySetInnerHTML={{ __html: embedData.embedCode }}
                  />
                </div>
              </div>
            ) : embedData.platform === 'instagram' ? (
              // Instagram embed with real content
              <div className={styles.embedContent}>
                <div className={styles.instagramEmbedContainer}>
                  {instagramLoading && (
                    <div className={styles.instagramLoading}>
                      <div className={styles.spinner}></div>
                      <p>Loading Instagram post...</p>
                    </div>
                  )}
                  <div 
                    dangerouslySetInnerHTML={{ __html: embedData.embedCode }}
                  />
                  {instagramRetryCount > 0 && (
                    <div className={styles.instagramRetry}>
                      <p>Instagram embed failed to load</p>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={retryInstagramEmbed}
                        className={styles.retryButton}
                      >
                        Retry
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            ) : embedData.platform === 'youtube' ? (
              // YouTube embed with real content
              <div className={styles.embedContent}>
                <div className={styles.youtubeEmbedContainer}>
                  <div 
                    dangerouslySetInnerHTML={{ __html: embedData.embedCode }}
                  />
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
              {embedData.platform === 'tiktok' ? 'Embedded from TikTok' : 
               embedData.platform === 'instagram' ? 'Preview from Instagram' : 
               `Embedded from ${embedData.platform.charAt(0).toUpperCase() + embedData.platform.slice(1)}`}
            </Badge>
          </div>
        </div>
      )}
    </div>
  );
};
