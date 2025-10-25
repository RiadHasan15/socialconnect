/**
 * Validation helpers for Rate My Fit feature
 * Client-safe utilities only
 */

import type {
  ImageValidationResult,
  PromoLinkValidationResult,
  FitSettingsConfig,
} from '../types/rate-my-fit';

// ============================================================================
// Constants
// ============================================================================

const DEFAULT_SETTINGS: FitSettingsConfig = {
  moderation_enabled: true,
  max_file_size_mb: 3,
  allowed_mime_types: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'],
  min_image_dimensions: {
    width: 400,
    height: 400,
  },
  rate_limit_likes_per_minute: 10,
  rate_limit_likes_per_day_user: 50,
  rate_limit_likes_per_day_ip: 200,
  rate_limit_likes_per_day_device: 150,
  abuse_detection_enabled: true,
  captcha_threshold: 5,
};

const BLOCKED_DOMAINS = [
  'bit.ly',
  'tinyurl.com',
  // Add more as needed
];

const MAX_PROMO_LINK_LENGTH = 300;

// ============================================================================
// Image Validation
// ============================================================================

/**
 * Validates an image file before upload (client-side)
 */
export async function validateImage(
  file: File | Blob,
  settings: Partial<FitSettingsConfig> = {}
): Promise<ImageValidationResult> {
  const config = { ...DEFAULT_SETTINGS, ...settings };

  // Check file size
  const maxSizeBytes = config.max_file_size_mb * 1024 * 1024;
  if (file.size > maxSizeBytes) {
    return {
      valid: false,
      error: `File size exceeds ${config.max_file_size_mb}MB limit`,
    };
  }

  // Check MIME type
  const mimeType = file.type;
  if (!config.allowed_mime_types.includes(mimeType)) {
    return {
      valid: false,
      error: `Unsupported file type. Allowed: ${config.allowed_mime_types.join(', ')}`,
    };
  }

  // Check image dimensions
  try {
    const dimensions = await getImageDimensions(file);
    
    if (
      dimensions.width < config.min_image_dimensions.width ||
      dimensions.height < config.min_image_dimensions.height
    ) {
      return {
        valid: false,
        error: `Image must be at least ${config.min_image_dimensions.width}×${config.min_image_dimensions.height}px`,
      };
    }

    return {
      valid: true,
      width: dimensions.width,
      height: dimensions.height,
      size: file.size,
      mime_type: mimeType,
    };
  } catch (error) {
    return {
      valid: false,
      error: 'Failed to read image file',
    };
  }
}

/**
 * Gets image dimensions from a file (client-side)
 */
export function getImageDimensions(
  file: File | Blob
): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve({
        width: img.naturalWidth,
        height: img.naturalHeight,
      });
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load image'));
    };

    img.src = url;
  });
}

// ============================================================================
// Promo Link Validation
// ============================================================================

/**
 * Validates and sanitizes a promotional link
 */
export function validatePromoLink(
  url: string | null | undefined
): PromoLinkValidationResult {
  if (!url || url.trim() === '') {
    return { valid: true }; // Optional field
  }

  const trimmedUrl = url.trim();

  // Check length
  if (trimmedUrl.length > MAX_PROMO_LINK_LENGTH) {
    return {
      valid: false,
      error: `Link must be less than ${MAX_PROMO_LINK_LENGTH} characters`,
    };
  }

  // Parse URL
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(trimmedUrl);
  } catch {
    return {
      valid: false,
      error: 'Invalid URL format',
    };
  }

  // Check protocol
  if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
    return {
      valid: false,
      error: 'URL must use http:// or https://',
    };
  }

  // Check blocked domains
  const hostname = parsedUrl.hostname.toLowerCase();
  for (const blocked of BLOCKED_DOMAINS) {
    if (hostname === blocked || hostname.endsWith(`.${blocked}`)) {
      return {
        valid: false,
        error: 'This domain is not allowed',
      };
    }
  }

  // Sanitize: Add UTM parameters
  parsedUrl.searchParams.set('utm_source', 'ratemyfit');
  parsedUrl.searchParams.set('utm_medium', 'promo');

  return {
    valid: true,
    sanitized_url: parsedUrl.toString(),
  };
}

// ============================================================================
// Month Key Validation
// ============================================================================

/**
 * Validates a month key format (YYYY-MM)
 */
export function validateMonthKey(monthKey: string): boolean {
  const regex = /^\d{4}-(0[1-9]|1[0-2])$/;
  if (!regex.test(monthKey)) {
    return false;
  }

  const [year, month] = monthKey.split('-').map(Number);
  const date = new Date(year, month - 1, 1);
  
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    year >= 2024 &&
    year <= 2100
  );
}

/**
 * Gets the current month key
 */
export function getCurrentMonthKey(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

/**
 * Gets month options for a dropdown (current + past N months)
 */
export function getMonthOptions(pastMonths: number = 12): {
  value: string;
  label: string;
  isCurrent: boolean;
}[] {
  const options: { value: string; label: string; isCurrent: boolean }[] = [];
  const now = new Date();
  
  for (let i = 0; i <= pastMonths; i++) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const year = date.getFullYear();
    const month = date.getMonth();
    const monthKey = `${year}-${String(month + 1).padStart(2, '0')}`;
    
    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    
    options.push({
      value: monthKey,
      label: `${monthNames[month]} ${year}`,
      isCurrent: i === 0,
    });
  }
  
  return options;
}

/**
 * Checks if a month is finalized (current month cannot be finalized until it ends)
 */
export function canFinalizeMonth(monthKey: string): boolean {
  const currentMonthKey = getCurrentMonthKey();
  return monthKey < currentMonthKey;
}

// ============================================================================
// File Name Sanitization
// ============================================================================

/**
 * Sanitizes a filename for safe storage
 */
export function sanitizeFileName(fileName: string): string {
  // Remove path separators and dangerous characters
  const sanitized = fileName
    .replace(/[/\\]/g, '')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/\.+/g, '.')
    .replace(/_+/g, '_')
    .substring(0, 255);

  // Ensure it has an extension
  if (!sanitized.includes('.')) {
    return `${sanitized}.jpg`;
  }

  return sanitized;
}

/**
 * Generates a unique storage path for an entry image
 */
export function generateStoragePath(
  userId: string,
  entryId: string,
  fileName: string,
  variant: 'original' | 'large' | 'thumb'
): string {
  const ext = fileName.split('.').pop() || 'jpg';
  const sanitizedName = sanitizeFileName(fileName.replace(/\.[^.]+$/, ''));
  return `rate-my-fit/${userId}/${entryId}/${variant}_${sanitizedName}.${ext}`;
}

// ============================================================================
// Exports
// ============================================================================

export { DEFAULT_SETTINGS };

