import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../helpers/useAuth';
import QuestCurrencyService from '../helpers/questCurrencyService';
import type { CurrencyBalance, CurrencyTransaction, ConversionQuote } from '../types/quest-system';
import { toast } from 'sonner';
// Simple debounce implementation
const debounce = (func: Function, delay: number) => {
  let timeoutId: NodeJS.Timeout;
  return (...args: any[]) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func.apply(null, args), delay);
  };
};
import styles from '../styles/CurrencyWallet.module.css';

const CurrencyWallet: React.FC = () => {
  const auth = useAuth();
  const user = auth?.user;
  
  const [balance, setBalance] = useState<CurrencyBalance | null>(null);
  const [transactions, setTransactions] = useState<CurrencyTransaction[]>([]);
  const [rubiesToConvert, setRubiesToConvert] = useState<number>(1000);
  const [quote, setQuote] = useState<ConversionQuote | null>(null);
  const [loading, setLoading] = useState(true);
  const [converting, setConverting] = useState(false);
  const [loadingQuote, setLoadingQuote] = useState(false);

  useEffect(() => {
    if (user) {
      loadWalletData();
    } else {
      setLoading(false);
    }
  }, [user]);

  const loadWalletData = async () => {
    if (!user) return;
    
    try {
      setLoading(true);
      
      const [balanceData, transactionsData] = await Promise.all([
        QuestCurrencyService.getUserBalance(user.id),
        QuestCurrencyService.getUserTransactions(user.id, 20)
      ]);
      
      setBalance(balanceData);
      setTransactions(transactionsData);
    } catch (error) {
      console.error('Error loading wallet data:', error);
      toast.error('Failed to load wallet data');
    } finally {
      setLoading(false);
    }
  };

  const fetchQuote = async (rubies: number) => {
    if (rubies <= 0) {
      setQuote(null);
      return;
    }

    try {
      setLoadingQuote(true);
      
      const response = await fetch(`/api/currency/quote?rubies=${rubies}`);
      const quoteData = await response.json();
      
      if (response.ok) {
        setQuote(quoteData);
      } else {
        console.error('Quote error:', quoteData.error);
        setQuote(null);
      }
    } catch (error) {
      console.error('Error fetching quote:', error);
      setQuote(null);
    } finally {
      setLoadingQuote(false);
    }
  };

  // Debounced quote fetching
  const debouncedFetchQuote = useCallback(
    debounce((rubies: number) => {
      fetchQuote(rubies);
    }, 500),
    []
  );

  useEffect(() => {
    if (rubiesToConvert > 0) {
      debouncedFetchQuote(rubiesToConvert);
    } else {
      setQuote(null);
    }
  }, [rubiesToConvert, debouncedFetchQuote]);

  const handleConvert = async () => {
    if (!user || !quote || converting) return;

    try {
      setConverting(true);
      
      const response = await fetch('/api/currency/convert', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ rubies_to_convert: rubiesToConvert })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Conversion failed');
      }

      toast.success(`Successfully converted ${result.rubies_spent} Rubies to ${result.gold_received} Gold!`);
      
      // Update balance
      setBalance(result.new_balances);
      
      // Reload transactions
      const updatedTransactions = await QuestCurrencyService.getUserTransactions(user.id, 20);
      setTransactions(updatedTransactions);
      
      // Reset conversion amount
      setRubiesToConvert(1000);
      
    } catch (error) {
      console.error('Error converting currency:', error);
      toast.error(error instanceof Error ? error.message : 'Conversion failed');
    } finally {
      setConverting(false);
    }
  };

  const formatTransactionType = (type: string) => {
    switch (type) {
      case 'quest_reward':
        return 'Quest Reward';
      case 'conversion_r2g':
        return 'Rubies → Gold';
      case 'admin_adjust':
        return 'Admin Adjustment';
      case 'spend':
        return 'Purchase';
      case 'rollback':
        return 'Rollback';
      default:
        return type;
    }
  };

  const getTransactionIcon = (type: string, currency: string, amount: number) => {
    if (type === 'quest_reward') return '🎯';
    if (type === 'conversion_r2g') {
      return currency === 'rubies' ? '�➡️' : '➡️🪙';
    }
    if (amount > 0) return '➕';
    return '➖';
  };

  if (!user) {
    return (
      <div className={styles.container}>
        <div className={styles.loginPrompt}>
          <h2>Currency Wallet</h2>
          <p>Please log in to view your currency wallet and convert Rubies to Gold.</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className={styles.container}>
        <div className={styles.loading}>Loading wallet...</div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>Currency Wallet</h1>
        <p className={styles.subtitle}>Manage your Rubies and Gold currencies</p>
      </div>

      {/* Balance Cards */}
      <div className={styles.balanceGrid}>
        <div className={styles.balanceCard + ' ' + styles.rubiesCard}>
          <div className={styles.balanceIcon}>💎</div>
          <div className={styles.balanceContent}>
            <div className={styles.balanceLabel}>Rubies</div>
            <div className={styles.balanceAmount}>
              {balance?.rubies?.toLocaleString() || '0'}
            </div>
            <div className={styles.balanceDesc}>Earned from quests</div>
          </div>
        </div>

        <div className={styles.balanceCard + ' ' + styles.goldCard}>
          <div className={styles.balanceIcon}>🪙</div>
          <div className={styles.balanceContent}>
            <div className={styles.balanceLabel}>Gold</div>
            <div className={styles.balanceAmount}>
              {balance?.gold?.toLocaleString() || '0'}
            </div>
            <div className={styles.balanceDesc}>Premium currency</div>
          </div>
        </div>
      </div>

      {/* Currency Converter */}
      <div className={styles.converterSection}>
        <h2 className={styles.sectionTitle}>Convert Rubies to Gold</h2>
        
        <div className={styles.converter}>
          <div className={styles.converterInput}>
            <label htmlFor="rubies-input" className={styles.inputLabel}>
              Amount of Rubies to Convert
            </label>
            <input
              id="rubies-input"
              type="number"
              value={rubiesToConvert}
              onChange={(e) => setRubiesToConvert(Math.max(0, parseInt(e.target.value) || 0))}
              className={styles.numberInput}
              min="0"
              step="100"
            />
          </div>

          {loadingQuote ? (
            <div className={styles.quoteLoading}>Calculating quote...</div>
          ) : quote ? (
            <div className={styles.quote}>
              <div className={styles.quoteHeader}>
                <span className={styles.quoteTitle}>Conversion Quote</span>
                <span className={styles.quoteMode}>({quote.mode} mode)</span>
              </div>
              
              <div className={styles.quoteDetails}>
                <div className={styles.quoteRow}>
                  <span>� {rubiesToConvert.toLocaleString()} Rubies</span>
                  <span>→</span>
                  <span>🪙 {quote.gold_estimate.toLocaleString()} Gold</span>
                </div>
                
                <div className={styles.quoteRate}>
                  Rate: {quote.effective_rate_gold_per_1000} Gold per 1,000 Rubies
                </div>
                
                <div className={styles.quoteLimits}>
                  <div className={styles.limitItem}>
                    <span>Minimum: {quote.min_rubies.toLocaleString()} Rubies</span>
                  </div>
                  <div className={styles.limitItem}>
                    <span>Daily Remaining: {quote.remaining_daily_cap.toLocaleString()} Rubies</span>
                  </div>
                </div>
              </div>

              {rubiesToConvert >= quote.min_rubies && 
               rubiesToConvert <= quote.remaining_daily_cap && 
               (balance?.rubies || 0) >= rubiesToConvert ? (
                <button
                  onClick={handleConvert}
                  disabled={converting}
                  className={styles.convertButton}
                >
                  {converting ? 'Converting...' : `Convert to ${quote.gold_estimate} Gold`}
                </button>
              ) : (
                <div className={styles.convertError}>
                  {rubiesToConvert < quote.min_rubies && 
                    `Minimum conversion: ${quote.min_rubies} Rubies`}
                  {rubiesToConvert > quote.remaining_daily_cap && 
                    `Exceeds daily limit. Remaining: ${quote.remaining_daily_cap} Rubies`}
                  {(balance?.rubies || 0) < rubiesToConvert && 
                    `Insufficient Rubies. You have: ${balance?.rubies || 0}`}
                </div>
              )}
            </div>
          ) : rubiesToConvert > 0 ? (
            <div className={styles.quoteError}>Unable to get conversion quote</div>
          ) : null}
        </div>
      </div>

      {/* Transaction History */}
      <div className={styles.transactionsSection}>
        <h2 className={styles.sectionTitle}>Recent Transactions</h2>
        
        {transactions.length === 0 ? (
          <div className={styles.noTransactions}>
            No transactions yet. Complete quests to earn Rubies!
          </div>
        ) : (
          <div className={styles.transactionsList}>
            {transactions.map((tx) => (
              <div key={tx.id} className={styles.transactionItem}>
                <div className={styles.transactionIcon}>
                  {getTransactionIcon(tx.type, tx.currency, tx.amount)}
                </div>
                
                <div className={styles.transactionContent}>
                  <div className={styles.transactionType}>
                    {formatTransactionType(tx.type)}
                  </div>
                  <div className={styles.transactionDate}>
                    {new Date(tx.created_at).toLocaleString()}
                  </div>
                </div>
                
                <div className={`${styles.transactionAmount} ${tx.amount > 0 ? styles.positive : styles.negative}`}>
                  {tx.amount > 0 ? '+' : ''}
                  {QuestCurrencyService.formatCurrency(Math.abs(tx.amount), tx.currency as 'rubies' | 'gold')}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default CurrencyWallet;