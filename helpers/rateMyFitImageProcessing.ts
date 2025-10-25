/**
 * Image processing for Rate My Fit
 * Handles upload, optimization, and generation of multiple sizes
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import { sanitizeFileName, generateStoragePath } from './rateMyFitValidation';

// ============================================================================
// Types
// ============================================================================

export interface ProcessedImages {
  original: {
    url: string;
    path: string;
    width: number;
    height: number;
    size: number;
  };
  large: {
    url: string;
    path: string;
    width: number;
    height: number;
  };
  thumb: {
    url: string;
    path: string;
    width: number;
    height: number;
  };
}

export interface ImageProcessingOptions {
  maxLargeSize: number; // Max dimension for large version
  maxThumbSize: number; // Max dimension for thumbnail
  quality: number; // JPEG/WebP quality (1-100)
  stripMetadata: boolean; // Remove EXIF data
  format: 'webp' | 'jpeg'; // Output format
}

// ============================================================================
// Constants
// ============================================================================

const DEFAULT_OPTIONS: ImageProcessingOptions = {
  maxLargeSize: 1600,
  maxThumbSize: 320,
  quality: 85,
  stripMetadata: true,
  format: 'webp',
};

const STORAGE_BUCKET = 'rate-my-fit-images';

// ============================================================================
// Image Processing (Server-Side)
// ============================================================================

/**
 * Processes and uploads an image in multiple sizes
 * This function should only be called server-side (Node.js)
 */
