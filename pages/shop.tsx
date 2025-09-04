import React, { useState } from 'react';
import { Helmet } from 'react-helmet';
import { CoinPackage, CoinPackageProps } from '../components/CoinPackage';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { Coins } from 'lucide-react';
import { useAuth } from '../helpers/useAuth';
import { toast } from 'sonner';
import styles from './shop.module.css';

const coinPackages: CoinPackageProps[] = [
  {
    coins: 30,
    price: 0.29,
  },
  {
    coins: 60,
    price: 0.56,
  },
  {
    coins: 90,
    price: 0.85,
  },
  {
    coins: 150,
    price: 1.45,
  },
  {
    coins: 200,
    price: 1.89,
  },
  {
    coins: 250,
    price: 2.39,
  },
  {
    coins: 1000,
    price: 9.45,
    isPopular: true,
  },
];

const CustomCoinInput = () => {
  const { addCoins } = useAuth();
  const [customAmount, setCustomAmount] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const calculatePrice = (coins: number) => {
    // TikTok-style pricing: roughly £0.0095 per coin
    return Math.round(coins * 0.0095 * 100) / 100;
  };

  const handleCustomPurchase = async () => {
    const coins = parseInt(customAmount);
    if (isNaN(coins) || coins < 30 || coins > 2500000) {
      toast.error('Invalid amount', {
        description: 'Please enter between 30 and 2,500,000 coins',
      });
      return;
    }

    setIsLoading(true);
    const price = calculatePrice(coins);
    
    try {
      const result = await addCoins(coins, `Purchased ${coins.toLocaleString()} coins for £${price.toFixed(2)}`);
      
      if (result.success) {
        setCustomAmount('');
        toast.success(`Successfully purchased ${coins.toLocaleString()} coins!`, {
          description: `Your new balance: ${result.newBalance?.toLocaleString()} coins`,
        });
      } else {
        toast.error('Purchase failed', {
          description: result.message,
        });
      }
    } catch (error) {
      console.error('Purchase error:', error);
      toast.error('Purchase failed', {
        description: 'An unexpected error occurred. Please try again.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const price = customAmount ? calculatePrice(parseInt(customAmount) || 0) : 0;

  return (
    <div className={styles.customInputContainer}>
      <div className={styles.coinInfo}>
        <div className={styles.coinIconWrapper}>
          <Coins className={styles.coinIcon} size={48} />
        </div>
        <div className={styles.coinAmount}>
          <Input
            type="number"
            placeholder="Enter amount"
            value={customAmount}
            onChange={(e) => setCustomAmount(e.target.value)}
            min="30"
            max="2500000"
            className={styles.customInput}
          />
        </div>
        <div className={styles.coinLabel}>Coins</div>
        <div className={styles.rangeText}>30-2,500,000</div>
      </div>

      <div className={styles.purchaseSection}>
        <Button
          size="lg"
          className={styles.purchaseButton}
          onClick={handleCustomPurchase}
          disabled={isLoading || !customAmount || parseInt(customAmount) < 30}
        >
          {isLoading ? 'Processing...' : `£${price.toFixed(2)}`}
        </Button>
      </div>
    </div>
  );
};

export default function ShopPage() {
  return (
    <>
      <Helmet>
        <title>Coin Shop - Tip</title>
        <meta name="description" content="Purchase coins to tip your favorite creators on Tip. Get bonus coins on larger packages." />
      </Helmet>
      <div className={styles.pageContainer}>
        <header className={styles.header}>
          <h1 className={styles.title}>Shop</h1>
          <p className={styles.subtitle}>
            Purchase coins and get tipping
          </p>
        </header>
        <main className={styles.packagesGrid}>
          {coinPackages.map((pkg) => (
            <CoinPackage key={pkg.coins} {...pkg} />
          ))}
          <CustomCoinInput />
        </main>
      </div>
    </>
  );
}