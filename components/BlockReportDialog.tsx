import React, { useState } from 'react';
import { UserX, Flag, AlertTriangle } from 'lucide-react';
import { Button } from './Button';
import { Input } from './Input';
import { Textarea } from './Textarea';
import { Label } from './Label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose
} from './Dialog';
import { useUserBlocking } from '../hooks/useUserBlocking';
import { toast } from 'sonner';
import styles from './BlockReportDialog.module.css';

interface BlockReportDialogProps {
  targetUserId: string;
  targetUsername?: string;
  children: React.ReactNode;
}

export const BlockReportDialog: React.FC<BlockReportDialogProps> = ({ 
  targetUserId, 
  targetUsername, 
  children 
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'block' | 'report'>('block');
  
  // Block form state
  const [blockReason, setBlockReason] = useState('');
  const [blockCategory, setBlockCategory] = useState<'harassment' | 'spam' | 'inappropriate_content' | 'fake_account' | 'other'>('other');
  
  // Report form state
  const [reportReason, setReportReason] = useState('');
  const [reportCategory, setReportCategory] = useState<'harassment' | 'spam' | 'inappropriate_content' | 'fake_account' | 'violence' | 'hate_speech' | 'other'>('other');
  const [reportDescription, setReportDescription] = useState('');
  
  const { blockUser, isBlocking } = useUserBlocking();
  const [isReporting, setIsReporting] = useState(false);

  const handleBlock = async () => {
    if (!blockReason.trim()) {
      toast.error('Please provide a reason for blocking');
      return;
    }

    const success = await blockUser(targetUserId, blockReason, blockCategory);
    
    if (success) {
      toast.success('User blocked successfully');
      setIsOpen(false);
      resetForms();
    } else {
      toast.error('Failed to block user');
    }
  };

  const handleReport = async () => {
    if (!reportReason.trim() || !reportDescription.trim()) {
      toast.error('Please provide both a reason and description');
      return;
    }

    setIsReporting(true);
    try {
      const response = await fetch('/api/users/report', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          reportedUserId: targetUserId,
          contentType: 'user',
          reason: reportReason,
          category: reportCategory,
          description: reportDescription
        })
      });

      const result = await response.json();
      
      if (response.ok && result.success) {
        toast.success('Report submitted successfully');
        setIsOpen(false);
        resetForms();
      } else {
        toast.error(result.error || 'Failed to submit report');
      }
    } catch (error) {
      console.error('Error submitting report:', error);
      toast.error('An error occurred while submitting the report');
    } finally {
      setIsReporting(false);
    }
  };

  const resetForms = () => {
    setBlockReason('');
    setBlockCategory('other');
    setReportReason('');
    setReportCategory('other');
    setReportDescription('');
    setActiveTab('block');
  };

  const handleClose = () => {
    setIsOpen(false);
    resetForms();
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      
      <DialogContent className={styles.dialog}>
        <DialogHeader>
          <DialogTitle>
            Report or Block {targetUsername ? `@${targetUsername}` : 'User'}
          </DialogTitle>
        </DialogHeader>

        {/* Tab Selection */}
        <div className={styles.tabs}>
          <button
            onClick={() => setActiveTab('block')}
            className={`${styles.tab} ${activeTab === 'block' ? styles.tabActive : ''}`}
          >
            <UserX size={16} />
            Block User
          </button>
          <button
            onClick={() => setActiveTab('report')}
            className={`${styles.tab} ${activeTab === 'report' ? styles.tabActive : ''}`}
          >
            <Flag size={16} />
            Report User
          </button>
        </div>

        {/* Block Tab */}
        {activeTab === 'block' && (
          <div className={styles.tabContent}>
            <div className={styles.warningBox}>
              <AlertTriangle size={16} />
              <p>Blocking this user will prevent them from viewing your profile and sending you messages. You also won't see their content.</p>
            </div>

            <div className={styles.formGroup}>
              <Label htmlFor="blockCategory">Category</Label>
              <select
                id="blockCategory"
                value={blockCategory}
                onChange={(e) => setBlockCategory(e.target.value as any)}
                className={styles.select}
              >
                <option value="harassment">Harassment</option>
                <option value="spam">Spam</option>
                <option value="inappropriate_content">Inappropriate Content</option>
                <option value="fake_account">Fake Account</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div className={styles.formGroup}>
              <Label htmlFor="blockReason">Reason for blocking</Label>
              <Textarea
                id="blockReason"
                value={blockReason}
                onChange={(e) => setBlockReason(e.target.value)}
                placeholder="Please explain why you're blocking this user..."
                className={styles.textarea}
                maxLength={500}
              />
              <div className={styles.charCount}>
                {blockReason.length}/500
              </div>
            </div>

            <div className={styles.actions}>
              <DialogClose asChild>
                <Button variant="outline" onClick={handleClose}>
                  Cancel
                </Button>
              </DialogClose>
              <Button
                variant="destructive"
                onClick={handleBlock}
                disabled={isBlocking || !blockReason.trim()}
              >
                {isBlocking ? 'Blocking...' : 'Block User'}
              </Button>
            </div>
          </div>
        )}

        {/* Report Tab */}
        {activeTab === 'report' && (
          <div className={styles.tabContent}>
            <div className={styles.infoBox}>
              <Flag size={16} />
              <p>Reports help us maintain a safe community. Our moderation team will review this report.</p>
            </div>

            <div className={styles.formGroup}>
              <Label htmlFor="reportCategory">Category</Label>
              <select
                id="reportCategory"
                value={reportCategory}
                onChange={(e) => setReportCategory(e.target.value as any)}
                className={styles.select}
              >
                <option value="harassment">Harassment</option>
                <option value="spam">Spam</option>
                <option value="inappropriate_content">Inappropriate Content</option>
                <option value="fake_account">Fake Account</option>
                <option value="violence">Violence</option>
                <option value="hate_speech">Hate Speech</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div className={styles.formGroup}>
              <Label htmlFor="reportReason">Brief Reason</Label>
              <Input
                id="reportReason"
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                placeholder="Brief summary of the issue..."
                maxLength={200}
              />
              <div className={styles.charCount}>
                {reportReason.length}/200
              </div>
            </div>

            <div className={styles.formGroup}>
              <Label htmlFor="reportDescription">Detailed Description</Label>
              <Textarea
                id="reportDescription"
                value={reportDescription}
                onChange={(e) => setReportDescription(e.target.value)}
                placeholder="Please provide details about what happened, when it occurred, and any other relevant information..."
                className={styles.textarea}
                rows={4}
                maxLength={1000}
              />
              <div className={styles.charCount}>
                {reportDescription.length}/1000
              </div>
            </div>

            <div className={styles.actions}>
              <DialogClose asChild>
                <Button variant="outline" onClick={handleClose}>
                  Cancel
                </Button>
              </DialogClose>
              <Button
                onClick={handleReport}
                disabled={isReporting || !reportReason.trim() || !reportDescription.trim()}
              >
                {isReporting ? 'Submitting...' : 'Submit Report'}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};