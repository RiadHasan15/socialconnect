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
  Compass,
  BarChart3,
  Shield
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

  // Check if user is creator/admin to determine if we need additional nav items
  const isCreator = (userProfile?.is_creator) || 
    (userProfile?.plan && typeof userProfile.plan === 'string' && ['pro', 'elite', 'creator'].includes(userProfile.plan.toLowerCase()));
  const isAdmin = userProfile?.is_admin;

  // Base navigation items
  const baseNavItems = [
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
    }
  ];

  // Additional items for creators
  const creatorNavItems = isCreator ? [
    {
      path: "/creator-dashboard",
      icon: <BarChart3 size={24} />,
      activeIcon: <BarChart3 size={24} fill="currentColor" />,
      label: "Creator Dashboard",
      isActive: currentPath === "/creator-dashboard"
    }
  ] : [];

  // Additional items for admins
  const adminNavItems = isAdmin ? [
    {
      path: "/admin",
      icon: <Shield size={24} />,
      activeIcon: <Shield size={24} fill="currentColor" />,
      label: "Admin",
      isActive: currentPath === "/admin"
    }
  ] : [];

  // Profile item (always last)
  const profileItem = {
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
  };

  // Combine all navigation items
  const navItems = [...baseNavItems, ...creatorNavItems, ...adminNavItems, profileItem];
  
  // Determine if we need scrollable navigation
  const hasManyItems = navItems.length > 5;

  const handleNavClick = (item: any, e: React.MouseEvent) => {
    if ((item as any).onClick) {
      e.preventDefault();
      (item as any).onClick();
    }
  };

  if (!user) return null;

  return (
    <nav className={styles.bottomNav}>
      <div className={`${styles.navContainer} ${hasManyItems ? styles.navContainerScrollable : ''}`}>
        {navItems.map((item, index) => (
          <div key={item.path || index} className={`${styles.navItem} ${hasManyItems ? styles.navItemScrollable : ''}`}>
            {(item as any).onClick ? (
              <button
                onClick={(e) => handleNavClick(item, e)}
                className={`${styles.navButton} ${item.isActive ? styles.navButtonActive : ''} ${(item as any).isSpecial ? styles.navButtonSpecial : ''}`}
                aria-label={item.label}
              >
                <div className={styles.navIcon}>
                  {item.isActive ? item.activeIcon : item.icon}
                </div>
              </button>
            ) : (
              <Link
                href={item.path}
                className={`${styles.navLink} ${item.isActive ? styles.navLinkActive : ''} ${(item as any).isSpecial ? styles.navLinkSpecial : ''}`}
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