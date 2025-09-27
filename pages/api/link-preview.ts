import { NextApiRequest, NextApiResponse } from 'next';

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

interface OEmbedResponse {
  type: string;
  version: string;
  title?: string;
  author_name?: string;
  author_url?: string;
  provider_name?: string;
  provider_url?: string;
  cache_age?: number;
  thumbnail_url?: string;
  thumbnail_width?: number;
  thumbnail_height?: number;
  html?: string;
  width?: number;
  height?: number;
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { url } = req.query;

  if (!url || typeof url !== 'string') {
    return res.status(400).json({ error: 'URL parameter is required' });
  }

  try {
    console.log('Link preview requested for:', url);
    
    // Sanitize: extract first valid URL if the input contains extra text
    const extractValidUrl = (input: string): string | null => {
      const match = input.match(/(https?:\/\/[^\s"'<>]+)/i);
      return match ? match[1] : null;
    };

    const cleanUrl = extractValidUrl(url);
    if (!cleanUrl) {
      return res.status(400).json({ success: false, error: 'Invalid URL' });
    }
    
    const previewData = await generateLinkPreview(cleanUrl);
    
    res.status(200).json({
      success: true,
      data: previewData
    });

  } catch (error) {
    console.error('Error generating link preview:', error);
    res.status(500).json({ 
      error: 'Failed to generate link preview',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}

async function generateLinkPreview(url: string): Promise<LinkPreviewData> {
  const normalizedUrl = normalizeUrl(url);
  const linkType = detectLinkType(normalizedUrl);
  
  console.log(`Detected link type: ${linkType} for URL: ${normalizedUrl}`);

  // Special handling for platforms with oEmbed support
  if (linkType === 'instagram') {
    return await generateInstagramPreview(normalizedUrl);
  } else if (linkType === 'youtube') {
    return await generateYouTubePreview(normalizedUrl);
  } else if (linkType === 'twitch') {
    return await generateTwitchPreview(normalizedUrl);
  } else if (linkType === 'facebook') {
    return await generateFacebookPreview(normalizedUrl);
  } else {
    // Generic Open Graph parsing for all other links
    return await generateGenericPreview(normalizedUrl, linkType);
  }
}

function normalizeUrl(url: string): string {
  // Remove any URL parameters that might interfere with detection
  let normalized = url;
  
  // Remove common tracking parameters
  const trackingParams = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'fbclid', 'gclid'];
  const urlObj = new URL(url);
  
  trackingParams.forEach(param => {
    urlObj.searchParams.delete(param);
  });
  
  return urlObj.toString();
}

function detectLinkType(url: string): LinkPreviewData['type'] {
  const hostname = new URL(url).hostname.toLowerCase();
  
  if (hostname.includes('instagram.com')) return 'instagram';
  if (hostname.includes('youtube.com') || hostname.includes('youtu.be')) return 'youtube';
  if (hostname.includes('twitch.tv')) return 'twitch';
  if (hostname.includes('facebook.com') || hostname.includes('fb.com')) return 'facebook';
  
  // Check for video/image file extensions
  if (/\.(mp4|webm|ogg|avi|mov|wmv|flv|mkv)$/i.test(url)) return 'video';
  if (/\.(jpg|jpeg|png|gif|webp|svg|bmp)$/i.test(url)) return 'image';
  
  return 'article';
}

async function generateInstagramPreview(url: string): Promise<LinkPreviewData> {
  try {
    // Try Instagram oEmbed first (requires Facebook App ID, but let's try anyway)
    const oembedUrl = `https://graph.facebook.com/v18.0/instagram_oembed?url=${encodeURIComponent(url)}`;
    
    const response = await fetch(oembedUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      }
    });

    if (response.ok) {
      const oembedData: OEmbedResponse = await response.json();
      console.log('Instagram oEmbed success:', oembedData);
      
      return {
        url,
        title: oembedData.title || 'Instagram Post',
        description: `Posted by ${oembedData.author_name || 'Instagram User'}`,
        image: oembedData.thumbnail_url || null,
        siteName: 'Instagram',
        author: oembedData.author_name || null,
        type: 'instagram',
        embedHtml: oembedData.html || null,
        width: oembedData.width || 400,
        height: oembedData.height || 400
      };
    }
  } catch (error) {
    console.log('Instagram oEmbed failed, trying enhanced scraping:', error);
  }

  // Enhanced Instagram scraping with better headers and methods
  try {
    console.log('Attempting enhanced Instagram scraping for:', url);
    
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_7_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.1.2 Mobile/15E148 Safari/604.1',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,image/apng,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        'Accept-Encoding': 'gzip, deflate, br',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache',
        'Sec-Fetch-Dest': 'document',
        'Sec-Fetch-Mode': 'navigate',
        'Sec-Fetch-Site': 'none',
        'Upgrade-Insecure-Requests': '1'
      }
    });

    if (!response.ok) {
      throw new Error(`Instagram page responded with status: ${response.status}`);
    }

    const html = await response.text();
    console.log('Instagram page HTML length:', html.length);

    // Extract Instagram-specific metadata
    let thumbnailUrl: string | null = null;
    let title = 'Instagram Post';
    let authorName = 'Instagram User';
    let description = '';

    // Method 1: Look for Instagram's JSON-LD structured data
    const jsonLdMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/i);
    if (jsonLdMatch) {
      try {
        const jsonLd = JSON.parse(jsonLdMatch[1]);
        if (jsonLd.image && jsonLd.image.url) {
          thumbnailUrl = jsonLd.image.url;
          console.log('Found thumbnail via JSON-LD:', thumbnailUrl);
        }
        if (jsonLd.name) {
          title = jsonLd.name;
        }
        if (jsonLd.author && jsonLd.author.name) {
          authorName = jsonLd.author.name;
        }
        if (jsonLd.description) {
          description = jsonLd.description;
        }
      } catch (e) {
        console.log('Failed to parse JSON-LD:', e);
      }
    }

