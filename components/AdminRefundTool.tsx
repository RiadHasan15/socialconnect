import React, { useState } from 'react';
import { Search, DollarSign, AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from './Button';
import { Input } from './Input';
import { Textarea } from './Textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './Select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './Card';
import { Badge } from './Badge';
import { toast } from 'sonner';
import supabase from '../utils/supabase/client';
import styles from './AdminRefundTool.module.css';

interface RefundRequest {
  transactionId: string;
  amount: string;
  reason: string;
  source: 'stripe' | 'paypal';
  notes?: string;
}

interface TransactionDetails {
  id: string;
  type: string;
  source: string;
  amount: number;
  currency: string;
  external_id: string | null;
  user_id: string | null;
  created_at: string;
}

export const AdminRefundTool: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [transactionDetails, setTransactionDetails] = useState<TransactionDetails | null>(null);
  const [refundRequest, setRefundRequest] = useState<RefundRequest>({
    transactionId: '',
    amount: '',
    reason: '',
    source: 'stripe',
    notes: '',
  });
  const [isSearching, setIsSearching] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const searchTransaction = async () => {
    if (!searchQuery.trim()) {
      toast.error('Please enter a transaction ID or external ID');
      return;
    }

    setIsSearching(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;

      const response = await fetch(`/api/admin/ledger?external_id=${encodeURIComponent(searchQuery)}&limit=1`, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });

      if (!response.ok) {
        throw new Error(`Failed to search: ${response.status}`);
      }

      const data = await response.json();
      if (data.items && data.items.length > 0) {
        const transaction = data.items[0];
        setTransactionDetails(transaction);
        setRefundRequest(prev => ({
          ...prev,
          transactionId: transaction.id,
          amount: (transaction.amount / 100).toFixed(2),
          source: transaction.source,
        }));
        toast.success('Transaction found');
      } else {
        setTransactionDetails(null);
        toast.error('Transaction not found');
      }
    } catch (error) {
      console.error('Search error:', error);
      toast.error('Failed to search transaction');
    } finally {
      setIsSearching(false);
    }
  };

  const processRefund = async () => {
    if (!transactionDetails) {
      toast.error('Please search for a transaction first');
      return;
    }

    if (!refundRequest.amount || !refundRequest.reason) {
      toast.error('Please fill in amount and reason');
      return;
    }

    const refundAmount = parseFloat(refundRequest.amount);
    const originalAmount = transactionDetails.amount / 100;

    if (refundAmount <= 0 || refundAmount > originalAmount) {
      toast.error(`Refund amount must be between £0.01 and £${originalAmount.toFixed(2)}`);
      return;
    }

    setIsProcessing(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;

      const response = await fetch('/api/admin/refunds', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          transaction_id: refundRequest.transactionId,
          amount_minor: Math.round(refundAmount * 100),
          reason: refundRequest.reason,
          notes: refundRequest.notes,
          source: refundRequest.source,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to process refund');
      }

      const result = await response.json();
      toast.success('Refund processed successfully', {
        description: `Refund ID: ${result.refund_id || 'N/A'}`,
      });

      // Reset form
      setSearchQuery('');
      setTransactionDetails(null);
      setRefundRequest({
        transactionId: '',
        amount: '',
        reason: '',
        source: 'stripe',
        notes: '',
      });
    } catch (error: any) {
      console.error('Refund error:', error);
      toast.error('Failed to process refund', {
        description: error.message,
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className={styles.container}>
      <Card>
        <CardHeader>
          <CardTitle>Refund Tool</CardTitle>
          <CardDescription>
            Search for transactions and process refunds through Stripe or record external PayPal refunds
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* Search Section */}
          <div className={styles.searchSection}>
            <h3 className={styles.sectionTitle}>Search Transaction</h3>
            <div className={styles.searchRow}>
              <Input
                placeholder="Enter transaction ID, external ID, or payment intent ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && searchTransaction()}
                className={styles.searchInput}
              />
              <Button onClick={searchTransaction} disabled={isSearching}>
                {isSearching ? <RefreshCw size={16} className={styles.spinning} /> : <Search size={16} />}
                {isSearching ? 'Searching...' : 'Search'}
              </Button>
            </div>
          </div>

          {/* Transaction Details */}
          {transactionDetails && (
            <div className={styles.transactionSection}>
              <h3 className={styles.sectionTitle}>Transaction Details</h3>
              <div className={styles.transactionCard}>
                <div className={styles.detailsGrid}>
                  <div className={styles.detailRow}>
                    <span className={styles.label}>Transaction ID:</span>
                    <code className={styles.value}>{transactionDetails.id}</code>
                  </div>
                  <div className={styles.detailRow}>
                    <span className={styles.label}>External ID:</span>
                    <code className={styles.value}>{transactionDetails.external_id || 'N/A'}</code>
                  </div>
                  <div className={styles.detailRow}>
                    <span className={styles.label}>Type:</span>
                    <Badge variant="outline">{transactionDetails.type}</Badge>
                  </div>
                  <div className={styles.detailRow}>
                    <span className={styles.label}>Source:</span>
                    <Badge variant={transactionDetails.source === 'stripe' ? 'default' : 'secondary'}>
                      {transactionDetails.source.toUpperCase()}
                    </Badge>
                  </div>
                  <div className={styles.detailRow}>
                    <span className={styles.label}>Amount:</span>
                    <span className={styles.amount}>
                      {transactionDetails.currency === 'GBP' ? '£' : '$'}
                      {(transactionDetails.amount / 100).toFixed(2)}
                    </span>
                  </div>
                  <div className={styles.detailRow}>
                    <span className={styles.label}>Date:</span>
                    <span className={styles.value}>
                      {new Date(transactionDetails.created_at).toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Refund Form */}
          {transactionDetails && (
            <div className={styles.refundSection}>
              <h3 className={styles.sectionTitle}>
                <AlertTriangle size={20} className={styles.warningIcon} />
                Process Refund
              </h3>
              <div className={styles.refundForm}>
                <div className={styles.formRow}>
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>Refund Amount (£)</label>
                    <Input
                      type="number"
                      step="0.01"
                      min="0.01"
                      max={(transactionDetails.amount / 100).toString()}
                      placeholder="0.00"
                      value={refundRequest.amount}
                      onChange={(e) => setRefundRequest(prev => ({ ...prev, amount: e.target.value }))}
                    />
                  </div>
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>Reason</label>
                    <Select 
                      value={refundRequest.reason} 
                      onValueChange={(value) => setRefundRequest(prev => ({ ...prev, reason: value }))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select reason" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="duplicate">Duplicate charge</SelectItem>
                        <SelectItem value="fraudulent">Fraudulent</SelectItem>
                        <SelectItem value="requested_by_customer">Requested by customer</SelectItem>
                        <SelectItem value="service_not_provided">Service not provided</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Notes (optional)</label>
                  <Textarea
                    placeholder="Additional notes about this refund..."
                    value={refundRequest.notes}
                    onChange={(e) => setRefundRequest(prev => ({ ...prev, notes: e.target.value }))}
                    rows={3}
                  />
                </div>

                <div className={styles.warningBox}>
                  <AlertTriangle size={16} />
                  <div>
                    <strong>Warning:</strong> This action cannot be undone. For Stripe transactions, 
                    the refund will be processed immediately. For PayPal transactions, this will only 
                    record the refund in our system.
                  </div>
                </div>

                <div className={styles.formActions}>
                  <Button
                    onClick={() => {
                      setTransactionDetails(null);
                      setRefundRequest({
                        transactionId: '',
                        amount: '',
                        reason: '',
                        source: 'stripe',
                        notes: '',
                      });
                    }}
                    variant="outline"
                    disabled={isProcessing}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={processRefund}
                    disabled={isProcessing || !refundRequest.amount || !refundRequest.reason}
                    className={styles.refundButton}
                  >
                    {isProcessing ? (
                      <>
                        <RefreshCw size={16} className={styles.spinning} />
                        Processing...
                      </>
                    ) : (
                      <>
                        <DollarSign size={16} />
                        Process Refund
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
