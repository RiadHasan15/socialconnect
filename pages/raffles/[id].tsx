import React, { useState, useEffect } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { raffleService, Raffle, RaffleEntry } from '../../helpers/raffleService';
import { Loading } from '../../components/Loading';
import { ErrorDisplay } from '../../components/ErrorDisplay';
import { Button } from '../../components/Button';
import { Modal } from '../../components/Modal';
import { 
  Gift, Users, Clock, Trophy, Zap, ArrowLeft, Copy, Star, Coins, Timer, 
  Calendar, Ticket, Download, Share2, ChevronLeft, ChevronRight, Plus, Check
} from 'lucide-react';
import styles from './[id].module.css';

// Helper to extract count value from number or object
function getCountValue(val: any): number {
  if (typeof val === 'number') return val;
  if (val && typeof val === 'object' && 'count' in val) return val.count;
  return 0;
}

interface TicketOption {
  quantity: number;
  price: number;
  discount?: string;
}

export default function RaffleDetailPage() {
  const router = useRouter();
  const { id } = router.query;
  
  const [raffle, setRaffle] = useState<Raffle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [selectedTicketOption, setSelectedTicketOption] = useState<TicketOption | null>(null);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<'wallet' | 'paypal' | 'stripe'>('wallet');
  const [currentSlide, setCurrentSlide] = useState(0);
  const [activeTab, setActiveTab] = useState<'recent-buyers' | 'my-tickets'>('recent-buyers');
  const [userTickets, setUserTickets] = useState<any[]>([]);
  const [showAllBuyers, setShowAllBuyers] = useState(false);
  const [showAllWinners, setShowAllWinners] = useState(false);
  const [activeFaqIndex, setActiveFaqIndex] = useState<number | null>(null);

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
      setRaffle(raffleResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load raffle');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string | undefined | null) => {
    if (!dateString) return '';
    let date: Date | null = null;
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
      const [year, month, day] = dateString.split('-');
      date = new Date(Number(year), Number(month) - 1, Number(day));
    } else if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(dateString)) {
      date = new Date(dateString);
    } else {
      date = new Date(dateString);
    }
    if (!date || isNaN(date.getTime())) {
      return dateString;
    }
    return date.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  const getCompletionPercentage = () => {
    if (!raffle || !raffle.max_total_entries || raffle.max_total_entries === 0) return 0;
    const totalEntries = getCountValue(raffle.total_entries);
    const percentage = Math.round((totalEntries / raffle.max_total_entries) * 100);
    return isNaN(percentage) || !isFinite(percentage) ? 0 : percentage;
  };

  const ticketOptions: TicketOption[] = raffle ? [
    { quantity: 1, price: raffle.coin_entry_cost || 0.99 },
    { quantity: 5, price: (raffle.coin_entry_cost || 0.99) * 5 * 0.9, discount: 'SAVE 10%' },
    { quantity: 10, price: (raffle.coin_entry_cost || 0.99) * 10 * 0.9, discount: 'SAVE 10%' },
    { quantity: 20, price: (raffle.coin_entry_cost || 0.99) * 20 * 0.85, discount: 'SAVE 15%' },
  ] : [];

  const handleTicketSelect = (option: TicketOption) => {
    setSelectedTicketOption(option);
  };

  const handleBuyTickets = () => {
    if (!selectedTicketOption) {
      setSelectedTicketOption(ticketOptions[2]); // Default to 10 tickets
    }
    setPaymentModalOpen(true);
  };

  const processPayment = async () => {
    if (!raffle || !selectedTicketOption) return;
    
    try {
      // Process payment logic here
      alert(`Processing payment for ${selectedTicketOption.quantity} tickets...`);
      setPaymentModalOpen(false);
    } catch (err) {
      console.error('Payment failed:', err);
    }
  };

  // Slideshow
  const slides = raffle?.image_url ? [raffle.image_url, raffle.image_url, raffle.image_url] : [];
  
  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % slides.length);
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);
  };

  useEffect(() => {
    const interval = setInterval(nextSlide, 5000);
    return () => clearInterval(interval);
  }, [slides.length]);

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

      <div className={styles.modernContainer}>
        {/* Back Button */}
        <div className={styles.backButtonContainer}>
          <Link href="/raffles" className={styles.backButton}>
            <ArrowLeft size={20} />
            <span>Back to Raffles</span>
          </Link>
        </div>

        {/* Slideshow Section */}
        <div className={styles.ticketContainer}>
          <div className={styles.slideshow}>
            {slides.length > 0 && (
              <>
                <button className={`${styles.slideArrow} ${styles.left}`} onClick={prevSlide}>
                  <ChevronLeft />
                </button>
                <button className={`${styles.slideArrow} ${styles.right}`} onClick={nextSlide}>
                  <ChevronRight />
                </button>
                
                {slides.map((slide, index) => (
                  <img
                    key={index}
                    src={slide}
                    alt={raffle.title}
                    className={`${styles.slide} ${index === currentSlide ? styles.active : ''}`}
                  />
                ))}
                
                {/* Countdown Overlay */}
                <CountdownTimer endTime={raffle.status === 'coming_soon' ? raffle.start_time : raffle.end_time} />
              </>
            )}
          </div>

          {/* Prize Details */}
          <div className={styles.prizeDetails}>
            <div className={styles.titleContainer}>
              <h2 className={styles.prizeTitle}>{raffle.title}</h2>
              <div className={styles.titlePrice}>
                {raffle.coin_entry_cost ? `${raffle.coin_entry_cost} coins` : '£0.99'}
              </div>
            </div>

            {/* Draw Info */}
            <div className={styles.drawInfo}>
              <div className={styles.infoBox}>
                <div className={styles.infoIcon}><Calendar /></div>
                <div className={styles.infoLabel}>Draw Date</div>
                <div className={styles.infoValue}>{formatDate(raffle.end_time)}</div>
              </div>
              <div className={styles.infoBox}>
                <div className={styles.infoIcon}><Ticket /></div>
                <div className={styles.infoLabel}>Tickets Sold</div>
                <div className={styles.infoValue}>{getCountValue(raffle.total_entries)}/{raffle.max_total_entries || 200}</div>
              </div>
              <div className={styles.infoBox}>
                <div className={styles.infoIcon}><Timer /></div>
                <div className={styles.infoLabel}>Tickets Remaining</div>
                <div className={styles.infoValue}>{(raffle.max_total_entries || 200) - getCountValue(raffle.total_entries)}</div>
              </div>
            </div>

            {/* Progress Bar */}
            <div className={styles.progressContainer}>
              <div className={styles.progressText}>
                <span>{getCompletionPercentage()}% sold</span>
                <span style={{ color: '#e41e3f', fontWeight: 'bold' }}>
                  {raffle.max_total_entries || 200} tickets available
                </span>
              </div>
              <div className={styles.progressBar}>
                <div 
                  className={styles.progressFill} 
                  style={{ width: `${getCompletionPercentage()}%` }}
                ></div>
              </div>
            </div>

            {/* Ticket Grid */}
            <div className={styles.ticketGrid}>
              {ticketOptions.map((option, index) => (
                <div
                  key={index}
                  className={`${styles.ticketOption} ${selectedTicketOption?.quantity === option.quantity ? styles.selected : ''}`}
                  onClick={() => handleTicketSelect(option)}
                >
                  <div className={styles.ticketQuantity}>{option.quantity} Ticket{option.quantity > 1 ? 's' : ''}</div>
                  <div className={styles.ticketPrice}>£{option.price.toFixed(2)}</div>
                  {option.discount && <div className={styles.ticketDiscount}>{option.discount}</div>}
                </div>
              ))}
            </div>

            {/* Buy Button */}
            <button className={styles.buyBtn} onClick={handleBuyTickets}>
              Buy {selectedTicketOption?.quantity || 10} Tickets for £{(selectedTicketOption?.price || ticketOptions[2].price).toFixed(2)} ⚡
            </button>
          </div>
        </div>

        {/* Tabbed Section */}
        <div className={styles.tabsContainer}>
          <div className={styles.tabsHeader}>
            <div
              className={`${styles.tab} ${activeTab === 'recent-buyers' ? styles.active : ''}`}
              onClick={() => setActiveTab('recent-buyers')}
            >
              Recent Buyers
            </div>
            <div
              className={`${styles.tab} ${activeTab === 'my-tickets' ? styles.active : ''}`}
              onClick={() => setActiveTab('my-tickets')}
            >
              My Tickets
            </div>
          </div>

          <div className={styles.tabsContent}>
            {activeTab === 'recent-buyers' && (
              <RecentBuyersTab showAll={showAllBuyers} onLoadMore={() => setShowAllBuyers(true)} />
            )}
            {activeTab === 'my-tickets' && (
              <MyTicketsTab tickets={userTickets} onBuyMore={handleBuyTickets} />
            )}
          </div>
        </div>

        {/* Recent Winners Section */}
        <RecentWinnersSection showAll={showAllWinners} onLoadMore={() => setShowAllWinners(true)} />

        {/* FAQs Section */}
        <FAQSection activeFaqIndex={activeFaqIndex} onToggleFaq={setActiveFaqIndex} />

        {/* Back Button */}
        <div style={{ textAlign: 'center', margin: '20px 0' }}>
          <Link href="/raffles" className={styles.backButton}>
            <ArrowLeft />
            Back to Raffles
          </Link>
        </div>

        {/* Payment Modal */}
        <PaymentModal
          open={paymentModalOpen}
          onClose={() => setPaymentModalOpen(false)}
          ticketOption={selectedTicketOption || ticketOptions[2]}
          selectedPaymentMethod={selectedPaymentMethod}
          onSelectPaymentMethod={setSelectedPaymentMethod}
          onProcessPayment={processPayment}
        />
      </div>
    </>
  );
}

