import { NextApiRequest, NextApiResponse } from 'next';

interface SocialMediaMetadata {
  thumbnail_url: string;
  title: string;
  author_name: string;
  author_url: string;
  html: string;
  width: number;
  height: number;
  provider_name: string;
  provider_url: string;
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
    console.log('API received URL:', url);
    
    // Detect platform and use appropriate oEmbed API
    let oembedUrl: string;
    let platform: string;
    
    if (url.includes('tiktok.com')) {
      platform = 'tiktok';
      oembedUrl = `https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`;
    } else if (url.includes('instagram.com')) {
      platform = 'instagram';
      
      try {
        // Use Instagram's public oEmbed endpoint (no access token required for basic info)
        const instagramOembedUrl = `https://graph.facebook.com/v18.0/instagram_oembed?url=${encodeURIComponent(url)}&access_token=${process.env.INSTAGRAM_ACCESS_TOKEN || 'public'}`;
        
        console.log('Trying Instagram oEmbed first...');
        
        try {
          const oembedResponse = await fetch(instagramOembedUrl, {
            headers: {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
            }
          });
          
          if (oembedResponse.ok) {
            const oembedData = await oembedResponse.json();
            console.log('Instagram oEmbed success:', oembedData);
            
            return res.status(200).json({
              success: true,
              data: {
                platform: 'instagram',
                thumbnail_url: oembedData.thumbnail_url || null,
                title: oembedData.title || 'Instagram Post',
                author_name: oembedData.author_name || 'Instagram User',
                author_url: url,
                video_id: null,
                embed_html: oembedData.html || null,
                width: oembedData.width || 400,
                height: oembedData.height || 400
              }
            });
          }
        } catch (oembedError) {
          console.log('Instagram oEmbed failed, trying page scraping...');
        }
        
        // Fallback: Scrape Instagram page for thumbnail
        console.log('Scraping Instagram page for thumbnail...');
        const pageResponse = await fetch(url, {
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
        
        if (!pageResponse.ok) {
          throw new Error(`Instagram page responded with status: ${pageResponse.status}`);
        }
        
        const pageHtml = await pageResponse.text();
        console.log('Instagram page HTML length:', pageHtml.length);
        
        // Extract thumbnail URL from Instagram page using multiple methods
        let thumbnailUrl: string | null = null;
        let title = 'Instagram Post';
        let authorName = 'Instagram User';
        
        // Method 1: Open Graph meta tags
        const ogImageMatch = pageHtml.match(/<meta property="og:image" content="([^"]+)"/);
        if (ogImageMatch) {
          thumbnailUrl = ogImageMatch[1];
          console.log('Found thumbnail via og:image:', thumbnailUrl);
        }
        
        // Method 2: Twitter card meta tags
        if (!thumbnailUrl) {
          const twitterImageMatch = pageHtml.match(/<meta name="twitter:image" content="([^"]+)"/);
          if (twitterImageMatch) {
            thumbnailUrl = twitterImageMatch[1];
            console.log('Found thumbnail via twitter:image:', thumbnailUrl);
          }
        }
        
        // Method 3: Look for Instagram's internal image URLs
        if (!thumbnailUrl) {
          const instagramImageMatch = pageHtml.match(/https:\/\/[^"]*instagram[^"]*\.(?:jpg|jpeg|png|webp)/i);
          if (instagramImageMatch) {
            thumbnailUrl = instagramImageMatch[0];
            console.log('Found thumbnail via Instagram URL pattern:', thumbnailUrl);
          }
        }
        
        // Method 4: Try to extract from JSON-LD structured data
        if (!thumbnailUrl) {
          const jsonLdMatch = pageHtml.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/i);
          if (jsonLdMatch) {
            try {
              const jsonData = JSON.parse(jsonLdMatch[1]);
              if (jsonData.image && jsonData.image.url) {
                thumbnailUrl = jsonData.image.url;
                console.log('Found thumbnail via JSON-LD:', thumbnailUrl);
              }
            } catch (e) {
              console.log('Failed to parse JSON-LD');
            }
          }
        }
        
        // Method 5: Try to extract from Instagram's internal data
        if (!thumbnailUrl) {
          const dataMatch = pageHtml.match(/"display_url":"([^"]+)"/);
          if (dataMatch) {
            thumbnailUrl = dataMatch[1].replace(/\\u0026/g, '&');
            console.log('Found thumbnail via display_url:', thumbnailUrl);
          }
        }
        
