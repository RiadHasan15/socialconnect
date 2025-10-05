import React, { useState, useEffect } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { raffleService, Raffle, RaffleEntry, UserRaffleStats } from '../../helpers/raffleService';
import { Loading } from '../../components/Loading';
import { ErrorDisplay } from '../../components/ErrorDisplay';
import { Button } from '../../components/Button';
import { Modal } from '../../components/Modal';
import { Gift, Users, Clock, Trophy, Zap, ArrowLeft, ExternalLink, Copy, Star, Coins, Timer } from 'lucide-react';
import styles from './raffle-detail.module.css';

// Helper to extract count value from number or object
function getCountValue(val: any): number {
  if (typeof val === 'number') return val;
  if (val && typeof val === 'object' && 'count' in val) return val.count;
  return 0;
}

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

  const formatDate = (dateString: string | undefined | null) => {
    if (!dateString) return '';
    // Manual parse for YYYY-MM-DD or YYYY-MM-DDTHH:mm:ss formats
    let date: Date | null = null;
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
      // Format: YYYY-MM-DD
      const [year, month, day] = dateString.split('-');
      date = new Date(Number(year), Number(month) - 1, Number(day));
    } else if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(dateString)) {
      // ISO format
      date = new Date(dateString);
    } else {
      // Try native Date parsing
      date = new Date(dateString);
    }
    if (!date || isNaN(date.getTime())) {
      console.warn('Invalid date string:', dateString);
      return dateString;
    }
    return date.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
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

  const getCompletionPercentage = () => {
    if (raffle.max_total_entries && raffle.max_total_entries > 0) {
      const totalEntries = getCountValue(raffle.total_entries);
      const percentage = Math.round((totalEntries / raffle.max_total_entries) * 100);
      return isNaN(percentage) || !isFinite(percentage) ? 0 : percentage;
    }
    return 0;
  };

  // Debug: Log the raffle status
  console.log('Raffle detail page - Status:', raffle.status, 'Start:', raffle.start_time, 'End:', raffle.end_time);

  return (
    <>
      <Head>
        <title>{raffle.title} - SocialConnect Raffles</title>
        <meta name="description" content={raffle.description || `Enter the ${raffle.title} raffle on SocialConnect`} />
      </Head>

      <div className={styles.container}>
        {/* Top Navigation */}
        <div className={styles.topNav}>
          <Link href="/raffles" className={styles.backButton}>
            <ArrowLeft className={styles.backIcon} />
            <span>All Raffles</span>
          </Link>
          
          <div className={`${styles.statusBadge} ${styles[`status-${raffle.status}`]}`}>
            {getStatusIcon(raffle.status)}
            <span>{getStatusText(raffle.status)}</span>
          </div>
        </div>

        {/* Hero Banner */}
        <div className={styles.heroBanner}>
          <div className={styles.heroBackground}>
            {raffle.image_url && (
              <img src={raffle.image_url} alt={raffle.title} className={styles.heroBackgroundImage} />
            )}
            <div className={styles.heroOverlay}></div>
          </div>
          
          <div className={styles.heroContentWrapper}>
            <div className={styles.heroLeft}>
              {raffle.image_url && (
                <div className={styles.prizeImageContainer}>
                  <img src={raffle.image_url} alt={raffle.title} className={styles.prizeImage} />
                  {raffle.status === 'live' && (
                    <div className={styles.livePulse}>
                      <Zap className={styles.livePulseIcon} />
                      <span>LIVE NOW</span>
                    </div>
                  )}
                </div>
              )}
            </div>
            
            <div className={styles.heroRight}>
              <div className={styles.prizeHeader}>
                <h1 className={styles.prizeTitle}>{raffle.title}</h1>
                {raffle.description && (
                  <p className={styles.prizeDescription}>{raffle.description}</p>
                )}
              </div>

              {/* Countdown/Timing */}
              <div className={styles.timingCard}>
                {raffle.status === 'coming_soon' ? (
                  <>
                    <div className={styles.timingLabel}>
                      <Clock className={styles.timingIcon} />
                      <span>Starts In</span>
                    </div>
                    <div className={styles.timingValue}>{formatDate(raffle.start_time)}</div>
                  </>
                ) : raffle.status === 'live' ? (
                  <>
                    <div className={styles.timingLabel}>
                      <Timer className={styles.timingIcon} />
                      <span>Ends In</span>
                    </div>
                    <div className={styles.timingValue}>{formatDate(raffle.end_time)}</div>
                  </>
                ) : (
                  <>
                    <div className={styles.timingLabel}>
                      <Trophy className={styles.timingIcon} />
                      <span>Ended</span>
                    </div>
                    <div className={styles.timingValue}>{formatDate(raffle.end_time)}</div>
                  </>
                )}
              </div>

              {/* Entry Pricing */}
              <div className={styles.pricingCards}>
                {raffle.coin_entry_cost > 0 && (
                  <div className={styles.pricingCard}>
                    <div className={styles.pricingIcon}>🪙</div>
                    <div className={styles.pricingAmount}>{raffle.coin_entry_cost}</div>
                    <div className={styles.pricingLabel}>Coins per entry</div>
                  </div>
                )}
                {raffle.ruby_entry_cost > 0 && (
                  <div className={styles.pricingCard}>
                    <div className={styles.pricingIcon}>💎</div>
                    <div className={styles.pricingAmount}>{raffle.ruby_entry_cost}</div>
                    <div className={styles.pricingLabel}>Rubies per entry</div>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              {raffle.status === 'live' && (
                <div className={styles.actionButtons}>
                  <button 
                    className={styles.primaryAction}
                    onClick={() => setEntryModalOpen(true)}
                  >
                    <Gift className={styles.actionIcon} />
                    <span>Enter Raffle Now</span>
                    <span className={styles.actionArrow}>→</span>
                  </button>
                  
                  <button 
                    className={styles.secondaryAction}
                    onClick={() => setReferralModalOpen(true)}
                  >
                    <Users className={styles.actionIcon} />
                    <span>Share & Earn Entries</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Stats Bar */}
        <div className={styles.statsBar}>
          <div className={styles.statsBarInner}>
            <div className={styles.statItem}>
              <div className={styles.statIconWrapper}>
                <Users className={styles.statItemIcon} />
              </div>
              <div className={styles.statItemContent}>
                <div className={styles.statItemValue}>{raffle.total_participants || 0}</div>
                <div className={styles.statItemLabel}>Participants</div>
              </div>
            </div>
            
            <div className={styles.statDivider}></div>
            
            <div className={styles.statItem}>
              <div className={styles.statIconWrapper}>
                <Gift className={styles.statItemIcon} />
              </div>
              <div className={styles.statItemContent}>
                <div className={styles.statItemValue}>{getCountValue(raffle.total_entries)}</div>
                <div className={styles.statItemLabel}>Total Entries</div>
              </div>
            </div>
            
            {raffle.user_entry_count && raffle.user_entry_count > 0 && (
              <>
                <div className={styles.statDivider}></div>
                <div className={styles.statItem}>
                  <div className={styles.statIconWrapper}>
                    <Star className={styles.statItemIcon} />
                  </div>
                  <div className={styles.statItemContent}>
                    <div className={styles.statItemValue}>{raffle.user_entry_count}</div>
                    <div className={styles.statItemLabel}>Your Entries</div>
                  </div>
                </div>
              </>
            )}
            
            {raffle.user_entry_count && raffle.total_entries > 0 && (
              <>
                <div className={styles.statDivider}></div>
                <div className={styles.statItem}>
                  <div className={styles.statIconWrapper}>
                    <Trophy className={styles.statItemIcon} />
                  </div>
                  <div className={styles.statItemContent}>
                    <div className={styles.statItemValue}>
                      {Math.round((raffle.user_entry_count / getCountValue(raffle.total_entries)) * 100) || 0}%
                    </div>
                    <div className={styles.statItemLabel}>Win Probability</div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Progress Section */}
        {raffle.max_total_entries && raffle.max_total_entries > 0 && (
          <div className={styles.progressSection}>
            <div className={styles.progressHeader}>
              <div className={styles.progressLabel}>
                <span className={styles.progressTitle}>Entry Progress</span>
                <span className={styles.progressPercentage}>{getCompletionPercentage()}%</span>
              </div>
              <div className={styles.progressCount}>
                {getCountValue(raffle.total_entries)} / {raffle.max_total_entries} entries
              </div>
            </div>
            <div className={styles.progressBarWrapper}>
              <div 
                className={styles.progressBarFill}
                style={{ width: `${getCompletionPercentage()}%` }}
              >
                <div className={styles.progressBarGlow}></div>
              </div>
            </div>
          </div>
        )}

        {/* How to Enter Section */}
        {raffle.status === 'live' && (
          <div className={styles.howToEnterSection}>
            <h2 className={styles.sectionTitle}>How to Enter</h2>
            <div className={styles.howToEnterGrid}>
              <div className={styles.howToEnterCard}>
                <div className={styles.howToEnterStep}>1</div>
                <div className={styles.howToEnterIcon}>🎯</div>
                <h3>Choose Your Currency</h3>
                <p>Select between coins or rubies to purchase your raffle entries</p>
              </div>
              
              <div className={styles.howToEnterCard}>
                <div className={styles.howToEnterStep}>2</div>
                <div className={styles.howToEnterIcon}>🎫</div>
                <h3>Buy Entries</h3>
                <p>Purchase as many entries as you want (up to {raffle.max_entries_per_user || 10} per user)</p>
              </div>
              
              <div className={styles.howToEnterCard}>
                <div className={styles.howToEnterStep}>3</div>
                <div className={styles.howToEnterIcon}>🎁</div>
                <h3>Win Amazing Prizes</h3>
                <p>Winners will be randomly selected when the raffle ends</p>
              </div>
            </div>
          </div>
        )}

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