import React, { useState, useMemo } from 'react';
import Link from "next/link";
import { Search, MoreVertical, Edit, ShieldOff, UserCheck } from 'lucide-react';
import { Input } from './Input';
import { Button } from './Button';
import { Badge } from './Badge';
import { Avatar, AvatarImage, AvatarFallback } from './Avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from './DropdownMenu';
import { useAdminUsers, useAdminActions } from '../helpers/useAdminData';
import { EditUserModal, UserEditData } from './EditUserModal';
import { Skeleton } from './Skeleton';
import styles from './AdminUserTable.module.css';

type UserPlan = 'all' | 'free' | 'pro' | 'elite';

export const AdminUserTable = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [planFilter, setPlanFilter] = useState<UserPlan>('all');
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize] = useState(20);
  const [editingUser, setEditingUser] = useState<UserEditData | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  // Use real data from Supabase
  const { users, total, loading, error, refetch } = useAdminUsers(
    pageSize,
    currentPage * pageSize,
    searchTerm,
    planFilter
  );
  
  const { updateUserStatus, updateUserProfile, loading: actionLoading } = useAdminActions();

  const getPlanBadgeVariant = (plan: string) => {
    if (plan === 'elite') return 'default';
    if (plan === 'pro') return 'secondary';
    return 'outline';
  };

  const handleUserAction = async (userId: string, action: 'ban' | 'unban') => {
    const result = await updateUserStatus(userId, action === 'ban');
    if (result.success) {
      // Optionally show success message or refresh data
      console.log(result.message);
    }
  };

  const handleEditUser = (user: any) => {
    setEditingUser(user);
    setIsEditModalOpen(true);
  };

  const handleSaveUser = async (userId: string, updates: Partial<UserEditData>) => {
    const result = await updateUserProfile(userId, updates);
    if (result.success) {
      // Refresh the user list to show updated data
      refetch();
      setIsEditModalOpen(false);
      setEditingUser(null);
    }
    return result;
  };

  const handleCloseEditModal = () => {
    setIsEditModalOpen(false);
    setEditingUser(null);
  };

  if (loading) {
    return (
      <div className={styles.userTableContainer}>
        <div className={styles.filters}>
          <Skeleton style={{ width: '300px', height: '40px' }} />
          <div style={{ display: 'flex', gap: '8px' }}>
            <Skeleton style={{ width: '60px', height: '32px' }} />
            <Skeleton style={{ width: '60px', height: '32px' }} />
            <Skeleton style={{ width: '60px', height: '32px' }} />
            <Skeleton style={{ width: '60px', height: '32px' }} />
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
      <div className={styles.userTableContainer}>
        <div className={styles.errorMessage}>
          <p>Error loading users: {error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.userTableContainer}>
      <div className={styles.filters}>
        <div className={styles.searchWrapper}>
          <Search className={styles.searchIcon} size={18} />
          <Input
            placeholder="Search users by name, email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={styles.searchInput}
          />
        </div>
        <div className={styles.planFilters}>
          {(['all', 'free', 'pro', 'elite'] as UserPlan[]).map(plan => (
            <Button
              key={plan}
              variant={planFilter === plan ? 'primary' : 'ghost'}
              size="sm"
              onClick={() => setPlanFilter(plan)}
              className={styles.filterButton}
            >
              {plan.charAt(0).toUpperCase() + plan.slice(1)}
            </Button>
          ))}
        </div>
      </div>

      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>User</th>
              <th>Email</th>
              <th>Plan</th>
              <th>Joined Date</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map(user => (
              <tr key={user.id}>
                <td>
                  <Link href={`/profile/${user.username}`} className={styles.userCell}>
                    <Avatar>
                      <AvatarImage src={user.avatar_url || ''} alt={user.display_name} />
                      <AvatarFallback>{user.display_name?.charAt(0) || user.username?.charAt(0) || '?'}</AvatarFallback>
                    </Avatar>
                    <div className={styles.userInfo}>
                      <span className={styles.displayName}>{user.display_name}</span>
                      <span className={styles.username}>@{user.username}</span>
                    </div>
                  </Link>
                </td>
                <td>{user.email}</td>
                <td>
                  <Badge variant={getPlanBadgeVariant(user.plan)}>
                    {user.plan.toUpperCase()}
                  </Badge>
                </td>
                <td>{new Date(user.created_at).toLocaleDateString()}</td>
                <td>
                  <Badge variant="default">
                    ACTIVE
                  </Badge>
                </td>
                <td>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon-sm" disabled={actionLoading}>
                        <MoreVertical size={16} />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => handleEditUser(user)}>
                        <Edit size={14} /> Edit User
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        className={styles.destructiveAction}
                        onClick={() => handleUserAction(user.id, 'ban')}
                      >
                        <ShieldOff size={14} /> Ban User
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {users.length === 0 && (
            <div className={styles.noResults}>
                <p>No users found matching your criteria.</p>
            </div>
        )}
      </div>

      {/* Edit User Modal */}
      <EditUserModal
        user={editingUser}
        isOpen={isEditModalOpen}
        onClose={handleCloseEditModal}
        onSave={handleSaveUser}
        loading={actionLoading}
      />
    </div>
  );
};

// NOTE: This component assumes a DropdownMenu component exists.
// If not, it would need to be created or imported.
// For this example, we'll assume it's available.
const DropdownMenuComponent = ({ children }: { children: React.ReactNode }) => <div>{children}</div>;
const DropdownMenuTriggerComponent = ({ children }: { children: React.ReactNode }) => <div>{children}</div>;
const DropdownMenuContentComponent = ({ children }: { children: React.ReactNode }) => <div>{children}</div>;
const DropdownMenuItemComponent = ({ children, className }: { children: React.ReactNode, className?: string }) => <div className={className}>{children}</div>;

// Mocking DropdownMenu for compilation if it doesn't exist
// In a real scenario, these would be imported from `components/DropdownMenu.tsx`
const MockDropdownMenu = {
  DropdownMenu: DropdownMenuComponent,
  DropdownMenuTrigger: DropdownMenuTriggerComponent,
  DropdownMenuContent: DropdownMenuContentComponent,
  DropdownMenuItem: DropdownMenuItemComponent,
};
