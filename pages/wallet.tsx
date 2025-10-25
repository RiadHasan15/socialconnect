"use client";

import React, { useState, useMemo } from "react";
import Head from "next/head";
import Link from "next/link";
import { Coins, ShoppingCart, TrendingUp, Download, Users, X, AlertCircle } from "lucide-react";

import { useAuth, CoinTransaction } from "../helpers/useAuth";
import { Button } from "../components/Button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/Tabs";
import { Skeleton } from "../components/Skeleton";
import { TransactionItem } from "../components/TransactionItem";
import { AuthGuard } from "../components/AuthGuard";
import { isUserCreator } from "../helpers/creatorStatusUtils";

import styles from "./wallet.module.css";

type TransactionFilter = "all" | "coins" | "subscriptions" | "tips";

const WalletPageSkeleton = () => (
  <div className={styles.container}>
    <div className={styles.header}>
      <Skeleton style={{ height: '2.5rem', width: '150px' }} />
    </div>
    <div className={styles.balanceCard}>
      <Skeleton style={{ height: '1.25rem', width: '120px', marginBottom: 'var(--spacing-2)' }} />
      <Skeleton style={{ height: '3rem', width: '200px', marginBottom: 'var(--spacing-4)' }} />
      <Skeleton style={{ height: '2.5rem', width: '140px' }} />
    </div>
    <div className={styles.transactionsSection}>
      <Skeleton style={{ height: '2rem', width: '180px', marginBottom: 'var(--spacing-4)' }} />
      <Skeleton style={{ height: '2.5rem', width: '100%', marginBottom: 'var(--spacing-4)' }} />
      <div className={styles.transactionList}>
        <Skeleton style={{ height: '4rem', width: '100%', marginBottom: 'var(--spacing-3)' }} />
        <Skeleton style={{ height: '4rem', width: '100%', marginBottom: 'var(--spacing-3)' }} />
        <Skeleton style={{ height: '4rem', width: '100%', marginBottom: 'var(--spacing-3)' }} />
      </div>
    </div>
  </div>
);

