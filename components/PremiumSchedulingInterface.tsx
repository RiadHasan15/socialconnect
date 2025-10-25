"use client";

import React, { useState, useEffect } from 'react';
import { Calendar, Clock, Percent, Tag, AlertCircle, CheckCircle, X } from 'lucide-react';
import { Button } from './Button';
import { Input } from './Input';
import { Badge } from './Badge';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './Select';
import { 
  Form, 
  FormItem, 
  FormLabel, 
  FormControl, 
  FormDescription, 
  FormMessage
} from './Form';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import styles from './PremiumSchedulingInterface.module.css';

interface SchedulingOptions {
  scheduled_at?: Date;
  expires_at?: Date;
  offer_type: 'none' | 'early_bird' | 'flash_sale' | 'limited_time';
  discount_percentage: number;
  offer_starts_at?: Date;
  offer_ends_at?: Date;
}

interface PremiumSchedulingInterfaceProps {
  initialPrice: number;
  onSchedulingChange: (options: SchedulingOptions) => void;
  onClose?: () => void;
  className?: string;
}

const offerTypes = [
  { value: 'none', label: 'No Offer', description: 'Regular pricing' },
  { value: 'early_bird', label: 'Early Bird', description: 'Discount for early purchasers' },
  { value: 'flash_sale', label: 'Flash Sale', description: 'Limited time discount' },
  { value: 'limited_time', label: 'Limited Time', description: 'Time-sensitive offer' }
];