    // Method 2: Look for Instagram's internal image URLs in script tags
    if (!thumbnailUrl) {
      const scriptMatches = html.match(/<script[^>]*>[\s\S]*?https:\/\/[^"]*instagram[^"]*\.(?:jpg|jpeg|png|webp)[\s\S]*?<\/script>/gi);
      if (scriptMatches) {
        for (const script of scriptMatches) {
          const imageMatch = script.match(/https:\/\/[^"]*instagram[^"]*\.(?:jpg|jpeg|png|webp)/i);
          if (imageMatch) {
            thumbnailUrl = imageMatch[0];
            console.log('Found thumbnail via script tag:', thumbnailUrl);
            break;
          }
        }
      }
    }

    // Method 3: Look for Open Graph meta tags
    if (!thumbnailUrl) {
      const ogImageMatch = html.match(/<meta property="og:image" content="([^"]+)"/);
      if (ogImageMatch) {
        thumbnailUrl = ogImageMatch[1];
        console.log('Found thumbnail via og:image:', thumbnailUrl);
      }
    }

    // Method 4: Look for Twitter card meta tags
    if (!thumbnailUrl) {
      const twitterImageMatch = html.match(/<meta name="twitter:image" content="([^"]+)"/);
      if (twitterImageMatch) {
        thumbnailUrl = twitterImageMatch[1];
        console.log('Found thumbnail via twitter:image:', thumbnailUrl);
      }
    }

    // Extract title and author from meta tags if not found
    if (title === 'Instagram Post') {
      const ogTitleMatch = html.match(/<meta property="og:title" content="([^"]+)"/);
      if (ogTitleMatch) {
        title = ogTitleMatch[1];
      }
    }

    if (authorName === 'Instagram User') {
      const ogDescriptionMatch = html.match(/<meta property="og:description" content="([^"]+)"/);
      if (ogDescriptionMatch) {
        description = ogDescriptionMatch[1];
        // Try to extract author from description
        const authorMatch = description.match(/by (@\w+)/);
        if (authorMatch) {
          authorName = authorMatch[1];
        }
      }
    }

    console.log('Instagram scraping result:', { thumbnailUrl, title, authorName, description });

    return {
      url,
      title,
      description: description || `Posted by ${authorName}`,
      image: thumbnailUrl,
      siteName: 'Instagram',
      author: authorName,
      type: 'instagram',
      embedHtml: null
    };

  } catch (error) {
    console.error('Enhanced Instagram scraping failed:', error);
    
    // Final fallback - return basic Instagram preview
    return {
      url,
      title: 'Instagram Post',
      description: 'Unable to load Instagram preview',
      image: null,
      siteName: 'Instagram',
      author: null,
      type: 'instagram',
      embedHtml: null
    };
  }
}