export default function WalletPage() {
  const { user, userProfile, isLoading, addCoins } = useAuth() || {};
  const [filter, setFilter] = useState<TransactionFilter>("all");
  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [withdrawMethod, setWithdrawMethod] = useState("bank");

  const filteredTransactions = useMemo(() => {
    if (!userProfile?.transactions) return [];
    if (filter === "all") {
      return userProfile.transactions;
    }
    
    switch (filter) {
      case "coins":
        return userProfile.transactions.filter((t) => t.type === "add" || t.type === "spend");
      case "subscriptions":
        return userProfile.transactions.filter((t) => t.type === "subscription" || t.type === "subscription_revenue");
      case "tips":
        return userProfile.transactions.filter((t) => t.description?.toLowerCase().includes("tip"));
      default:
        return userProfile.transactions;
    }
  }, [userProfile?.transactions, filter]);

  const monthlyRecurringRevenue = useMemo(() => {
    if (!userProfile?.is_creator || !userProfile?.activeSubscriptions) return 0;
    // Calculate MRR based on active subscriptions (this would come from backend in real app)
    return (userProfile.activeSubscriptions?.length || 0) * (userProfile.subscription_price || 0);
  }, [userProfile]);

  const handleWithdrawClick = () => {
    if (!userProfile?.subscriptionRevenue || userProfile.subscriptionRevenue <= 0) return;
    
    setWithdrawAmount(userProfile.subscriptionRevenue.toString());
    setShowWithdrawModal(true);
  };

  const handleWithdrawEarnings = async () => {
    if (!userProfile?.subscriptionRevenue || userProfile.subscriptionRevenue <= 0) return;
    
    setIsWithdrawing(true);
    try {
      // In a real app, this would be a withdrawal to bank account
      // For now, we'll simulate converting earnings to coins
      if (!addCoins) {
        throw new Error('Coins service not available');
      }
      await addCoins(
        Math.floor(userProfile.subscriptionRevenue), 
        "Withdrawal of subscription earnings to coins"
      );
      
      // In real app, would update subscription revenue to 0 via API
      console.log("Earnings withdrawn successfully");
      setShowWithdrawModal(false);
    } catch (error) {
      console.error("Withdrawal failed:", error);
    } finally {
      setIsWithdrawing(false);
    }
  };

  if (isLoading) {
    return <WalletPageSkeleton />;
  }

  if (!user) {
    return (
      <div className={styles.container}>
        <p>Please log in to view your wallet.</p>
        <Link href="/login">
          <Button>Login</Button>
        </Link>
      </div>
    );
  }

  return (
    <AuthGuard>
      <Head>
        <title>Wallet - Tip</title>
        <meta name="description" content="View your coin balance, subscription earnings, and transaction history." />
      </Head>
      <div className={styles.container}>
        <header className={styles.header}>
          <h1>My Wallet</h1>
        </header>

        <div className={styles.balanceGrid}>
          <section className={styles.balanceCard}>
            <p className={styles.balanceLabel}>Coin Balance</p>
            <div className={styles.balanceAmount}>
              <Coins className={styles.coinIcon} />
              <span>{(userProfile?.coin_balance || 0).toLocaleString()}</span>
            </div>
            <Button asChild size="md">
              <Link href="/shop">
                <ShoppingCart />
                Buy Coins
              </Link>
            </Button>
          </section>

          {isUserCreator(user, userProfile) && (
            <section className={styles.balanceCard}>
              <p className={styles.balanceLabel}>Subscription Earnings</p>
              <div className={styles.balanceAmount}>
                <TrendingUp className={styles.coinIcon} />
                <span>£{(userProfile?.subscriptionRevenue || 0).toFixed(2)}</span>
              </div>
              <Button 
                size="md" 
                onClick={handleWithdrawClick}
                disabled={!userProfile?.subscriptionRevenue || userProfile.subscriptionRevenue <= 0}
              >
                <Download />
                Withdraw
              </Button>
            </section>
          )}

          {isUserCreator(user, userProfile) && (
            <section className={styles.balanceCard}>
              <p className={styles.balanceLabel}>Monthly Recurring Revenue</p>
              <div className={styles.balanceAmount}>
                <Users className={styles.coinIcon} />
                <span>£{monthlyRecurringRevenue.toFixed(2)}</span>
              </div>
              <p className={styles.subscriberCount}>
                {userProfile?.activeSubscriptions?.length || 0} active subscribers
              </p>
            </section>
          )}
        </div>

        <section className={styles.transactionsSection}>
          <h2>Transaction History</h2>
          <Tabs value={filter} onValueChange={(value) => setFilter(value as TransactionFilter)} className={styles.tabs}>
            <TabsList>
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="coins">Coins</TabsTrigger>
              <TabsTrigger value="subscriptions">Subscriptions</TabsTrigger>
              <TabsTrigger value="tips">Tips</TabsTrigger>
            </TabsList>
            <TabsContent value={filter} className={styles.tabContent}>
              <div className={styles.transactionList}>
                {filteredTransactions.length > 0 ? (
                  filteredTransactions.map((transaction: CoinTransaction) => (
                    <TransactionItem key={transaction.id} transaction={transaction} />
                  ))
                ) : (
                  <div className={styles.emptyState}>
                    <p>No transactions found for this filter.</p>
                  </div>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </section>
      </div>

      {/* Withdrawal Modal */}
      {showWithdrawModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <div className={styles.modalHeader}>
              <h3>Withdraw Earnings</h3>
              <button 
                className={styles.closeButton}
                onClick={() => setShowWithdrawModal(false)}
              >
                <X size={20} />
              </button>
            </div>
            
            <div className={styles.modalContent}>
              <div className={styles.withdrawInfo}>
                <div className={styles.availableBalance}>
                  <p>Available Balance</p>
                  <span className={styles.balanceAmount}>£{(userProfile?.subscriptionRevenue || 0).toFixed(2)}</span>
                </div>
                
                <div className={styles.withdrawForm}>
                  <label htmlFor="withdrawAmount">Withdrawal Amount</label>
                  <div className={styles.amountInput}>
                    <span className={styles.currencySymbol}>£</span>
                    <input
                      id="withdrawAmount"
                      type="number"
                      value={withdrawAmount}
                      onChange={(e) => setWithdrawAmount(e.target.value)}
                      placeholder="0.00"
                      min="0"
                      max={userProfile?.subscriptionRevenue || 0}
                      step="0.01"
                    />
                  </div>
                  
                  <label htmlFor="withdrawMethod">Withdrawal Method</label>
                  <select
                    id="withdrawMethod"
                    value={withdrawMethod}
                    onChange={(e) => setWithdrawMethod(e.target.value)}
                    className={styles.methodSelect}
                  >
                    <option value="bank">Bank Transfer</option>
                    <option value="paypal">PayPal</option>
                    <option value="crypto">Cryptocurrency</option>
                  </select>
                </div>
                
                <div className={styles.withdrawWarning}>
                  <AlertCircle size={16} />
                  <p>Withdrawals may take 3-5 business days to process. A 2.5% processing fee applies.</p>
                </div>
              </div>
            </div>
            
            <div className={styles.modalFooter}>
              <Button 
                variant="outline" 
                onClick={() => setShowWithdrawModal(false)}
                disabled={isWithdrawing}
              >
                Cancel
              </Button>
              <Button 
                onClick={handleWithdrawEarnings}
                disabled={!withdrawAmount || parseFloat(withdrawAmount) <= 0 || isWithdrawing}
              >
                {isWithdrawing ? "Processing..." : "Confirm Withdrawal"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </AuthGuard>
  );
}