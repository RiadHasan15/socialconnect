"use client";

import { useState } from "react";
import { Heart, CreditCard, Smartphone, DollarSign, Check, Coins, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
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
  onTipSent?: () => void; // Callback to refresh creator balance
}

const PRESET_AMOUNTS = [10, 25, 50, 100, 250];

export const TipModal = ({ isOpen, onClose, creator, className, onTipSent }: TipModalProps) => {
  const [selectedAmount, setSelectedAmount] = useState<number | null>(null);
  const [customAmount, setCustomAmount] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [showInsufficientBalance, setShowInsufficientBalance] = useState(false);

  const auth = useAuth();
  const user = auth?.user;
  const userProfile = auth?.userProfile;
  const spendCoins = auth?.spendCoins;
  const planBadge = getUserPlanBadge(creator.plan);

  const handleAmountSelect = (amount: number) => {
    console.log('🎯 Amount selected:', amount);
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
    console.log('🎯 TipModal handleSendTip clicked!');
    const amount = getTipAmount();
    console.log('💰 Tip amount:', amount);
    if (amount <= 0) {
      console.log('❌ Amount is 0 or negative, returning');
      return;
    }

    // Block self-tipping
    if (user?.id === creator.id) {
      toast.error('You cannot tip yourself! 🚫');
      return;
    }

    if (!user || (userProfile?.coin_balance || 0) < amount) {
      setShowInsufficientBalance(true);
      return;
    }

    console.log('Starting tip process...', {
      amount,
      sender: user.id,
      recipient: creator.id,
      senderBalance: userProfile?.coin_balance,
      isSelfTip: user.id === creator.id,
      userProfile: userProfile,
      creator: creator
    });

    setIsProcessing(true);
    
    try {
      // Send tip using coin system and create transaction record
      console.log('🔄 Calling spendCoins with:', {
        amount,
        description: `Tip to ${creator.display_name}`,
        recipientId: String(creator.id)
      });
      
      if (!spendCoins) {
        console.error('spendCoins function not available');
        return;
      }
      
      const result = await spendCoins(amount, `Tip to ${creator.display_name}`, String(creator.id));
      console.log('✅ Tip result:', result);
      
      if (result.success) {
        console.log('Tip successful!');
        setIsProcessing(false);
        setIsSuccess(true);
        
        // Send notification to the creator about the tip
        try {
          // Import notification service dynamically to avoid circular imports
          const { NotificationService } = await import('../helpers/notificationService');
          await NotificationService.createNotification(
            String(creator.id),
            'tip',
            'New Tip Received',
            `You received a £${amount.toFixed(2)} tip from ${userProfile?.username || userProfile?.display_name || user.email?.split('@')[0] || 'Someone'}`,
            { tipId: `tip-${Date.now()}-${user.id}-${creator.id}`, amount }
          );
        } catch (notificationError) {
          console.warn('Failed to send tip notification:', notificationError);
        }
        
        // Trigger callback to refresh creator balance with a small delay
        if (onTipSent) {
          setTimeout(() => {
            onTipSent();
          }, 500); // Wait 500ms for database updates to complete
        }
        
        // Auto-close after success
        setTimeout(() => {
          handleClose();
        }, 3000);
      } else {
        console.error('Tip failed:', result.message);
        setIsProcessing(false);
        // Handle error - could show an error state
        toast.error(`Tip failed: ${result.message}`); // Show error to user
      }
    } catch (error) {
      console.error('❌ Error sending tip:', error);
      console.error('❌ Error details:', {
        message: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined,
        error: error
      });
      setIsProcessing(false);
      toast.error(`Error sending tip: ${error instanceof Error ? error.message : 'Unknown error'}`); // Show error to user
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
  const isSelfTip = user?.id === creator.id;
  const canSendTip = tipAmount > 0 && !isProcessing && user && (userProfile?.coin_balance || 0) >= tipAmount && !isSelfTip;
  const hasInsufficientBalance = tipAmount > 0 && user && (userProfile?.coin_balance || 0) < tipAmount;
  
  console.log('🔘 TipModal state:', {
    tipAmount,
    canSendTip,
    isProcessing,
    hasUser: !!user,
    userBalance: userProfile?.coin_balance,
    hasInsufficientBalance
  });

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
                Your Balance: {userProfile?.coin_balance || 0} coins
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
                  disabled={!!user && (userProfile?.coin_balance || 0) < amount}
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
                You need {tipAmount - (userProfile?.coin_balance || 0)} more coins to send this tip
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
          
          {isSelfTip && tipAmount > 0 && (
            <div className={styles.insufficientBalance}>
              <p className={styles.insufficientText}>
                🚫 You cannot tip yourself!
              </p>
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
