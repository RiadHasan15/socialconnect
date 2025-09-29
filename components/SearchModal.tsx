"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/router";
import { X, Search, User, Check } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "./Avatar";
import { Button } from "./Button";
import { useAuth } from "../helpers/useAuth";
import supabase from '../utils/supabase/client';
import styles from "./SearchModal.module.css";

interface SearchResult {
  id: string;
  username: string;
  display_name: string;
  avatar_url?: string;
  is_verified?: boolean;
  followers_count?: number;
  is_following?: boolean;
}

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SearchModal = ({ isOpen, onClose }: SearchModalProps) => {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [recentSearches, setRecentSearches] = useState<SearchResult[]>([]);
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const auth = useAuth();
  const user = auth?.user;

  // Load recent searches from localStorage on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("recentSearches");
      if (saved) {
        try {
          setRecentSearches(JSON.parse(saved));
        } catch (error) {
          // Error loading recent searches
        }
      }
    }
  }, []);

  // Focus search input when modal opens
  useEffect(() => {
    if (isOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [isOpen]);

  // Save recent searches to localStorage
  const saveRecentSearches = (searches: SearchResult[]) => {
    if (typeof window !== "undefined") {
      localStorage.setItem("recentSearches", JSON.stringify(searches));
    }
  };

  // Debounced search function
  const performSearch = async (query: string) => {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    try {
      // Search users in Supabase
      const { data: profiles, error } = await (supabase as any)
        .from('profiles')
        .select(`
          id,
          username,
          display_name,
          avatar_url,
          bio,
          is_creator,
          plan,
          created_at
        `)
        .or(`username.ilike.%${query}%, display_name.ilike.%${query}%`)
        .limit(10)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Search error:', error);
        setSearchResults([]);
        return;
      }

      // Transform Supabase data to SearchResult format
      const results: SearchResult[] = ((profiles as any) || []).map((profile: any) => ({
        id: profile.id,
        username: profile.username || '',
        display_name: profile.display_name || '',
        avatar_url: profile.avatar_url || undefined,
        is_verified: profile.is_creator || profile.plan === 'elite',
        followers_count: 0, // TODO: Add followers count when followers system is implemented
        is_following: false, // TODO: Add following status when following system is implemented
      }));

      setSearchResults(results);
    } catch (error) {
      console.error('Search error:', error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  // Handle search input change with debouncing
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value;
    setSearchQuery(query);

    // Clear existing timeout
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    // Set new timeout for debounced search
    searchTimeoutRef.current = setTimeout(() => {
      performSearch(query);
    }, 300); // 300ms debounce delay
  };

  // Handle user selection from search results
  const handleUserSelect = (selectedUser: SearchResult) => {
    // Add to recent searches (avoid duplicates)
    const updatedRecent = [
      selectedUser,
      ...recentSearches.filter((item) => item.id !== selectedUser.id),
    ].slice(0, 10); // Keep only 10 recent searches

    setRecentSearches(updatedRecent);
    saveRecentSearches(updatedRecent);
    
    // Close modal and navigate to user profile
    onClose();
    router.push(`/profile/${selectedUser.username}`);
  };

  // Clear all recent searches
  const clearAllRecent = () => {
    setRecentSearches([]);
    saveRecentSearches([]);
  };

  // Remove specific recent search
  const removeRecentSearch = (userId: string) => {
    const updated = recentSearches.filter((item) => item.id !== userId);
    setRecentSearches(updated);
    saveRecentSearches(updated);
  };

  // Handle escape key and cleanup
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
      document.body.style.overflow = "hidden"; // Prevent background scrolling
    }

    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "unset";
      
      // Clear search timeout on cleanup
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className={styles.header}>
          <h2 className={styles.title}>Search</h2>
          <button className={styles.closeButton} onClick={onClose}>
            <X size={24} />
          </button>
        </div>

        {/* Search Input */}
        <div className={styles.searchContainer}>
          <div className={styles.searchInputWrapper}>
            <Search size={20} className={styles.searchIcon} />
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Search"
              value={searchQuery}
              onChange={handleSearchChange}
              className={styles.searchInput}
            />
            {searchQuery && (
              <button
                className={styles.clearButton}
                onClick={() => setSearchQuery("")}
              >
                <X size={16} />
              </button>
            )}
          </div>
        </div>

        {/* Content */}
        <div className={styles.content}>
          {searchQuery ? (
            /* Search Results */
            <div className={styles.searchResults}>
              {isSearching ? (
                <div className={styles.loading}>
                  <div className={styles.spinner}></div>
                  <span>Searching...</span>
                </div>
              ) : searchResults.length > 0 ? (
                <div className={styles.resultsList}>
                  {searchResults.map((result) => (
                    <div
                      key={result.id}
                      className={styles.resultItem}
                      onClick={() => handleUserSelect(result)}
                    >
                      <Avatar className={styles.resultAvatar}>
                        <AvatarImage src={result.avatar_url} alt={result.display_name} />
                        <AvatarFallback>
                          {result.display_name?.slice(0, 2)?.toUpperCase() || "U"}
                        </AvatarFallback>
                      </Avatar>
                      <div className={styles.resultInfo}>
                        <div className={styles.resultHeader}>
                          <span className={styles.username}>{result.username}</span>
                          {result.is_verified && (
                            <Check size={16} className={styles.verifiedIcon} />
                          )}
                        </div>
                        <div className={styles.resultDetails}>
                          {result.display_name}
                          {result.followers_count && (
                            <span className={styles.followersCount}>
                              • {result.followers_count.toLocaleString()} followers
                            </span>
                          )}
                        </div>
                      </div>
                      {result.is_following && (
                        <span className={styles.followingLabel}>Following</span>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className={styles.noResults}>
                  <p>No results found for "{searchQuery}"</p>
                </div>
              )}
            </div>
          ) : (
            /* Recent Searches */
            <div className={styles.recentSearches}>
              <div className={styles.recentHeader}>
                <h3 className={styles.recentTitle}>Recent</h3>
                {recentSearches.length > 0 && (
                  <button
                    className={styles.clearAllButton}
                    onClick={clearAllRecent}
                  >
                    Clear All
                  </button>
                )}
              </div>

              {recentSearches.length > 0 ? (
                <div className={styles.recentList}>
                  {recentSearches.map((recent) => (
                    <div
                      key={recent.id}
                      className={styles.recentItem}
                      onClick={() => handleUserSelect(recent)}
                    >
                      <Avatar className={styles.recentAvatar}>
                        <AvatarImage src={recent.avatar_url} alt={recent.display_name} />
                        <AvatarFallback>
                          {recent.display_name?.slice(0, 2)?.toUpperCase() || "U"}
                        </AvatarFallback>
                      </Avatar>
                      <div className={styles.recentInfo}>
                        <div className={styles.recentHeader}>
                          <span className={styles.username}>{recent.username}</span>
                          {recent.is_verified && (
                            <Check size={16} className={styles.verifiedIcon} />
                          )}
                        </div>
                        <div className={styles.recentDetails}>
                          {recent.display_name}
                          {recent.followers_count && (
                            <span className={styles.followersCount}>
                              • {recent.followers_count.toLocaleString()} followers
                            </span>
                          )}
                        </div>
                      </div>
                      <button
                        className={styles.removeButton}
                        onClick={(e) => {
                          e.stopPropagation();
                          removeRecentSearch(recent.id);
                        }}
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className={styles.emptyState}>
                  <p>No recent searches</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
