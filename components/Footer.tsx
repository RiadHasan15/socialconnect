import React from "react";
import Link from "next/link";
import { Instagram, Twitter, Youtube, Music } from "lucide-react";
import { Button } from "./Button";
import { Input } from "./Input";
import { Separator } from "./Separator";
import styles from "./Footer.module.css";

export interface FooterProps {
  className?: string;
}

export const Footer = ({ className }: FooterProps) => {
  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // TODO: Implement newsletter signup
    console.log("Newsletter signup submitted");
  };

  return (
    <footer className={`${styles.footer} ${className || ""}`}>
      <div className={styles.container}>
        {/* Main footer content */}
        <div className={styles.mainContent}>
          {/* Brand section */}
          <div className={styles.brandSection}>
            <div className={styles.logo}>
              <h3 className={styles.logoText}>Tip</h3>
            </div>
            <p className={styles.brandDescription}>
              The premier platform for creators to monetize their content and connect with their audience.
            </p>
            <div className={styles.socialLinks}>
              <a
                href="https://instagram.com/tipapp"
                target="_blank"
                rel="noopener noreferrer"
                className={styles.socialLink}
                aria-label="Follow us on Instagram"
              >
                <Instagram size={20} />
              </a>
              <a
                href="https://tiktok.com/@tipapp"
                target="_blank"
                rel="noopener noreferrer"
                className={styles.socialLink}
                aria-label="Follow us on TikTok"
              >
                <Music size={20} />
              </a>
              <a
                href="https://youtube.com/@tipapp"
                target="_blank"
                rel="noopener noreferrer"
                className={styles.socialLink}
                aria-label="Subscribe to our YouTube channel"
              >
                <Youtube size={20} />
              </a>
              <a
                href="https://twitter.com/tipapp"
                target="_blank"
                rel="noopener noreferrer"
                className={styles.socialLink}
                aria-label="Follow us on Twitter"
              >
                <Twitter size={20} />
              </a>
            </div>
          </div>

          {/* Navigation links */}
          <div className={styles.linkSection}>
            <h4 className={styles.sectionTitle}>Company</h4>
            <nav className={styles.linkList}>
              <Link href="/about" className={styles.footerLink}>
                About Us
              </Link>
              <Link href="/blog" className={styles.footerLink}>
                Blog
              </Link>
              <Link href="/careers" className={styles.footerLink}>
                Careers
              </Link>
              <Link href="/press" className={styles.footerLink}>
                Press
              </Link>
            </nav>
          </div>

          {/* Creator resources */}
          <div className={styles.linkSection}>
            <h4 className={styles.sectionTitle}>Creators</h4>
            <nav className={styles.linkList}>
              <Link href="/premium" className={styles.footerLink}>
                Go Premium
              </Link>
              <Link href="/creator-guide" className={styles.footerLink}>
                Creator Guide
              </Link>
              <Link href="/monetization" className={styles.footerLink}>
                Monetization
              </Link>
              <Link href="/analytics" className={styles.footerLink}>
                Analytics
              </Link>
            </nav>
          </div>

          {/* Support links */}
          <div className={styles.linkSection}>
            <h4 className={styles.sectionTitle}>Support</h4>
            <nav className={styles.linkList}>
              <Link href="/help" className={styles.footerLink}>
                Help Center
              </Link>
              <Link href="/contact" className={styles.footerLink}>
                Contact Us
              </Link>
              <Link href="/safety" className={styles.footerLink}>
                Safety
              </Link>
              <Link href="/community" className={styles.footerLink}>
                Community Guidelines
              </Link>
            </nav>
          </div>
        </div>

        {/* Newsletter section */}
        <div className={styles.newsletterSection}>
          <div className={styles.newsletterContent}>
            <h4 className={styles.newsletterTitle}>Stay in the loop</h4>
            <p className={styles.newsletterDescription}>
              Get the latest updates on new features, creator spotlights, and platform news.
            </p>
          </div>
          <form onSubmit={handleNewsletterSubmit} className={styles.newsletterForm}>
            <Input
              type="email"
              placeholder="Enter your email"
              className={styles.newsletterInput}
              required
            />
            <Button type="submit" className={styles.newsletterButton}>
              Subscribe
            </Button>
          </form>
        </div>

        <Separator className={styles.separator} />

        {/* Bottom section */}
        <div className={styles.bottomSection}>
          <div className={styles.copyright}>
            <p>&copy; 2024 Tip. All rights reserved.</p>
          </div>
          <nav className={styles.legalLinks}>
            <Link href="/privacy" className={styles.legalLink}>
              Privacy Policy
            </Link>
            <Link href="/terms" className={styles.legalLink}>
              Terms of Service
            </Link>
            <Link href="/cookies" className={styles.legalLink}>
              Cookie Policy
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  );
};