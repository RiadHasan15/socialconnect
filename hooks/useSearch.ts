import { useState, useCallback } from 'react';
import { useAuth } from '../helpers/useAuth';

export interface SearchUser {
  id: string;
  username: string;
  display_name: string;
  avatar_url?: string;
  bio?: string;
  plan: string;
  is_creator: boolean;
  follower_count?: number;
}

export interface SearchResults {
  users: SearchUser[];
  query: string;
  total: number;
}

export function useSearch() {
  const [isSearching, setIsSearching] = useState(false);
  const [results, setResults] = useState<SearchResults | null>(null);
  const auth = useAuth();

  const searchUsers = useCallback(async (query: string): Promise<SearchResults | null> => {
    if (!auth?.user || !query.trim()) {
      setResults(null);
      return null;
    }

    setIsSearching(true);
    try {
      const response = await fetch(`/api/search/users?q=${encodeURIComponent(query)}&type=users`);
      const result = await response.json();

      if (response.ok && result.success) {
        setResults(result.data);
        return result.data;
      } else {
        console.error('Search error:', result.error);
        setResults(null);
        return null;
      }
    } catch (error) {
      console.error('Search error:', error);
      setResults(null);
      return null;
    } finally {
      setIsSearching(false);
    }
  }, [auth?.user]);

  const clearSearch = useCallback(() => {
    setResults(null);
  }, []);

  return {
    searchUsers,
    clearSearch,
    isSearching,
    results
  };
}