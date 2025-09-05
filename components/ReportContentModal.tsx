"use client";

import { useState } from "react";
import { Flag, AlertTriangle, Upload, Check, X, User, FileText, Camera } from "lucide-react";
import { useAuth } from "../helpers/useAuth";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "./Dialog";
import { Avatar, AvatarFallback, AvatarImage } from "./Avatar";
import { Badge } from "./Badge";
import { Button } from "./Button";
import { Input } from "./Input";
import { RadioGroup, RadioGroupItem } from "./RadioGroup";
import { supabase } from "../supabase/client";
import { toast } from "sonner";
import styles from "./TipModal.module.css";

interface Creator {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string;
}

interface Post {
  id: string;
  caption: string;
}

interface ReportContentModalProps {
  isOpen: boolean;
  onClose: () => void;
  creator: Creator;
  post: Post;
  className?: string;
}

const REPORT_REASONS = [
  { value: 'inappropriate', label: 'Inappropriate Content', description: 'Content that violates community guidelines' },
  { value: 'spam', label: 'Spam', description: 'Repetitive or unwanted content' },
  { value: 'harassment', label: 'Harassment', description: 'Bullying or threatening behavior' },
  { value: 'violence', label: 'Violence', description: 'Content promoting or depicting violence' },
  { value: 'nudity', label: 'Nudity', description: 'Sexual or explicit content' },
  { value: 'copyright', label: 'Copyright Violation', description: 'Unauthorized use of copyrighted material' },
  { value: 'fake', label: 'Fake/Misleading', description: 'False or misleading information' },
  { value: 'other', label: 'Other', description: 'Other violation not listed above' }
];

