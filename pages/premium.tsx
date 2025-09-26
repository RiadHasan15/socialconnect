"use client";

import Head from "next/head";
import { PricingTiers } from "../components/PricingTiers";
import styles from "./premium.module.css";

export default function PremiumPage() {
  return (
    <>
      <Head>
        <title>Premium - Tip</title>
        <meta name="description" content="Upgrade your Tip experience with premium features and support creators" />
      </Head>
      <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>Upgrade Your Experience</h1>
        <p className={styles.subtitle}>
          Unlock premium features, support your favorite creators, and get more from Tip
        </p>
      </div>
      
      <div className={styles.benefitsSection}>
        <h2 className={styles.benefitsTitle}>Why Go Premium?</h2>
        <div className={styles.benefitsList}>
          <div className={styles.benefitCard}>
            <div className={styles.benefitIcon}>🔓</div>
            <h3 className={styles.benefitName}>Exclusive Content</h3>
            <p className={styles.benefitDescription}>
              Access premium content from your favorite creators that's not available to free users
            </p>
          </div>
          
          <div className={styles.benefitCard}>
            <div className={styles.benefitIcon}>💬</div>
            <h3 className={styles.benefitName}>Direct Messaging</h3>
            <p className={styles.benefitDescription}>
              Connect directly with creators through our messaging system
            </p>
          </div>
          
          <div className={styles.benefitCard}>
            <div className={styles.benefitIcon}>📍</div>
            <h3 className={styles.benefitName}>Location Discovery</h3>
            <p className={styles.benefitDescription}>
              Find creators and content near you with location-based discovery
            </p>
          </div>
        </div>
      </div>
      
      <PricingTiers className={styles.pricingSection} />
      
      <div className={styles.faqSection}>
        <h2 className={styles.faqTitle}>Frequently Asked Questions</h2>
        <div className={styles.faqList}>
          <div className={styles.faqItem}>
            <h3 className={styles.faqQuestion}>Can I cancel my subscription anytime?</h3>
            <p className={styles.faqAnswer}>
              Yes, you can cancel your subscription at any time. Your premium access will continue until the end of your billing period.
            </p>
          </div>
          
          <div className={styles.faqItem}>
            <h3 className={styles.faqQuestion}>What payment methods do you accept?</h3>
            <p className={styles.faqAnswer}>
              We accept all major credit cards, debit cards, and select digital payment methods through our secure payment processor.
            </p>
          </div>
          
          <div className={styles.faqItem}>
            <h3 className={styles.faqQuestion}>Can I upgrade from PRO to ELITE later?</h3>
            <p className={styles.faqAnswer}>
              Absolutely! You can upgrade your subscription at any time. We'll prorate the cost based on your remaining subscription period.
            </p>
          </div>
        </div>
      </div>
    </div>
    </>
  );
}