import React, { useState } from 'react';
import { Helmet } from 'react-helmet';
import { SubscriptionManager } from '../components/SubscriptionManager';
import { PremiumContentLock } from '../components/PremiumContentLock';
import { Button } from '../components/Button';
import { PostCard } from '../components/PostCard';
import styles from './subscriptions.module.css';

const SubscriptionsPage = () => {
  const [showDemo, setShowDemo] = useState(false);

  // Demo creator data for PremiumContentLock demonstration
  const demoCreator = {
    id: "1",
    username: 'demo_creator',
    displayName: 'Demo Creator',
    avatarUrl: 'https://images.unsplash.com/photo-1494790108755-2616b612b786?w=150&h=150&fit=crop&crop=face',
    monthlyPrice: 9.99,
    plan: 'pro' as const
  };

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
            Manage your active subscriptions and discover premium content from creators
          </p>
        </header>
        
        {/* Demo Section */}
        <div className={styles.demoSection}>
          <h2 className={styles.demoTitle}>Premium Content Demo</h2>
          <p className={styles.demoDescription}>
            See how premium content appears when locked behind a subscription
          </p>
          
          <div className={styles.demoControls}>
            <Button 
              onClick={() => setShowDemo(true)}
              disabled={showDemo}
            >
              Show Premium Content Demo
            </Button>
            {showDemo && (
              <Button 
                variant="outline"
                onClick={() => setShowDemo(false)}
              >
                Hide Demo
              </Button>
            )}
          </div>

          {showDemo && (
            <div className={styles.demoContent}>
              {/* Locked Post Example */}
              <PremiumContentLock 
                creator={demoCreator}
                contentType="post"
                isBlurred={true}
                showPreview={true}
              >
                <PostCard
                  creator={{
                    id: "1",
                    username: 'demo_creator',
                    displayName: 'Demo Creator',
                    plan: 'pro',
                    avatarUrl: 'https://images.unsplash.com/photo-1494790108755-2616b612b786?w=150&h=150&fit=crop&crop=face',
                    monthlySubscriptionPrice: 9.99
                  }}
                  post={{
                    id: 'demo-1',
                    caption: 'This is exclusive premium content that only subscribers can see! 🔥 Behind-the-scenes content, tutorials, and exclusive updates.',
                    mediaUrl: 'https://images.unsplash.com/photo-1611262588024-d12430b98920?w=600&h=400&fit=crop',
                    contentType: 'subscription',
                    timestamp: new Date().toISOString(),
                    likes: 45,
                    comments: 12
                  }}
                />
              </PremiumContentLock>

              {/* Locked Image Example */}
              <PremiumContentLock 
                creator={demoCreator}
                contentType="image"
                isBlurred={true}
                showPreview={true}
              >
                <div className={styles.demoImage}>
                  <img 
                    src="https://images.unsplash.com/photo-1611262588024-d12430b98920?w=800&h=600&fit=crop"
                    alt="Premium content preview"
                  />
                </div>
              </PremiumContentLock>
            </div>
          )}
        </div>

        <main className={styles.mainContent}>
          <SubscriptionManager />
        </main>
      </div>
    </>
  );
};

export default SubscriptionsPage;