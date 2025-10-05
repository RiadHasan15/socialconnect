"use client";

import React, { useState, useEffect } from 'react';
import { Search, Plus, Minus, Coins, Crown, MoreHorizontal, AlertCircle, CheckCircle, X } from 'lucide-react';
import { Button } from './Button';
import { Input } from './Input';
import { Badge } from './Badge';
import supabase from '../utils/supabase/client';
import { Avatar, AvatarImage, AvatarFallback } from './Avatar';
import { useAuth } from '../helpers/useAuth';
import styles from './AdminCoinManagement.module.css';

interface UserProfile {
  id: string;
  username: string;
  display_name: string;
  email: string;
  coin_balance: number;
  ruby_balance: number;
  avatar_url?: string;
  plan: string;
  created_at: string;
  status: 'ACTIVE' | 'SUSPENDED' | 'PENDING';
}

interface CurrencyManageModalProps {
  user: UserProfile;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (newCoinBalance: number, newRubyBalance: number) => void;
}

const CurrencyManageModal = ({ user, isOpen, onClose, onSuccess }: CurrencyManageModalProps) => {
  const [currencyType, setCurrencyType] = useState<'coins' | 'rubies'>('coins');
  const [actionType, setActionType] = useState<'add' | 'deduct'>('add');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (!amount || !reason) {
      setError('Please fill in all fields');
      return;
    }

    const coinAmount = parseInt(amount);
    if (isNaN(coinAmount) || coinAmount <= 0) {
      setError('Please enter a valid amount');
      return;
    }

    setIsProcessing(true);
    setError(null);

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;

      const response = await fetch('/api/admin/manage-currency', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          user_id: user.id,
          currency_type: currencyType,
          action: actionType,
          amount: coinAmount,
          reason: reason
        })
      });

      const data = await response.json();

      if (response.ok) {
        onSuccess(data.newCoinBalance, data.newRubyBalance);
        onClose();
        // Reset form
        setAmount('');
        setReason('');
        setError(null);
      } else {
        setError(data.error || `Failed to update ${currencyType}`);
      }
    } catch (error) {
      console.error('Error managing currency:', error);
      setError(`An error occurred while updating ${currencyType}`);
    } finally {
      setIsProcessing(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <h3>Manage Currency for {user.username}</h3>
          <button onClick={onClose} className={styles.closeButton}>
            <X size={20} />
          </button>
        </div>

        <div className={styles.modalContent}>
          {error && (
            <div className={styles.errorMessage}>
              <AlertCircle size={16} />
              {error}
            </div>
          )}

          <div className={styles.userSummary}>
            <div className={styles.userInfo}>
              <Avatar>
                <AvatarImage src={user.avatar_url} alt={user.display_name || user.username} />
                <AvatarFallback>{user.display_name?.charAt(0) || user.username?.charAt(0) || '?'}</AvatarFallback>
              </Avatar>
              <div>
                <div className={styles.userName}>{user.display_name || user.username}</div>
                <div className={styles.userEmail}>{user.email}</div>
                <div className={styles.currentBalances}>
                  <div className={styles.currentBalance}>
                    <Coins size={14} />
                    Coins: {user.coin_balance}
                  </div>
                  <div className={styles.currentBalance}>
                    <Crown size={14} />
                    Rubies: {user.ruby_balance}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className={styles.formSection}>
            {/* Currency Type Selection */}
            <div className={styles.currencyButtons}>
              <Button
                variant={currencyType === 'coins' ? 'primary' : 'outline'}
                onClick={() => setCurrencyType('coins')}
                className={styles.currencyButton}
              >
                <Coins size={16} />
                Coins
              </Button>
              <Button
                variant={currencyType === 'rubies' ? 'primary' : 'outline'}
                onClick={() => setCurrencyType('rubies')}
                className={styles.currencyButton}
              >
                <Crown size={16} />
                Rubies
              </Button>
            </div>

            {/* Action Type Selection */}
            <div className={styles.actionButtons}>
              <Button
                variant={actionType === 'add' ? 'primary' : 'outline'}
                onClick={() => setActionType('add')}
                className={styles.actionButton}
              >
                <Plus size={16} />
                Add {currencyType === 'coins' ? 'Coins' : 'Rubies'}
              </Button>
              <Button
                variant={actionType === 'deduct' ? 'primary' : 'outline'}
                onClick={() => setActionType('deduct')}
                className={styles.actionButton}
              >
                <Minus size={16} />
                Deduct {currencyType === 'coins' ? 'Coins' : 'Rubies'}
              </Button>
            </div>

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

          <div className={styles.modalActions}>
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={isProcessing || !amount || !reason}
            >
              {isProcessing ? 'Processing...' : 
               `${actionType === 'add' ? 'Add' : 'Deduct'} ${amount || '0'} ${currencyType === 'coins' ? 'Coins' : 'Rubies'}`}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const AdminCoinManagement = () => {
  const auth = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [planFilter, setPlanFilter] = useState<'all' | 'free' | 'pro' | 'elite'>('all');
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const searchUsers = async (query: string) => {
    // If no query, load recent users; otherwise search
    const isInitialLoad = !query || query.length < 2;

    console.log('[COIN MANAGEMENT] Starting search, query:', query, 'isInitialLoad:', isInitialLoad);
    setLoading(true);
    
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;
      console.log('[COIN MANAGEMENT] Auth token present:', !!token);

      let response;
      
      if (isInitialLoad) {
        console.log('[COIN MANAGEMENT] Calling users-list API...');
        // Load recent users for initial display
        response = await fetch('/api/admin/users-list', {
          method: 'GET',
          headers: { 
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {})
          }
        });
      } else {
        console.log('[COIN MANAGEMENT] Calling search-users API...');
        // Search users
        response = await fetch('/api/admin/search-users', {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {})
          },
          body: JSON.stringify({ query })
        });
      }

      console.log('[COIN MANAGEMENT] Response status:', response.status);

      if (response.ok) {
        const data = await response.json();
        console.log('[COIN MANAGEMENT] API Response:', data);
        console.log('[COIN MANAGEMENT] Users array:', data.users);
        console.log('[COIN MANAGEMENT] Users length:', data.users?.length);
        setUsers(data.users || []);
      } else {
        const errorData = await response.json().catch(() => ({}));
        console.error('[COIN MANAGEMENT] API Error:', response.status, errorData);
        setUsers([]);
      }
    } catch (error) {
      console.error('[COIN MANAGEMENT] Exception:', error);
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  // Load initial users on component mount
  useEffect(() => {
    searchUsers('');
  }, []);

  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      searchUsers(searchTerm);
    }, 300);

    return () => clearTimeout(debounceTimer);
  }, [searchTerm]);

  const handleManageCoins = (user: UserProfile) => {
    setSelectedUser(user);
    setIsModalOpen(true);
  };

  const handleCurrencyUpdateSuccess = (newCoinBalance: number, newRubyBalance: number) => {
    if (selectedUser) {
      // Update the user in the list
      setUsers(prev => prev.map(u => 
        u.id === selectedUser.id ? { 
          ...u, 
          coin_balance: newCoinBalance,
          ruby_balance: newRubyBalance 
        } : u
      ));
      setMessage({
        type: 'success',
        text: `Successfully updated currency for ${selectedUser.username}`
      });
      
      // If the current user's currency was updated, refresh their profile
      if (auth?.user && selectedUser.id === auth.user.id && auth.refreshUserProfile) {
        auth.refreshUserProfile();
      }
    }
    setIsModalOpen(false);
    setSelectedUser(null);
  };

  const filteredUsers = users.filter(user => 
    planFilter === 'all' || (user.plan || 'free').toLowerCase() === planFilter
  );

  console.log('[COIN MANAGEMENT] Total users:', users.length);
  console.log('[COIN MANAGEMENT] Filtered users:', filteredUsers.length);
  console.log('[COIN MANAGEMENT] Plan filter:', planFilter);
  console.log('[COIN MANAGEMENT] Sample user:', users[0]);

  const getPlanBadgeVariant = (plan: string) => {
    switch (plan?.toLowerCase()) {
      case 'elite': return 'default';
      case 'pro': return 'secondary';
      default: return 'outline';
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.titleSection}>
          <Coins className={styles.icon} />
          <h1 className={styles.title}>Currency Management</h1>
        </div>
        <p className={styles.description}>
          Add or deduct coins and rubies from user accounts. All actions are logged for audit purposes.
        </p>
      </div>

      {message && (
        <div className={`${styles.alert} ${styles[message.type]}`}>
          {message.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
          <span>{message.text}</span>
          <button onClick={() => setMessage(null)} className={styles.alertClose}>
            <X size={14} />
          </button>
        </div>
      )}

      <div className={styles.searchSection}>
        <div className={styles.searchInput}>
          <Search className={styles.searchIcon} />
          <Input
            type="text"
            placeholder="Search users by name, email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        <div className={styles.filters}>
          <Button 
            variant={planFilter === 'all' ? 'primary' : 'outline'} 
            size="sm" 
            onClick={() => setPlanFilter('all')}
          >
            All
          </Button>
          <Button 
            variant={planFilter === 'free' ? 'primary' : 'outline'} 
            size="sm" 
            onClick={() => setPlanFilter('free')}
          >
            Free
          </Button>
          <Button 
            variant={planFilter === 'pro' ? 'primary' : 'outline'} 
            size="sm" 
            onClick={() => setPlanFilter('pro')}
          >
            Pro
          </Button>
          <Button 
            variant={planFilter === 'elite' ? 'primary' : 'outline'} 
            size="sm" 
            onClick={() => setPlanFilter('elite')}
          >
            Elite
          </Button>
        </div>
      </div>

      <div className={styles.table}>
        <div className={styles.tableHeader}>
          <div className={styles.th}>USER</div>
          <div className={styles.th}>EMAIL</div>
          <div className={styles.th}>PLAN</div>
          <div className={styles.th}>COINS</div>
          <div className={styles.th}>JOINED DATE</div>
          <div className={styles.th}>STATUS</div>
          <div className={styles.th}>ACTIONS</div>
        </div>
        
        <div className={styles.tableBody}>
          {loading ? (
            <div className={styles.loadingRow}>Searching...</div>
          ) : filteredUsers.length === 0 ? (
            <div className={styles.emptyRow}>No users found.</div>
          ) : (
            filteredUsers.map((user) => (
              <div key={user.id} className={styles.tr}>
                <div className={styles.td}>
                  <div className={styles.userCell}>
                    <Avatar>
                      <AvatarImage src={user.avatar_url} alt={user.display_name || user.username} />
                      <AvatarFallback>{user.display_name?.charAt(0) || user.username?.charAt(0) || '?'}</AvatarFallback>
                    </Avatar>
                    <div>
                      <div className={styles.displayName}>{user.display_name || user.username}</div>
                      <div className={styles.username}>@{user.username}</div>
                    </div>
                  </div>
                </div>
                <div className={styles.td}>{user.email}</div>
                <div className={styles.td}>
                  <Badge variant={getPlanBadgeVariant(user.plan)}>
                    {(user.plan || 'FREE').toUpperCase()}
                  </Badge>
                </div>
                <div className={styles.td}>
                  <div className={styles.coinBalance}>
                    <Coins size={14} />
                    {user.coin_balance}
                  </div>
                </div>
                <div className={styles.td}>
                  {user.created_at ? new Date(user.created_at).toLocaleDateString() : '—'}
                </div>
                <div className={styles.td}>
                  <Badge variant="secondary" className={styles.statusBadge}>
                    {user.status || 'ACTIVE'}
                  </Badge>
                </div>
                <div className={styles.td}>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleManageCoins(user)}
                    className={styles.actionButton}
                  >
                    <MoreHorizontal size={16} />
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {selectedUser && (
        <CurrencyManageModal
          user={selectedUser}
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setSelectedUser(null);
          }}
          onSuccess={handleCurrencyUpdateSuccess}
        />
      )}
    </div>
  );
};
