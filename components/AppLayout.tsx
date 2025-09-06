"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { useAuth, useAdminCheck } from "../helpers/useAuth";
import { Search, Home, Compass, Crown, Trophy, MessageSquare, PlusCircle, Menu, X, User, Settings, LogOut, Coins, Wallet, Shield, Heart, Users, BarChart3 } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "./Avatar";
import { Button } from "./Button";
import { Input } from "./Input";
import { Sheet, SheetContent, SheetTrigger } from "./Sheet";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "./DropdownMenu";
import { Badge } from "./Badge";
import { NotificationPanel } from "./NotificationPanel";
import { ThemeModeSwitch } from "./ThemeModeSwitch";
import { SearchModal } from "./SearchModal";
import { useIsMobile } from "../helpers/useIsMobile";
import { Footer } from "./Footer";
import styles from "./AppLayout.module.css";

interface AppLayoutProps {
  children: React.ReactNode;
  className?: string;
}

export const AppLayout = ({ children, className = "" }: AppLayoutProps) => {
  const isMobile = useIsMobile();
  const router = useRouter();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const { user, userProfile, logout, isLoading } = useAuth();
  const { isAdmin } = useAdminCheck();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  if (!mounted) {
    return null;
  }

  const baseNavItems = [
    { icon: <Home size={20} />, label: "Home", path: "/" },
    { icon: <Users size={20} />, label: "Feed", path: "/feed" },
    { icon: <Compass size={20} />, label: "Explore", path: "/explore" },
    { icon: <Crown size={20} />, label: "Premium", path: "/premium" },
    { icon: <Heart size={20} />, label: "Subscriptions", path: "/subscriptions" },
    { icon: <Coins size={20} />, label: "Shop", path: "/shop" },
    { icon: <MessageSquare size={20} />, label: "Messages", path: "/messages" },
  ];

  // Additional items only for mobile
  const mobileOnlyItems = [
    { icon: <Wallet size={20} />, label: "Wallet", path: "/wallet" },
    { icon: <Trophy size={20} />, label: "Leaderboard", path: "/leaderboard" },
  ];

  // Creator dashboard item (only for creators)
  const isCreator = user?.isCreator || 
    (userProfile?.is_creator) || 
    (userProfile?.plan && typeof userProfile.plan === 'string' && ['pro', 'elite', 'creator'].includes(userProfile.plan.toLowerCase()));

  // Debug logging (safer object logging)
  if (process.env.NODE_ENV === 'development') {
    try {
      console.log('🔍 AppLayout Creator Access Check:', {
        userIsCreator: user?.isCreator,
        userProfileIsCreator: userProfile?.is_creator,
        userPlan: userProfile?.plan,
        isCreator,
        hasUserProfile: !!userProfile,
        userProfileUsername: userProfile?.username || 'N/A'
      });
    } catch (error) {
      console.error('Error in AppLayout debug logging:', error);
    }
  }
  
  const creatorNavItems = isCreator ? [
    { icon: <BarChart3 size={20} />, label: "Creator Dashboard", path: "/creator-dashboard" },
  ] : [];

  const adminNavItems = isAdmin ? [
    { icon: <Shield size={20} />, label: "Admin", path: "/admin" },
  ] : [];

  const desktopNavItems = [...baseNavItems, ...adminNavItems];
  const mobileNavItems = [...baseNavItems, ...mobileOnlyItems, ...creatorNavItems, ...adminNavItems];

  const handleCreatePost = () => {
    router.push("/post/new");
  };

  // Helper to get current path for active link styling
  const currentPath = router.pathname;

  return (
    <div className={styles.layout}>
      <header className={styles.header}>
        <div className={styles.headerContent}>
          <Link href="/" className={styles.logo}>
            <img src="/tip.jpg" alt="Tip" className={styles.logoImage} />
          </Link>

          <div className={styles.searchContainer}>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsSearchModalOpen(true)}
              className={styles.searchButton}
              aria-label="Search"
            >
              <Search size={18} />
            </Button>
          </div>

          {!isMobile && (
            <nav className={styles.desktopNav}>
              <ul className={styles.navList}>
                {desktopNavItems.map((item) => (
                  <li key={item.path}>
                    <Link 
                      href={item.path} 
                      className={`${styles.navLink} ${currentPath === item.path ? styles.navLinkActive : ''}`}
                    >
                      {item.icon}
                      <span>{item.label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}

          <div className={styles.actions}>
            {mounted && user ? (
              <>
                {isAdmin && (
                  <Badge variant="secondary" className={styles.adminBadge}>
                    <Shield size={14} />
                    Admin
                  </Badge>
                )}

                {isCreator && !isMobile && (
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => router.push("/creator-dashboard")}
                    className={styles.creatorDashboardButton}
                  >
                    <BarChart3 size={16} />
                    <span>Dashboard</span>
                  </Button>
                )}

                <div className={styles.coinBalance} onClick={() => router.push("/shop") }>
                  <Coins size={18} className={styles.coinIcon} />
                  <span className={styles.coinAmount}>{user?.coinBalance || 0}</span>
                </div>

                {!isMobile && (
                  <Button onClick={handleCreatePost} className={styles.createButton}>
                    <PlusCircle size={18} />
                    <span>Post</span>
                  </Button>
                )}

                <NotificationPanel />

                <ThemeModeSwitch />

                <DropdownMenu>
                  <DropdownMenuTrigger className={styles.avatarTrigger}>
                    <Avatar>
                      <AvatarImage src={userProfile?.avatar_url} alt="User" />
                      <AvatarFallback>{userProfile?.display_name?.slice(0, 2)?.toUpperCase() || "U"}</AvatarFallback>
                    </Avatar>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem asChild>
                      <Link href={`/profile/${userProfile?.username}`} className={styles.menuLink}>
                        <User size={16} className={styles.menuIcon} />
                        Profile
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/settings" className={styles.menuLink}>
                        <Settings size={16} className={styles.menuIcon} />
                        Settings
                      </Link>
                    </DropdownMenuItem>
                    {isCreator && (
                      <DropdownMenuItem asChild>
                        <Link href="/creator-dashboard" className={styles.menuLink}>
                          <BarChart3 size={16} className={styles.menuIcon} />
                          Creator Dashboard
                        </Link>
                      </DropdownMenuItem>
                    )}
                    {isAdmin && (
                      <DropdownMenuItem asChild>
                        <Link href="/admin" className={styles.menuLink}>
                          <Shield size={16} className={styles.menuIcon} />
                          Admin Dashboard
                        </Link>
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem 
                      onClick={async (e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        console.log('Logout button clicked');
                        try {
                          await logout();
                        } catch (error) {
                          console.error('Logout failed:', error);
                        }
                      }}
                      disabled={isLoading}
                    >
                      <LogOut size={16} className={styles.menuIcon} />
                      {isLoading ? 'Logging out...' : 'Logout'}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            ) : (
              <>
                {!isMobile ? (
                  <>
                    <Link href="/login" className={styles.loginButton}>
                      Login
                    </Link>
                    <Link href="/register" className={styles.signupButton}>
                      Sign Up
                    </Link>
                  </>
                ) : (
                  <Sheet open={isMenuOpen} onOpenChange={setIsMenuOpen}>
                    <SheetTrigger asChild>
                      <Button variant="ghost" size="icon" className={styles.menuButton}>
                        <Menu size={24} />
                      </Button>
                    </SheetTrigger>
                    <SheetContent side="right" className={styles.mobileMenu}>
                      <nav className={styles.mobileNav}>
                        <div className={styles.mobileAuthButtons}>
                          <Link href="/login" className={styles.mobileLoginButton} onClick={() => setIsMenuOpen(false)}>
                            Login
                          </Link>
                          <Link href="/register" className={styles.mobileSignupButton} onClick={() => setIsMenuOpen(false)}>
                            Sign Up
                          </Link>
                        </div>
                        
                        <div className={styles.mobileThemeSwitch}>
                          <ThemeModeSwitch />
                        </div>
                        <ul className={styles.mobileNavList}>
                          {baseNavItems.slice(0, 4).map((item) => (
                            <li key={item.path}>
                              <Link 
                                href={item.path} 
                                className={`${styles.mobileNavLink} ${currentPath === item.path ? styles.mobileNavLinkActive : ''}`}
                                onClick={() => setIsMenuOpen(false)}
                              >
                                {item.icon}
                                <span>{item.label}</span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </nav>
                    </SheetContent>
                  </Sheet>
                )}
              </>
            )}

            {isMobile && user && (
              <Sheet open={isMenuOpen} onOpenChange={setIsMenuOpen}>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="icon" className={styles.menuButton}>
                    <Menu size={24} />
                  </Button>
                </SheetTrigger>
                <SheetContent side="right" className={styles.mobileMenu}>
                  <nav className={styles.mobileNav}>
                    <Button onClick={handleCreatePost} className={styles.mobileCreateButton}>
                      <PlusCircle size={18} />
                      <span>Create Post</span>
                    </Button>

                    <div className={styles.mobileThemeSwitch}>
                      <ThemeModeSwitch />
                    </div>
                    <ul className={styles.mobileNavList}>
                      {mobileNavItems.map((item) => (
                        <li key={item.path}>
                          <Link 
                            href={item.path} 
                            className={`${styles.mobileNavLink} ${currentPath === item.path ? styles.mobileNavLinkActive : ''}`}
                            onClick={() => setIsMenuOpen(false)}
                          >
                            {item.icon}
                            <span>{item.label}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </nav>
                </SheetContent>
              </Sheet>
            )}
          </div>
        </div>
      </header>

      <main className={`${styles.main} ${className}`}>
        {children}
      </main>

      <Footer />

      {/* Search Modal */}
      <SearchModal 
        isOpen={isSearchModalOpen} 
        onClose={() => setIsSearchModalOpen(false)} 
      />
    </div>
  );
};