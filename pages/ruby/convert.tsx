"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '../../helpers/useAuth';
import { ReferralRubyService } from '../../helpers/referralRubyService';
import { toast } from 'sonner';
import { ArrowLeft, Coins, Gem, AlertCircle, CheckCircle } from 'lucide-react';
import { Button } from '../../components/Button';
import styles from './convert.module.css';

interface ConversionQuote {
  rubies_to_convert: number;
  gold_estimate: number;
  conversion_rate: number;
  fee_amount: number;
  net_gold: number;
  min_rubies: number;
  remaining_daily_cap: number;
}

interface RubyBalance {
  balance: number;
  total_earned: number;
  total_spent: number;
}

const RubyConvertPage = () => {
  const router = useRouter();
  const auth = useAuth();
  const user = auth?.user;
  
  const [rubyBalance, setRubyBalance] = useState<RubyBalance | null>(null);
  const [conversionQuote, setConversionQuote] = useState<ConversionQuote | null>(null);
  const [rubiesToConvert, setRubiesToConvert] = useState<number>(100);
  const [isLoading, setIsLoading] = useState(true);
  const [isConverting, setIsConverting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user?.id) {
      loadData();
    }
  }, [user?.id]);

  const loadData = async () => {
    if (!user?.id) return;
    
    setIsLoading(true);
    setError(null);
    
    try {
      const rubyService = new ReferralRubyService();
      
      // Load ruby balance
      const balance = await rubyService.getRubyBalance();
      setRubyBalance(balance);
      
      // Load conversion quote
      await loadConversionQuote();
      
    } catch (err) {
      console.error('Error loading data:', err);
      setError('Failed to load your ruby balance');
    } finally {
      setIsLoading(false);
    }
  };

  const loadConversionQuote = async () => {
    if (!user?.id || rubiesToConvert <= 0) return;
    
    try {
      const rubyService = new ReferralRubyService();
      const rates = await rubyService.getConversionRates();
      
      // Calculate quote from rates
      const conversionRate = rates.ruby_to_coin_rate;
      const feePercentage = rates.conversion_fee_percentage / 100;
      const goldEstimate = Math.floor(rubiesToConvert * conversionRate);
      const feeAmount = Math.floor(goldEstimate * feePercentage);
      const netGold = goldEstimate - feeAmount;
      
      const quote: ConversionQuote = {
        rubies_to_convert: rubiesToConvert,
        gold_estimate: goldEstimate,
        conversion_rate: conversionRate,
        fee_amount: feeAmount,
        net_gold: netGold,
        min_rubies: rates.minimum_conversion_amount,
        remaining_daily_cap: rates.maximum_daily_conversion || 1000000 // Default high value if not set
      };
      
      setConversionQuote(quote);
    } catch (err) {
      console.error('Error loading conversion quote:', err);
      setConversionQuote(null);
    }
  };

  useEffect(() => {
    if (rubiesToConvert > 0) {
      loadConversionQuote();
    }
  }, [rubiesToConvert, user?.id]);

  const handleConvert = async () => {
    if (!user?.id || !conversionQuote) return;
    
    setIsConverting(true);
    setError(null);
    
    try {
      const rubyService = new ReferralRubyService();
      const result = await rubyService.convertRubiesToCoins(rubiesToConvert);
      
      if (result.success) {
        toast.success(`Successfully converted ${result.rubies_converted} rubies to ${result.coins_received} coins!`);
        
        // Refresh data
        await loadData();
        
        // Reset form
        setRubiesToConvert(100);
        setConversionQuote(null);
      } else {
        setError(result.error || 'Conversion failed');
      }
    } catch (err) {
      console.error('Error converting rubies:', err);
      setError('Failed to convert rubies. Please try again.');
    } finally {
      setIsConverting(false);
    }
  };

  const handleAmountChange = (amount: number) => {
    setRubiesToConvert(amount);
    setError(null);
  };

  if (isLoading) {
    return (
      <div className={styles.container}>
        <div className={styles.loading}>
          <div className={styles.spinner}></div>
          <p>Loading your ruby balance...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <Button
          variant="ghost"
          onClick={() => router.back()}
          className={styles.backButton}
        >
          <ArrowLeft size={20} />
          Back
        </Button>
        <h1 className={styles.title}>
          <Gem className={styles.titleIcon} />
          Convert Rubies to Coins
        </h1>
      </div>

      {error && (
        <div className={styles.errorAlert}>
          <AlertCircle size={20} />
          <span>{error}</span>
        </div>
      )}

      {/* Ruby Balance Card */}
      <div className={styles.balanceCard}>
        <div className={styles.balanceHeader}>
          <h3>💎 Your Ruby Balance</h3>
        </div>
        <div className={styles.balanceContent}>
          <div className={styles.balanceAmount}>
            {rubyBalance?.balance || 0}
          </div>
          <div className={styles.balanceLabel}>Available Rubies</div>
          <div className={styles.balanceStats}>
            <div className={styles.stat}>
              <span>Lifetime Earned: {rubyBalance?.total_earned || 0}</span>
            </div>
            <div className={styles.stat}>
              <span>Lifetime Spent: {rubyBalance?.total_spent || 0}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Conversion Form */}
      <div className={styles.conversionCard}>
        <div className={styles.conversionHeader}>
          <h3>🔄 Convert to Coins</h3>
          <p>Convert your rubies to coins that can be used throughout the platform</p>
        </div>

        <div className={styles.conversionForm}>
          <div className={styles.inputGroup}>
            <label htmlFor="rubyAmount" className={styles.inputLabel}>
              Amount to Convert
            </label>
            <div className={styles.inputWrapper}>
              <input
                id="rubyAmount"
                type="number"
                value={rubiesToConvert}
                onChange={(e) => handleAmountChange(parseInt(e.target.value) || 0)}
                className={styles.amountInput}
                min="1"
                max={rubyBalance?.balance || 0}
                placeholder="Enter amount"
              />
              <span className={styles.inputSuffix}>Rubies</span>
            </div>
          </div>

          {/* Quick Amount Buttons */}
          <div className={styles.quickAmounts}>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleAmountChange(100)}
              disabled={!rubyBalance?.balance || rubyBalance.balance < 100}
            >
              100
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleAmountChange(500)}
              disabled={!rubyBalance?.balance || rubyBalance.balance < 500}
            >
              500
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleAmountChange(1000)}
              disabled={!rubyBalance?.balance || rubyBalance.balance < 1000}
            >
              1,000
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleAmountChange(rubyBalance?.balance || 0)}
              disabled={!rubyBalance?.balance || rubyBalance.balance < 1}
            >
              All
            </Button>
          </div>

          {/* Conversion Quote */}
          {conversionQuote && rubiesToConvert > 0 && (
            <div className={styles.quoteCard}>
              <div className={styles.quoteHeader}>
                <h4>Conversion Preview</h4>
              </div>
              <div className={styles.quoteContent}>
                <div className={styles.quoteRow}>
                  <span>Rubies to Convert:</span>
                  <span>{conversionQuote.rubies_to_convert}</span>
                </div>
                <div className={styles.quoteRow}>
                  <span>Conversion Rate:</span>
                  <span>1 Ruby = {conversionQuote.conversion_rate} Coins</span>
                </div>
                {conversionQuote.fee_amount > 0 && (
                  <div className={styles.quoteRow}>
                    <span>Fee:</span>
                    <span>-{conversionQuote.fee_amount} Rubies</span>
                  </div>
                )}
                <div className={styles.quoteRowTotal}>
                  <span>You'll Receive:</span>
                  <span className={styles.totalAmount}>
                    <Coins size={16} />
                    {conversionQuote.net_gold} Coins
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Convert Button */}
          <div className={styles.convertSection}>
            {rubiesToConvert >= (conversionQuote?.min_rubies || 1) && 
             rubiesToConvert <= (conversionQuote?.remaining_daily_cap || Infinity) && 
             (rubyBalance?.balance || 0) >= rubiesToConvert ? (
              <Button
                onClick={handleConvert}
                disabled={isConverting || !conversionQuote}
                className={styles.convertButton}
                size="lg"
              >
                {isConverting ? (
                  <>
                    <div className={styles.spinner}></div>
                    Converting...
                  </>
                ) : (
                  <>
                    <Coins size={20} />
                    Convert to {conversionQuote?.net_gold || 0} Coins
                  </>
                )}
              </Button>
            ) : (
              <div className={styles.convertError}>
                {rubiesToConvert < (conversionQuote?.min_rubies || 1) && 
                  `Minimum conversion: ${conversionQuote?.min_rubies || 1} Rubies`}
                {rubiesToConvert > (conversionQuote?.remaining_daily_cap || Infinity) && 
                  `Exceeds daily limit. Remaining: ${conversionQuote?.remaining_daily_cap || 0} Rubies`}
                {(rubyBalance?.balance || 0) < rubiesToConvert && 
                  `Insufficient Rubies. You have: ${rubyBalance?.balance || 0}`}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Information Card */}
      <div className={styles.infoCard}>
        <div className={styles.infoHeader}>
          <CheckCircle size={20} />
          <h4>How Ruby Conversion Works</h4>
        </div>
        <div className={styles.infoContent}>
          <ul>
            <li>Convert your earned rubies into coins that can be used throughout the platform</li>
            <li>Conversion rates may vary based on current market conditions</li>
            <li>There may be a small conversion fee applied</li>
            <li>Daily conversion limits apply to prevent abuse</li>
            <li>All conversions are final and cannot be reversed</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default RubyConvertPage;
