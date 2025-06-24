import React from 'react';
import Link from 'next/link';
import styles from './landing.module.css';

export default function LandingPage() {
  return (
    <div className={styles.landingRoot}>
      {/* 1. Hero Section (Top Banner) - Split Teal/White */}
      <section className={styles.heroSectionSplit}>
        <div className={styles.heroSplitLeft}>
          <div className={styles.heroLeftClean}>
            <h1 className={styles.heroTitleClean}>Turn Creativity into Currency</h1>
            <p className={styles.heroSubtitleClean}>
              Tip lets creators share photos, videos, or ideas—and earn real money through tips from fans. No ads. Just appreciation.
            </p>
            <Link href="/register" legacyBehavior>
              <a className={styles.ctaButtonClean}>Start Creating on Tip</a>
            </Link>
          </div>
        </div>
        <div className={styles.heroSplitRight}>
          <div className={styles.heroRightClean}>
            <img src="/tip1.png" alt="Creator taking a selfie or editing video" style={{ maxWidth: '650px', height: 'auto' }} />
          </div>
        </div>
      </section>

      {/* 2. Discover Creators Section */}
      <section className={styles.sectionBlackClean}>
        <div className={styles.containerClean}>
          <div className={styles.sectionContentClean}>
            <div className={styles.sectionTextClean}>
              <h2 className={styles.sectionTitleClean}>Find Creators You Actually Connect With</h2>
              <p className={styles.sectionSubtitleClean}>
                Explore unique content from artists, thinkers, and trendsetters. Swipe, tip, and follow your vibe.
              </p>
            </div>
            <div className={styles.phoneMockupClean}>
              <img src="/tip2.png" alt="Tip feed with diverse posts" style={{ maxWidth: '400px', height: 'auto' }} />
            </div>
          </div>
        </div>
      </section>

      {/* 3. Fast & Fun Tipping Section */}
      <section className={styles.sectionTealClean}>
        <div className={styles.containerClean}>
          <div className={styles.sectionContentFullClean}>
            <div className={styles.sectionTextCenterClean}>
              <h2 className={styles.sectionTitleLargeClean}>Skip the Scroll. Support Instantly.</h2>
              <p className={styles.sectionSubtitleClean}>
                No endless likes or comments—just a direct way to say: "I love this." Tap, tip, and uplift creators instantly.
              </p>
              <button className={styles.ctaButtonSecondaryClean}>Give a Tip</button>
            </div>
            <div className={styles.sectionImageClean}>
              <img src="/tip3.png" alt="Pressing Tip button under a photo" style={{ maxWidth: '400px', height: 'auto' }} />
            </div>
          </div>
        </div>
      </section>

      {/* 4. Creator-Friendly Vibes Section (White) */}
      <section className={styles.sectionWhiteClean}>
        <div className={styles.containerClean}>
          <div className={styles.sectionContentClean}>
            <div className={styles.sectionImageClean}>
              <img src="/tip4.png" alt="Casual creator content" style={{ maxWidth: '400px', height: 'auto' }} />
            </div>
            <div className={styles.sectionTextClean}>
              <h2 className={styles.sectionTitleBlackClean}>Share Without the Pressure</h2>
              <p className={styles.sectionSubtitleClean}>
                Tip is a safe space to express, create, and get rewarded without chasing clout. No algorithms. No fakes. Just fans.
              </p>
              <Link href="/register" legacyBehavior>
                <a className={styles.ctaButtonClean} style={{ marginTop: 24 }}>Become a Creator</a>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Footer */}
      <footer className={styles.footerClean}>
        <div className={styles.containerClean}>
          <div className={styles.footerContentClean}>
            <div className={styles.footerLogoClean}>Tip</div>
            <div className={styles.footerLinksClean}>
              <div>
                <h4>About</h4>
                <a href="#">About Tip</a>
                <a href="#">Careers</a>
                <a href="#">Press</a>
                <a href="#">Contact</a>
              </div>
              <div>
                <h4>For Creators</h4>
                <a href="#">Get Started</a>
                <a href="#">Monetization Guide</a>
                <a href="#">Safety Tips</a>
              </div>
              <div>
                <h4>Legal</h4>
                <a href="#">Terms of Use</a>
                <a href="#">Privacy Policy</a>
                <a href="#">Community Guidelines</a>
              </div>
            </div>
            <div className={styles.footerSocialClean}>
              <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" aria-label="Instagram">
                <img src="/icons/instagram.svg" alt="Instagram" />
              </a>
              <a href="https://tiktok.com" target="_blank" rel="noopener noreferrer" aria-label="TikTok">
                <img src="/icons/tiktok.svg" alt="TikTok" />
              </a>
              <a href="https://youtube.com" target="_blank" rel="noopener noreferrer" aria-label="YouTube">
                <img src="/icons/youtube.svg" alt="YouTube" />
              </a>
              <a href="https://twitter.com" target="_blank" rel="noopener noreferrer" aria-label="Twitter">
                <img src="/icons/twitter.svg" alt="Twitter" />
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
} 