export const PremiumSchedulingInterface: React.FC<PremiumSchedulingInterfaceProps> = React.memo(({
  initialPrice,
  onSchedulingChange,
  onClose,
  className = ""
}) => {
  const [showScheduling, setShowScheduling] = useState(false);
  const [showOffers, setShowOffers] = useState(false);
  const [schedulingOptions, setSchedulingOptions] = useState<SchedulingOptions>({
    offer_type: 'none',
    discount_percentage: 0
  });
  const [error, setError] = useState<string | null>(null);

  const form = useForm<SchedulingOptions>({
    defaultValues: {
      offer_type: 'none',
      discount_percentage: 0
    }
  });

  const watchOfferType = form.watch('offer_type');
  const watchDiscountPercentage = form.watch('discount_percentage');

  // Calculate discounted price
  const discountedPrice = watchOfferType !== 'none' && watchDiscountPercentage > 0
    ? initialPrice * (1 - watchDiscountPercentage / 100)
    : initialPrice;

  const savingsAmount = initialPrice - discountedPrice;

  // Update parent component when options change
  useEffect(() => {
    try {
      onSchedulingChange(schedulingOptions);
      setError(null);
    } catch (err) {
      console.error('Error updating scheduling options:', err);
      setError('Failed to update scheduling options');
    }
  }, [schedulingOptions, onSchedulingChange]);

  const handleSchedulingToggle = (enabled: boolean) => {
    setShowScheduling(enabled);
    if (!enabled) {
      setSchedulingOptions(prev => ({
        ...prev,
        scheduled_at: undefined
      }));
    }
  };

  const handleOffersToggle = (enabled: boolean) => {
    setShowOffers(enabled);
    if (!enabled) {
      setSchedulingOptions(prev => ({
        ...prev,
        offer_type: 'none',
        discount_percentage: 0,
        offer_starts_at: undefined,
        offer_ends_at: undefined
      }));
      form.setValue('offer_type', 'none');
      form.setValue('discount_percentage', 0);
    }
  };

  const handleScheduleDateChange = (date: string) => {
    const scheduledDate = date ? new Date(date) : undefined;
    setSchedulingOptions(prev => ({
      ...prev,
      scheduled_at: scheduledDate
    }));
  };

  const handleExpiryDateChange = (date: string) => {
    const expiryDate = date ? new Date(date) : undefined;
    setSchedulingOptions(prev => ({
      ...prev,
      expires_at: expiryDate
    }));
  };

  const handleOfferStartChange = (date: string) => {
    const startDate = date ? new Date(date) : undefined;
    setSchedulingOptions(prev => ({
      ...prev,
      offer_starts_at: startDate
    }));
  };

  const handleOfferEndChange = (date: string) => {
    const endDate = date ? new Date(date) : undefined;
    setSchedulingOptions(prev => ({
      ...prev,
      offer_ends_at: endDate
    }));
  };

  const handleOfferTypeChange = (type: string) => {
    const offerType = type as SchedulingOptions['offer_type'];
    setSchedulingOptions(prev => ({
      ...prev,
      offer_type: offerType
    }));
  };

  const handleDiscountChange = (percentage: number) => {
    setSchedulingOptions(prev => ({
      ...prev,
      discount_percentage: percentage
    }));
  };

  const validateScheduling = () => {
    if (showScheduling && schedulingOptions.scheduled_at) {
      const now = new Date();
      if (schedulingOptions.scheduled_at <= now) {
        toast.error('Scheduled time must be in the future');
        return false;
      }
    }

    if (showOffers && schedulingOptions.offer_type !== 'none') {
      if (schedulingOptions.discount_percentage <= 0 || schedulingOptions.discount_percentage > 100) {
        toast.error('Discount percentage must be between 1% and 100%');
        return false;
      }

      if (schedulingOptions.offer_starts_at && schedulingOptions.offer_ends_at) {
        if (schedulingOptions.offer_starts_at >= schedulingOptions.offer_ends_at) {
          toast.error('Offer end time must be after start time');
          return false;
        }
      }
    }

    return true;
  };

  const getOfferBadgeColor = (type: string) => {
    switch (type) {
      case 'early_bird': return 'bg-green-100 text-green-800';
      case 'flash_sale': return 'bg-red-100 text-red-800';
      case 'limited_time': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getOfferIcon = (type: string) => {
    switch (type) {
      case 'early_bird': return '🐦';
      case 'flash_sale': return '⚡';
      case 'limited_time': return '⏰';
      default: return '💰';
    }
  };

  // Add error boundary for the component
  if (error) {
    return (
      <div className={`${styles.container} ${className}`}>
        <div className={styles.errorMessage}>
          <AlertCircle size={16} />
          <span>Something went wrong with the scheduling interface. Please try again.</span>
        </div>
      </div>
    );
  }

  return (
    <div className={`${styles.container} ${className}`}>
      <div className={styles.header}>
        <h3 className={styles.title}>Premium Post Options</h3>
        {onClose && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className={styles.closeButton}
          >
            <X size={16} />
          </Button>
        )}
      </div>

      {error && (
        <div className={styles.errorMessage}>
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      <div className={styles.sections}>
        {/* Scheduling Section */}
        <div className={styles.section}>
          <div className={styles.sectionHeader}>
            <div className={styles.sectionTitle}>
              <Calendar size={20} />
              <span>Post Scheduling</span>
            </div>
            <Button
              variant={showScheduling ? "primary" : "outline"}
              size="sm"
              onClick={() => handleSchedulingToggle(!showScheduling)}
            >
              {showScheduling ? 'Enabled' : 'Enable'}
            </Button>
          </div>

          {showScheduling && (
            <div className={styles.sectionContent}>
              <div className={styles.inputGroup}>
                <label className={styles.label}>
                  <Clock size={16} />
                  Schedule for
                </label>
                <Input
                  type="datetime-local"
                  onChange={(e) => handleScheduleDateChange(e.target.value)}
                  min={new Date().toISOString().slice(0, 16)}
                  className={styles.dateInput}
                />
              </div>

              <div className={styles.inputGroup}>
                <label className={styles.label}>
                  <AlertCircle size={16} />
                  Expires at (optional)
                </label>
                <Input
                  type="datetime-local"
                  onChange={(e) => handleExpiryDateChange(e.target.value)}
                  min={schedulingOptions.scheduled_at?.toISOString().slice(0, 16) || new Date().toISOString().slice(0, 16)}
                  className={styles.dateInput}
                />
              </div>

              {schedulingOptions.scheduled_at && (
                <div className={styles.scheduledInfo}>
                  <CheckCircle size={16} className={styles.checkIcon} />
                  <span>Post will be published on {schedulingOptions.scheduled_at.toLocaleString()}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Time-Limited Offers Section */}
        <div className={styles.section}>
          <div className={styles.sectionHeader}>
            <div className={styles.sectionTitle}>
              <Tag size={20} />
              <span>Time-Limited Offers</span>
            </div>
            <Button
              variant={showOffers ? "primary" : "outline"}
              size="sm"
              onClick={() => handleOffersToggle(!showOffers)}
            >
              {showOffers ? 'Enabled' : 'Enable'}
            </Button>
          </div>

          {showOffers && (
            <div className={styles.sectionContent}>
              <div className={styles.inputGroup}>
                <label className={styles.label}>
                  <Tag size={16} />
                  Offer Type
                </label>
                <Select
                  value={watchOfferType}
                  onValueChange={handleOfferTypeChange}
                >
                  <SelectTrigger className={styles.selectTrigger}>
                    <SelectValue placeholder="Select offer type" />
                  </SelectTrigger>
                  <SelectContent>
                    {offerTypes.map((type, index) => (
                      <SelectItem key={`${type.value}-${index}`} value={type.value}>
                        <div className={styles.offerOption}>
                          <span className={styles.offerIcon}>{getOfferIcon(type.value)}</span>
                          <div>
                            <div className={styles.offerLabel}>{type.label}</div>
                            <div className={styles.offerDescription}>{type.description}</div>
                          </div>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {watchOfferType !== 'none' && (
                <>
                  <div className={styles.inputGroup}>
                    <label className={styles.label}>
                      <Percent size={16} />
                      Discount Percentage
                    </label>
                    <div className={styles.discountInput}>
                      <Input
                        type="number"
                        min="1"
                        max="100"
                        value={watchDiscountPercentage}
                        onChange={(e) => handleDiscountChange(Number(e.target.value))}
                        className={styles.percentageInput}
                      />
                      <span className={styles.percentageSymbol}>%</span>
                    </div>
                  </div>

                  <div className={styles.inputGroup}>
                    <label className={styles.label}>
                      <Clock size={16} />
                      Offer Starts
                    </label>
                    <Input
                      type="datetime-local"
                      onChange={(e) => handleOfferStartChange(e.target.value)}
                      min={new Date().toISOString().slice(0, 16)}
                      className={styles.dateInput}
                    />
                  </div>

                  <div className={styles.inputGroup}>
                    <label className={styles.label}>
                      <Clock size={16} />
                      Offer Ends
                    </label>
                    <Input
                      type="datetime-local"
                      onChange={(e) => handleOfferEndChange(e.target.value)}
                      min={schedulingOptions.offer_starts_at?.toISOString().slice(0, 16) || new Date().toISOString().slice(0, 16)}
                      className={styles.dateInput}
                    />
                  </div>

                  {/* Price Preview */}
                  <div className={styles.pricePreview}>
                    <div className={styles.priceRow}>
                      <span>Original Price:</span>
                      <span className={styles.originalPrice}>£{initialPrice.toFixed(2)}</span>
                    </div>
                    <div className={styles.priceRow}>
                      <span>Discounted Price:</span>
                      <span className={styles.discountedPrice}>£{discountedPrice.toFixed(2)}</span>
                    </div>
                    <div className={styles.priceRow}>
                      <span>Savings:</span>
                      <span className={styles.savings}>£{savingsAmount.toFixed(2)}</span>
                    </div>
                  </div>

                  {/* Offer Badge Preview */}
                  <div className={styles.badgePreview}>
                    <span className={styles.badgeLabel}>Preview:</span>
                    <Badge className={`${styles.offerBadge} ${getOfferBadgeColor(watchOfferType)}`}>
                      {getOfferIcon(watchOfferType)} {watchDiscountPercentage}% OFF
                    </Badge>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Summary */}
      {(showScheduling || showOffers) && (
        <div className={styles.summary}>
          <h4 className={styles.summaryTitle}>Summary</h4>
          <div className={styles.summaryContent}>
            {showScheduling && schedulingOptions.scheduled_at && (
              <div className={styles.summaryItem}>
                <Calendar size={16} />
                <span>Scheduled for {schedulingOptions.scheduled_at.toLocaleString()}</span>
              </div>
            )}
            {showOffers && watchOfferType !== 'none' && (
              <div className={styles.summaryItem}>
                <Tag size={16} />
                <span>{offerTypes.find(t => t.value === watchOfferType)?.label} - {watchDiscountPercentage}% off</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
});
