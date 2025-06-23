import React from 'react';
import { Helmet } from 'react-helmet';
import { CoinPackage, CoinPackageProps } from '../components/CoinPackage';
import styles from './shop.module.css';

const coinPackages: CoinPackageProps[] = [
  {
    coins: 100,
    price: 0.99,
  },
  {
    coins: 500,
    price: 4.99,
    bonus: 1, // ~1% more coins compared to base
  },
  {
    coins: 1200,
    price: 9.99,
    bonus: 20, // ~20% more coins
    isPopular: true,
  },
  {
    coins: 3000,
    price: 24.99,
    bonus: 21, // ~21% more coins
  },
  {
    coins: 7500,
    price: 49.99,
    bonus: 51, // ~51% more coins
  },
  {
    coins: 15000,
    price: 99.99,
    bonus: 51, // ~51% more coins
    isBestValue: true,
  },
];

export default function ShopPage() {
  return (
    <>
      <Helmet>
        <title>Coin Shop - Tip</title>
        <meta name="description" content="Purchase coins to tip your favorite creators on Tip. Get bonus coins on larger packages." />
      </Helmet>
      <div className={styles.pageContainer}>
        <header className={styles.header}>
          <h1 className={styles.title}>Coin Shop</h1>
          <p className={styles.subtitle}>
            Get coins to tip creators, unlock exclusive content, and more.
          </p>
        </header>
        <main className={styles.packagesGrid}>
          {coinPackages.map((pkg) => (
            <CoinPackage key={pkg.coins} {...pkg} />
          ))}
        </main>
      </div>
    </>
  );
}