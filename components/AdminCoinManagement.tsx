"use client";

import React, { useState, useEffect } from 'react';
import { Search, Plus, Minus, Coins, User, AlertCircle, CheckCircle, X } from 'lucide-react';
import { Button } from './Button';
import { Input } from './Input';
import { Card } from './Card';
import { supabase } from '../supabase/client';
import styles from './AdminCoinManagement.module.css';

interface UserProfile {
  id: string;
  username: string;
  display_name: string;
  email: string;
  coin_balance: number;
  avatar_url?: string;
}

interface CoinTransaction {
  id: string;
  type: 'add' | 'deduct';
  amount: number;
  reason: string;
  admin_id: string;
  created_at: string;
}

export const AdminCoinManagement = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [actionType, setActionType] = useState<'add' | 'deduct'>('add');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const searchUsers = async (query: string) => {
    if (query.length < 2) {
      setUsers([]);
      return;
    }

    setLoading(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;

      const response = await fetch('/api/admin/search-users', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ query })
      });

      if (response.ok) {
        const data = await response.json();
        setUsers(data.users || []);
      } else {
        console.error('Failed to search users');
        setUsers([]);
      }
    } catch (error) {
      console.error('Error searching users:', error);
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      searchUsers(searchTerm);
    }, 300);

    return () => clearTimeout(debounceTimer);
  }, [searchTerm]);

  const handleCoinAction = async () => {
    if (!selectedUser || !amount || !reason) {
      setMessage({ type: 'error', text: 'Please fill in all fields' });
      return;
    }

    const coinAmount = parseInt(amount);
    if (isNaN(coinAmount) || coinAmount <= 0) {
      setMessage({ type: 'error', text: 'Please enter a valid amount' });
      return;
    }

    setIsProcessing(true);
    setMessage(null);

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;

      const response = await fetch('/api/admin/manage-coins', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          user_id: selectedUser.id,
          action: actionType,
          amount: coinAmount,
          reason: reason
        })
      });

      const data = await response.json();

      if (response.ok) {
        setMessage({ 
          type: 'success', 
          text: `Successfully ${actionType === 'add' ? 'added' : 'deducted'} ${coinAmount} coins ${actionType === 'add' ? 'to' : 'from'} ${selectedUser.username}` 
        });
        
        // Update selected user's balance
        setSelectedUser(prev => prev ? {
          ...prev,
          coin_balance: data.newBalance
        } : null);
        
        // Reset form
        setAmount('');
        setReason('');
      } else {
        setMessage({ type: 'error', text: data.error || 'Failed to update coins' });
      }
    } catch (error) {
      console.error('Error managing coins:', error);
      setMessage({ type: 'error', text: 'An error occurred while updating coins' });
    } finally {
      setIsProcessing(false);
    }
  };

  const clearMessage = () => setMessage(null);

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.titleSection}>
          <Coins className={styles.icon} />
          <h2>Coin Management</h2>
        </div>
        <p className={styles.description}>
          Add or deduct coins from user accounts. All actions are logged for audit purposes.
        </p>
      </div>

      {message && (
        <div className={`${styles.message} ${styles[message.type]}`}>
          {message.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
          <span>{message.text}</span>
          <button onClick={clearMessage} className={styles.closeButton}>
            <X size={14} />
          </button>
        </div>
      )}

      <div className={styles.content}>
        <Card className={styles.searchCard}>
          <h3>Search Users</h3>
          <div className={styles.searchSection}>
            <div className={styles.searchInput}>
              <Search className={styles.searchIcon} />
              <Input
                type="text"
                placeholder="Search by username or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            
            {loading && <div className={styles.loading}>Searching...</div>}
            
            {users.length > 0 && (
              <div className={styles.userResults}>
                {users.map((user) => (
                  <div
                    key={user.id}
                    className={`${styles.userItem} ${selectedUser?.id === user.id ? styles.selected : ''}`}
                    onClick={() => setSelectedUser(user)}
                  >
                    <div className={styles.userInfo}>
                      <User size={16} className={styles.userIcon} />
                      <div>
                        <div className={styles.username}>{user.username}</div>
                        <div className={styles.email}>{user.email}</div>
                      </div>
                    </div>
                    <div className={styles.balance}>
                      <Coins size={14} />
                      {user.coin_balance} coins
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>

        {selectedUser && (
          <Card className={styles.actionCard}>
            <h3>Manage Coins for {selectedUser.username}</h3>
            <div className={styles.userDetails}>
              <div className={styles.userSummary}>
                <User size={20} className={styles.summaryIcon} />
                <div>
                  <div className={styles.summaryName}>{selectedUser.display_name || selectedUser.username}</div>
                  <div className={styles.summaryEmail}>{selectedUser.email}</div>
                  <div className={styles.summaryBalance}>
                    <Coins size={14} />
                    Current Balance: {selectedUser.coin_balance} coins
                  </div>
                </div>
              </div>
            </div>

            <div className={styles.actionForm}>
              <div className={styles.actionType}>
                <label>Action Type:</label>
                <div className={styles.actionButtons}>
                  <Button
                    variant={actionType === 'add' ? 'primary' : 'outline'}
                    onClick={() => setActionType('add')}
                    className={styles.actionButton}
                  >
                    <Plus size={16} />
                    Add Coins
                  </Button>
                  <Button
                    variant={actionType === 'deduct' ? 'primary' : 'outline'}
                    onClick={() => setActionType('deduct')}
                    className={styles.actionButton}
                  >
                    <Minus size={16} />
                    Deduct Coins
                  </Button>
                </div>
              </div>

              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label htmlFor="amount">Amount:</label>
                  <Input
                    id="amount"
                    type="number"
                    min="1"
                    placeholder="Enter amount"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                  />
                </div>
              </div>

              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label htmlFor="reason">Reason:</label>
                  <Input
                    id="reason"
                    type="text"
                    placeholder="Enter reason for this action..."
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                  />
                </div>
              </div>

              <div className={styles.submitSection}>
                <Button
                  onClick={handleCoinAction}
                  disabled={isProcessing || !amount || !reason}
                  className={styles.submitButton}
                >
                  {isProcessing ? 'Processing...' : 
                   `${actionType === 'add' ? 'Add' : 'Deduct'} ${amount || '0'} Coins`}
                </Button>
              </div>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
};