async function generateYouTubePreview(url: string): Promise<LinkPreviewData> {
  try {
    const videoId = extractYouTubeVideoId(url);
    if (!videoId) {
      throw new Error('Could not extract YouTube video ID');
    }

    const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`;
    
    const response = await fetch(oembedUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      }
    });

    if (response.ok) {
      const oembedData: OEmbedResponse = await response.json();
      
      return {
        url,
        title: oembedData.title || 'YouTube Video',
        description: `By ${oembedData.author_name || 'YouTube User'}`,
        image: oembedData.thumbnail_url || `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`,
        siteName: 'YouTube',
        author: oembedData.author_name || null,
        type: 'youtube',
        embedHtml: oembedData.html || null,
        width: oembedData.width || 560,
        height: oembedData.height || 315
      };
    }
  } catch (error) {
    console.log('YouTube oEmbed failed, falling back to page scraping:', error);
  }

  // Fallback to page scraping
  return await generateGenericPreview(url, 'youtube');
}

async function generateTwitchPreview(url: string): Promise<LinkPreviewData> {
  try {
    // Twitch doesn't have a public oEmbed, so we'll use page scraping
    return await generateGenericPreview(url, 'twitch');
  } catch (error) {
    console.log('Twitch preview failed:', error);
    return await generateGenericPreview(url, 'twitch');
  }
}


async function generateFacebookPreview(url: string): Promise<LinkPreviewData> {
  // Facebook doesn't have a public oEmbed, so we'll use page scraping
  return await generateGenericPreview(url, 'facebook');
}

async function generateGenericPreview(url: string, linkType: LinkPreviewData['type']): Promise<LinkPreviewData> {
  console.log(`Generating generic preview for ${linkType}:`, url);
  
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
        'Accept-Encoding': 'gzip, deflate, br',
        'DNT': '1',
        'Connection': 'keep-alive',
        'Upgrade-Insecure-Requests': '1'
      }
    });

    if (!response.ok) {
      throw new Error(`Page responded with status: ${response.status}`);
    }

    const html = await response.text();
    console.log(`Page HTML length: ${html.length} characters`);

    // Parse Open Graph meta tags
    const ogTitle = extractMetaContent(html, 'og:title');
    const ogDescription = extractMetaContent(html, 'og:description');
    const ogImage = extractMetaContent(html, 'og:image');
    const ogSiteName = extractMetaContent(html, 'og:site_name');
    const ogType = extractMetaContent(html, 'og:type');
    
    // Fallback to regular meta tags
    const title = ogTitle || extractMetaContent(html, 'title') || 'Link Preview';
    const description = ogDescription || extractMetaContent(html, 'description') || '';
    const image = ogImage || extractMetaContent(html, 'twitter:image');
    const siteName = ogSiteName || extractDomainName(url);

    // Extract author information
    let author: string | null = null;
    const authorMeta = extractMetaContent(html, 'article:author') || 
                      extractMetaContent(html, 'author') ||
                      extractMetaContent(html, 'twitter:creator');
    if (authorMeta) {
      author = authorMeta;
    }

    console.log('Extracted metadata:', { title, description, image, siteName, author });

    return {
      url,
      title,
      description,
      image,
      siteName,
      author,
      type: linkType,
      embedHtml: null
    };

  } catch (error) {
    console.error('Error generating generic preview:', error);
    
    // Return minimal preview data
    return {
      url,
      title: 'Link Preview',
      description: 'Unable to load preview',
      image: null,
      siteName: extractDomainName(url),
      author: null,
      type: linkType,
      embedHtml: null
    };
  }
}

function extractMetaContent(html: string, property: string): string | null {
  // Try property attribute first
  let regex = new RegExp(`<meta\\s+(?:property|name)="${property}"\\s+content="([^"]+)"`, 'i');
  let match = html.match(regex);
  
  if (match) {
    return match[1];
  }
  
  // Try content attribute first
  regex = new RegExp(`<meta\\s+content="([^"]+)"\\s+(?:property|name)="${property}"`, 'i');
  match = html.match(regex);
  
  if (match) {
    return match[1];
  }
  
  return null;
}

function extractDomainName(url: string): string {
  try {
    const hostname = new URL(url).hostname;
    return hostname.replace('www.', '');
  } catch {
    return 'Unknown Site';
  }
}

function extractYouTubeVideoId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
    /youtube\.com\/v\/([^&\n?#]+)/,
    /youtube\.com\/watch\?.*v=([^&\n?#]+)/
  ];
  
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) {
      return match[1];
    }
  }
  
  return null;
}
