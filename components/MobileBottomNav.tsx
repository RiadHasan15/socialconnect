"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { useAuth } from "../helpers/useAuth";
import { 
  Home, 
  Search, 
  PlusSquare, 
  Heart, 
  User,
  MessageCircle,
  Compass
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "./Avatar";
import { Button } from "./Button";
import { Badge } from "./Badge";
import styles from "./MobileBottomNav.module.css";

interface MobileBottomNavProps {
  unreadMessageCount?: number;
  onCreatePost?: () => void;
  onSearchOpen?: () => void;
}

export const MobileBottomNav = ({ 
  unreadMessageCount = 0, 
  onCreatePost,
  onSearchOpen 
}: MobileBottomNavProps) => {
  const router = useRouter();
  const { user, userProfile } = useAuth() || {};
  const currentPath = router.pathname;

  const navItems = [
    {
      path: "/feed",
      icon: <Home size={24} />,
      activeIcon: <Home size={24} fill="currentColor" />,
      label: "Home",
      isActive: currentPath === "/feed" || currentPath === "/"
    },
    {
      path: "/search",
      icon: <Search size={24} />,
      activeIcon: <Search size={24} fill="currentColor" />,
      label: "Search",
      isActive: currentPath === "/search",
      onClick: onSearchOpen
    },
    {
      path: "/create",
      icon: <PlusSquare size={26} />,
      activeIcon: <PlusSquare size={26} fill="currentColor" />,
      label: "Create",
      isActive: currentPath === "/create",
      onClick: onCreatePost,
      isSpecial: true
    },
    {
      path: "/explore",
      icon: <Compass size={24} />,
      activeIcon: <Compass size={24} fill="currentColor" />,
      label: "Explore",
      isActive: currentPath === "/explore"
    },
    {
      path: "/messages",
      icon: (
        <div className={styles.messageIconContainer}>
          <MessageCircle size={24} />
          {unreadMessageCount > 0 && (
            <Badge className={styles.messageBadge}>
              {unreadMessageCount > 99 ? "99+" : unreadMessageCount}
            </Badge>
          )}
        </div>
      ),
      activeIcon: (
        <div className={styles.messageIconContainer}>
          <MessageCircle size={24} fill="currentColor" />
          {unreadMessageCount > 0 && (
            <Badge className={styles.messageBadge}>
              {unreadMessageCount > 99 ? "99+" : unreadMessageCount}
            </Badge>
          )}
        </div>
      ),
      label: "Messages",
      isActive: currentPath === "/messages" || currentPath.startsWith("/messages/")
    },
    {
      path: `/profile/${userProfile?.username || user?.id}`,
      icon: (
        <Avatar className={styles.profileAvatar}>
          <AvatarImage 
            src={userProfile?.avatar_url || ""} 
            alt={userProfile?.display_name || "Profile"} 
          />
          <AvatarFallback className={styles.avatarFallback}>
            {userProfile?.display_name?.charAt(0) || userProfile?.username?.charAt(0) || "U"}
          </AvatarFallback>
        </Avatar>
      ),
      activeIcon: (
        <Avatar className={`${styles.profileAvatar} ${styles.profileAvatarActive}`}>
          <AvatarImage 
            src={userProfile?.avatar_url || ""} 
            alt={userProfile?.display_name || "Profile"} 
          />
          <AvatarFallback className={styles.avatarFallback}>
            {userProfile?.display_name?.charAt(0) || userProfile?.username?.charAt(0) || "U"}
          </AvatarFallback>
        </Avatar>
      ),
      label: "Profile",
      isActive: currentPath === `/profile/${userProfile?.username}` || 
                currentPath === `/profile/${user?.id}` ||
                currentPath === "/settings" ||
                currentPath.startsWith("/profile/") && 
                (currentPath.includes(userProfile?.username || "") || currentPath.includes(user?.id || ""))
    }
  ];

  const handleNavClick = (item: typeof navItems[0], e: React.MouseEvent) => {
    if (item.onClick) {
      e.preventDefault();
      item.onClick();
    }
  };

  if (!user) return null;

  return (
    <nav className={styles.bottomNav}>
      <div className={styles.navContainer}>
        {navItems.map((item, index) => (
          <div key={item.path || index} className={styles.navItem}>
            {item.onClick ? (
              <button
                onClick={(e) => handleNavClick(item, e)}
                className={`${styles.navButton} ${item.isActive ? styles.navButtonActive : ''} ${item.isSpecial ? styles.navButtonSpecial : ''}`}
                aria-label={item.label}
              >
                <div className={styles.navIcon}>
                  {item.isActive ? item.activeIcon : item.icon}
                </div>
              </button>
            ) : (
              <Link
                href={item.path}
                className={`${styles.navLink} ${item.isActive ? styles.navLinkActive : ''} ${item.isSpecial ? styles.navLinkSpecial : ''}`}
                aria-label={item.label}
              >
                <div className={styles.navIcon}>
                  {item.isActive ? item.activeIcon : item.icon}
                </div>
              </Link>
            )}
          </div>
        ))}
      </div>
    </nav>
  );
};