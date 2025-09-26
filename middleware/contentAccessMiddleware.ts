/**
 * Content Access Middleware
 * Middleware to verify content access permissions before serving protected content
 * Integrates with ContentAccessControlService for comprehensive access verification
 */

import { NextRequest, NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { ContentAccessControlService, ContentAccessRequest } from '../helpers/contentAccessControl';

export interface ContentAccessMiddlewareOptions {
  contentType: 'post' | 'media' | 'message' | 'highlight' | 'tipsnap';
  requireAuth?: boolean;
  allowPreview?: boolean; // Allow blurred/partial preview for premium content
  logAccess?: boolean; // Log access attempts for analytics
  redirectOnDenied?: string; // Redirect URL when access is denied
}

/**
 * Middleware to protect content access
 */
export function withContentAccess(
  handler: (req: NextRequest, accessResult: any) => Promise<NextResponse>,
  options: ContentAccessMiddlewareOptions
) {
  return async (req: NextRequest): Promise<NextResponse> => {
    const {
      contentType,
      requireAuth = true,
      allowPreview = false,
      logAccess = true,
      redirectOnDenied
    } = options;

    try {
      // Extract content ID from URL path or query params
      const url = new URL(req.url);
      const contentId = url.pathname.split('/').pop() || url.searchParams.get('id');
      
      if (!contentId) {
        return NextResponse.json(
          { error: 'Content ID is required' },
          { status: 400 }
        );
      }

      const supabase = createRouteHandlerClient({ cookies });
      let userId: string | null = null;

      // Get authenticated user if required
      if (requireAuth) {
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        
        if (authError || !user) {
          return NextResponse.json(
            { error: 'Authentication required to access this content' },
            { status: 401 }
          );
        }
        
        userId = user.id;
      } else {
        // Try to get user for non-auth-required content (for personalization)
        try {
          const { data: { user } } = await supabase.auth.getUser();
          userId = user?.id || null;
        } catch {
          // Ignore auth errors for non-required auth
        }
      }

      // Verify content access
      const accessRequest: ContentAccessRequest = {
        userId: userId || '',
        contentId,
        contentType
      };

      const accessResult = await ContentAccessControlService.verifyContentAccess(accessRequest);

      // Log access attempt if enabled
      if (logAccess && userId) {
        await ContentAccessControlService.logContentAccess(
          userId,
          contentId,
          contentType,
          accessResult,
          req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || undefined,
          req.headers.get('user-agent') || undefined
        );
      }

      // Handle access denied
      if (!accessResult.hasAccess) {
        // Check if preview is allowed
        if (allowPreview && accessResult.requiresPayment) {
          return await handler(req, {
            ...accessResult,
            preview: true,
            contentId,
            userId
          });
        }

        // Redirect if specified
        if (redirectOnDenied) {
          return NextResponse.redirect(new URL(redirectOnDenied, req.url));
        }

        // Return access denied response
        return NextResponse.json(
          {
            error: 'Access denied',
            reason: accessResult.reason,
            requiresPayment: accessResult.requiresPayment,
            paymentAmount: accessResult.paymentAmount,
            subscriptionRequired: accessResult.subscriptionRequired,
            accessType: accessResult.accessType
          },
          { status: 403 }
        );
      }

      // Access granted - call handler with access result
      return await handler(req, {
        ...accessResult,
        contentId,
        userId,
        preview: false
      });

    } catch (error) {
      console.error('[ContentAccessMiddleware] Error:', error);
      return NextResponse.json(
        { error: 'Content access verification failed' },
        { status: 500 }
      );
    }
  };
}

/**
 * Express-style content access verification function
 */
export async function verifyContentAccess(
  req: NextRequest,
  contentId: string,
  contentType: 'post' | 'media' | 'message' | 'highlight' | 'tipsnap'
): Promise<{
  success: boolean;
  accessResult?: any;
  userId?: string;
  error?: string;
}> {
  try {
    const supabase = createRouteHandlerClient({ cookies });

    // Get authenticated user
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      return {
        success: false,
        error: 'Authentication required'
      };
    }

    // Verify content access
    const accessRequest: ContentAccessRequest = {
      userId: user.id,
      contentId,
      contentType
    };

    const accessResult = await ContentAccessControlService.verifyContentAccess(accessRequest);

    return {
      success: accessResult.hasAccess,
      accessResult,
      userId: user.id,
      error: accessResult.hasAccess ? undefined : accessResult.reason
    };

  } catch (error) {
    console.error('[verifyContentAccess] Error:', error);
    return {
      success: false,
      error: 'Content access verification system error'
    };
  }
}

