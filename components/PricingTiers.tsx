"use client";

import { useState } from "react";
import { Check, X, Crown, Star } from "lucide-react";
import { Button } from "./Button";
import { loadStripe } from "@stripe/stripe-js";
import styles from "./PricingTiers.module.css";

// This would be replaced with a real Stripe publishable key in production
const stripePromise = loadStripe("pk_test_placeholder");

interface PricingTier {
  name: string;
  price: number;
  description: string;
  features: {
    name: string;
    included: boolean;
  }[];
  buttonText: string;
  priceId?: string;
  recommended?: boolean;
  icon: React.ReactNode;
}

interface PricingTiersProps {
  className?: string;
}

export const PricingTiers = ({ className = "" }: PricingTiersProps) => {
  const [isLoading, setIsLoading] = useState<string | null>(null);

  const tiers: PricingTier[] = [
    {
      name: "Free",
      price: 0,
      description: "Basic access to the platform",
      features: [
        { name: "View public content", included: true },
        { name: "Create basic posts", included: true },
        { name: "Follow creators", included: true },
        { name: "Access premium content", included: false },
        { name: "Message creators", included: false },
        { name: "Location-based discovery", included: false },
        { name: "Create premium content", included: false },
      ],
      buttonText: "Current Plan",
      icon: <X size={18} />,
    },
    {
      name: "PRO",
      price: 9.99,
      description: "Enhanced features for active users",
      features: [
        { name: "View public content", included: true },
        { name: "Create basic posts", included: true },
        { name: "Follow creators", included: true },
        { name: "Access premium content", included: true },
        { name: "Message creators", included: true },
        { name: "Location-based discovery", included: true },
        { name: "Create premium content", included: true },
      ],
      buttonText: "Upgrade to PRO",
      priceId: "price_pro_monthly",
      recommended: true,
      icon: <Star size={18} />,
    },
    {
      name: "ELITE",
      price: 19.99,
      description: "Ultimate experience for power users",
      features: [
        { name: "View public content", included: true },
        { name: "Create basic posts", included: true },
        { name: "Follow creators", included: true },
        { name: "Access premium content", included: true },
        { name: "Message creators", included: true },
        { name: "Location-based discovery", included: true },
        { name: "Create premium content", included: true },
        { name: "Featured on homepage", included: true },
        { name: "Priority support", included: true },
      ],
      buttonText: "Upgrade to ELITE",
      priceId: "price_elite_monthly",
      icon: <Crown size={18} />,
    },
  ];

  const handleSubscription = async (priceId: string, tierName: string) => {
    setIsLoading(tierName);
    
    try {
      // This would be replaced with a real API call to create a Stripe checkout session
      console.log(`Creating checkout session for ${tierName} with price ID: ${priceId}`);
      
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // In a real implementation, you would redirect to Stripe checkout
      alert(`Redirecting to Stripe checkout for ${tierName} subscription`);
    } catch (error) {
      console.error("Error creating checkout session:", error);
    } finally {
      setIsLoading(null);
    }
  };

  return (
    <div className={`${styles.container} ${className}`}>
      <div className={styles.header}>
        <h2 className={styles.title}>Choose Your Plan</h2>
        <p className={styles.subtitle}>Unlock premium features and support your favorite creators</p>
      </div>
      
      <div className={styles.tiersContainer}>
        {tiers.map((tier) => (
          <div 
            key={tier.name} 
            className={`${styles.tierCard} ${tier.recommended ? styles.recommended : ""}`}
          >
            {tier.recommended && (
              <div className={styles.recommendedBadge}>Recommended</div>
            )}
            
            <div className={styles.tierHeader}>
              <div className={styles.tierIcon}>
                {tier.icon}
              </div>
              <h3 className={styles.tierName}>{tier.name}</h3>
              <div className={styles.tierPrice}>
                <span className={styles.currency}>$</span>
                <span className={styles.amount}>{tier.price}</span>
                {tier.price > 0 && <span className={styles.period}>/month</span>}
              </div>
              <p className={styles.tierDescription}>{tier.description}</p>
            </div>
            
            <ul className={styles.featuresList}>
              {tier.features.map((feature, index) => (
                <li 
                  key={index} 
                  className={`${styles.featureItem} ${!feature.included ? styles.featureDisabled : ""}`}
                >
                  {feature.included ? (
                    <Check size={18} className={styles.featureIncludedIcon} />
                  ) : (
                    <X size={18} className={styles.featureExcludedIcon} />
                  )}
                  <span>{feature.name}</span>
                </li>
              ))}
            </ul>
            
            <div className={styles.tierFooter}>
              <Button 
                className={styles.tierButton}
                disabled={tier.price === 0 || isLoading === tier.name}
                onClick={() => tier.priceId && handleSubscription(tier.priceId, tier.name)}
              >
                {isLoading === tier.name ? "Processing..." : tier.buttonText}
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};