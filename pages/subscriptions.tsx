import React from 'react';
import { Helmet } from 'react-helmet';
import { SubscriptionManager } from '../components/SubscriptionManager';
import styles from './subscriptions.module.css';

const SubscriptionsPage = () => {
  return (
    <>
      <Helmet>
        <title>Manage Subscriptions — Tip</title>
        <meta
          name="description"
          content="View your active subscriptions and manage your creator dashboard."
        />
      </Helmet>
      <div className={styles.pageContainer}>
        <header className={styles.header}>
          <h1 className={styles.title}>Subscriptions</h1>
          <p className={styles.subtitle}>
            Manage your active subscriptions or view your creator dashboard.
          </p>
        </header>
        <main className={styles.mainContent}>
          <SubscriptionManager />
        </main>
      </div>
    </>
  );
};

export default SubscriptionsPage;