/**
 * Middleware for bulk content filtering in feeds
 */
export async function filterContentByAccess(
  req: NextRequest,
  contentItems: Array<{
    id: string;
    type: 'post' | 'media' | 'highlight' | 'tipsnap';
    creatorId: string;
    isPreview?: boolean;
  }>
): Promise<{
  accessibleContent: any[];
  previewContent: any[];
  deniedContent: any[];
}> {
  try {
    const supabase = createRouteHandlerClient({ cookies });

    // Get authenticated user (optional for feeds)
    let userId: string | null = null;
    try {
      const { data: { user } } = await supabase.auth.getUser();
      userId = user?.id || null;
    } catch {
      // Continue without auth for public feeds
    }

    if (!userId) {
      // Return only free content for unauthenticated users
      return {
        accessibleContent: contentItems.filter(item => !item.isPreview),
        previewContent: [],
        deniedContent: contentItems.filter(item => item.isPreview)
      };
    }

    // Bulk verify content access
    const accessResults = await ContentAccessControlService.verifyBulkContentAccess(
      userId,
      contentItems
    );

    const accessibleContent: any[] = [];
    const previewContent: any[] = [];
    const deniedContent: any[] = [];

    contentItems.forEach(item => {
      const accessResult = accessResults[item.id];
      
      if (accessResult?.hasAccess) {
        accessibleContent.push({
          ...item,
          accessResult
        });
      } else if (accessResult?.requiresPayment) {
        previewContent.push({
          ...item,
          accessResult,
          isPreview: true
        });
      } else {
        deniedContent.push({
          ...item,
          accessResult
        });
      }
    });

    return {
      accessibleContent,
      previewContent,
      deniedContent
    };

  } catch (error) {
    console.error('[filterContentByAccess] Error:', error);
    
    // On error, return all content as accessible (fail open for feeds)
    return {
      accessibleContent: contentItems,
      previewContent: [],
      deniedContent: []
    };
  }
}

/**
 * Helper function to generate preview content
 */
export function generateContentPreview(
  content: any,
  previewType: 'blur' | 'truncate' | 'watermark' = 'blur'
): any {
  switch (previewType) {
    case 'blur':
      return {
        ...content,
        media_urls: content.media_urls?.map((url: string) => `${url}?blur=true`),
        content_text: content.content_text ? 
          content.content_text.substring(0, 100) + '...' : undefined,
        isBlurred: true
      };
      
    case 'truncate':
      return {
        ...content,
        content_text: content.content_text ? 
          content.content_text.substring(0, 50) + '... [Premium content]' : undefined,
        media_urls: [], // Hide media completely
        isTruncated: true
      };
      
    case 'watermark':
      return {
        ...content,
        media_urls: content.media_urls?.map((url: string) => `${url}?watermark=premium`),
        hasWatermark: true
      };
      
    default:
      return content;
  }
}

/**
 * Middleware to handle premium content unlocking
 */
export async function handleContentUnlock(
  req: NextRequest,
  contentId: string,
  contentType: string,
  paymentAmount: number
): Promise<NextResponse> {
  try {
    const supabase = createRouteHandlerClient({ cookies });

    // Get authenticated user
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Authentication required for content unlock' },
        { status: 401 }
      );
    }

    // Process payment and unlock content
    // This would integrate with the financial security service
    const unlockResult = await ContentAccessControlService.createContentPurchase(
      user.id,
      contentId,
      contentType,
      paymentAmount,
      'transaction_id_placeholder' // This would come from payment processing
    );

    if (!unlockResult.success) {
      return NextResponse.json(
        { error: unlockResult.error || 'Failed to unlock content' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Content unlocked successfully',
      purchaseId: unlockResult.purchaseId
    });

  } catch (error) {
    console.error('[handleContentUnlock] Error:', error);
    return NextResponse.json(
      { error: 'Content unlock system error' },
      { status: 500 }
    );
  }
}