// Countdown Timer Component
function CountdownTimer({ endTime }: { endTime: string }) {
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    const updateTimer = () => {
      const now = new Date().getTime();
      let endDate = new Date(endTime);
      
      if (/^\d{4}-\d{2}-\d{2}$/.test(endTime)) {
        const [year, month, day] = endTime.split('-');
        endDate = new Date(Number(year), Number(month) - 1, Number(day));
      }
      
      const end = endDate.getTime();
      const difference = end - now;

      if (difference > 0) {
        setTimeLeft({
          days: Math.floor(difference / (1000 * 60 * 60 * 24)),
          hours: Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
          minutes: Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60)),
          seconds: Math.floor((difference % (1000 * 60)) / 1000)
        });
      }
    };
    
    updateTimer();
    const timer = setInterval(updateTimer, 1000);
    return () => clearInterval(timer);
  }, [endTime]);

  return (
    <div className={styles.countdownOverlay}>
      <div className={styles.countdownBox}>
        <span className={styles.countdownValue}>{String(timeLeft.days).padStart(2, '0')}</span>
        <span className={styles.countdownLabel}>Days</span>
      </div>
      <div className={styles.countdownBox}>
        <span className={styles.countdownValue}>{String(timeLeft.hours).padStart(2, '0')}</span>
        <span className={styles.countdownLabel}>Hours</span>
      </div>
      <div className={styles.countdownBox}>
        <span className={styles.countdownValue}>{String(timeLeft.minutes).padStart(2, '0')}</span>
        <span className={styles.countdownLabel}>Mins</span>
      </div>
      <div className={styles.countdownBox}>
        <span className={styles.countdownValue}>{String(timeLeft.seconds).padStart(2, '0')}</span>
        <span className={styles.countdownLabel}>Secs</span>
      </div>
    </div>
  );
}

