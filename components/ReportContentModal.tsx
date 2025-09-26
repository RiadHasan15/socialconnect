import React, { useState } from 'react';
import { X, AlertTriangle, Camera, Send } from 'lucide-react';
import styles from './ReportContentModal.module.css';

interface ReportContentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (reportData: ReportData) => Promise<void>;
  targetType: 'post' | 'comment' | 'message' | 'conversation' | 'profile' | 'tipsnap_comment';
  targetId: string;
  targetTitle?: string;
}

interface ReportData {
  reason: string;
  notes?: string;
  screenshot?: File;
}

const REPORT_REASONS = [
  { value: 'spam', label: 'Spam', description: 'Repetitive or unwanted content' },
  { value: 'harassment', label: 'Harassment', description: 'Bullying, threats, or intimidation' },
  { value: 'hate_speech', label: 'Hate Speech', description: 'Content promoting hatred or discrimination' },
  { value: 'violence', label: 'Violence', description: 'Content depicting or promoting violence' },
  { value: 'nudity', label: 'Nudity', description: 'Inappropriate sexual content' },
  { value: 'fake_news', label: 'Misinformation', description: 'False or misleading information' },
  { value: 'copyright', label: 'Copyright', description: 'Unauthorized use of copyrighted material' },
  { value: 'impersonation', label: 'Impersonation', description: 'Pretending to be someone else' },
  { value: 'scam', label: 'Scam', description: 'Fraudulent or deceptive content' },
  { value: 'inappropriate_content', label: 'Inappropriate Content', description: 'Content that violates community guidelines' },
  { value: 'other', label: 'Other', description: 'Other violation not listed above' }
];

export default function ReportContentModal({
  isOpen,
  onClose,
  onSubmit,
  targetType,
  targetId,
  targetTitle
}: ReportContentModalProps) {
  const [selectedReason, setSelectedReason] = useState('');
  const [notes, setNotes] = useState('');
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedReason) {
      setError('Please select a reason for reporting');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      await onSubmit({
        reason: selectedReason,
        notes: notes.trim() || undefined,
        screenshot: screenshot || undefined
      });
      
      // Reset form
      setSelectedReason('');
      setNotes('');
      setScreenshot(null);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit report');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleScreenshotChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        setError('Screenshot must be less than 5MB');
        return;
      }
      
      // Validate file type
      if (!file.type.startsWith('image/')) {
        setError('Screenshot must be an image file');
        return;
      }
      
      setScreenshot(file);
      setError('');
    }
  };

  const getTargetTypeLabel = () => {
    switch (targetType) {
      case 'post': return 'post';
      case 'comment': return 'comment';
      case 'message': return 'message';
      case 'conversation': return 'conversation';
      case 'profile': return 'profile';
      case 'tipsnap_comment': return 'TipSnap comment';
      default: return 'content';
    }
  };

  if (!isOpen) return null;

  return (
    <div className={styles.overlay}>
      <div className={styles.modal}>
        <div className={styles.header}>
          <div className={styles.title}>
            <AlertTriangle className={styles.icon} />
            <h2>Report {getTargetTypeLabel()}</h2>
          </div>
          <button 
            className={styles.closeButton}
            onClick={onClose}
            disabled={isSubmitting}
          >
            <X size={20} />
          </button>
        </div>

        <div className={styles.content}>
          {targetTitle && (
            <div className={styles.targetInfo}>
              <p>Reporting: <strong>{targetTitle}</strong></p>
            </div>
          )}

          <form onSubmit={handleSubmit} className={styles.form}>
            <div className={styles.section}>
              <label className={styles.label}>
                Why are you reporting this {getTargetTypeLabel()}? *
              </label>
              <div className={styles.reasonGrid}>
                {REPORT_REASONS.map((reason) => (
                  <label key={reason.value} className={styles.reasonOption}>
                    <input
                      type="radio"
                      name="reason"
                      value={reason.value}
                      checked={selectedReason === reason.value}
                      onChange={(e) => setSelectedReason(e.target.value)}
                      className={styles.radioInput}
                    />
                    <div className={styles.reasonContent}>
                      <div className={styles.reasonLabel}>{reason.label}</div>
                      <div className={styles.reasonDescription}>{reason.description}</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <div className={styles.section}>
              <label className={styles.label}>
                Additional details (optional)
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Provide any additional context that might help our moderation team..."
                className={styles.textarea}
                rows={4}
                maxLength={1000}
              />
              <div className={styles.characterCount}>
                {notes.length}/1000 characters
              </div>
            </div>

            <div className={styles.section}>
              <label className={styles.label}>
                Screenshot (optional)
              </label>
              <div className={styles.fileUpload}>
                <input
                  type="file"
                  id="screenshot"
                  accept="image/*"
                  onChange={handleScreenshotChange}
                  className={styles.fileInput}
                />
                <label htmlFor="screenshot" className={styles.fileLabel}>
                  <Camera className={styles.uploadIcon} />
                  <span>
                    {screenshot ? screenshot.name : 'Choose screenshot'}
                  </span>
                </label>
              </div>
              <p className={styles.fileHint}>
                Upload a screenshot to help our moderation team understand the issue better.
                Maximum file size: 5MB
              </p>
            </div>

            {error && (
              <div className={styles.error}>
                {error}
              </div>
            )}

            <div className={styles.actions}>
              <button
                type="button"
                onClick={onClose}
                className={styles.cancelButton}
                disabled={isSubmitting}
              >
                Cancel
              </button>
              <button
                type="submit"
                className={styles.submitButton}
                disabled={isSubmitting || !selectedReason}
              >
                {isSubmitting ? (
                  <>
                    <div className={styles.spinner} />
                    Submitting...
                  </>
                ) : (
                  <>
                    <Send size={16} />
                    Submit Report
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        <div className={styles.footer}>
          <p className={styles.disclaimer}>
            Reports are reviewed by our moderation team. False reports may result in account restrictions.
          </p>
        </div>
      </div>
    </div>
  );
}
