import React, { useState, useEffect } from 'react';
import { AlertTriangle, Clock, CheckCircle, XCircle, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './Card';
import { Badge } from './Badge';
import { Button } from './Button';
import supabase from '../utils/supabase/client';
import styles from './AdminDisputesCenter.module.css';

interface Dispute {
  id: string;
  type: string;
  source: string;
  amount: number;
  currency: string;
  external_id: string;
  metadata: any;
  created_at: string;
}

export const AdminDisputesCenter: React.FC = () => {
  const [disputes, setDisputes] = useState<Dispute[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchDisputes = async () => {
    setLoading(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;

      const response = await fetch('/api/admin/ledger?type=chargeback&limit=50', {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });

      if (response.ok) {
        const data = await response.json();
        setDisputes(data.items || []);
      }
    } catch (error) {
      console.error('Failed to fetch disputes:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDisputes();
  }, []);

  const getDisputeStatus = (dispute: Dispute) => {
    if (dispute.external_id.includes('_closed') || dispute.external_id.includes('_resolved')) {
      return 'resolved';
    }
    return dispute.metadata?.status || 'open';
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'resolved':
      case 'closed':
        return <Badge variant="default"><CheckCircle size={14} /> Resolved</Badge>;
      case 'open':
      case 'needs_response':
        return <Badge variant="destructive"><AlertTriangle size={14} /> Open</Badge>;
      default:
        return <Badge variant="secondary"><Clock size={14} /> {status}</Badge>;
    }
  };

  const formatAmount = (amount: number, currency: string) => {
    return `${currency === 'GBP' ? '£' : '$'}${(Math.abs(amount) / 100).toFixed(2)}`;
  };
  return (
    <div className={styles.container}>
      <Card>
        <CardHeader>
          <div className={styles.header}>
            <div>
              <CardTitle>Disputes Center</CardTitle>
              <CardDescription>
                Monitor and manage payment disputes from Stripe and PayPal
              </CardDescription>
            </div>
            <Button onClick={fetchDisputes} disabled={loading} variant="outline">
              <RefreshCw size={16} className={loading ? styles.spinning : ''} />
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className={styles.loading}>Loading disputes...</div>
          ) : disputes.length === 0 ? (
            <div className={styles.noDisputes}>
              <CheckCircle size={48} className={styles.noDisputesIcon} />
              <h3>No Active Disputes</h3>
              <p>Great! You currently have no payment disputes to manage.</p>
            </div>
          ) : (
            <div className={styles.disputesList}>
              {disputes.map((dispute) => {
                const status = getDisputeStatus(dispute);
                return (
                  <div key={dispute.id} className={styles.disputeCard}>
                    <div className={styles.disputeHeader}>
                      <div className={styles.disputeInfo}>
                        <h4 className={styles.disputeId}>
                          {dispute.source.toUpperCase()} Dispute
                        </h4>
                        <code className={styles.externalId}>{dispute.external_id}</code>
                      </div>
                      <div className={styles.disputeStatus}>
                        {getStatusBadge(status)}
                      </div>
                    </div>
                    
                    <div className={styles.disputeDetails}>
                      <div className={styles.disputeAmount}>
                        <span className={styles.label}>Amount:</span>
                        <span className={styles.amount}>
                          {formatAmount(dispute.amount, dispute.currency)}
                        </span>
                      </div>
                      <div className={styles.disputeDate}>
                        <span className={styles.label}>Created:</span>
                        <span>{new Date(dispute.created_at).toLocaleDateString()}</span>
                      </div>
                      {dispute.metadata?.reason && (
                        <div className={styles.disputeReason}>
                          <span className={styles.label}>Reason:</span>
                          <span>{dispute.metadata.reason}</span>
                        </div>
                      )}
                      {dispute.metadata?.charge_id && (
                        <div className={styles.disputeCharge}>
                          <span className={styles.label}>Charge ID:</span>
                          <code>{dispute.metadata.charge_id}</code>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
