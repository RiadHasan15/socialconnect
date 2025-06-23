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
} from './DropdownMenu'; // Assuming DropdownMenu component exists
import styles from './AdminUserTable.module.css';

// Dummy User Data - replace with API call
const dummyUsers = [
  { id: 1, username: 'creatorqueen', displayName: 'Creator Queen', email: 'queen@example.com', plan: 'elite', joined: '2023-01-15', status: 'active', avatarUrl: '/avatars/queen.jpg' },
  { id: 2, username: 'johndoe', displayName: 'John Doe', email: 'john.d@example.com', plan: 'pro', joined: '2023-03-22', status: 'active', avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde' },
  { id: 3, username: 'testuser', displayName: 'Test User', email: 'test@example.com', plan: 'free', joined: '2023-05-10', status: 'banned', avatarUrl: '' },
  { id: 4, username: 'pro_creator', displayName: 'Pro Creator', email: 'pro@example.com', plan: 'pro', joined: '2023-06-01', status: 'active', avatarUrl: 'https://i.pravatar.cc/150?u=pro_creator' },
  { id: 5, username: 'freebie', displayName: 'Freebie', email: 'free@example.com', plan: 'free', joined: '2023-06-05', status: 'active', avatarUrl: 'https://i.pravatar.cc/150?u=freebie' },
];

type UserPlan = 'all' | 'free' | 'pro' | 'elite';

export const AdminUserTable = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [planFilter, setPlanFilter] = useState<UserPlan>('all');

  const filteredUsers = useMemo(() => {
    return dummyUsers.filter(user => {
      const matchesSearch = user.displayName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            user.username.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesPlan = planFilter === 'all' || user.plan === planFilter;
      return matchesSearch && matchesPlan;
    });
  }, [searchTerm, planFilter]);

  const getPlanBadgeVariant = (plan: string) => {
    if (plan === 'elite') return 'default';
    if (plan === 'pro') return 'secondary';
    return 'outline';
  };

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
            {filteredUsers.map(user => (
              <tr key={user.id}>
                <td>
                  <Link href={`/profile/${user.username}`} className={styles.userCell}>
                    <Avatar>
                      <AvatarImage src={user.avatarUrl} alt={user.displayName} />
                      <AvatarFallback>{user.displayName.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div className={styles.userInfo}>
                      <span className={styles.displayName}>{user.displayName}</span>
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
                <td>{user.joined}</td>
                <td>
                  <Badge variant={user.status === 'active' ? 'default' : 'destructive'}>
                    {user.status.toUpperCase()}
                  </Badge>
                </td>
                <td>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon-sm">
                        <MoreVertical size={16} />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem>
                        <Edit size={14} /> Edit User
                      </DropdownMenuItem>
                      {user.status === 'active' ? (
                        <DropdownMenuItem className={styles.destructiveAction}>
                          <ShieldOff size={14} /> Ban User
                        </DropdownMenuItem>
                      ) : (
                        <DropdownMenuItem>
                          <UserCheck size={14} /> Unban User
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filteredUsers.length === 0 && (
            <div className={styles.noResults}>
                <p>No users found matching your criteria.</p>
            </div>
        )}
      </div>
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