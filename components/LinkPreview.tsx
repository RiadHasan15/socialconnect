import React, { useState, useEffect } from 'react';
import { ExternalLink, Play, Image as ImageIcon, FileText, Video, Music, Globe } from 'lucide-react';
import styles from './LinkPreview.module.css';

interface LinkPreviewData {
  url: string;
  title: string;
  description: string;
  image: string | null;
  siteName: string;
  author: string | null;
  type: 'instagram' | 'youtube' | 'twitch' | 'facebook' | 'article' | 'video' | 'image' | 'unknown';
  embedHtml: string | null;
  width?: number;
  height?: number;
}

interface LinkPreviewProps {
  url: string;
  showPreview?: boolean;
  className?: string;
}

const LinkPreview: React.FC<LinkPreviewProps> = ({ 
  url, 
  showPreview = true, 
  className = '' 
}) => {
  const [previewData, setPreviewData] = useState<LinkPreviewData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Extract the first valid URL from any mixed string (defensive against accidental log strings)
  const extractValidUrl = (input: string): string | null => {
    if (!input) return null;
    // Match http(s) URLs; allows query/fragment. Stops before spaces/newlines
    const urlRegex = /(https?:\/\/[^\s"'<>]+)/i;
    const match = input.match(urlRegex);
    return match ? match[1] : null;
  };

  useEffect(() => {
    const clean = extractValidUrl(url);
    if (clean && showPreview) {
      fetchLinkPreview();
    }
  }, [url, showPreview]);

  const fetchLinkPreview = async () => {
    setLoading(true);
    setError(null);

    try {
      const cleanUrl = extractValidUrl(url);
      if (!cleanUrl) {
        throw new Error('No valid URL found');
      }
      console.log('Fetching link preview for:', cleanUrl);
      const response = await fetch(`/api/link-preview?url=${encodeURIComponent(cleanUrl)}`);
      
      if (!response.ok) {
        throw new Error(`Failed to fetch link preview: ${response.statusText}`);
      }
      
      const result = await response.json();
      console.log('Link preview response:', result);
      
      if (result.success) {
        setPreviewData(result.data);
      } else {
        throw new Error(result.error || 'Failed to generate link preview');
      }
    } catch (error) {
      console.error('Error fetching link preview:', error);
      setError(error instanceof Error ? error.message : 'Failed to load preview');
    } finally {
      setLoading(false);
    }
  };

  const getPlatformIcon = (type: string) => {
    switch (type) {
      case 'instagram':
        return <InstagramIcon size={16} />;
      case 'youtube':
        return <YouTubeIcon size={16} />;
      case 'twitch':
        return <TwitchIcon size={16} />;
      case 'facebook':
        return <FacebookIcon size={16} />;
      case 'video':
        return <Video size={16} />;
      case 'image':
        return <ImageIcon size={16} />;
      case 'article':
        return <FileText size={16} />;
      default:
        return <Globe size={16} />;
    }
  };

  const getPlatformColor = (type: string) => {
    switch (type) {
      case 'instagram':
        return '#E4405F';
      case 'youtube':
        return '#FF0000';
      case 'twitch':
        return '#9146FF';
      case 'facebook':
        return '#1877F2';
      case 'video':
        return '#8B5CF6';
      case 'image':
        return '#10B981';
      case 'article':
        return '#F59E0B';
      default:
        return '#6B7280';
    }
  };

  const handlePreviewClick = () => {
    const cleanUrl = extractValidUrl(url) || url;
    window.open(cleanUrl, '_blank', 'noopener,noreferrer');
  };

  if (!showPreview) {
    return (
      <div className={`${styles.linkPreview} ${className}`}>
        <a 
          href={url} 
          target="_blank" 
          rel="noopener noreferrer"
          className={styles.simpleLink}
        >
          <ExternalLink size={16} />
          {url}
        </a>
      </div>
    );
  }

  if (loading) {
    return (
      <div className={`${styles.linkPreview} ${styles.loading} ${className}`}>
        <div className={styles.loadingContent}>
          <div className={styles.loadingSpinner}></div>
          <span>Loading preview...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`${styles.linkPreview} ${styles.error} ${className}`}>
        <div className={styles.errorContent}>
          <Globe size={20} />
          <div>
            <p>Preview unavailable</p>
            <a 
              href={url} 
              target="_blank" 
              rel="noopener noreferrer"
              className={styles.errorLink}
            >
              Open link
            </a>
          </div>
        </div>
      </div>
    );
  }

  if (!previewData) {
    return null;
  }

  return (
    <div className={`${styles.linkPreview} ${className}`}>
      <div className={styles.previewCard} onClick={handlePreviewClick}>
        {/* Image/Thumbnail */}
        <div className={styles.previewImage}>
          {previewData.type === 'instagram' && previewData.image ? (
            // For Instagram, try to use proxy first, then fallback
            <img 
              src={`/api/image-proxy?url=${encodeURIComponent(previewData.image)}`}
              alt={previewData.title}
              className={styles.image}
              onError={(e) => {
                // If proxy fails, show fallback
                e.currentTarget.src = `data:image/svg+xml;base64,${btoa(`
                  <svg width="400" height="400" viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <rect width="400" height="400" fill="url(#instagramGradient)"/>
                    <defs>
                      <linearGradient id="instagramGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" style="stop-color:#f09433;stop-opacity:1" />
                        <stop offset="25%" style="stop-color:#e6683c;stop-opacity:1" />
                        <stop offset="50%" style="stop-color:#dc2743;stop-opacity:1" />
                        <stop offset="75%" style="stop-color:#cc2366;stop-opacity:1" />
                        <stop offset="100%" style="stop-color:#bc1888;stop-opacity:1" />
                      </linearGradient>
                    </defs>
                    <circle cx="200" cy="180" r="40" fill="rgba(255,255,255,0.2)" stroke="rgba(255,255,255,0.5)" stroke-width="2"/>
                    <path d="M185 165 L185 195 L215 180 Z" fill="white"/>
                    <text x="200" y="280" text-anchor="middle" fill="white" font-family="Arial, sans-serif" font-size="18" font-weight="bold">Instagram</text>
                    <text x="200" y="300" text-anchor="middle" fill="rgba(255,255,255,0.8)" font-family="Arial, sans-serif" font-size="12">Image Preview</text>
                  </svg>
                `)}`;
              }}
            />
          ) : previewData.type === 'instagram' ? (
            // No image available, show fallback
            <img 
              src={`data:image/svg+xml;base64,${btoa(`
                <svg width="400" height="400" viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <rect width="400" height="400" fill="url(#instagramGradient)"/>
                  <defs>
                    <linearGradient id="instagramGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" style="stop-color:#f09433;stop-opacity:1" />
                      <stop offset="25%" style="stop-color:#e6683c;stop-opacity:1" />
                      <stop offset="50%" style="stop-color:#dc2743;stop-opacity:1" />
                      <stop offset="75%" style="stop-color:#cc2366;stop-opacity:1" />
                      <stop offset="100%" style="stop-color:#bc1888;stop-opacity:1" />
                    </linearGradient>
                  </defs>
                  <circle cx="200" cy="180" r="40" fill="rgba(255,255,255,0.2)" stroke="rgba(255,255,255,0.5)" stroke-width="2"/>
                  <path d="M185 165 L185 195 L215 180 Z" fill="white"/>
                  <text x="200" y="280" text-anchor="middle" fill="white" font-family="Arial, sans-serif" font-size="18" font-weight="bold">Instagram</text>
                  <text x="200" y="300" text-anchor="middle" fill="rgba(255,255,255,0.8)" font-family="Arial, sans-serif" font-size="12">Image Preview</text>
                </svg>
              `)}`}
              alt={previewData.title}
              className={styles.image}
            />
          ) : previewData.image ? (
            // For other platforms, try to load the actual image
            <img 
              src={previewData.image} 
              alt={previewData.title}
              className={styles.image}
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
          ) : null}
          
          {previewData.type === 'video' || previewData.type === 'youtube' && (
            <div className={styles.playOverlay}>
              <Play size={24} />
            </div>
          )}
        </div>

        {/* Content */}
        <div className={styles.previewContent}>
          <div className={styles.previewHeader}>
            <div 
              className={styles.platformBadge}
              style={{ 
                backgroundColor: getPlatformColor(previewData.type),
                border: `1px solid ${getPlatformColor(previewData.type)}40`
              }}
            >
              {getPlatformIcon(previewData.type)}
              <span>{previewData.siteName}</span>
            </div>
          </div>

          <div className={styles.previewText}>
            <h3 className={styles.previewTitle}>{previewData.title}</h3>
            {previewData.description && (
              <p className={styles.previewDescription}>{previewData.description}</p>
            )}
            {previewData.author && (
              <p className={styles.previewAuthor}>by {previewData.author}</p>
            )}
          </div>

          <div className={styles.previewFooter}>
            <span className={styles.previewUrl}>{previewData.url}</span>
            <ExternalLink size={14} />
          </div>
        </div>
      </div>
    </div>
  );
};

// Platform Icons
const InstagramIcon: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
  </svg>
);

const YouTubeIcon: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
  </svg>
);

const TwitchIcon: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714Z"/>
  </svg>
);

const FacebookIcon: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
  </svg>
);

export default LinkPreview;
