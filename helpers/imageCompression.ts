/**
 * Image compression utility for optimizing uploads
 */

export interface CompressionOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
  format?: 'jpeg' | 'webp' | 'png';
  maxSizeMB?: number;
}

export const compressImage = async (
  file: File,
  options: CompressionOptions = {}
): Promise<File> => {
  const {
    maxWidth = 1920,
    maxHeight = 1080,
    quality = 0.9,
    format = 'webp',
    maxSizeMB = 3
  } = options;

  // If file is already small enough, return original
  const fileSizeMB = file.size / (1024 * 1024);
  if (fileSizeMB <= maxSizeMB && (file.type.includes(format) || file.type.includes('png'))) {
    return file;
  }

  return new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();

    img.onload = () => {
      try {
        // Calculate new dimensions while maintaining aspect ratio
        let { width, height } = img;
        
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        canvas.width = width;
        canvas.height = height;

        // Use high-quality resampling
        if (ctx) {
          (ctx as any).imageSmoothingEnabled = true;
          (ctx as any).imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, width, height);
        }
        
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('Failed to compress image'));
              return;
            }

            // Create new file with compressed data
            const compressedFile = new File(
              [blob],
              `compressed_${file.name.replace(/\.[^/.]+$/, `.${format === 'jpeg' ? 'jpg' : format}`)}`,
              {
                type: `image/${format}`,
                lastModified: Date.now()
              }
            );

            // If still too large, reduce quality further
            if (compressedFile.size / (1024 * 1024) > maxSizeMB && quality > 0.5) {
              // Reduce quality gently to preserve visual fidelity
              compressImage(file, { ...options, quality: Math.max(0.5, quality * 0.85) })
                .then(resolve)
                .catch(reject);
            } else {
              resolve(compressedFile);
            }
          },
          `image/${format}`,
          quality
        );
      } catch (error) {
        reject(error);
      }
    };

    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = URL.createObjectURL(file);
  });
};

export const compressImages = async (
  files: File[],
  options: CompressionOptions = {}
): Promise<File[]> => {
  const compressionPromises = files.map(file => {
    if (file.type.startsWith('image/')) {
      return compressImage(file, options);
    }
    return Promise.resolve(file); // Return videos unchanged
  });

  return Promise.all(compressionPromises);
};

/**
 * Get optimal compression settings based on file size
 */
export const getOptimalCompressionSettings = (fileSizeMB: number): CompressionOptions => {
  if (fileSizeMB > 20) {
    return {
      maxWidth: 1600,
      maxHeight: 900,
      quality: 0.8,
      format: 'webp',
      maxSizeMB: 2.5
    };
  } else if (fileSizeMB > 10) {
    return {
      maxWidth: 1920,
      maxHeight: 1080,
      quality: 0.85,
      format: 'webp',
      maxSizeMB: 3
    };
  } else if (fileSizeMB > 5) {
    return {
      maxWidth: 2048,
      maxHeight: 1152,
      quality: 0.9,
      format: 'webp',
      maxSizeMB: 3.5
    };
  } else {
    return {
      maxWidth: 2048,
      maxHeight: 1152,
      quality: 0.92,
      format: 'webp',
      maxSizeMB: 4
    };
  }
};
