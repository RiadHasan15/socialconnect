import React, { useState, useEffect } from 'react';
import { User, X, Search, Filter } from 'lucide-react';
import { Button } from './Button';
import { Input } from './Input';
import { Badge } from './Badge';
import { Avatar, AvatarFallback, AvatarImage } from './Avatar';
import { useUserBlocking, BlockedUser } from '../hooks/useUserBlocking';
import { toast } from 'sonner';
import styles from './PrivacySettings.module.css';

interface PrivacySettingsProps {
  className?: string;
}

export const PrivacySettings: React.FC<PrivacySettingsProps> = ({ className }) => {
  const { 
    blockedUsers, 
    isLoadingBlockedUsers, 
    unblockUser, 
    isUnblocking,
    getBlockedUsers 
  } = useUserBlocking();

  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('all');

  // Load blocked users on component mount
  useEffect(() => {
    getBlockedUsers();
  }, [getBlockedUsers]);

  // Filter blocked users based on search and category
  const filteredBlockedUsers = blockedUsers.filter(blocked => {
    const matchesSearch = !searchTerm || 
      blocked.reason.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesCategory = filterCategory === 'all' || blocked.category === filterCategory;
    
    return matchesSearch && matchesCategory;
  });

  const handleUnblock = async (blockedUser: BlockedUser) => {
    const confirmed = window.confirm(`Are you sure you want to unblock this user? This will allow them to interact with you again.`);
    
    if (!confirmed) return;

    const success = await unblockUser(blockedUser.blockedId);
    
    if (success) {
      toast.success('User unblocked successfully');
    } else {
      toast.error('Failed to unblock user');
    }
  };

  const getCategoryColor = (category: string) => {
    const colors = {
      harassment: 'destructive',
      spam: 'warning',
      inappropriate_content: 'secondary',
      fake_account: 'outline',
      other: 'default'
    };
    return colors[category as keyof typeof colors] || 'default';
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header */}
      <div className={styles.header}>
        <h2 className="text-2xl font-bold">Privacy Settings</h2>
        <p className="text-gray-600 mt-1">
          Manage your blocked users and privacy preferences
        </p>
      </div>

      {/* Blocked Users Section */}
      <div className={styles.section}>
        <div className={styles.sectionHeader}>
          <h3 className="text-lg font-semibold">Blocked Users</h3>
          <Badge variant="secondary" className="ml-2">
            {blockedUsers.length} blocked
          </Badge>
        </div>

        {/* Search and Filter Controls */}
        <div className={styles.controls}>
          <div className={styles.searchBox}>
            <Search size={16} className={styles.searchIcon} />
            <Input
              type="text"
              placeholder="Search by reason..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={styles.searchInput}
            />
          </div>

          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className={styles.categoryFilter}
          >
            <option value="all">All Categories</option>
            <option value="harassment">Harassment</option>
            <option value="spam">Spam</option>
            <option value="inappropriate_content">Inappropriate Content</option>
            <option value="fake_account">Fake Account</option>
            <option value="other">Other</option>
          </select>
        </div>

        {/* Blocked Users List */}
        {isLoadingBlockedUsers ? (
          <div className={styles.loading}>
            <div className={styles.spinner}></div>
            <p>Loading blocked users...</p>
          </div>
        ) : filteredBlockedUsers.length === 0 ? (
          <div className={styles.emptyState}>
            {blockedUsers.length === 0 ? (
              <>
                <User className={styles.emptyIcon} />
                <h4>No blocked users</h4>
                <p>You haven't blocked any users yet.</p>
              </>
            ) : (
              <>
                <Filter className={styles.emptyIcon} />
                <h4>No users match your search</h4>
                <p>Try adjusting your search terms or filters.</p>
              </>
            )}
          </div>
        ) : (
          <div className={styles.usersList}>
            {filteredBlockedUsers.map((blocked) => (
              <div key={blocked.id} className={styles.userCard}>
                <div className={styles.userInfo}>
                  <Avatar className={styles.avatar}>
                    <AvatarImage src={""} alt="User" />
                    <AvatarFallback>
                      <User size={20} />
                    </AvatarFallback>
                  </Avatar>
                  
                  <div className={styles.userDetails}>
                    <div className={styles.userMeta}>
                      <span className={styles.userId}>User ID: {blocked.blockedId}</span>
                      <Badge 
                        variant={getCategoryColor(blocked.category) as any}
                        className={styles.categoryBadge}
                      >
                        {blocked.category.replace('_', ' ')}
                      </Badge>
                    </div>
                    
                    <p className={styles.reason}>
                      <strong>Reason:</strong> {blocked.reason}
                    </p>
                    
                    <p className={styles.blockDate}>
                      Blocked on {formatDate(blocked.createdAt)}
                    </p>
                  </div>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleUnblock(blocked)}
                  disabled={isUnblocking}
                  className={styles.unblockButton}
                >
                  {isUnblocking ? 'Unblocking...' : 'Unblock'}
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Privacy Tips */}
      <div className={styles.tipsSection}>
        <h4 className="font-medium mb-2">Privacy Tips</h4>
        <ul className={styles.tipsList}>
          <li>• Blocked users cannot view your profile or send you messages</li>
          <li>• You can unblock users at any time from this page</li>
          <li>• Blocking is mutual - you also won't see their content</li>
          <li>• Consider reporting users for serious violations</li>
        </ul>
      </div>
    </div>
  );
};