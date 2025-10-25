"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { useIsMobile } from "../hooks/use-mobile";
import { ThemeModeSwitch } from "./ThemeModeSwitch";
import { Button } from "./Button";
import { ArrowLeft, Menu, X } from "lucide-react";
import styles from "./PublicLayout.module.css";

interface PublicLayoutProps {
  children: React.ReactNode;
  className?: string;
  showBackButton?: boolean;
  backButtonHref?: string;
  title?: string;
}

export const PublicLayout = ({ 
  children, 
  className = "",
  showBackButton = false,
  backButtonHref = "/",
  title = "Tip"
}: PublicLayoutProps) => {
  const router = useRouter();
  const isMobile = useIsMobile();
  const [mounted, setMounted] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleBackClick = () => {
    if (backButtonHref) {
      router.push(backButtonHref);
    } else {
      router.back();
    }
  };

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  const closeMenu = () => {
    setIsMenuOpen(false);
  };

  if (!mounted) {
    return <div className={styles.container}>{children}</div>;
  }

  return (
    <div className={`${styles.container} ${className}`}>
      {/* Mobile Header */}
      {isMobile && (
        <header className={styles.mobileHeader}>
          <div className={styles.mobileHeaderContent}>
            {showBackButton && (
              <button 
                onClick={handleBackClick}
                className={styles.backButton}
                aria-label="Go back"
              >
                <ArrowLeft size={20} />
              </button>
            )}
            
            <Link href="/" className={styles.mobileLogo}>
              <img src="/tiplogo.png" alt="Tip" className={styles.mobileLogoImg} />
              {title}
            </Link>

            <div className={styles.mobileHeaderActions}>
              <ThemeModeSwitch className={styles.mobileThemeToggle} />
              <button 
                onClick={toggleMenu}
                className={styles.menuButton}
                aria-label="Toggle menu"
              >
                {isMenuOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
            </div>
          </div>

          {/* Mobile Menu */}
          {isMenuOpen && (
            <div className={styles.mobileMenu}>
              <div className={styles.mobileMenuContent}>
                <Link href="/" onClick={closeMenu} className={styles.mobileMenuLink}>
                  Home
                </Link>
                <Link href="/login" onClick={closeMenu} className={styles.mobileMenuLink}>
                  Login
                </Link>
                <Link href="/register" onClick={closeMenu} className={styles.mobileMenuLink}>
                  Sign Up
                </Link>
                <Link href="/about" onClick={closeMenu} className={styles.mobileMenuLink}>
                  About
                </Link>
                <Link href="/contact" onClick={closeMenu} className={styles.mobileMenuLink}>
                  Contact
                </Link>
              </div>
            </div>
          )}
        </header>
      )}

      {/* Desktop Header */}
      {!isMobile && (
        <header className={styles.desktopHeader}>
          <div className={styles.desktopHeaderContent}>
            <div className={styles.desktopHeaderLeft}>
              {showBackButton && (
                <button 
                  onClick={handleBackClick}
                  className={styles.backButton}
                  aria-label="Go back"
                >
                  <ArrowLeft size={20} />
                  Back
                </button>
              )}
            </div>

            <Link href="/" className={styles.desktopLogo}>
              <img src="/tiplogo.png" alt="Tip" className={styles.desktopLogoImg} />
              {title}
            </Link>

            <div className={styles.desktopHeaderActions}>
              <ThemeModeSwitch />
              <Link href="/login" className={styles.desktopHeaderLink}>
                Login
              </Link>
              <Link href="/register" className={styles.desktopHeaderButton}>
                Sign Up
              </Link>
            </div>
          </div>
        </header>
      )}

      {/* Main Content */}
      <main className={styles.main}>
        {children}
      </main>

      {/* Mobile Footer */}
      {isMobile && (
        <footer className={styles.mobileFooter}>
          <div className={styles.mobileFooterContent}>
            <Link href="/" className={styles.mobileFooterLink}>
              Home
            </Link>
            <Link href="/about" className={styles.mobileFooterLink}>
              About
            </Link>
            <Link href="/contact" className={styles.mobileFooterLink}>
              Contact
            </Link>
            <div className={styles.mobileFooterTheme}>
              <ThemeModeSwitch />
            </div>
          </div>
        </footer>
      )}
    </div>
  );
};
