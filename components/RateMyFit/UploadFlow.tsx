/**
 * Rate My Fit Upload Flow Component
 * Drag-and-drop file upload with validation and progress tracking
 */

import React, { useState, useCallback, useRef } from 'react';
import Image from 'next/image';
import { Upload, X, Link2, AlertCircle, CheckCircle, Loader } from 'lucide-react';
import type { UploadProgress } from '../../types/rate-my-fit';
import { validateImage, validatePromoLink } from '../../helpers/rateMyFitValidation';
import styles from './UploadFlow.module.css';

interface UploadFlowProps {
  onSuccess?: (entryId: string) => void;
  onCancel?: () => void;
}

export const UploadFlow: React.FC<UploadFlowProps> = ({
  onSuccess,
  onCancel,
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [promoLink, setPromoLink] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [progress, setProgress] = useState<UploadProgress>({
    loaded: 0,
    total: 0,
    percentage: 0,
    status: 'idle',
  });
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Handle file selection
  const handleFileSelect = useCallback(async (selectedFile: File) => {
    setError(null);

    // Validate file
    const validation = await validateImage(selectedFile);
    if (!validation.valid) {
      setError(validation.error || 'Invalid image file');
      return;
    }

    setFile(selectedFile);

    // Create preview
    const reader = new FileReader();
    reader.onload = (e) => {
      setPreview(e.target?.result as string);
    };
    reader.readAsDataURL(selectedFile);
  }, []);

  // Drag and drop handlers
  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile && droppedFile.type.startsWith('image/')) {
      handleFileSelect(droppedFile);
    } else {
      setError('Please drop an image file');
    }
  }, [handleFileSelect]);

  // File input change
  const handleFileInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      handleFileSelect(selectedFile);
    }
  }, [handleFileSelect]);

  // Clear file
  const handleClearFile = useCallback(() => {
    setFile(null);
    setPreview(null);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, []);

  // Validate promo link
  const validateLink = useCallback(() => {
    if (!promoLink) return true;

    const validation = validatePromoLink(promoLink);
    if (!validation.valid) {
      setError(validation.error || 'Invalid promo link');
      return false;
    }
    return true;
  }, [promoLink]);

  // Submit upload
  const handleSubmit = useCallback(async () => {
    if (!file) {
      setError('Please select an image');
      return;
    }

    if (!validateLink()) {
      return;
    }

    setProgress({
      loaded: 0,
      total: 100,
      percentage: 0,
      status: 'uploading',
    });
    setError(null);

    try {
      // Prepare form data
      const formData = new FormData();
      formData.append('image', file);
      if (promoLink) {
        formData.append('promo_link', promoLink);
      }

      // Get auth token
      const token = localStorage.getItem('supabase.auth.token');

      // Upload with progress simulation
      const xhr = new XMLHttpRequest();

      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable) {
          const percentage = (e.loaded / e.total) * 90; // Reserve 10% for processing
          setProgress({
            loaded: e.loaded,
            total: e.total,
            percentage,
            status: 'uploading',
          });
        }
      });

      xhr.addEventListener('load', () => {
        if (xhr.status === 201) {
          const response = JSON.parse(xhr.responseText);
          
          setProgress({
            loaded: 100,
            total: 100,
            percentage: 100,
            status: 'success',
          });

          setTimeout(() => {
            if (onSuccess) {
              onSuccess(response.entry.id);
            }
          }, 1000);
        } else {
          const response = JSON.parse(xhr.responseText);
          setError(response.error || 'Upload failed');
          setProgress({
            loaded: 0,
            total: 0,
            percentage: 0,
            status: 'error',
            error: response.error,
          });
        }
      });

      xhr.addEventListener('error', () => {
        setError('Upload failed. Please try again.');
        setProgress({
          loaded: 0,
          total: 0,
          percentage: 0,
          status: 'error',
          error: 'Network error',
        });
      });

      xhr.open('POST', '/api/rate-my-fit/entries');
      xhr.setRequestHeader('Authorization', `Bearer ${token}`);
      xhr.send(formData);
    } catch (err) {
      console.error('Upload error:', err);
      setError('Upload failed. Please try again.');
      setProgress({
        loaded: 0,
        total: 0,
        percentage: 0,
        status: 'error',
      });
    }
  }, [file, promoLink, validateLink, onSuccess]);

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h2 className={styles.title}>Upload Your Fit</h2>
        {onCancel && (
          <button
            className={styles.closeButton}
            onClick={onCancel}
            aria-label="Close"
          >
            <X size={24} />
          </button>
        )}
      </div>

      {!file ? (
        /* Upload Zone */
        <div
          className={`${styles.uploadZone} ${isDragging ? styles.dragging : ''}`}
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload size={48} className={styles.uploadIcon} />
          <p className={styles.uploadText}>
            Drag and drop your image here, or click to browse
          </p>
          <p className={styles.uploadHint}>
            Max 3 MB • JPG, PNG, or WebP • Min 400×400px
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/jpg,image/png,image/webp"
            onChange={handleFileInputChange}
            className={styles.fileInput}
          />
        </div>
      ) : (
        /* Preview & Form */
        <div className={styles.form}>
          {/* Image Preview */}
          <div className={styles.previewWrapper}>
            {preview && (
              <Image
                src={preview}
                alt="Preview"
                fill
                className={styles.preview}
                style={{ objectFit: 'cover' }}
              />
            )}
            <button
              className={styles.removeButton}
              onClick={handleClearFile}
              aria-label="Remove image"
            >
              <X size={20} />
            </button>
          </div>

          {/* Promo Link Input */}
          <div className={styles.inputGroup}>
            <label htmlFor="promoLink" className={styles.label}>
              <Link2 size={18} />
              Promo Link (optional)
            </label>
            <input
              id="promoLink"
              type="url"
              placeholder="https://your-shop.com or social profile"
              value={promoLink}
              onChange={(e) => setPromoLink(e.target.value)}
              className={styles.input}
              disabled={progress.status === 'uploading'}
            />
            <p className={styles.hint}>
              Add a link to your shop, social profile, or portfolio
            </p>
          </div>

          {/* Progress Bar */}
          {progress.status !== 'idle' && (
            <div className={styles.progressWrapper}>
              <div className={styles.progressBar}>
                <div
                  className={styles.progressFill}
                  style={{ width: `${progress.percentage}%` }}
                />
              </div>
              <div className={styles.progressStatus}>
                {progress.status === 'uploading' && (
                  <>
                    <Loader size={16} className={styles.spinner} />
                    <span>Uploading... {Math.round(progress.percentage)}%</span>
                  </>
                )}
                {progress.status === 'success' && (
                  <>
                    <CheckCircle size={16} className={styles.successIcon} />
                    <span>Upload successful!</span>
                  </>
                )}
                {progress.status === 'error' && (
                  <>
                    <AlertCircle size={16} className={styles.errorIcon} />
                    <span>Upload failed</span>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className={styles.errorMessage}>
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}

          {/* Submit Button */}
          <button
            className={styles.submitButton}
            onClick={handleSubmit}
            disabled={progress.status === 'uploading' || progress.status === 'success'}
          >
            {progress.status === 'uploading' ? 'Uploading...' : 'Submit Entry'}
          </button>
        </div>
      )}
    </div>
  );
};

export default UploadFlow;

