import React from 'react';
import { useRouter } from 'next/router';
import styles from './landing.module.css';

export default function LandingPage() {
  const router = useRouter();
  const handleEnter = () => router.push('/feed');

  return (
    <div className={styles.landingRoot}>
      {/* Section 1: Hero Split-Screen */}
      <section className={styles.heroSectionClean}>
        <div className={styles.heroLeftClean}>
          <div className={styles.logoClean}>Tip</div>
          <h1 className={styles.heroTitleClean}>Make New<br />Friends</h1>
          <p className={styles.heroSubtitleClean}>Tip is all about chilling! Meet like-minded people, or find a group to hang with. Then kick back and feel your vibes.</p>
          <button className={styles.ctaButtonClean} onClick={handleEnter}>Try Tip Free</button>
        </div>
        <div className={styles.heroRightClean}>
          <img src="/yubo-hero.jpg" alt="Two friends taking a selfie" className={styles.heroImageClean} />
        </div>
      </section>

      {/* Section 2: Find like-minded learners */}
      <section className={styles.sectionBlackClean}>
        <div className={styles.containerClean}>
          <div className={styles.sectionContentClean}>
            <div className={styles.sectionTextClean}>
              <h2 className={styles.sectionTitleClean}>Find<br />like-<br />minded<br />friends</h2>
              <div className={styles.storeBadgesClean}>
                <img src="https://developer.apple.com/assets/elements/badges/download-on-the-app-store.svg" alt="App Store" className={styles.storeBadgeClean} />
                <img src="https://upload.wikimedia.org/wikipedia/commons/7/78/Google_Play_Store_badge_EN.svg" alt="Play Store" className={styles.storeBadgeClean} />
              </div>
            </div>
            <div className={styles.phoneMockupClean}>
              <img src="/phone-mockup.png" alt="Tip app phone mockup" />
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Skip the small-talk */}
      <section className={styles.sectionYellowClean}>
        <div className={styles.containerClean}>
          <div className={styles.sectionContentFullClean}>
            <div className={styles.sectionTextCenterClean}>
              <h2 className={styles.sectionTitleLargeClean}>Skip the<br />small-talk</h2>
              <div className={styles.sectionRightTextClean}>
                <p>Conversation is easy on Tip. See what you have in common with new friends, and jump into a fun or interesting chat.</p>
                <button className={styles.ctaButtonSecondaryClean} onClick={handleEnter}>Try Tip Free</button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: Chill out and vibe */}
      <section className={styles.sectionBlackClean}>
        <div className={styles.containerClean}>
          <div className={styles.sectionContentClean}>
            <div className={styles.sectionImageClean}>
              <img src="/chill-vibe.jpg" alt="Chill and vibe" />
            </div>
            <div className={styles.sectionTextClean}>
              <h2 className={styles.sectionTitleYellowClean}>Chill out and<br />vibe</h2>
              <p>You don't have to try hard on Tip. There's no pressure or need to take it seriously. Just kick back and vibe out.</p>
              <button className={styles.ctaButtonClean} onClick={handleEnter}>Get Tip</button>
            </div>
          </div>
        </div>
      </section>

      {/* Section 5: Tip on the mind */}
      <section className={styles.sectionPurpleClean}>
        <div className={styles.containerClean}>
          <div className={styles.sectionHeaderClean}>
            <h2 className={styles.sectionTitleDarkClean}>Tip on<br />the mind.</h2>
            <button className={styles.ctaButtonSecondaryClean} onClick={handleEnter}>View our blog</button>
          </div>
          <div className={styles.blogGridClean}>
            <div className={styles.blogTileClean}>
              <img src="/blog1.jpg" alt="Blog 1" />
              <div className={styles.blogContentClean}>
                <h3>Get Inspired: Discovering Your Next Obsession on Tip</h3>
                <span className={styles.readTagClean}>2 min read</span>
              </div>
            </div>
            <div className={styles.blogTileLargeClean}>
              <img src="/blog2.jpg" alt="Blog 2" />
              <div className={styles.blogContentClean}>
                <h3>How Tip Pioneered 100% Age Verification to Set a New Standard for Trust &...</h3>
                <span className={styles.readTagClean}>3 min read</span>
              </div>
            </div>
            <div className={styles.blogTileClean}>
              <img src="/blog3.jpg" alt="Blog 3" />
              <div className={styles.blogContentClean}>
                <h3>Introducing SafeBlur: A Safety Tool That Lets You Do You!</h3>
                <span className={styles.readTagClean}>2 min read</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className={styles.footerClean}>
        <div className={styles.containerClean}>
          <div className={styles.footerContentClean}>
            <div className={styles.footerLogoClean}>Tip</div>
            <div className={styles.footerLinksClean}>
              <div>
                <h4>About</h4>
                <a href="#">About us</a>
                <a href="#">Team</a>
                <a href="#">Contact us</a>
              </div>
              <div>
                <h4>Community</h4>
                <a href="#">Community Guidelines</a>
                <a href="#">Events</a>
                <a href="#">Ambassadors</a>
              </div>
              <div>
                <h4>Safety Hub</h4>
                <a href="#">Our approach</a>
                <a href="#">Safety News</a>
                <a href="#">Resources</a>
              </div>
              <div>
                <h4>Privacy Hub</h4>
                <a href="#">Your Privacy at a Glance</a>
                <a href="#">Privacy Policy</a>
                <a href="#">Cookie Policy</a>
              </div>
              <div>
                <h4>Support</h4>
                <a href="#">Help Center</a>
                <a href="#">FAQ</a>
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
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
} 