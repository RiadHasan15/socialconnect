import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Heart, Send, Star, DollarSign, MessageCircle } from 'lucide-react';
import { useAuth } from '@/helpers/useAuth';
import { TipSnapService } from '@/helpers/tipsnapService';
import { toast } from 'sonner';
import styles from './TipSnapsTipModal.module.css';

interface TipSnapsTipModalProps {
  isOpen: boolean;
  onClose: () => void;
  tipSnap: {
    id: string;
    title: string;
    thumbnail_url?: string;
    user?: {
      username: string;
      display_name: string;
      avatar_url?: string;
      plan: string;
    };
  };
  onTipSent?: (tip: any) => void;
}

// Predefined tip amounts
const PREDEFINED_AMOUNTS = [5, 10, 25, 50, 100];

export default function TipSnapsTipModal({
  isOpen,
  onClose,
  tipSnap,
  onTipSent
}: TipSnapsTipModalProps) {
  const { user } = useAuth();
  const [selectedAmount, setSelectedAmount] = useState<number | null>(null);
  const [customAmount, setCustomAmount] = useState('');
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [userCoinBalance, setUserCoinBalance] = useState(0);

  // Load user's coin balance when modal opens
  useEffect(() => {
    if (isOpen && user) {
      loadUserCoinBalance();
    }
  }, [isOpen, user]);

  const loadUserCoinBalance = async () => {
    try {
      // This would typically come from a user service or context
      // For now, we'll simulate it
      setUserCoinBalance(500); // Mock balance
    } catch (error) {
      console.error('Error loading coin balance:', error);
    }
  };

  const handleAmountSelect = (amount: number) => {
    setSelectedAmount(amount);
    setCustomAmount('');
  };

  const handleCustomAmountChange = (value: string) => {
    setCustomAmount(value);
    setSelectedAmount(null);
  };

  const handleSendTip = async () => {
    if (!user || isLoading) return;

    const amount = selectedAmount || parseFloat(customAmount);
    
    if (!amount || amount <= 0) {
      toast.error('Please select or enter a tip amount');
      return;
    }

    if (amount > userCoinBalance) {
      toast.error('Insufficient coin balance');
      return;
    }

    if (amount > 1000) {
      toast.error('Maximum tip amount is £1000');
      return;
    }

    setIsLoading(true);
    try {
      const result = await TipSnapService.sendTip(
        tipSnap.id,
        user.id,
        amount,
        message.trim() || undefined
      );

      if (result.success) {
        toast.success(`Tip of £${amount} sent successfully!`);
        onTipSent?.(result.tip);
        onClose();
        
        // Reset form
        setSelectedAmount(null);
        setCustomAmount('');
        setMessage('');
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      console.error('Error sending tip:', error);
      toast.error('Failed to send tip. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const getTotalAmount = () => {
    return selectedAmount || parseFloat(customAmount) || 0;
  };

  const canSendTip = () => {
    const amount = getTotalAmount();
    return amount > 0 && amount <= userCoinBalance && amount <= 1000 && !isLoading;
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: 'GBP'
    }).format(amount);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className={styles.tipModal}>
        <DialogHeader>
          <DialogTitle className={styles.modalTitle}>
            <Heart className={styles.heartIcon} />
            Send a Tip
          </DialogTitle>
        </DialogHeader>
        
        <div className={styles.tipContent}>
          {/* TipSnap Preview */}
          <div className={styles.tipsnapPreview}>
            <div className={styles.thumbnail}>
              {tipSnap.thumbnail_url ? (
                <img 
                  src={tipSnap.thumbnail_url} 
                  alt={tipSnap.title}
                  className={styles.thumbnailImage}
                />
              ) : (
                <div className={styles.thumbnailPlaceholder}>
                  <Star size={24} />
                </div>
              )}
            </div>
            
            <div className={styles.tipsnapInfo}>
              <h3 className={styles.tipsnapTitle}>{tipSnap.title}</h3>
              <div className={styles.creatorInfo}>
                <Avatar className={styles.creatorAvatar}>
                  <AvatarImage src={tipSnap.user?.avatar_url} />
                  <AvatarFallback>
                    {tipSnap.user?.display_name?.charAt(0) || tipSnap.user?.username?.charAt(0) || '?'}
                  </AvatarFallback>
                </Avatar>
                <div className={styles.creatorDetails}>
                  <span className={styles.creatorName}>
                    {tipSnap.user?.display_name || tipSnap.user?.username}
                  </span>
                  <Badge variant="secondary" className={styles.planBadge}>
                    {tipSnap.user?.plan?.toUpperCase()}
                  </Badge>
                </div>
              </div>
            </div>
          </div>

          {/* Tip Amount Selection */}
          <div className={styles.amountSection}>
            <h4 className={styles.sectionTitle}>Tip Amount</h4>
            
            {/* Predefined Amounts */}
            <div className={styles.predefinedAmounts}>
              {PREDEFINED_AMOUNTS.map((amount) => (
                <button
                  key={amount}
                  className={`${styles.amountButton} ${
                    selectedAmount === amount ? styles.selected : ''
                  }`}
                  onClick={() => handleAmountSelect(amount)}
                  disabled={amount > userCoinBalance}
                >
                  <DollarSign size={16} />
                  {formatCurrency(amount)}
                </button>
              ))}
            </div>

            {/* Custom Amount */}
            <div className={styles.customAmount}>
              <label htmlFor="customAmount" className={styles.customAmountLabel}>
                Custom Amount
              </label>
              <div className={styles.customAmountInput}>
                <DollarSign className={styles.currencyIcon} />
                <input
                  id="customAmount"
                  type="number"
                  value={customAmount}
                  onChange={(e) => handleCustomAmountChange(e.target.value)}
                  placeholder="0.00"
                  min="1"
                  max="1000"
                  step="0.01"
                  className={styles.amountInput}
                />
              </div>
              <div className={styles.amountLimits}>
                Min: £1.00 • Max: £1,000.00
              </div>
            </div>
          </div>

          {/* Optional Message */}
          <div className={styles.messageSection}>
            <label htmlFor="tipMessage" className={styles.messageLabel}>
              <MessageCircle size={16} />
              Optional Message
            </label>
            <Textarea
              id="tipMessage"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Say something nice..."
              maxLength={200}
              className={styles.messageInput}
            />
            <div className={styles.messageCounter}>
              {message.length}/200 characters
            </div>
          </div>

          {/* Balance and Summary */}
          <div className={styles.summarySection}>
            <div className={styles.balanceInfo}>
              <span className={styles.balanceLabel}>Your Balance:</span>
              <span className={styles.balanceAmount}>
                {formatCurrency(userCoinBalance)}
              </span>
            </div>
            
            {getTotalAmount() > 0 && (
              <div className={styles.tipSummary}>
                <div className={styles.summaryRow}>
                  <span>Tip Amount:</span>
                  <span className={styles.tipAmount}>
                    {formatCurrency(getTotalAmount())}
                  </span>
                </div>
                <div className={styles.summaryRow}>
                  <span>Remaining Balance:</span>
                  <span className={styles.remainingBalance}>
                    {formatCurrency(userCoinBalance - getTotalAmount())}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className={styles.actionButtons}>
            <Button
              variant="outline"
              onClick={onClose}
              disabled={isLoading}
              className={styles.cancelButton}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSendTip}
              disabled={!canSendTip()}
              className={styles.sendButton}
            >
              {isLoading ? (
                <div className={styles.loadingSpinner} />
              ) : (
                <Send size={16} />
              )}
              {isLoading ? 'Sending...' : `Send ${formatCurrency(getTotalAmount())}`}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
