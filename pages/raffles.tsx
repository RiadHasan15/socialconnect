import React, { useState, useEffect } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { raffleService, Raffle } from '../helpers/raffleService';
import { Loading } from '../components/Loading';
import { ErrorDisplay } from '../components/ErrorDisplay';
import { Button } from '../components/Button';
import { Gift, Users, Clock, Trophy, Zap, Star, Target, Timer } from 'lucide-react';
import styles from './raffles.module.css';

interface RafflesPageData {
  raffles: Raffle[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

interface RaffleCategory {
  name: string;
  count: number;
}

export default function RafflesPage() {
  const [data, setData] = useState<RafflesPageData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'live' | 'coming_soon' | 'ended'>('live');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [categories, setCategories] = useState<RaffleCategory[]>([]);

  useEffect(() => {
    loadRaffles();
  }, [activeTab, activeCategory]);

  const loadRaffles = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const status = activeTab === 'ended' ? 'closed' : activeTab;
      const result = await raffleService.getRaffles({ 
        status,
        limit: 20 
      });
      
      setData(result);
      
      // Extract categories from raffles
      if (result.raffles) {
        const categoryMap = new Map();
        result.raffles.forEach(raffle => {
          const category = getRaffleCategory(raffle.title);
          categoryMap.set(category, (categoryMap.get(category) || 0) + 1);
        });
        
        const categoryList: RaffleCategory[] = [
          { name: 'all', count: result.raffles.length },
          ...Array.from(categoryMap.entries()).map(([name, count]) => ({ name, count }))
        ];
        setCategories(categoryList);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load raffles');
    } finally {
      setLoading(false);
    }
  };

  const getRaffleCategory = (title: string) => {
    const lowerTitle = title.toLowerCase();
    if (lowerTitle.includes('instant')) return 'instant win';
    if (lowerTitle.includes('cash') || lowerTitle.includes('£')) return 'cash';
    if (lowerTitle.includes('car') || lowerTitle.includes('range rover')) return 'car';
    if (lowerTitle.includes('tech') || lowerTitle.includes('phone') || lowerTitle.includes('laptop')) return 'tech';
    return 'other';
  };

  const getFilteredRaffles = () => {
    if (!data?.raffles) return [];
    if (activeCategory === 'all') return data.raffles;
    
    return data.raffles.filter(raffle => {
      const category = getRaffleCategory(raffle.title);
      return category === activeCategory;
    });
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
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading && !data) {
    return (
      <div className={styles.container}>
        <Loading variant="skeleton" className={styles.loading} />
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className={styles.container}>
        <ErrorDisplay 
          variant="page" 
          title="Failed to Load Raffles"
          message={error}
          onRefresh={loadRaffles}
          showRefresh
        />
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>Live Raffles - SocialConnect</title>
        <meta name="description" content="Join exciting live raffles and win amazing prizes on SocialConnect" />
      </Head>

      <div className={styles.container}>
        {/* Hero Header */}
        <div className={styles.hero}>
          <div className={styles.heroContent}>
            <div className={styles.heroStats}>
              <div className={styles.statBadge}>
                <Star className={styles.statIcon} />
                <span>{data?.raffles.filter(r => r.status === 'live').length || 0} active raffles</span>
              </div>
              <div className={styles.statBadge}>
                <Users className={styles.statIcon} />
                <span>{data?.raffles.filter(r => r.status === 'coming_soon').length || 0} ending soon</span>
              </div>
            </div>
            <h1 className={styles.heroTitle}>LIVE RAFFLES</h1>
            <div className={styles.heroFilters}>
              {categories.map(category => (
                <button 
                  key={category.name}
                  className={`${styles.filter} ${activeCategory === category.name ? styles.filterActive : ''}`} 
                  onClick={() => setActiveCategory(category.name)}
                >
                  {category.name === 'all' ? 'All' : 
                   category.name === 'instant win' ? 'Instant Win' :
                   category.name.charAt(0).toUpperCase() + category.name.slice(1)}
                  {category.count > 0 && ` (${category.count})`}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Status Tabs */}
        <div className={styles.tabsContainer}>
          <div className={styles.tabs}>
            <button
              className={`${styles.tab} ${activeTab === 'live' ? styles.tabActive : ''}`}
              onClick={() => setActiveTab('live')}
            >
              <Zap className={styles.tabIcon} />
              Live ({data?.raffles.filter(r => r.status === 'live').length || 0})
            </button>
            <button
              className={`${styles.tab} ${activeTab === 'coming_soon' ? styles.tabActive : ''}`}
              onClick={() => setActiveTab('coming_soon')}
            >
              <Clock className={styles.tabIcon} />
              Coming Soon ({data?.raffles.filter(r => r.status === 'coming_soon').length || 0})
            </button>
            <button
              className={`${styles.tab} ${activeTab === 'ended' ? styles.tabActive : ''}`}
              onClick={() => setActiveTab('ended')}
            >
              <Trophy className={styles.tabIcon} />
              Ended ({data?.raffles.filter(r => r.status === 'closed').length || 0})
            </button>
          </div>
        </div>

        {/* Raffles Grid */}
        <div className={styles.rafflesContainer}>
          {loading && (
            <div className={styles.loadingOverlay}>
              <Loading variant="spinner" size="lg" />
            </div>
          )}

          {getFilteredRaffles().length === 0 ? (
            <div className={styles.emptyState}>
              <Target className={styles.emptyIcon} />
              <h3>No {activeTab.replace('_', ' ')} raffles</h3>
              <p>Check back soon for new exciting raffles!</p>
            </div>
          ) : (
            <div className={styles.rafflesGrid}>
              {getFilteredRaffles().map((raffle) => (
                <RaffleCard 
                  key={raffle.id} 
                  raffle={raffle}
                  onEnter={() => loadRaffles()}
                />
              ))}
            </div>
          )}
        </div>

        {/* How Raffles Work */}
        <div className={styles.howItWorksSection}>
          <div className={styles.howItWorksContainer}>
            <h2 className={styles.howItWorksTitle}>How Raffles Work</h2>
            <div className={styles.stepsGrid}>
              <div className={styles.step}>
                <div className={styles.stepNumber}>1</div>
                <h3 className={styles.stepTitle}>Complete Your Profile</h3>
                <p className={styles.stepDescription}>Only users with completed profiles can enter raffles</p>
              </div>
              <div className={styles.step}>
                <div className={styles.stepNumber}>2</div>
                <h3 className={styles.stepTitle}>Enter Raffles</h3>
                <p className={styles.stepDescription}>Use coins, rubies, or complete tasks to earn entries</p>
              </div>
              <div className={styles.step}>
                <div className={styles.stepNumber}>3</div>
                <h3 className={styles.stepTitle}>Refer Friends</h3>
                <p className={styles.stepDescription}>Invite friends to earn bonus entries for active raffles</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

// Countdown Timer Component
function CountdownTimer({ endTime }: { endTime: string }) {
  const [timeLeft, setTimeLeft] = useState({ hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date().getTime();
      const end = new Date(endTime).getTime();
      const difference = end - now;

      if (difference > 0) {
        setTimeLeft({
          hours: Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
          minutes: Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60)),
          seconds: Math.floor((difference % (1000 * 60)) / 1000)
        });
      } else {
        setTimeLeft({ hours: 0, minutes: 0, seconds: 0 });
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [endTime]);

  return (
    <div className={styles.countdown}>
      <Timer className={styles.countdownIcon} />
      <span className={styles.countdownText}>
        {String(timeLeft.hours).padStart(2, '0')}:
        {String(timeLeft.minutes).padStart(2, '0')}:
        {String(timeLeft.seconds).padStart(2, '0')}
      </span>
    </div>
  );
}

// Raffle Card Component
interface RaffleCardProps {
  raffle: Raffle;
  onEnter: () => void;
}

function RaffleCard({ raffle, onEnter }: RaffleCardProps) {
  const getPrizeValue = () => {
    // Extract prize value from title
    const match = raffle.title.match(/£([\d,]+)/);
    return match ? match[1] : '1,000';
  };

  const getPrizeType = () => {
    if (raffle.title.toLowerCase().includes('cash')) return 'cash';
    if (raffle.title.toLowerCase().includes('credit')) return 'credit';
    if (raffle.title.toLowerCase().includes('car') || raffle.title.toLowerCase().includes('range rover')) return 'car';
    return 'instant';
  };

  const getCompletionPercentage = () => {
    // Mock calculation - in real app this would come from raffle data
    const percentages = [30, 9, 37, 14, 78, 18, 23, 33];
    return percentages[parseInt(raffle.id.slice(-1), 16) % percentages.length];
  };

  return (
    <div className={styles.raffleCard}>
      {/* Countdown Timer */}
      <CountdownTimer endTime={raffle.end_time} />
      
      {/* Prize Image */}
      <div className={styles.prizeImage}>
        {raffle.image_url ? (
          <img src={raffle.image_url} alt={raffle.title} />
        ) : (
          <div className={styles.prizePlaceholder}>
            {getPrizeType() === 'car' && <div className={styles.carIcon}>🚗</div>}
            {getPrizeType() === 'cash' && <div className={styles.cashIcon}>💰</div>}
            {getPrizeType() === 'credit' && <div className={styles.creditIcon}>🪙</div>}
            {getPrizeType() === 'instant' && <div className={styles.instantIcon}>⚡</div>}
          </div>
        )}
        
        {/* Prize Labels */}
        {raffle.title.toLowerCase().includes('instant') && (
          <div className={styles.instantWinBadge}>INSTANT WIN</div>
        )}
        {getPrizeType() === 'car' && (
          <div className={styles.premiumBadge}>PREMIUM</div>
        )}
      </div>

      {/* Prize Details */}
      <div className={styles.prizeDetails}>
        <div className={styles.prizeHeader}>
          <div className={styles.prizeValue}>
            {getPrizeType() === 'cash' && (
              <div className={styles.winBadge}>WIN</div>
            )}
            <h3 className={styles.prizeAmount}>£{getPrizeValue()}</h3>
            <p className={styles.prizeDescription}>
              {raffle.title.replace(/£[\d,]+/, '').trim()}
            </p>
          </div>
        </div>

        {/* Alternative Cash Option */}
        {getPrizeType() === 'car' && (
          <p className={styles.cashAlternative}>Cash alternative: £{getPrizeValue()}</p>
        )}

        {/* Entry Price */}
        <div className={styles.entryPrice}>£0.10</div>

        {/* Progress Bar */}
        <div className={styles.progress}>
          <div className={styles.progressBar}>
            <div 
              className={styles.progressFill} 
              style={{ width: `${getCompletionPercentage()}%` }}
            ></div>
          </div>
          <span className={styles.progressText}>{getCompletionPercentage()}% SOLD</span>
        </div>

        {/* Enter Button */}
        <Link href={`/raffles/${raffle.id}`} passHref>
          <button className={styles.enterButton}>
            Enter now ⚡
          </button>
        </Link>
      </div>
    </div>
  );
}