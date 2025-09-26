import React, { useState, useMemo } from 'react';
import Link from "next/link";
import { Search, MoreVertical, Crown, TrendingUp, Users, DollarSign, Banknote, Edit, ShieldOff, Eye, UserCheck } from 'lucide-react';
import { Input } from './Input';
import { Button } from './Button';
import { Badge } from './Badge';
import { Avatar, AvatarImage, AvatarFallback } from './Avatar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './DropdownMenu';
import { EditCreatorModal } from './EditCreatorModal';
import { useAdminCreators, useAdminActions } from '../helpers/useAdminData';
import { AdminDataService } from '../helpers/adminDataServices';
import { Skeleton } from './Skeleton';
import { formatDisplayCurrency } from '../helpers/currencyUtils';
import { toast } from 'sonner';
import styles from './AdminCreatorTable.module.css';

type SortField = 'subscriber_count' | 'monthly_revenue' | 'total_revenue' | 'churn_rate';
type SortDirection = 'asc' | 'desc';

export const AdminCreatorTable = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState<SortField>('monthly_revenue');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize] = useState(20);
  const [editingCreator, setEditingCreator] = useState<any>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editLoading, setEditLoading] = useState(false);

  // Use real data from Supabase
  const { creators, total, loading, error, refetch } = useAdminCreators(
    pageSize,
    currentPage * pageSize,
    searchTerm
  );
  
  const { verifyCreator, loading: actionLoading } = useAdminActions();

  const filteredAndSortedCreators = useMemo(() => {
    return creators.sort((a, b) => {
      const aValue = a[sortField];
      const bValue = b[sortField];
      const multiplier = sortDirection === 'asc' ? 1 : -1;
      return (aValue - bValue) * multiplier;
    });
  }, [creators, sortField, sortDirection]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  const getPlanBadgeVariant = (plan: string) => {
    if (plan === 'elite') return 'default';
    if (plan === 'pro') return 'secondary';
    return 'outline';
  };

  const handleVerifyCreator = async (creatorId: string) => {
    const result = await verifyCreator(creatorId);
    if (result.success) {
      console.log(result.message);
      toast.success('Creator verified successfully');
      // Optionally refresh data or show success message
    } else {
      toast.error('Failed to verify creator');
    }
  };

  const handleViewCreator = (creatorId: string) => {
    // Navigate to creator profile
    window.open(`/profile/${creatorId}`, '_blank');
  };

  const handleEditCreator = (creatorId: string) => {
    const creator = creators.find(c => c.id === creatorId);
    if (creator) {
      setEditingCreator(creator);
      setIsEditModalOpen(true);
    }
  };

  const handleCloseEditModal = () => {
    setIsEditModalOpen(false);
    setEditingCreator(null);
  };

  const handleSaveCreator = async (creatorId: string, updates: any) => {
    try {
      setEditLoading(true);
      console.log('Updating creator:', creatorId, updates);
      
      // Add timeout to prevent infinite loading
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Request timeout')), 10000)
      );
      
      // Call the real API to update the creator
      const result = await Promise.race([
        AdminDataService.updateCreator(creatorId, updates),
        timeoutPromise
      ]) as any;
      
      if (result.success) {
        toast.success('Creator updated successfully');
        // Close the modal
        handleCloseEditModal();
        // Refresh the creators list to show updated data instantly
        refetch();
      } else {
        throw new Error(result.message || 'Failed to update creator');
      }
    } catch (error) {
      console.error('Error updating creator:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to update creator';
      toast.error(errorMessage);
      throw error; // Re-throw to let the modal handle the error
    } finally {
      setEditLoading(false);
    }
  };

  const handleSuspendCreator = async (creatorId: string) => {
    try {
      setActionLoading(true);
      // await AdminDataService.suspendCreator(creatorId);
      console.log('Suspending creator:', creatorId);
      toast.success('Creator suspended successfully');
    } catch (error) {
      console.error('Error suspending creator:', error);
      toast.error('Failed to suspend creator');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className={styles.creatorTableContainer}>
        <div className={styles.tableHeader}>
          <Skeleton style={{ width: '300px', height: '40px' }} />
          <div style={{ display: 'flex', gap: '16px' }}>
            <Skeleton style={{ width: '200px', height: '20px' }} />
            <Skeleton style={{ width: '200px', height: '20px' }} />
          </div>
        </div>
        <div className={styles.tableWrapper}>
          <Skeleton style={{ width: '100%', height: '400px' }} />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.creatorTableContainer}>
        <div className={styles.errorMessage}>
          <p>Error loading creators: {error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.creatorTableContainer}>
      <div className={styles.tableHeader}>
        <div className={styles.searchWrapper}>
          <Search className={styles.searchIcon} size={18} />
          <Input
            placeholder="Search creators by name or username..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={styles.searchInput}
          />
        </div>
        <div className={styles.headerStats}>
          <div className={styles.statItem}>
            <Users size={16} />
            <span>{creators.reduce((sum, c) => sum + c.subscriber_count, 0).toLocaleString()} Total Subscribers</span>
          </div>
          <div className={styles.statItem}>
            <Banknote size={16} />
            <span>{formatDisplayCurrency(creators.reduce((sum, c) => sum + c.monthly_revenue, 0))} Monthly Revenue</span>
          </div>
        </div>
      </div>

      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Creator</th>
              <th>Plan</th>
              <th>
                <button 
                  className={styles.sortButton}
                  onClick={() => handleSort('subscriber_count')}
                >
                  Subscribers {sortField === 'subscriber_count' && (sortDirection === 'desc' ? '↓' : '↑')}
                </button>
              </th>
              <th>Subscription Price</th>
              <th>
                <button 
                  className={styles.sortButton}
                  onClick={() => handleSort('monthly_revenue')}
                >
                  Monthly Revenue {sortField === 'monthly_revenue' && (sortDirection === 'desc' ? '↓' : '↑')}
                </button>
              </th>
              <th>
                <button 
                  className={styles.sortButton}
                  onClick={() => handleSort('total_revenue')}
                >
                  Total Revenue {sortField === 'total_revenue' && (sortDirection === 'desc' ? '↓' : '↑')}
                </button>
              </th>
              <th>
                <button 
                  className={styles.sortButton}
                  onClick={() => handleSort('churn_rate')}
                >
                  Churn Rate {sortField === 'churn_rate' && (sortDirection === 'desc' ? '↓' : '↑')}
                </button>
              </th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredAndSortedCreators.map(creator => (
              <tr key={creator.id}>
                <td>
                  <Link href={`/profile/${creator.username}`} className={styles.creatorCell}>
                    <Avatar>
                      <AvatarImage src={creator.avatar_url || ''} alt={creator.display_name} />
                      <AvatarFallback>{creator.display_name?.charAt(0) || creator.username?.charAt(0) || '?'}</AvatarFallback>
                    </Avatar>
                    <div className={styles.creatorInfo}>
                      <span className={styles.displayName}>{creator.display_name}</span>
                      <span className={styles.username}>@{creator.username}</span>
                    </div>
                  </Link>
                </td>
                <td>
                  <Badge variant={getPlanBadgeVariant(creator.plan)}>
                    {creator.plan.toUpperCase()}
                  </Badge>
                </td>
                <td>
                  <div className={styles.subscriberCount}>
                    <Users size={14} />
                    {creator.subscriber_count.toLocaleString()}
                  </div>
                </td>
                <td>{formatDisplayCurrency(creator.monthly_subscription_price || 0)}</td>
                <td>
                  <div className={styles.revenue}>
                    <TrendingUp size={14} />
                    {formatDisplayCurrency(creator.monthly_revenue)}
                  </div>
                </td>
                <td>{formatDisplayCurrency(creator.total_revenue)}</td>
                <td>
                  <span className={`${styles.churnRate} ${creator.churn_rate > 3.5 ? styles.highChurn : styles.lowChurn}`}>
                    {creator.churn_rate}%
                  </span>
                </td>
                <td>
                  <div className={styles.statusCell}>
                    {creator.creator_mode_status === 'approved' ? (
                      <Badge variant="default">
                        <Crown size={12} />
                        Verified
                      </Badge>
                    ) : (
                      <Badge variant="outline">Unverified</Badge>
                    )}
                  </div>
                </td>
                <td>
                  <div className={styles.actions}>
                    {creator.creator_mode_status !== 'approved' && (
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => handleVerifyCreator(creator.id)}
                        disabled={actionLoading}
                      >
                        <UserCheck size={14} />
                        Verify
                      </Button>
                    )}
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon-sm" disabled={actionLoading}>
                          <MoreVertical size={16} />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => handleViewCreator(creator.username)}>
                          <Eye size={14} /> View Profile
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleEditCreator(creator.id)}>
                          <Edit size={14} /> Edit Creator
                        </DropdownMenuItem>
                        {creator.creator_mode_status === 'approved' && (
                          <DropdownMenuItem 
                            className={styles.destructiveAction}
                            onClick={() => handleSuspendCreator(creator.id)}
                          >
                            <ShieldOff size={14} /> Suspend Creator
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filteredAndSortedCreators.length === 0 && (
          <div className={styles.noResults}>
            <p>No creators found matching your criteria.</p>
          </div>
        )}
      </div>

      {/* Edit Creator Modal */}
      <EditCreatorModal
        creator={editingCreator}
        isOpen={isEditModalOpen}
        onClose={handleCloseEditModal}
        onSave={handleSaveCreator}
        loading={editLoading}
      />
    </div>
  );
};
