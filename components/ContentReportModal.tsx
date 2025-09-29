"use client";

import React, { useState } from 'react';
import { X, Upload, AlertCircle, CheckCircle } from 'lucide-react';
import { Button } from './Button';
import supabase from '../utils/supabase/client';
import { toast } from 'sonner';

interface ContentReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  postId: string;
  postTitle: string;
  creatorName: string;
}

const REPORT_REASONS = [
  { value: 'inappropriate', label: 'Inappropriate Content' },
  { value: 'spam', label: 'Spam' },
  { value: 'harassment', label: 'Harassment' },
  { value: 'violence', label: 'Violence' },
  { value: 'nudity', label: 'Nudity' },
  { value: 'copyright', label: 'Copyright Violation' },
  { value: 'fake', label: 'Fake/Misleading' },
  { value: 'other', label: 'Other' }
];

export const ContentReportModal: React.FC<ContentReportModalProps> = ({
  isOpen,
  onClose,
  postId,
  postTitle,
  creatorName
}) => {
  const [reason, setReason] = useState('');
  const [description, setDescription] = useState('');
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [screenshotUrl, setScreenshotUrl] = useState<string>('');
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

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

  const handleSubmit = async () => {
    if (!reason) {
      toast.error('Please select a reason for reporting');
      return;
    }

    if (!description.trim()) {
      toast.error('Please provide a description of the issue');
      return;
    }

    setIsSubmitting(true);
    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      // Create content report
      const { data: contentReport, error: reportError } = await (supabase as any)
        .from('content_reports')
        .insert({
          reporter_id: user.id,
          post_id: postId,
          reason: reason,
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
      const { error: messageError } = await (supabase as any)
        .from('admin_messages')
        .insert({
          type: 'content_report',
          title: `Content Report - ${postTitle}`,
          message: `User ${user.email} has reported content from ${creatorName}.\n\nPost: ${postTitle}\nReason: ${REPORT_REASONS.find(r => r.value === reason)?.label}\nDescription: ${description}\nScreenshot: ${screenshotUrl || 'None provided'}`,
          user_id: user.id,
          post_id: postId,
          priority: 'medium'
        });

      if (messageError) {
        console.error('Error creating admin message:', messageError);
        // Don't throw here as the report was created successfully
      }

      toast.success('Content report submitted successfully. We will review it within 24 hours.');
      onClose();
      
      // Reset form
      setReason('');
      setDescription('');
      setScreenshot(null);
      setScreenshotUrl('');
    } catch (error) {
      console.error('Error submitting content report:', error);
      toast.error('Failed to submit content report. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900">Report Content</h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X size={20} />
            </button>
          </div>

          <div className="space-y-4">
            {/* Post Info */}
            <div className="bg-gray-50 p-3 rounded-lg">
              <p className="text-sm text-gray-600">Post: {postTitle}</p>
              <p className="text-sm text-gray-600">Creator: {creatorName}</p>
            </div>

            {/* Reason Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Reason for Reporting *
              </label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Select a reason...</option>
                {REPORT_REASONS.map((reportReason) => (
                  <option key={reportReason.value} value={reportReason.value}>
                    {reportReason.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Description *
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Please describe what's wrong with this content..."
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                rows={4}
                maxLength={500}
              />
              <p className="text-xs text-gray-500 mt-1">{description.length}/500 characters</p>
            </div>

            {/* Screenshot Upload */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Evidence Screenshot (Optional)
              </label>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center">
                {screenshot ? (
                  <div className="space-y-2">
                    <CheckCircle className="mx-auto text-green-500" size={24} />
                    <p className="text-sm text-green-600">{screenshot.name}</p>
                    <button
                      onClick={() => {
                        setScreenshot(null);
                        setScreenshotUrl('');
                      }}
                      className="text-xs text-red-600 hover:text-red-800"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Upload className="mx-auto text-gray-400" size={24} />
                    <p className="text-sm text-gray-600">Upload a screenshot as evidence</p>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleScreenshotUpload(file);
                      }}
                      className="hidden"
                      id="report-screenshot-upload"
                    />
                    <label
                      htmlFor="report-screenshot-upload"
                      className="inline-block px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 cursor-pointer transition-colors"
                    >
                      {isUploading ? 'Uploading...' : 'Choose File'}
                    </label>
                  </div>
                )}
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Upload a screenshot showing the issue (max 5MB)
              </p>
            </div>

            {/* Warning */}
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
              <div className="flex items-start space-x-2">
                <AlertCircle className="text-yellow-600 mt-0.5" size={16} />
                <div className="text-sm text-yellow-800">
                  <p className="font-medium">Important:</p>
                  <p>False reports may result in account restrictions. Please only report content that violates our community guidelines.</p>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex space-x-3 pt-4">
              <Button
                variant="outline"
                onClick={onClose}
                className="flex-1"
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button
                onClick={handleSubmit}
                className="flex-1"
                disabled={isSubmitting || !reason || !description.trim()}
              >
                {isSubmitting ? 'Submitting...' : 'Submit Report'}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
