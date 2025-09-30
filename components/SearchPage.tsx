import React, { useState, useEffect } from 'react';
import { Search, X, Users } from 'lucide-react';
import { useSearch, SearchUser } from '../hooks/useSearch';
import { Input } from '../components/Input';
import { Avatar, AvatarFallback, AvatarImage } from '../components/Avatar';
import { Badge } from '../components/Badge';
import { getUserPlanBadge } from '../helpers/UserPlanUtils';
import Link from 'next/link';
import styles from './SearchPage.module.css';

export const SearchPage: React.FC = () => {
  const [query, setQuery] = useState('');
  const { searchUsers, clearSearch, isSearching, results } = useSearch();

  // Simple debounced search - search after user stops typing for 300ms
  useEffect(() => {
    if (!query.trim()) {
      clearSearch();
      return;
    }

    const timeoutId = setTimeout(() => {
      searchUsers(query);
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [query, searchUsers, clearSearch]);

  const handleClearSearch = () => {
    setQuery('');
    clearSearch();
  };

  return (
    <div className={styles.container}>
      {/* Simple search header */}
      <div className={styles.header}>
        <div className={styles.searchBox}>
          <Search size={20} className={styles.searchIcon} />
          <Input
            type="text"
            placeholder="Search people..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className={styles.searchInput}
          />
          {query && (
            <button
              onClick={handleClearSearch}
              className={styles.clearButton}
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Results section */}
      <div className={styles.content}>
        {isSearching && (
          <div className={styles.loading}>
            <div className={styles.spinner}></div>
            <p>Searching...</p>
          </div>
        )}

        {results && results.users.length > 0 && (
          <div className={styles.results}>
            <h3 className={styles.sectionTitle}>
              People ({results.total})
            </h3>
            <div className={styles.usersList}>
              {results.users.map((user) => (
                <UserCard key={user.id} user={user} />
              ))}
            </div>
          </div>
        )}

        {results && results.users.length === 0 && (
          <div className={styles.emptyState}>
            <Users className={styles.emptyIcon} />
            <h4>No results found</h4>
            <p>Try searching for a different username or name</p>
          </div>
        )}

        {!query && !results && (
          <div className={styles.emptyState}>
            <Search className={styles.emptyIcon} />
            <h4>Search for people</h4>
            <p>Find other users by their username or display name</p>
          </div>
        )}
      </div>
    </div>
  );
};

// Simple user card component
const UserCard: React.FC<{ user: SearchUser }> = ({ user }) => {
  const planBadge = getUserPlanBadge(user.plan as any);

  return (
    <Link href={`/profile/${user.username}`} className={styles.userCard}>
      <div className={styles.userInfo}>
        <Avatar className={styles.avatar}>
          <AvatarImage src={user.avatar_url || ''} alt={user.display_name} />
          <AvatarFallback>
            {user.display_name?.charAt(0)?.toUpperCase() || 'U'}
          </AvatarFallback>
        </Avatar>
        
        <div className={styles.userDetails}>
          <div className={styles.userMeta}>
            <h4 className={styles.displayName}>{user.display_name}</h4>
            {planBadge && (
              <Badge variant="secondary" className={styles.planBadge}>
                {planBadge.label}
              </Badge>
            )}
          </div>
          
          <p className={styles.username}>@{user.username}</p>
          
          {user.bio && (
            <p className={styles.bio}>{user.bio}</p>
          )}
          
          {user.follower_count && user.follower_count > 0 && (
            <p className={styles.followers}>
              {user.follower_count} followers
            </p>
          )}
        </div>
      </div>
    </Link>
  );
};