export async function processAndUploadImage(
  supabase: SupabaseClient,
  buffer: Buffer,
  userId: string,
  entryId: string,
  originalFileName: string,
  options: Partial<ImageProcessingOptions> = {}
): Promise<ProcessedImages> {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  
  // Dynamic import for server-side only
  const sharpModule = await import('sharp');
  const sharp = sharpModule.default || sharpModule;

  // Get original metadata
  const metadata = await sharp(buffer).metadata();
  const originalWidth = metadata.width || 0;
  const originalHeight = metadata.height || 0;

  // Sanitize filename
  const sanitized = sanitizeFileName(originalFileName);
  
  // Process original (strip EXIF, normalize orientation)
  let originalImage = sharp(buffer);
  
  if (opts.stripMetadata) {
    originalImage = originalImage.rotate(); // Auto-rotate based on EXIF
  }

  const originalBuffer = await originalImage
    .toFormat(opts.format, { quality: opts.quality })
    .toBuffer();

  // Generate large version
  const largeBuffer = await sharp(buffer)
    .rotate()
    .resize(opts.maxLargeSize, opts.maxLargeSize, {
      fit: 'inside',
      withoutEnlargement: true,
    })
    .toFormat(opts.format, { quality: opts.quality })
    .toBuffer();

  const largeMetadata = await sharp(largeBuffer).metadata();

  // Generate thumbnail
  const thumbBuffer = await sharp(buffer)
    .rotate()
    .resize(opts.maxThumbSize, opts.maxThumbSize, {
      fit: 'cover',
      position: 'center',
    })
    .toFormat(opts.format, { quality: opts.quality })
    .toBuffer();

  const thumbMetadata = await sharp(thumbBuffer).metadata();

  // Upload all versions to Supabase Storage
  const originalPath = generateStoragePath(userId, entryId, sanitized, 'original');
  const largePath = generateStoragePath(userId, entryId, sanitized, 'large');
  const thumbPath = generateStoragePath(userId, entryId, sanitized, 'thumb');

  // Ensure bucket exists
  await ensureBucketExists(supabase);

  // Upload original
  const { error: originalError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(originalPath, originalBuffer, {
      contentType: `image/${opts.format}`,
      cacheControl: '31536000', // 1 year
      upsert: false,
    });

  if (originalError) {
    throw new Error(`Failed to upload original image: ${originalError.message}`);
  }

  // Upload large
  const { error: largeError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(largePath, largeBuffer, {
      contentType: `image/${opts.format}`,
      cacheControl: '31536000',
      upsert: false,
    });

  if (largeError) {
    throw new Error(`Failed to upload large image: ${largeError.message}`);
  }

  // Upload thumb
  const { error: thumbError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(thumbPath, thumbBuffer, {
      contentType: `image/${opts.format}`,
      cacheControl: '31536000',
      upsert: false,
    });

  if (thumbError) {
    throw new Error(`Failed to upload thumb image: ${thumbError.message}`);
  }

  // Get public URLs
  const { data: originalUrl } = supabase.storage
    .from(STORAGE_BUCKET)
    .getPublicUrl(originalPath);

  const { data: largeUrl } = supabase.storage
    .from(STORAGE_BUCKET)
    .getPublicUrl(largePath);

  const { data: thumbUrl } = supabase.storage
    .from(STORAGE_BUCKET)
    .getPublicUrl(thumbPath);

  return {
    original: {
      url: originalUrl.publicUrl,
      path: originalPath,
      width: originalWidth,
      height: originalHeight,
      size: originalBuffer.length,
    },
    large: {
      url: largeUrl.publicUrl,
      path: largePath,
      width: largeMetadata.width || 0,
      height: largeMetadata.height || 0,
    },
    thumb: {
      url: thumbUrl.publicUrl,
      path: thumbPath,
      width: thumbMetadata.width || 0,
      height: thumbMetadata.height || 0,
    },
  };
}

/**
 * Ensures the storage bucket exists
 */
async function ensureBucketExists(supabase: SupabaseClient): Promise<void> {
  const { data: buckets } = await supabase.storage.listBuckets();
  
  const exists = buckets?.some(b => b.name === STORAGE_BUCKET);
  
  if (!exists) {
    await supabase.storage.createBucket(STORAGE_BUCKET, {
      public: true,
      fileSizeLimit: 3 * 1024 * 1024, // 3 MB
      allowedMimeTypes: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'],
    });
  }
}

/**
 * Deletes all images associated with an entry
 */
export async function deleteEntryImages(
  supabase: SupabaseClient,
  userId: string,
  entryId: string
): Promise<void> {
  const prefixPath = `rate-my-fit/${userId}/${entryId}/`;
  
  // List all files with this prefix
  const { data: files } = await supabase.storage
    .from(STORAGE_BUCKET)
    .list(prefixPath);

  if (files && files.length > 0) {
    const filePaths = files.map(f => `${prefixPath}${f.name}`);
    
    await supabase.storage
      .from(STORAGE_BUCKET)
      .remove(filePaths);
  }
}

// ============================================================================
// Client-Side Upload with Progress
// ============================================================================

/**
 * Uploads a file with progress tracking (client-side)
 */
export async function uploadWithProgress(
  file: File,
  onProgress: (progress: number) => void
): Promise<FormData> {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append('image', file);

    const xhr = new XMLHttpRequest();

    xhr.upload.addEventListener('progress', (e) => {
      if (e.lengthComputable) {
        const progress = (e.loaded / e.total) * 100;
        onProgress(progress);
      }
    });

    xhr.addEventListener('load', () => {
      if (xhr.status === 200) {
        resolve(formData);
      } else {
        reject(new Error(`Upload failed with status ${xhr.status}`));
      }
    });

    xhr.addEventListener('error', () => {
      reject(new Error('Upload failed'));
    });

    xhr.addEventListener('abort', () => {
      reject(new Error('Upload aborted'));
    });

    // Note: For actual implementation, you would send this to your API
    // This is just a placeholder for the progress tracking mechanism
    resolve(formData);
  });
}

// ============================================================================
// Image Moderation Helpers
// ============================================================================

/**
 * Placeholder for content moderation
 * In production, integrate with services like AWS Rekognition, Google Vision API, etc.
 */
export async function moderateImage(
  imageUrl: string
): Promise<{
  safe: boolean;
  reasons: string[];
  confidence: number;
}> {
  // TODO: Implement actual moderation
  // For now, return safe
  return {
    safe: true,
    reasons: [],
    confidence: 1.0,
  };
}

/**
 * Checks if an image contains NSFW content (placeholder)
 */
export async function checkNsfwContent(buffer: Buffer): Promise<boolean> {
  // TODO: Integrate with NSFW detection service
  // Options: 
  // - nsfwjs (TensorFlow.js based)
  // - AWS Rekognition
  // - Google Cloud Vision API
  // - Azure Content Moderator
  
  return false; // Assume safe for now
}

// ============================================================================
// Exports
// ============================================================================

export { STORAGE_BUCKET, DEFAULT_OPTIONS };

