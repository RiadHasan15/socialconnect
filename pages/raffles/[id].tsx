import React, { useState, useEffect } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { raffleService, Raffle, RaffleEntry, UserRaffleStats } from '../../helpers/raffleService';
import { Loading } from '../../components/Loading';
import { ErrorDisplay } from '../../components/ErrorDisplay';
import { Button } from '../../components/Button';
import { Modal } from '../../components/Modal';
import { Gift, Users, Clock, Trophy, Zap, ArrowLeft, ExternalLink, Copy, Star, Coins } from 'lucide-react';
import styles from './raffle-detail.module.css';

export default function RaffleDetailPage() {
  const router = useRouter();
  const { id } = router.query;
  
  const [raffle, setRaffle] = useState<Raffle | null>(null);
  const [stats, setStats] = useState<UserRaffleStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [entryModalOpen, setEntryModalOpen] = useState(false);
  const [referralModalOpen, setReferralModalOpen] = useState(false);
  const [entryLoading, setEntryLoading] = useState(false);

  useEffect(() => {
    if (id) {
      loadRaffleDetails(id as string);
    }
  }, [id]);

  const loadRaffleDetails = async (raffleId: string) => {
    try {
      setLoading(true);
      setError(null);
      
      const raffleResult = await raffleService.getRaffle(raffleId);
      // Remove stats for now since we don't have the exact method
      const statsResult = null;
      
      setRaffle(raffleResult);
      setStats(statsResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load raffle');
    } finally {
      setLoading(false);
    }
  };

  const handleEntry = async (currency: 'coins' | 'rubies', amount: number) => {
    if (!raffle) return;

    try {
      setEntryLoading(true);
      await raffleService.enterRaffle(raffle.id, amount, currency);
      
      // Reload raffle details to show updated entry count
      await loadRaffleDetails(raffle.id);
      setEntryModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to enter raffle');
    } finally {
      setEntryLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'live': return <Zap className={styles.statusIcon} />;
      case 'coming_soon': return <Clock className={styles.statusIcon} />;
      case 'closed': return <Trophy className={styles.statusIcon} />;
      default: return <Gift className={styles.statusIcon} />;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'live': return 'Live Now';
      case 'coming_soon': return 'Coming Soon';
      case 'closed': return 'Ended';
      default: return status;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className={styles.container}>
        <Loading variant="skeleton" className={styles.loading} />
      </div>
    );
  }

  if (error || !raffle) {
    return (
      <div className={styles.container}>
        <ErrorDisplay 
          variant="page" 
          title="Raffle Not Found"
          message={error || 'This raffle could not be found'}
          onRefresh={() => loadRaffleDetails(id as string)}
          showRefresh
        />
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>{raffle.title} - SocialConnect Raffles</title>
        <meta name="description" content={raffle.description || `Enter the ${raffle.title} raffle on SocialConnect`} />
      </Head>

      <div className={styles.container}>
        {/* Header */}
        <div className={styles.header}>
          <Link href="/raffles" className={styles.backButton}>
            <ArrowLeft className={styles.backIcon} />
            Back to Raffles
          </Link>
          
          <div className={`${styles.status} ${styles[`status-${raffle.status}`]}`}>
            {getStatusIcon(raffle.status)}
            {getStatusText(raffle.status)}
          </div>
        </div>

        {/* Main Content */}
        <div className={styles.content}>
          {/* Hero Section */}
          <div className={styles.hero}>
            {raffle.image_url && (
              <div className={styles.heroImage}>
                <img src={raffle.image_url} alt={raffle.title} />
              </div>
            )}
            
            <div className={styles.heroContent}>
              <h1 className={styles.title}>{raffle.title}</h1>
              
              {raffle.description && (
                <p className={styles.description}>{raffle.description}</p>
              )}

              <div className={styles.timing}>
                {raffle.status === 'coming_soon' ? (
                  <div className={styles.timingItem}>
                    <Clock className={styles.timingIcon} />
                    <div>
                      <span className={styles.timingLabel}>Starts</span>
                      <span className={styles.timingValue}>{formatDate(raffle.start_time)}</span>
                    </div>
                  </div>
                ) : raffle.status === 'live' ? (
                  <div className={styles.timingItem}>
                    <Zap className={styles.timingIcon} />
                    <div>
                      <span className={styles.timingLabel}>Ends</span>
                      <span className={styles.timingValue}>{formatDate(raffle.end_time)}</span>
                    </div>
                  </div>
                ) : (
                  <div className={styles.timingItem}>
                    <Trophy className={styles.timingIcon} />
                    <div>
                      <span className={styles.timingLabel}>Ended</span>
                      <span className={styles.timingValue}>{formatDate(raffle.end_time)}</span>
                    </div>
                  </div>
                )}
              </div>

              {raffle.status === 'live' && (
                <div className={styles.heroActions}>
                  <Button 
                    variant="primary" 
                    size="lg"
                    onClick={() => setEntryModalOpen(true)}
                    className={styles.entryButton}
                  >
                    <Gift className={styles.buttonIcon} />
                    Enter Raffle
                  </Button>
                  
                  <Button 
                    variant="outline" 
                    size="lg"
                    onClick={() => setReferralModalOpen(true)}
                  >
                    <Users className={styles.buttonIcon} />
                    Share & Earn
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* Stats Grid */}
          <div className={styles.statsGrid}>
            <div className={styles.statCard}>
              <Users className={styles.statIcon} />
              <div className={styles.statContent}>
                <span className={styles.statValue}>{raffle.total_participants}</span>
                <span className={styles.statLabel}>Participants</span>
              </div>
            </div>
            
            <div className={styles.statCard}>
              <Gift className={styles.statIcon} />
              <div className={styles.statContent}>
                <span className={styles.statValue}>{raffle.total_entries}</span>
                <span className={styles.statLabel}>Total Entries</span>
              </div>
            </div>
            
            {raffle.user_entry_count && raffle.user_entry_count > 0 && (
              <div className={styles.statCard}>
                <Star className={styles.statIcon} />
                <div className={styles.statContent}>
                  <span className={styles.statValue}>{raffle.user_entry_count}</span>
                  <span className={styles.statLabel}>Your Entries</span>
                </div>
              </div>
            )}
            
            {raffle.user_entry_count && raffle.total_entries > 0 && (
              <div className={styles.statCard}>
                <Trophy className={styles.statIcon} />
                <div className={styles.statContent}>
                  <span className={styles.statValue}>{Math.round((raffle.user_entry_count / raffle.total_entries) * 100) || 0}%</span>
                  <span className={styles.statLabel}>Win Chance</span>
                </div>
              </div>
            )}
          </div>

          {/* Entry Options */}
          {raffle.status === 'live' && (
            <div className={styles.section}>
              <h2>Entry Options</h2>
              <div className={styles.entryOptions}>
                {raffle.coin_entry_cost && raffle.coin_entry_cost > 0 && (
                  <div className={styles.entryOption}>
                    <div className={styles.entryOptionHeader}>
                      <Coins className={styles.entryOptionIcon} />
                      <h3>Enter with Coins</h3>
                    </div>
                    <p>Cost: {raffle.coin_entry_cost} coins per entry</p>
                    <Button 
                      variant="outline"
                      onClick={() => setEntryModalOpen(true)}
                    >
                      Use Coins
                    </Button>
                  </div>
                )}
                
                {raffle.ruby_entry_cost && raffle.ruby_entry_cost > 0 && (
                  <div className={styles.entryOption}>
                    <div className={styles.entryOptionHeader}>
                      <Gift className={styles.entryOptionIcon} />
                      <h3>Enter with Rubies</h3>
                    </div>
                    <p>Cost: {raffle.ruby_entry_cost} rubies per entry</p>
                    <Button 
                      variant="outline"
                      onClick={() => setEntryModalOpen(true)}
                    >
                      Use Rubies
                    </Button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Entry Modal */}
        <EntryModal
          raffle={raffle}
          open={entryModalOpen}
          onClose={() => setEntryModalOpen(false)}
          onEntry={handleEntry}
          loading={entryLoading}
        />

        {/* Referral Modal */}
        <ReferralModal
          raffleId={raffle.id}
          open={referralModalOpen}
          onClose={() => setReferralModalOpen(false)}
        />
      </div>
    </>
  );
}

// Entry Modal Component
interface EntryModalProps {
  raffle: Raffle;
  open: boolean;
  onClose: () => void;
  onEntry: (currency: 'coins' | 'rubies', amount: number) => void;
  loading: boolean;
}

function EntryModal({ raffle, open, onClose, onEntry, loading }: EntryModalProps) {
  const [currency, setCurrency] = useState<'coins' | 'rubies'>('coins');
  const [entries, setEntries] = useState(1);

  const getCost = () => {
    return currency === 'coins' 
      ? (raffle.coin_entry_cost || 0) * entries
      : (raffle.ruby_entry_cost || 0) * entries;
  };

  const handleSubmit = () => {
    onEntry(currency, entries);
  };

  return (
    <Modal open={open} onClose={onClose} title="Enter Raffle">
      <div className={styles.entryForm}>
        <div className={styles.currencySelect}>
          {raffle.coin_entry_cost && raffle.coin_entry_cost > 0 && (
            <label className={styles.currencyOption}>
              <input
                type="radio"
                name="currency"
                value="coins"
                checked={currency === 'coins'}
                onChange={(e) => setCurrency(e.target.value as 'coins')}
              />
              <span>Coins ({raffle.coin_entry_cost} per entry)</span>
            </label>
          )}
          
          {raffle.ruby_entry_cost && raffle.ruby_entry_cost > 0 && (
            <label className={styles.currencyOption}>
              <input
                type="radio"
                name="currency"
                value="rubies"
                checked={currency === 'rubies'}
                onChange={(e) => setCurrency(e.target.value as 'rubies')}
              />
              <span>Rubies ({raffle.ruby_entry_cost} per entry)</span>
            </label>
          )}
        </div>

        <div className={styles.entryCount}>
          <label htmlFor="entries">Number of Entries:</label>
          <input
            id="entries"
            type="number"
            min="1"
            max="10"
            value={entries}
            onChange={(e) => setEntries(Math.max(1, parseInt(e.target.value) || 1))}
          />
        </div>

        <div className={styles.costSummary}>
          Total Cost: {getCost()} {currency}
        </div>

        <div className={styles.modalActions}>
          <Button variant="outline" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSubmit} loading={loading}>
            Enter Raffle
          </Button>
        </div>
      </div>
    </Modal>
  );
}

// Referral Modal Component
interface ReferralModalProps {
  raffleId: string;
  open: boolean;
  onClose: () => void;
}

function ReferralModal({ raffleId, open, onClose }: ReferralModalProps) {
  const [referralLink, setReferralLink] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (open) {
      generateReferralLink();
    }
  }, [open]);

  const generateReferralLink = async () => {
    try {
      setLoading(true);
      const link = await raffleService.generateReferralLink(raffleId);
      setReferralLink(`${window.location.origin}/signup?ref=${link.referral_code}`);
    } catch (err) {
      console.error('Failed to generate referral link:', err);
    } finally {
      setLoading(false);
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy link:', err);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Share & Earn Entries">
      <div className={styles.referralContent}>
        <p>
          Invite friends to join SocialConnect and earn bonus entries for this raffle!
          You'll get 1 bonus entry for each friend who signs up using your link.
        </p>

        {loading ? (
          <Loading variant="spinner" />
        ) : (
          <div className={styles.referralLink}>
            <input
              type="text"
              value={referralLink}
              readOnly
              className={styles.linkInput}
            />
            <Button
              variant="outline"
              onClick={copyLink}
              className={styles.copyButton}
            >
              <Copy className={styles.buttonIcon} />
              {copied ? 'Copied!' : 'Copy'}
            </Button>
          </div>
        )}

        <div className={styles.shareButtons}>
          <Button
            variant="outline"
            onClick={() => window.open(`https://twitter.com/intent/tweet?text=Join me on SocialConnect!&url=${encodeURIComponent(referralLink)}`, '_blank')}
          >
            Share on Twitter
          </Button>
          <Button
            variant="outline"
            onClick={() => window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(referralLink)}`, '_blank')}
          >
            Share on Facebook
          </Button>
        </div>
      </div>
    </Modal>
  );
}