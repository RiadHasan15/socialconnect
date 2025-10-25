/**
 * Server-side validation helpers for Rate My Fit feature
 * DO NOT import in client components
 */

import type {
  ImageValidationResult,
} from '../types/rate-my-fit';

import { DEFAULT_SETTINGS } from './rateMyFitValidation';

/**
 * Server-side image validation using sharp (Node.js only)
 */
export async function validateImageServer(
  buffer: Buffer
): Promise<ImageValidationResult> {
  try {
    // Dynamic import for server-side only
    const sharp = require('sharp');
    
    const metadata = await sharp(buffer).metadata();
    
    if (!metadata.width || !metadata.height) {
      return {
        valid: false,
        error: 'Could not determine image dimensions',
      };
    }

    const config = DEFAULT_SETTINGS;
    
    if (
      metadata.width < config.min_image_dimensions.width ||
      metadata.height < config.min_image_dimensions.height
    ) {
      return {
        valid: false,
        error: `Image must be at least ${config.min_image_dimensions.width}×${config.min_image_dimensions.height}px`,
      };
    }

    return {
      valid: true,
      width: metadata.width,
      height: metadata.height,
      size: buffer.length,
      mime_type: `image/${metadata.format}`,
    };
  } catch (error) {
    return {
      valid: false,
      error: 'Invalid or corrupted image file',
    };
  }
}