// Recent Buyers Tab
function RecentBuyersTab({ showAll, onLoadMore }: { showAll: boolean; onLoadMore: () => void }) {
  const buyers = [
    { name: 'Emily Johnson', avatar: 'https://i.pravatar.cc/100?img=1', tickets: 5, time: '5 min ago' },
    { name: 'Michael Chen', avatar: 'https://i.pravatar.cc/100?img=2', tickets: 10, time: '12 min ago' },
    { name: 'Sophia Williams', avatar: 'https://i.pravatar.cc/100?img=3', tickets: 20, time: '18 min ago' },
    { name: 'David Brown', avatar: 'https://i.pravatar.cc/100?img=4', tickets: 2, time: '24 min ago' },
    { name: 'Olivia Martinez', avatar: 'https://i.pravatar.cc/100?img=5', tickets: 15, time: '31 min ago' },
  ];

  const displayedBuyers = showAll ? buyers : buyers.slice(0, 3);

  return (
    <div className={styles.buyersSection}>
      <h2 className={styles.sectionTitle}>Recent Buyers</h2>
      <div className={styles.buyersList}>
        {displayedBuyers.map((buyer, index) => (
          <div key={index} className={styles.buyerItem}>
            <img src={buyer.avatar} alt={buyer.name} className={styles.buyerAvatar} />
            <div className={styles.buyerDetails}>
              <div className={styles.buyerName}>{buyer.name}</div>
              <div className={styles.buyerInfo}>
                <span>Bought</span>
                <span className={styles.ticketCount}>{buyer.tickets} tickets</span>
                <span className={styles.buyerTime}>{buyer.time}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
      {!showAll && (
        <div className={styles.loadMoreContainer}>
          <button className={styles.loadMoreBtn} onClick={onLoadMore}>
            <Plus /> Load More Buyers
          </button>
        </div>
      )}
    </div>
  );
}

// My Tickets Tab
function MyTicketsTab({ tickets, onBuyMore }: { tickets: any[]; onBuyMore: () => void }) {
  if (tickets.length === 0) {
    return (
      <div className={styles.noTickets}>
        <Ticket style={{ fontSize: '50px', color: '#e0e7ff', marginBottom: '15px' }} />
        <h3>No Tickets Yet</h3>
        <p>You haven't purchased any tickets for this raffle yet.</p>
        <button className={styles.buyBtn} onClick={onBuyMore}>
          Buy Tickets Now
        </button>
      </div>
    );
  }

  return (
    <div className={styles.myTicketsSection}>
      {/* Render user tickets here */}
    </div>
  );
}

// Recent Winners Section
function RecentWinnersSection({ showAll, onLoadMore }: { showAll: boolean; onLoadMore: () => void }) {
  const winners = [
    { prize: '£2000 Jet2 Holiday', name: 'Sarah Johnson', avatar: 'https://i.pravatar.cc/100?img=10', tickets: 3, date: '10/07/2023', image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945' },
    { prize: 'Bali Luxury Resort', name: 'Michael Chen', avatar: 'https://i.pravatar.cc/100?img=11', tickets: 5, date: '28/06/2023', image: 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb' },
  ];

  return (
    <div className={styles.winnersSection}>
      <h2 className={styles.sectionTitle}>Recent Winners</h2>
      <div className={styles.winnersGrid}>
        {winners.map((winner, index) => (
          <div key={index} className={styles.winnerCard}>
            <div className={styles.winnerImage} style={{ backgroundImage: `url(${winner.image})` }}></div>
            <div className={styles.winnerDetails}>
              <div className={styles.winnerPrize}>{winner.prize}</div>
              <div className={styles.winnerInfo}>
                <img src={winner.avatar} alt={winner.name} className={styles.winnerAvatar} />
                <div className={styles.winnerName}>{winner.name}</div>
                <div className={styles.winnerBadge}>Winner</div>
              </div>
              <div className={styles.winnerStats}>
                <div className={styles.statItem}>
                  <div className={styles.statLabel}>Tickets Bought</div>
                  <div className={styles.statValue}>{winner.tickets}</div>
                </div>
                <div className={styles.statItem}>
                  <div className={styles.statLabel}>Draw Date</div>
                  <div className={styles.statValue}>{winner.date}</div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// FAQ Section
function FAQSection({ activeFaqIndex, onToggleFaq }: { activeFaqIndex: number | null; onToggleFaq: (index: number | null) => void }) {
  const faqs = [
    {
      question: 'How many times can I enter this competition?',
      answer: 'You can enter this competition as many times as you wish! There\'s no limit to the number of tickets you can purchase. The more tickets you buy, the higher your chances of winning!'
    },
    {
      question: 'How is the winner chosen?',
      answer: 'The winner is selected through a completely transparent and fair process using a certified random number generator. This ensures that every ticket has an equal chance of winning.'
    },
    {
      question: 'When will the winner be announced?',
      answer: 'The draw will take place at the specified draw date and time shown on the raffle page. Winners will be notified immediately via email and their name will be displayed on the winners page.'
    },
    {
      question: 'What does the holiday prize include?',
      answer: 'The holiday prize includes the full value as stated, which can be used towards flights, accommodation, and other travel expenses. Full terms and conditions apply.'
    },
    {
      question: 'How will I receive my tickets?',
      answer: 'Your tickets will be automatically added to your account immediately after purchase. You can view all your tickets in the "My Tickets" tab on this page.'
    },
    {
      question: 'Are there any age restrictions?',
      answer: 'Yes, you must be 18 years or older to enter this competition. By purchasing tickets, you confirm that you meet the age requirement and agree to our terms and conditions.'
    },
  ];

  return (
    <div className={styles.faqsSection}>
      <div className={styles.faqsContainer}>
        <h2 className={styles.faqsTitle}>
          Frequently <span>Asked</span> Questions
        </h2>
        {faqs.map((faq, index) => (
          <div
            key={index}
            className={`${styles.faqItem} ${activeFaqIndex === index ? styles.active : ''}`}
          >
            <button 
              className={styles.faqQuestion} 
              onClick={() => onToggleFaq(activeFaqIndex === index ? null : index)}
            >
              <span className={styles.faqQuestionText}>{faq.question}</span>
              <div className={styles.faqIcon}>
                <Plus size={18} />
              </div>
            </button>
            <div className={styles.faqAnswer}>
              <p>{faq.answer}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// Payment Modal
interface PaymentModalProps {
  open: boolean;
  onClose: () => void;
  ticketOption: TicketOption;
  selectedPaymentMethod: 'wallet' | 'paypal' | 'stripe';
  onSelectPaymentMethod: (method: 'wallet' | 'paypal' | 'stripe') => void;
  onProcessPayment: () => void;
}

function PaymentModal({ open, onClose, ticketOption, selectedPaymentMethod, onSelectPaymentMethod, onProcessPayment }: PaymentModalProps) {
  if (!open) return null;

  return (
    <div className={styles.paymentModal} onClick={onClose}>
      <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
        <span className={styles.closeModal} onClick={onClose}>&times;</span>
        <h2 className={styles.modalTitle}>Complete Your Purchase</h2>
        <p className={styles.modalSubtitle}>Select your preferred payment method</p>
        <p className={styles.modalPrice}>
          Buying {ticketOption.quantity} tickets for <span>£{ticketOption.price.toFixed(2)}</span>
        </p>

        <div className={styles.paymentOptions}>
          <div
            className={`${styles.paymentBtn} ${selectedPaymentMethod === 'wallet' ? styles.selected : ''}`}
            onClick={() => onSelectPaymentMethod('wallet')}
          >
            <div className={`${styles.paymentIcon} ${styles.walletIcon}`}>💼</div>
            Wallet Payment
            <Check className={styles.checkIcon} />
          </div>
          <div
            className={`${styles.paymentBtn} ${selectedPaymentMethod === 'paypal' ? styles.selected : ''}`}
            onClick={() => onSelectPaymentMethod('paypal')}
          >
            <div className={`${styles.paymentIcon} ${styles.paypalIcon}`}>💳</div>
            PayPal
            <Check className={styles.checkIcon} />
          </div>
          <div
            className={`${styles.paymentBtn} ${selectedPaymentMethod === 'stripe' ? styles.selected : ''}`}
            onClick={() => onSelectPaymentMethod('stripe')}
          >
            <div className={`${styles.paymentIcon} ${styles.stripeIcon}`}>💰</div>
            Stripe
            <Check className={styles.checkIcon} />
          </div>
        </div>

        <button className={styles.buyBtn} onClick={onProcessPayment}>
          Confirm Payment
        </button>
      </div>
    </div>
  );
}
