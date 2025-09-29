import React, { useState } from 'react';
import { Search, DollarSign, Clock, CheckCircle, AlertTriangle, Send } from 'lucide-react';
import { Button } from './Button';
import { Input } from './Input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './Card';
import { Badge } from './Badge';
import { Textarea } from './Textarea';
import styles from './AdminPayoutsView.module.css';
import supabase from '../utils/supabase/client';

interface CreatorBalance {
  creator: {
    id: string;
    username: string;
    display_name: string;
    plan: string;
  };
  balance: {
    available_amount: number;
    on_hold_amount: number;
    currency: string;
    updated_at: string;
  };
  recent_entries: any[];
  recent_payouts: any[];
}

interface PayoutRequest {
  creator_id: string;
  amount_minor: number;
  currency: string;
  paypal_txn_id?: string;
  notes?: string;
}

export const AdminPayoutsView: React.FC = () => {
  const [searchId, setSearchId] = useState('');
  const [creatorData, setCreatorData] = useState<CreatorBalance | null>(null);
  const [limits, setLimits] = useState<any | null>(null);
  const [quotaRows, setQuotaRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Payout form state
  const [payoutAmount, setPayoutAmount] = useState('');
  const [paypalTxnId, setPaypalTxnId] = useState('');
  const [notes, setNotes] = useState('');
  const [showPayoutForm, setShowPayoutForm] = useState(false);

  const searchCreator = async () => {
    if (!searchId.trim()) return;
    
    setLoading(true);
    setError(null);
    setSuccess(null);
    setCreatorData(null);
    setLimits(null);

    try {
      const response = await fetch(`/api/admin/creators/${searchId}/balance`);
      if (!response.ok) {
        if (response.status === 404) {
          throw new Error('Creator not found');
        }
        throw new Error(`Failed to fetch: ${response.status}`);
      }
      
      const data = await response.json();
      setCreatorData(data);
      setShowPayoutForm(false);

      // Load withdrawal limits/quota for this creator
      try {
        const { data: limitsData, error: limitsError } = await (supabase as any)
          .rpc('get_effective_withdrawal_limits', { p_user_id: data.creator.id });
        if (limitsError) {
          // Non-fatal for the page; show inline message later
          setLimits({ _error: limitsError.message });
        } else {
          setLimits(Array.isArray(limitsData) ? limitsData[0] : limitsData);
        }
      } catch (e) {
        setLimits({ _error: 'Failed to load limits' });
      }

      // Lightweight quotas overview: recent creators sorted by recent payouts
      try {
        const { data: recentPayouts } = await supabase
          .from('payouts')
          .select('creator_id, amount, currency, created_at')
          .order('created_at', { ascending: false })
          .limit(20);

        const creatorIds = Array.from(new Set((recentPayouts || []).map((p: any) => p.creator_id)));
        const rows: any[] = [];
        for (const id of creatorIds) {
          const [limitsRes, profileRes] = await Promise.all([
            (supabase as any).rpc('get_effective_withdrawal_limits', { p_user_id: id }),
            supabase.from('profiles').select('id, username, display_name, plan').eq('id', id).single(),
          ]);
          const lim = Array.isArray(limitsRes.data) ? limitsRes.data[0] : limitsRes.data;
          const profile = profileRes.data as any;
          rows.push({
            id,
            username: profile?.username,
            display_name: profile?.display_name,
            plan: profile?.plan,
            weekly_remaining: lim?._error ? null : (lim?.remaining_week_minor ?? null),
            monthly_remaining: lim?._error ? null : (lim?.remaining_month_minor ?? null),
            currency: lim?.currency || 'GBP',
          });
        }
        setQuotaRows(rows);
      } catch (_) {
        setQuotaRows([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  const processPayout = async () => {
    if (!creatorData || !payoutAmount) return;

    const amountMinor = Math.round(parseFloat(payoutAmount) * 100);
    if (amountMinor <= 0) {
      setError('Invalid amount');
      return;
    }

    if (amountMinor > creatorData.balance.available_amount) {
      setError('Amount exceeds available balance');
      return;
    }

    setProcessing(true);
    setError(null);

    try {
      const request: PayoutRequest = {
        creator_id: creatorData.creator.id,
        amount_minor: amountMinor,
        currency: creatorData.balance.currency,
        paypal_txn_id: paypalTxnId || undefined,
        notes: notes || undefined,
      };

      const response = await fetch('/api/admin/payouts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Payout failed');
      }

      const result = await response.json();
      setSuccess(`Payout processed successfully! New balance: ${formatAmount(result.new_balance, creatorData.balance.currency)}`);
      
      // Reset form
      setPayoutAmount('');
      setPaypalTxnId('');
      setNotes('');
      setShowPayoutForm(false);
      
      // Refresh creator data
      await searchCreator();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payout failed');
    } finally {
      setProcessing(false);
    }
  };

  const formatAmount = (amountMinor: number, currency: string) => {
    return `${currency === 'GBP' ? '£' : '$'}${(amountMinor / 100).toFixed(2)}`;
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString();
  };

  const isWeeklyCapped = limits && typeof limits.remaining_week_minor === 'number' && limits.remaining_week_minor !== null && limits.remaining_week_minor <= 0;
  const isMonthlyCapped = limits && typeof limits.remaining_month_minor === 'number' && limits.remaining_month_minor !== null && limits.remaining_month_minor <= 0;

  return (
    <div className={styles.container}>
      <Card>
        <CardHeader>
          <CardTitle>Creator Payouts</CardTitle>
          <CardDescription>
            Search creators and process manual PayPal payouts
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* Search */}
          <div className={styles.searchSection}>
            <div className={styles.searchInput}>
              <Input
                placeholder="Enter Creator ID or Username"
                value={searchId}
                onChange={(e) => setSearchId(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && searchCreator()}
              />
              <Button onClick={searchCreator} disabled={loading || !searchId.trim()}>
                <Search size={16} />
                {loading ? 'Searching...' : 'Search'}
              </Button>
            </div>
          </div>

          {error && (
            <div className={styles.alert + ' ' + styles.error}>
              <AlertTriangle size={16} />
              {error}
            </div>
          )}

          {success && (
            <div className={styles.alert + ' ' + styles.success}>
              <CheckCircle size={16} />
              {success}
            </div>
          )}

          {/* Upgrade prompts when capped */}
          {creatorData && (isWeeklyCapped || isMonthlyCapped) && (
            <div className={styles.alert + ' ' + styles.error}>
              <AlertTriangle size={16} />
              {isWeeklyCapped ? 'Weekly withdrawal limit reached. ' : ''}
              {isMonthlyCapped ? 'Monthly withdrawal limit reached. ' : ''}
              Ask the creator to upgrade their plan to increase limits.
            </div>
          )}

          {/* Creator Info */}
          {creatorData && (
            <div className={styles.creatorSection}>
              <Card>
                <CardHeader>
                  <CardTitle>
                    {creatorData.creator.display_name || creatorData.creator.username}
                    <Badge variant="outline" className={styles.planBadge}>
                      {creatorData.creator.plan}
                    </Badge>
                  </CardTitle>
                  <CardDescription>ID: {creatorData.creator.id}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className={styles.balanceGrid}>
                    <div className={styles.balanceCard}>
                      <div className={styles.balanceLabel}>Available Balance</div>
                      <div className={styles.balanceAmount + ' ' + styles.available}>
                        {formatAmount(creatorData.balance.available_amount, creatorData.balance.currency)}
                      </div>
                    </div>
                    <div className={styles.balanceCard}>
                      <div className={styles.balanceLabel}>On Hold</div>
                      <div className={styles.balanceAmount + ' ' + styles.hold}>
                        {formatAmount(creatorData.balance.on_hold_amount, creatorData.balance.currency)}
                      </div>
                    </div>
                    <div className={styles.balanceCard}>
                      <div className={styles.balanceLabel}>Last Updated</div>
                      <div className={styles.balanceDate}>
                        {formatDate(creatorData.balance.updated_at)}
                      </div>
                    </div>
                    {/* Withdrawal Limits */}
                    <div className={styles.balanceCard}>
                      <div className={styles.balanceLabel}>Tier</div>
                      <div className={styles.balanceAmount}>
                        {limits?.tier || creatorData.creator.plan}
                      </div>
                    </div>
                    <div className={styles.balanceCard}>
                      <div className={styles.balanceLabel}>Min Withdrawal</div>
                      <div className={styles.balanceAmount}>
                        {typeof limits?.min_withdrawal_minor === 'number' ? formatAmount(limits.min_withdrawal_minor, limits.currency || 'GBP') : '—'}
                      </div>
                    </div>
                    <div className={styles.balanceCard}>
                      <div className={styles.balanceLabel}>Weekly Remaining</div>
                      <div className={styles.balanceAmount}>
                        {limits?._error ? 'N/A' : (limits?.remaining_week_minor === null || typeof limits?.remaining_week_minor === 'undefined' ? 'Unlimited' : formatAmount(limits.remaining_week_minor, limits.currency || 'GBP'))}
                      </div>
                    </div>
                    <div className={styles.balanceCard}>
                      <div className={styles.balanceLabel}>Monthly Remaining</div>
                      <div className={styles.balanceAmount}>
                        {limits?._error ? 'N/A' : (limits?.remaining_month_minor === null || typeof limits?.remaining_month_minor === 'undefined' ? 'Unlimited' : formatAmount(limits.remaining_month_minor, limits.currency || 'GBP'))}
                      </div>
                    </div>
                  </div>

                  {creatorData.balance.available_amount > 0 && (
                    <div className={styles.payoutActions}>
                      {!showPayoutForm ? (
                        <Button onClick={() => setShowPayoutForm(true)}>
                          <Send size={16} />
                          Process Payout
                        </Button>
                      ) : (
                        <div className={styles.payoutForm}>
                          <h4>Process PayPal Payout</h4>
                          <div className={styles.formGrid}>
                            <Input
                              type="number"
                              step="0.01"
                              placeholder="Amount (e.g., 50.00)"
                              value={payoutAmount}
                              onChange={(e) => setPayoutAmount(e.target.value)}
                            />
                            <Input
                              placeholder="PayPal Transaction ID (optional)"
                              value={paypalTxnId}
                              onChange={(e) => setPaypalTxnId(e.target.value)}
                            />
                          </div>
                          <Textarea
                            placeholder="Notes (optional)"
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            rows={3}
                          />
                          <div className={styles.formActions}>
                            <Button
                              onClick={processPayout}
                              disabled={processing || !payoutAmount}
                            >
                              {processing ? 'Processing...' : 'Confirm Payout'}
                            </Button>
                            <Button
                              variant="outline"
                              onClick={() => setShowPayoutForm(false)}
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Recent Activity */}
              <div className={styles.activitySection}>
                <div className={styles.activityColumn}>
                  <h4>Recent Payouts</h4>
                  {creatorData.recent_payouts.length > 0 ? (
                    <div className={styles.activityList}>
                      {creatorData.recent_payouts.map((payout: any) => (
                        <div key={payout.id} className={styles.activityItem}>
                          <div className={styles.activityHeader}>
                            <Badge variant={payout.status === 'paid' ? 'default' : 'secondary'}>
                              {payout.status}
                            </Badge>
                            <span className={styles.activityDate}>
                              {formatDate(payout.created_at)}
                            </span>
                          </div>
                          <div className={styles.activityAmount}>
                            {formatAmount(payout.amount, payout.currency)}
                          </div>
                          {payout.paypal_txn_id && (
                            <div className={styles.activityMeta}>
                              PayPal: {payout.paypal_txn_id}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className={styles.emptyState}>No recent payouts</p>
                  )}
                </div>

                <div className={styles.activityColumn}>
                  <h4>Recent Ledger Entries</h4>
                  {creatorData.recent_entries.length > 0 ? (
                    <div className={styles.activityList}>
                      {creatorData.recent_entries.slice(0, 5).map((entry: any) => (
                        <div key={entry.id} className={styles.activityItem}>
                          <div className={styles.activityHeader}>
                            <Badge variant="outline">{entry.type}</Badge>
                            <Badge variant="secondary">{entry.source}</Badge>
                          </div>
                          <div className={styles.activityAmount}>
                            {formatAmount(Math.abs(entry.amount), entry.currency)}
                          </div>
                          <div className={styles.activityDate}>
                            {formatDate(entry.created_at)}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className={styles.emptyState}>No recent entries</p>
                  )}
                </div>
              </div>

              {/* Admin Quotas Overview (recent users) */}
              {quotaRows.length > 0 && (
                <div className={styles.activitySection}>
                  <div className={styles.activityColumn}>
                    <h4>Recent Users - Withdrawal Quotas</h4>
                    <div className={styles.activityList}>
                      {quotaRows.map((r) => (
                        <div key={r.id} className={styles.activityItem}>
                          <div className={styles.activityHeader}>
                            <Badge variant="outline">{r.plan || 'unknown'}</Badge>
                            <span className={styles.activityDate}>{r.username || r.id}</span>
                          </div>
                          <div className={styles.activityAmount}>
                            Weekly: {r.weekly_remaining === null ? 'Unlimited' : formatAmount(r.weekly_remaining, r.currency)}
                          </div>
                          <div className={styles.activityMeta}>
                            Monthly: {r.monthly_remaining === null ? 'Unlimited' : formatAmount(r.monthly_remaining, r.currency)}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
