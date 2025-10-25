"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { useAuth } from "../helpers/useAuth";
import { 
  Heart, 
  MessageCircle, 
  Send, 
  MoreHorizontal,
  Menu,
  Bell
} from "lucide-react";
import { Button } from "./Button";
import { Badge } from "./Badge";
import { MobileNotificationList } from "./MobileNotificationList";
import styles from "./MobileHeader.module.css";

interface MobileHeaderProps {
  unreadMessageCount?: number;
  onMenuOpen?: () => void;
}

export const MobileHeader = ({ 
  unreadMessageCount = 0,
  onMenuOpen 
}: MobileHeaderProps) => {
  const router = useRouter();
  const { userProfile } = useAuth() || {};
  const [showNotifications, setShowNotifications] = useState(false);
  const currentPath = router.pathname;

  // Show different header based on current page
  const getHeaderContent = () => {
  if (currentPath === "/feed" || currentPath === "/" || currentPath === "/explore") {
      return (
        <>
          <div className={styles.leftSection}>
            <Button
              variant="ghost"
              size="icon"
              className={styles.actionButton}
              onClick={onMenuOpen}
            >
              <Menu size={24} />
            </Button>
          </div>
          <div className={styles.logoSection}>
            <Link href="/feed" className={styles.logoLink}>
              <img src="/tiplogo.png" alt="Tip" className={styles.logoImage} />
            </Link>
          </div>
          <div className={styles.headerActions}>
            <Button
              variant="ghost"
              size="icon"
              className={styles.actionButton}
              onClick={() => setShowNotifications(!showNotifications)}
            >
              <Heart size={24} />
            </Button>
            <Link href="/messages" className={styles.actionButton}>
              <div className={styles.messageIconContainer}>
                <Send size={24} />
                {unreadMessageCount > 0 && (
                  <Badge className={styles.messageBadge}>
                    {unreadMessageCount > 99 ? "99+" : unreadMessageCount}
                  </Badge>
                )}
              </div>
            </Link>
          </div>
        </>
      );
    }

    if (currentPath === "/messages" || currentPath.startsWith("/messages/")) {
      return (
        <>
          <div className={styles.pageTitle}>
            <span className={styles.titleText}>
              {userProfile?.username || "Messages"}
            </span>
          </div>
          <div className={styles.headerActions}>
            <Button
              variant="ghost"
              size="icon"
              className={styles.actionButton}
              onClick={onMenuOpen}
            >
              <MoreHorizontal size={24} />
            </Button>
          </div>
        </>
      );
    }

    if (currentPath.startsWith("/profile/")) {
      const isOwnProfile = currentPath.includes(userProfile?.username || "");
      return (
        <>
          <div className={styles.pageTitle}>
            <span className={styles.titleText}>
              {isOwnProfile ? userProfile?.username : "Profile"}
            </span>
          </div>
          <div className={styles.headerActions}>
            <Button
              variant="ghost"
              size="icon"
              className={styles.actionButton}
              onClick={onMenuOpen}
            >
              <Menu size={24} />
            </Button>
          </div>
        </>
      );
    }

    if (currentPath === "/referrals" || currentPath === "/shop" || currentPath === "/quests" || 
        currentPath === "/raffles" || currentPath === "/premium" || currentPath === "/subscriptions" || 
        currentPath === "/rate-my-fit") {
      return (
        <>
          <div className={styles.leftSection}>
            <Button
              variant="ghost"
              size="icon"
              className={styles.actionButton}
              onClick={onMenuOpen}
            >
              <Menu size={24} />
            </Button>
          </div>
          <div className={styles.logoSection}>
            <Link href="/feed" className={styles.logoLink}>
              <img src="/tiplogo.png" alt="Tip" className={styles.logoImage} />
            </Link>
          </div>
          <div className={styles.headerActions}>
            {/* Empty div for spacing */}
          </div>
        </>
      );
    }

    // Default header for other pages
    return (
      <>
        <div className={styles.pageTitle}>
          <span className={styles.titleText}>
            {getPageTitle(currentPath)}
          </span>
        </div>
        <div className={styles.headerActions}>
          <Button
            variant="ghost"
            size="icon"
            className={styles.actionButton}
            onClick={onMenuOpen}
          >
            <Menu size={24} />
          </Button>
        </div>
      </>
    );
  };

  const getPageTitle = (path: string) => {
    switch (path) {
      case "/search":
        return "Search";
      case "/create":
        return "Create";
      case "/notifications":
        return "Notifications";
      case "/settings":
        return "Settings";
      case "/rate-my-fit":
        return "Rate My Fit";
      case "/discover":
        return "Discover";
      case "/referrals":
        return "Referrals";
      case "/shop":
        return "Shop";
      case "/quests":
        return "Quests";
      case "/raffles":
        return "Raffles";
      case "/premium":
        return "Premium";
      case "/subscriptions":
        return "Subscriptions";
      default:
        return "SocialConnect";
    }
  };

  return (
    <header className={styles.mobileHeader}>
      <div className={styles.headerContent}>
        {getHeaderContent()}
      </div>
      
      {/* Notification Panel */}
      {showNotifications && (
        <div className={styles.notificationOverlay} onClick={() => setShowNotifications(false)}>
          <div className={styles.notificationPanel} onClick={(e) => e.stopPropagation()}>
            <MobileNotificationList onClose={() => setShowNotifications(false)} />
          </div>
        </div>
      )}
    </header>
  );
};