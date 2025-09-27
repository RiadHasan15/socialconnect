"use client";

import React, { useState } from "react";
import { X, Lock, Unlock, Eye, Star, Crown, CreditCard, AlertCircle } from "lucide-react";
import { Button } from "./Button";
import { toast } from "sonner";
import styles from "./TipToUnlockModal.module.css";

interface TipToUnlockModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (tipAmount: number) => Promise<void>;
  post: {
    id: string;
    caption: string;
    media_urls: string[];
    media_types: string[];
    pay_per_post_price: number;
    user_profile: {
      username: string;
      display_name: string;
      avatar_url: string | null;
    };
  };
  userBalance: number;
}

export default function TipToUnlockModal({ 
  isOpen, 
  onClose, 
  onConfirm, 
  post, 
  userBalance 
}: TipToUnlockModalProps) {
  const [selectedAmount, setSelectedAmount] = useState<number>(post.pay_per_post_price);
  const [customAmount, setCustomAmount] = useState<string>("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  const presetAmounts = [
    post.pay_per_post_price,
    post.pay_per_post_price * 1.5,
    post.pay_per_post_price * 2,
    post.pay_per_post_price * 3
  ];

  const handleAmountSelect = (amount: number) => {
    setSelectedAmount(amount);
    setCustomAmount("");
  };

  const handleCustomAmountChange = (value: string) => {
    setCustomAmount(value);
    const numValue = parseFloat(value);
    if (!isNaN(numValue) && numValue > 0) {
      setSelectedAmount(numValue);
    }
  };

  const handleConfirm = async () => {
    // Convert selected amount to coins (£1 = 1/0.0095 ≈ 105.26 coins)
    const selectedAmountInCoins = Math.round(selectedAmount / 0.0095);
    
    if (selectedAmountInCoins > userBalance) {
      toast.error("Insufficient balance. Please add more coins to your wallet.");
      return;
    }

    if (selectedAmount < post.pay_per_post_price) {
      toast.error(`Minimum tip amount is £${post.pay_per_post_price.toFixed(2)}`);
      return;
    }

    // Show confirmation dialog
    const confirmed = window.confirm(
      `Are you sure you want to spend ${selectedAmountInCoins.toLocaleString()} coins to unlock this premium content?\n\nThis will unlock the post permanently and cannot be undone.`
    );
    
    if (!confirmed) {
      return;
    }

    setIsProcessing(true);
    try {
      await onConfirm(selectedAmount);
      onClose();
    } catch (error) {
      console.error("Error processing tip:", error);
      toast.error("Failed to process tip. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  // Convert amounts to coins for comparison with user balance
  const selectedAmountInCoins = Math.round(selectedAmount / 0.0095);
  const minimumAmountInCoins = Math.round(post.pay_per_post_price / 0.0095);
  
  const canAfford = selectedAmountInCoins <= userBalance;
  const isMinimumMet = selectedAmount >= post.pay_per_post_price;

  if (!isOpen) return null;

  return (
    <div className={styles.overlay}>
      <div className={styles.modal}>
        <div className={styles.header}>
          <div className={styles.titleSection}>
            <Lock size={24} className={styles.lockIcon} />
            <h2>Unlock Premium Content</h2>
          </div>
          <button className={styles.closeButton} onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className={styles.content}>
          {/* Creator Info */}
          <div className={styles.creatorInfo}>
            <img 
              src={post.user_profile.avatar_url || '/default-avatar.png'} 
              alt={post.user_profile.display_name}
              className={styles.creatorAvatar}
            />
            <div className={styles.creatorDetails}>
              <div className={styles.creatorName}>{post.user_profile.display_name}</div>
              <div className={styles.creatorUsername}>@{post.user_profile.username}</div>
            </div>
            <div className={styles.premiumBadge}>
              <Crown size={16} />
              <span>Premium</span>
            </div>
          </div>

          {/* Post Preview */}
          <div className={styles.postPreview}>
            <div className={styles.previewHeader}>
              <h3>Content Preview</h3>
              <button 
                className={styles.previewToggle}
                onClick={() => setShowPreview(!showPreview)}
              >
                <Eye size={16} />
                {showPreview ? 'Hide' : 'Show'} Preview
              </button>
            </div>
            
            {showPreview && (
              <div className={styles.previewContent}>
                {post.caption && (
                  <div className={styles.caption}>{post.caption}</div>
                )}
                <div className={styles.mediaPreview}>
                  {post.media_urls.slice(0, 2).map((url, index) => (
                    <div key={index} className={styles.mediaItem}>
                      {post.media_types?.[index] === 'video' ? (
                        <div className={styles.videoPlaceholder}>
                          <div className={styles.playIcon}>▶</div>
                          <div className={styles.lockedOverlay}>
                            <Lock size={24} />
                          </div>
                        </div>
                      ) : (
                        <div className={styles.imagePlaceholder}>
                          <div className={styles.lockedOverlay}>
                            <Lock size={24} />
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                  {post.media_urls.length > 2 && (
                    <div className={styles.moreMedia}>
                      +{post.media_urls.length - 2} more
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Tip Amount Selection */}
          <div className={styles.tipSection}>
            <h3>Choose Tip Amount</h3>
            <div className={styles.presetAmounts}>
              {presetAmounts.map((amount, index) => (
                <button
                  key={index}
                  className={`${styles.amountButton} ${
                    selectedAmount === amount ? styles.selected : ''
                  }`}
                  onClick={() => handleAmountSelect(amount)}
                >
                  £{amount.toFixed(2)}
                  {index === 0 && <span className={styles.minimumLabel}>Minimum</span>}
                </button>
              ))}
            </div>
            
            <div className={styles.customAmount}>
              <label>Custom Amount</label>
              <div className={styles.customInput}>
                <span className={styles.currencySymbol}>£</span>
                <input
                  type="number"
                  value={customAmount}
                  onChange={(e) => handleCustomAmountChange(e.target.value)}
                  placeholder="Enter amount"
                  min={post.pay_per_post_price}
                  step="0.01"
                />
              </div>
            </div>
          </div>

          {/* Balance and Validation */}
          <div className={styles.balanceSection}>
            <div className={styles.balanceInfo}>
              <span>Your Balance:</span>
              <span className={styles.balanceAmount}>{userBalance.toLocaleString()} coins</span>
            </div>
            
            {!canAfford && (
              <div className={styles.warning}>
                <AlertCircle size={16} />
                <span>Insufficient balance. You need {(selectedAmountInCoins - userBalance).toLocaleString()} more coins.</span>
              </div>
            )}
            
            {!isMinimumMet && (
              <div className={styles.warning}>
                <AlertCircle size={16} />
                <span>Minimum tip amount is £{post.pay_per_post_price.toFixed(2)}</span>
              </div>
            )}
          </div>

          {/* Benefits */}
          <div className={styles.benefitsSection}>
            <h4>What you'll get:</h4>
            <ul className={styles.benefitsList}>
              <li>
                <Unlock size={16} />
                <span>Full access to this premium content</span>
              </li>
              <li>
                <Star size={16} />
                <span>Support the creator directly</span>
              </li>
              <li>
                <Eye size={16} />
                <span>View all media and content</span>
              </li>
            </ul>
          </div>
        </div>

        <div className={styles.footer}>
          <Button
            variant="outline"
            onClick={onClose}
            disabled={isProcessing}
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleConfirm}
            disabled={!canAfford || !isMinimumMet || isProcessing}
            className={styles.confirmButton}
          >
            {isProcessing ? (
              <React.Fragment>
                <div className={styles.spinner} />
                Processing...
              </React.Fragment>
            ) : (
              <React.Fragment>
                <CreditCard size={16} />
                Tip {selectedAmountInCoins.toLocaleString()} coins to Unlock
              </React.Fragment>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