export const ReportContentModal = ({ isOpen, onClose, creator, post, className }: ReportContentModalProps) => {
  const [selectedReason, setSelectedReason] = useState<string>("");
  const [description, setDescription] = useState("");
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [screenshotUrl, setScreenshotUrl] = useState<string>("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const { user } = useAuth();

  const handleScreenshotUpload = async (file: File) => {
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('File size must be less than 5MB');
      return;
    }

    setIsUploading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `content-report-${Date.now()}.${fileExt}`;
      const filePath = `content-reports/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('public')
        .upload(filePath, file);

      if (uploadError) {
        throw uploadError;
      }

      const { data: { publicUrl } } = supabase.storage
        .from('public')
        .getPublicUrl(filePath);

      setScreenshot(file);
      setScreenshotUrl(publicUrl);
      toast.success('Screenshot uploaded successfully');
    } catch (error) {
      console.error('Error uploading screenshot:', error);
      toast.error('Failed to upload screenshot');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmitReport = async () => {
    if (!selectedReason) {
      toast.error('Please select a reason for reporting');
      return;
    }

    if (!description.trim()) {
      toast.error('Please provide a description of the issue');
      return;
    }

    if (!user) {
      toast.error('You must be logged in to report content');
      return;
    }

    setIsProcessing(true);
    try {
      // Create content report
      const { data: contentReport, error: reportError } = await supabase
        .from('content_reports')
        .insert({
          reporter_id: user.id,
          post_id: post.id,
          reason: selectedReason,
          description: description.trim(),
          screenshot_url: screenshotUrl || null,
          status: 'pending'
        })
        .select()
        .single();

      if (reportError) {
        throw reportError;
      }

      // Create admin message
      const { error: messageError } = await supabase
        .from('admin_messages')
        .insert({
          type: 'content_report',
          title: `Content Report - ${post.caption?.substring(0, 50) || 'Untitled Post'}`,
          message: `User ${user.email} has reported content from ${creator.display_name}.\n\nPost: ${post.caption}\nReason: ${REPORT_REASONS.find(r => r.value === selectedReason)?.label}\nDescription: ${description}\nScreenshot: ${screenshotUrl || 'None provided'}`,
          user_id: user.id,
          post_id: post.id,
          priority: 'medium'
        });

      if (messageError) {
        console.error('Error creating admin message:', messageError);
        // Don't throw here as the report was created successfully
      }

      setIsProcessing(false);
      setIsSuccess(true);
      
      // Auto-close after success
      setTimeout(() => {
        handleClose();
      }, 3000);
    } catch (error) {
      setIsProcessing(false);
      console.error('Error submitting content report:', error);
      toast.error('Failed to submit content report. Please try again.');
    }
  };

  const handleClose = () => {
    setSelectedReason("");
    setDescription("");
    setScreenshot(null);
    setScreenshotUrl("");
    setIsProcessing(false);
    setIsSuccess(false);
    setIsUploading(false);
    onClose();
  };

  const canSubmitReport = selectedReason && description.trim() && !isProcessing;

  if (isSuccess) {
    return (
      <Dialog open={isOpen} onOpenChange={handleClose}>
        <DialogContent className={`${styles.modal} ${className || ""}`}>
          <div className={styles.successContent}>
            <div className={styles.successIcon}>
              <Check size={48} />
            </div>
            <h2 className={styles.successTitle}>Report Submitted!</h2>
            <p className={styles.successMessage}>
              Thank you for helping keep our community safe. We'll review your report within 24 hours.
            </p>
            <div className={styles.successCreator}>
              <Avatar className={styles.successAvatar}>
                <AvatarImage src={creator.avatar_url} alt={creator.display_name} />
                <AvatarFallback>{creator.display_name?.charAt(0) || creator.username?.charAt(0) || '?'}</AvatarFallback>
              </Avatar>
              <span className={styles.successCreatorName}>Reported content from {creator.display_name}</span>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className={`${styles.modal} ${className || ""}`}>
        <DialogHeader>
          <DialogTitle className={styles.title}>Report Content</DialogTitle>
          <DialogDescription className={styles.description}>
            Help us keep the community safe by reporting inappropriate content
          </DialogDescription>
        </DialogHeader>

        <div className={styles.content}>
          <div className={styles.creatorInfo}>
            <Avatar className={styles.avatar}>
              <AvatarImage src={creator.avatar_url} alt={creator.display_name} />
              <AvatarFallback>{creator.display_name?.charAt(0) || creator.username?.charAt(0) || '?'}</AvatarFallback>
            </Avatar>
            <div className={styles.creatorDetails}>
              <div className={styles.nameContainer}>
                <h3 className={styles.creatorName}>{creator.display_name}</h3>
                <Badge variant="outline" className={styles.reportBadge}>
                  <Flag size={12} />
                  Reporting
                </Badge>
              </div>
              <p className={styles.username}>@{creator.username}</p>
            </div>
          </div>

          <div className={styles.postInfoSection}>
            <div className={styles.postInfo}>
              <FileText size={20} className={styles.postIcon} />
              <div className={styles.postDetails}>
                <span className={styles.postLabel}>Post Content:</span>
                <p className={styles.postCaption}>
                  {post.caption?.substring(0, 100) || 'No caption'}
                  {post.caption && post.caption.length > 100 && '...'}
                </p>
              </div>
            </div>
          </div>

          <div className={styles.reasonSection}>
            <h4 className={styles.sectionTitle}>Why are you reporting this?</h4>
            <RadioGroup value={selectedReason} onValueChange={setSelectedReason}>
              {REPORT_REASONS.map((reason) => (
                <div key={reason.value} className={styles.reasonOption}>
                  <RadioGroupItem value={reason.value} id={reason.value} />
                  <label htmlFor={reason.value} className={styles.reasonLabel}>
                    <span className={styles.reasonTitle}>{reason.label}</span>
                    <span className={styles.reasonDescription}>{reason.description}</span>
                  </label>
                </div>
              ))}
            </RadioGroup>
          </div>

          <div className={styles.descriptionSection}>
            <h4 className={styles.sectionTitle}>Additional Details</h4>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Please describe what's wrong with this content..."
              className={styles.descriptionInput}
              rows={4}
              maxLength={500}
            />
            <p className={styles.characterCount}>{description.length}/500 characters</p>
          </div>

          <div className={styles.screenshotSection}>
            <h4 className={styles.sectionTitle}>Evidence (Optional)</h4>
            <div className={styles.screenshotUpload}>
              {screenshot ? (
                <div className={styles.screenshotPreview}>
                  <div className={styles.screenshotInfo}>
                    <Camera size={20} />
                    <span>{screenshot.name}</span>
                  </div>
                  <button
                    onClick={() => {
                      setScreenshot(null);
                      setScreenshotUrl("");
                    }}
                    className={styles.removeScreenshot}
                  >
                    <X size={16} />
                  </button>
                </div>
              ) : (
                <div className={styles.uploadArea}>
                  <Upload size={24} className={styles.uploadIcon} />
                  <p className={styles.uploadText}>Upload a screenshot as evidence</p>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleScreenshotUpload(file);
                    }}
                    className={styles.fileInput}
                    id="screenshot-upload"
                  />
                  <label htmlFor="screenshot-upload" className={styles.uploadButton}>
                    {isUploading ? 'Uploading...' : 'Choose File'}
                  </label>
                </div>
              )}
            </div>
            <p className={styles.uploadHint}>Upload a screenshot showing the issue (max 5MB)</p>
          </div>

          <div className={styles.warningSection}>
            <div className={styles.warningBox}>
              <AlertTriangle size={20} className={styles.warningIcon} />
              <div className={styles.warningContent}>
                <p className={styles.warningTitle}>Important:</p>
                <p className={styles.warningText}>
                  False reports may result in account restrictions. Please only report content that violates our community guidelines.
                </p>
              </div>
            </div>
          </div>

          <div className={styles.actions}>
            <Button variant="outline" onClick={handleClose} disabled={isProcessing}>
              Cancel
            </Button>
            <Button 
              onClick={handleSubmitReport} 
              disabled={!canSubmitReport}
              className={styles.submitButton}
            >
              {isProcessing ? 'Submitting...' : 'Submit Report'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
