"use client";

import { useState } from "react";
import { Heart, CreditCard, Smartphone, DollarSign, Check, Coins, ShoppingBag } from "lucide-react";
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
import { getUserPlanBadge, UserPlan } from "../helpers/UserPlanUtils";
import styles from "./TipModal.module.css";

interface Creator {
  id: string; // Changed from number to string
  username: string;
  display_name: string;
  avatar_url: string;
  plan: UserPlan;
}

interface TipModalProps {
  isOpen: boolean;
  onClose: () => void;
  creator: Creator;
  className?: string;
}

const PRESET_AMOUNTS = [10, 25, 50, 100, 250];

export const TipModal = ({ isOpen, onClose, creator, className }: TipModalProps) => {
  const [selectedAmount, setSelectedAmount] = useState<number | null>(null);
  const [customAmount, setCustomAmount] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [showInsufficientBalance, setShowInsufficientBalance] = useState(false);

  const { user, spendCoins } = useAuth();
  const planBadge = getUserPlanBadge(creator.plan);

  const handleAmountSelect = (amount: number) => {
    setSelectedAmount(amount);
    setCustomAmount("");
  };

  const handleCustomAmountChange = (value: string) => {
    setCustomAmount(value);
    setSelectedAmount(null);
  };

  const getTipAmount = (): number => {
    if (selectedAmount) return selectedAmount;
    const custom = parseFloat(customAmount);
    return isNaN(custom) ? 0 : custom;
  };

  const handleSendTip = async () => {
    const amount = getTipAmount();
    if (amount <= 0) return;

    if (!user || user.coinBalance < amount) {
      setShowInsufficientBalance(true);
      return;
    }

    setIsProcessing(true);
    
    try {
      // Send tip using coin system and create transaction record
      const result = await spendCoins(amount, `Tip to ${creator.display_name}`, String(creator.id));
      
      if (result.success) {
        setIsProcessing(false);
        setIsSuccess(true);
        
        // Send notification to the creator about the tip
        try {
          // Import notification service dynamically to avoid circular imports
          const { NotificationService } = await import('../helpers/notificationService');
          await NotificationService.createTipNotification(
            String(creator.id),
            user.username || user.email?.split('@')[0] || 'Someone',
            amount,
            `tip-${Date.now()}-${user.id}-${creator.id}`
          );
        } catch (notificationError) {
          console.warn('Failed to send tip notification:', notificationError);
        }
        
        // Auto-close after success
        setTimeout(() => {
          handleClose();
        }, 3000);
      } else {
        setIsProcessing(false);
        // Handle error - could show an error state
        console.error('Failed to send tip:', result.message);
      }
    } catch (error) {
      setIsProcessing(false);
      console.error('Error sending tip:', error);
    }
  };

  const handleClose = () => {
    setSelectedAmount(null);
    setCustomAmount("");
    setIsProcessing(false);
    setIsSuccess(false);
    setShowInsufficientBalance(false);
    onClose();
  };

  const tipAmount = getTipAmount();
  const canSendTip = tipAmount > 0 && !isProcessing && user && user.coinBalance >= tipAmount;
  const hasInsufficientBalance = tipAmount > 0 && user && user.coinBalance < tipAmount;

  if (isSuccess) {
    return (
      <Dialog open={isOpen} onOpenChange={handleClose}>
        <DialogContent className={`${styles.modal} ${className || ""}`}>
          <div className={styles.successContent}>
            <div className={styles.successIcon}>
              <Coins size={48} />
            </div>
            <h2 className={styles.successTitle}>Tip Sent!</h2>
            <p className={styles.successMessage}>
              You tipped {tipAmount} coins to {creator.display_name}
            </p>
            <div className={styles.successCreator}>
              <Avatar className={styles.successAvatar}>
                <AvatarImage src={creator.avatar_url} alt={creator.display_name} />
                <AvatarFallback>{creator.display_name?.charAt(0) || creator.username?.charAt(0) || '?'}</AvatarFallback>
              </Avatar>
              <span className={styles.successCreatorName}>{creator.display_name}</span>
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
          <DialogTitle className={styles.title}>Send Coins</DialogTitle>
          <DialogDescription className={styles.description}>
            Show your appreciation for {creator.display_name}'s content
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
                {planBadge.label && (
                  <Badge 
                    variant={planBadge.variant}
                    className={creator.plan === "elite" ? styles.eliteBadge : ""}
                  >
                    {planBadge.label}
                  </Badge>
                )}
              </div>
              <p className={styles.username}>@{creator.username}</p>
            </div>
          </div>

          <div className={styles.coinBalanceSection}>
            <div className={styles.coinBalance}>
              <Coins size={20} className={styles.coinIcon} />
              <span className={styles.balanceText}>
                Your Balance: {user?.coinBalance || 0} coins
              </span>
            </div>
          </div>

          <div className={styles.amountSection}>
            <h4 className={styles.sectionTitle}>Choose Amount</h4>
            <div className={styles.presetAmounts}>
              {PRESET_AMOUNTS.map((amount) => (
                <Button
                  key={amount}
                  variant={selectedAmount === amount ? "primary" : "outline"}
                  className={styles.amountButton}
                  onClick={() => handleAmountSelect(amount)}
                  disabled={user && user.coinBalance < amount}
                >
                  <Coins size={16} />
                  {amount}
                </Button>
              ))}
            </div>
            
            <div className={styles.customAmount}>
              <div className={styles.inputWrapper}>
                <Coins size={16} className={styles.coinIcon} />
                <Input
                  type="number"
                  placeholder="Custom amount"
                  value={customAmount}
                  onChange={(e) => handleCustomAmountChange(e.target.value)}
                  className={styles.customInput}
                  min="1"
                  step="1"
                />
              </div>
            </div>
          </div>

          {hasInsufficientBalance && (
            <div className={styles.insufficientBalance}>
              <p className={styles.insufficientText}>
                You need {tipAmount - (user?.coinBalance || 0)} more coins to send this tip
              </p>
              <Button 
                variant="secondary" 
                className={styles.buyCoinsButton}
                onClick={() => {
                  // In a real app, this would navigate to the shop page
                  handleClose();
                  window.location.href = '/shop';
                }}
              >
                <ShoppingBag size={16} />
                Buy More Coins
              </Button>
            </div>
          )}

          <div className={styles.actions}>
            <Button variant="outline" onClick={handleClose} disabled={isProcessing}>
              Cancel
            </Button>
            <Button 
              onClick={handleSendTip} 
              disabled={!canSendTip}
              className={styles.sendButton}
            >
              {isProcessing ? (
                <>Processing...</>
              ) : (
                <>
                  <Coins size={16} />
                  Send {tipAmount} Coins
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};