        // Method 6: Try using a public Instagram thumbnail service as last resort
        if (!thumbnailUrl) {
          try {
            console.log('Trying public Instagram thumbnail service...');
            const postId = url.split('/p/')[1]?.split('/')[0];
            if (postId) {
              const thumbnailServiceUrl = `https://www.instagram.com/p/${postId}/media/?size=l`;
              const thumbnailResponse = await fetch(thumbnailServiceUrl, {
                headers: {
                  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
                }
              });
              
              if (thumbnailResponse.ok) {
                // This service redirects to the actual image, so we use the final URL
                thumbnailUrl = thumbnailResponse.url;
                console.log('Found thumbnail via Instagram media service:', thumbnailUrl);
              }
            }
          } catch (serviceError) {
            console.log('Instagram thumbnail service failed:', serviceError);
          }
        }
        
        // Extract title
        const titleMatch = pageHtml.match(/<meta property="og:title" content="([^"]+)"/);
        if (titleMatch) {
          title = titleMatch[1];
        }
        
        // Extract author from description
        const descMatch = pageHtml.match(/<meta property="og:description" content="([^"]+)"/);
        if (descMatch) {
          const description = descMatch[1];
          const authorMatch = description.match(/@(\w+)/);
          if (authorMatch) {
            authorName = `@${authorMatch[1]}`;
          }
        }
        
        console.log('Final Instagram data:', { thumbnailUrl, title, authorName });
        
        return res.status(200).json({
          success: true,
          data: {
            platform: 'instagram',
            thumbnail_url: thumbnailUrl,
            title: title,
            author_name: authorName,
            author_url: url,
            video_id: null,
            embed_html: null,
            width: 400,
            height: 400
          }
        });
        
      } catch (error) {
        console.error('Error fetching Instagram data:', error);
        // Fallback to placeholder if all methods fail
        return res.status(200).json({
          success: true,
          data: {
            platform: 'instagram',
            thumbnail_url: null,
            title: 'Instagram Post',
            author_name: 'Instagram User',
            author_url: url,
            video_id: null,
            embed_html: null,
            width: 400,
            height: 400
          }
        });
      }
    } else {
      throw new Error('Unsupported platform. Only TikTok and Instagram are supported.');
    }
    
    console.log(`Fetching ${platform} metadata from:`, oembedUrl);
    
    const response = await fetch(oembedUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      }
    });

    console.log(`${platform} API response status:`, response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`${platform} API error response:`, errorText);
      throw new Error(`${platform} API responded with status: ${response.status} - ${errorText}`);
    }

    const data: SocialMediaMetadata = await response.json();
    console.log(`${platform} API response data:`, data);

    // Extract video ID from URL for additional metadata
    const videoIdMatch = url.match(/\/video\/(\d+)/);
    const videoId = videoIdMatch ? videoIdMatch[1] : null;

    // Return the metadata
    res.status(200).json({
      success: true,
      data: {
        platform: platform,
        thumbnail_url: data.thumbnail_url,
        title: data.title,
        author_name: data.author_name,
        author_url: data.author_url,
        video_id: videoId,
        embed_html: data.html,
        width: data.width,
        height: data.height
      }
    });

  } catch (error) {
    console.error('Error fetching TikTok metadata:', error);
    res.status(500).json({ 
      error: 'Failed to fetch TikTok metadata',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}
