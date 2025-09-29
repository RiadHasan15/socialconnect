import React, { useState, useEffect } from 'react';
import { Download, Filter, RefreshCw, Search } from 'lucide-react';
import { Button } from './Button';
import { Input } from './Input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './Select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './Card';
import styles from './AdminPurchasesView.module.css';
import supabase from '../utils/supabase/client';
import { useAuth } from '../helpers/useAuth';

interface LedgerEntry {
  id: string;
  user_id: string | null;
  creator_id: string | null;
  type: string;
  source: string;
  external_id: string | null;
  amount: number;
  currency: string;
  fx_rate: number | null;
  reporting_amount: number | null;
  metadata: Record<string, any>;
  created_at: string;
  user_profile?: {
    username: string;
    display_name: string;
  } | null;
  creator_profile?: {
    username: string;
    display_name: string;
  } | null;
}

interface PurchasesResponse {
  page: number;
  limit: number;
  total: number;
  items: LedgerEntry[];
}

export const AdminPurchasesView: React.FC = () => {
  const auth = useAuth();
  const [data, setData] = useState<PurchasesResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Filters
  const [userId, setUserId] = useState('');
  const [creatorId, setCreatorId] = useState('');
  const [source, setSource] = useState('all');
  const [type, setType] = useState('all');
  const [currency, setCurrency] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);
  const [limit] = useState(50);

  const fetchLedger = async (resetPage = false) => {
    setLoading(true);
    setError(null);
    
    const currentPage = resetPage ? 1 : page;
    if (resetPage) setPage(1);

    try {
      // Check if user is authenticated first
      if (!auth?.user) {
        throw new Error('Not authenticated. Please log in again.');
      }

      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: limit.toString(),
      });
      
      if (userId) params.append('user_id', userId);
      if (creatorId) params.append('creator_id', creatorId);
      if (source && source !== 'all') params.append('source', source);
      if (type && type !== 'all') params.append('type', type);
      if (currency) params.append('currency', currency);
      if (startDate) params.append('start', startDate);
      if (endDate) params.append('end', endDate);

      // Get fresh session data
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError) {
        throw new Error(`Session error: ${sessionError.message}`);
      }
      
      const token = sessionData?.session?.access_token;
      
      if (!token) {
        // Try to refresh the session
        const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession();
        if (refreshError || !refreshData?.session?.access_token) {
          throw new Error('Session expired. Please log in again.');
        }
        // Use the refreshed token
        const refreshedToken = refreshData.session.access_token;
        
        const response = await fetch(`/api/admin/ledger?${params}`, {
          headers: { Authorization: `Bearer ${refreshedToken}` },
        });
        
        if (!response.ok) {
          if (response.status === 401) {
            throw new Error('Authentication failed. Please log in again.');
          }
          if (response.status === 403) {
            // Try to get the detailed error message
            try {
              const errorData = await response.json();
              throw new Error(errorData.message || 'Access denied. Admin privileges required.');
            } catch {
              throw new Error('Access denied. Admin privileges required.');
            }
          }
          throw new Error(`Failed to fetch: ${response.status}`);
        }
        
        const result = await response.json();
        setData(result);
        return;
      }

      const response = await fetch(`/api/admin/ledger?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      
      if (!response.ok) {
        if (response.status === 401) {
          throw new Error('Authentication failed. Please log in again.');
        }
        if (response.status === 403) {
          // Try to get the detailed error message
          try {
            const errorData = await response.json();
            throw new Error(errorData.message || 'Access denied. Admin privileges required.');
          } catch {
            throw new Error('Access denied. Admin privileges required.');
          }
        }
        throw new Error(`Failed to fetch: ${response.status}`);
      }
      
      const result = await response.json();
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  const exportCSV = () => {
    if (!data?.items?.length) return;
    
    const headers = ['ID', 'User ID', 'Creator ID', 'Type', 'Source', 'External ID', 'Amount', 'Currency', 'Created At'];
    const rows = data.items.map(item => [
      item.id,
      item.user_id || '',
      item.creator_id || '',
      item.type,
      item.source,
      item.external_id || '',
      (item.amount / 100).toFixed(2), // Convert from minor units
      item.currency,
      new Date(item.created_at).toISOString(),
    ]);
    
    const csvContent = [headers, ...rows]
      .map(row => row.map(field => `"${field}"`).join(','))
      .join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ledger-export-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    // Only fetch when auth is ready and user is authenticated
    if (auth?.isAuthReady && auth?.user) {
      fetchLedger();
    }
  }, [page, auth?.isAuthReady, auth?.user]);

  const formatAmount = (amount: number, currency: string) => {
    return `${currency === 'GBP' ? '£' : '$'}${(amount / 100).toFixed(2)}`;
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString();
  };

  const formatUsername = (profile: { username: string; display_name: string } | null | undefined) => {
    if (!profile) return '—';
    return profile.display_name || profile.username;
  };

  // Show loading state while auth is initializing
  if (!auth?.isAuthReady) {
    return (
      <div className={styles.container}>
        <Card>
          <CardContent className={styles.loadingState}>
            <div>Loading authentication...</div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Show error if user is not authenticated
  if (!auth?.user) {
    return (
      <div className={styles.container}>
        <Card>
          <CardContent className={styles.errorState}>
            <div>Please log in to access this feature.</div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <Card>
        <CardHeader>
          <CardTitle>Purchases & Transactions</CardTitle>
          <CardDescription>
            View and manage all payment transactions and ledger entries
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* Filters */}
          <div className={styles.filtersGrid}>
            <Input
              placeholder="User ID"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
            />
            <Input
              placeholder="Creator ID"
              value={creatorId}
              onChange={(e) => setCreatorId(e.target.value)}
            />
            <Select value={source} onValueChange={setSource}>
              <SelectTrigger>
                <SelectValue placeholder="Source" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Sources</SelectItem>
                <SelectItem value="stripe">Stripe</SelectItem>
                <SelectItem value="paypal">PayPal</SelectItem>
                <SelectItem value="system">System</SelectItem>
              </SelectContent>
            </Select>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger>
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="payment_in">Payment In</SelectItem>
                <SelectItem value="coin_credit">Coin Credit</SelectItem>
                <SelectItem value="coin_debit">Coin Debit</SelectItem>
                <SelectItem value="commission">Commission</SelectItem>
                <SelectItem value="refund">Refund</SelectItem>
                <SelectItem value="chargeback">Chargeback</SelectItem>
                <SelectItem value="payout_record">Payout Record</SelectItem>
              </SelectContent>
            </Select>
            <Input
              type="date"
              placeholder="Start Date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
            <Input
              type="date"
              placeholder="End Date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
          
          <div className={styles.actions}>
            <Button onClick={() => fetchLedger(true)} disabled={loading}>
              <Search size={16} />
              {loading ? 'Searching...' : 'Search'}
            </Button>
            <Button variant="outline" onClick={() => fetchLedger()}>
              <RefreshCw size={16} />
              Refresh
            </Button>
            <Button variant="outline" onClick={exportCSV} disabled={!data?.items?.length}>
              <Download size={16} />
              Export CSV
            </Button>
          </div>

          {error && (
            <div className={styles.error}>
              Error: {error}
            </div>
          )}

          {data && (
            <>
              <div className={styles.summary}>
                Showing {data.items.length} of {data.total} transactions (Page {data.page})
              </div>
              
              <div className={styles.tableContainer}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Type</th>
                      <th>Source</th>
                      <th>Amount</th>
                      <th>User</th>
                      <th>Creator</th>
                      <th>External ID</th>
                      <th>Created</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.items.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <span className={`${styles.badge} ${styles[item.type]}`}>
                            {item.type}
                          </span>
                        </td>
                        <td>
                          <span className={`${styles.badge} ${styles[item.source]}`}>
                            {item.source}
                          </span>
                        </td>
                        <td>{formatAmount(item.amount, item.currency)}</td>
                        <td className={styles.truncate}>{formatUsername(item.user_profile)}</td>
                        <td className={styles.truncate}>{formatUsername(item.creator_profile)}</td>
                        <td className={styles.truncate}>{item.external_id || '—'}</td>
                        <td>{formatDate(item.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {data.total > limit && (
                <div className={styles.pagination}>
                  <Button 
                    variant="outline" 
                    disabled={page <= 1}
                    onClick={() => setPage(p => p - 1)}
                  >
                    Previous
                  </Button>
                  <span>Page {page} of {Math.ceil(data.total / limit)}</span>
                  <Button 
                    variant="outline" 
                    disabled={page >= Math.ceil(data.total / limit)}
                    onClick={() => setPage(p => p + 1)}
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
