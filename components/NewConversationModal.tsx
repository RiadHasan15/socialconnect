import React, { useState, useEffect } from 'react';
import { X, Search, User, MessageCircle } from 'lucide-react';
import { useAuth } from '../helpers/useAuth';
import supabase from '../utils/supabase/client';

interface User {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  isOnline?: boolean;
}

interface NewConversationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStartConversation: (user: User) => void;
}

export const NewConversationModal: React.FC<NewConversationModalProps> = ({
  isOpen,
  onClose,
  onStartConversation
}) => {
  console.log('NewConversationModal rendered, isOpen:', isOpen);
  const auth = useAuth();
  const user = auth?.user;
  const [mutualFollowers, setMutualFollowers] = useState<User[]>([]);
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'mutual' | 'search'>('mutual');

  // Fetch mutual followers (users who follow each other)
  const fetchMutualFollowers = async () => {
    if (!user?.id) return;

    setIsLoading(true);
    try {
      // Get users that the current user follows
      const { data: following, error: followingError } = await supabase
        .from('follows')
        .select(`
          following_id,
          profiles!follows_following_id_fkey (
            id,
            username,
            display_name,
            avatar_url
          )
        `)
        .eq('follower_id', user.id)
        .limit(50) as { data: { following_id: string }[] | null, error: any };

      if (followingError) {
        console.error('Error fetching following:', followingError);
        return;
      }

      if (!following || following.length === 0) {
        setMutualFollowers([]);
        return;
      }

      // Get the IDs of users that follow the current user back
      const followingIds = following.map(f => f.following_id);
      const { data: mutualFollows, error: mutualError } = await supabase
        .from('follows')
        .select(`
          follower_id,
          profiles!follows_follower_id_fkey (
            id,
            username,
            display_name,
            avatar_url
          )
        `)
        .in('follower_id', followingIds)
        .eq('following_id', user.id)
        .limit(10); // Limit to 10 mutual followers

      if (mutualError) {
        console.error('Error fetching mutual follows:', mutualError);
        return;
      }

      // Format the data
      const mutualUsers: User[] = (mutualFollows || []).map((follow: any) => ({
        id: follow.profiles.id,
        username: follow.profiles.username,
        displayName: follow.profiles.display_name || follow.profiles.username,
        avatarUrl: follow.profiles.avatar_url || '/placeholder-user.jpg'
      }));

      setMutualFollowers(mutualUsers);
    } catch (error) {
      console.error('Error in fetchMutualFollowers:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Search for users
  const searchUsers = async (query: string) => {
    if (!query.trim() || !user?.id) {
      setSearchResults([]);
      return;
    }

    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, username, display_name, avatar_url')
        .or(`username.ilike.%${query}%, display_name.ilike.%${query}%`)
        .neq('id', user.id) // Exclude current user
        .limit(10);

      if (error) {
        console.error('Error searching users:', error);
        return;
      }

      const users: User[] = (data || []).map((profile: any) => ({
        id: profile.id,
        username: profile.username,
        displayName: profile.display_name || profile.username,
        avatarUrl: profile.avatar_url || '/placeholder-user.jpg'
      }));

      setSearchResults(users);
    } catch (error) {
      console.error('Error in searchUsers:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle search input change
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value;
    setSearchQuery(query);
    
    if (query.trim()) {
      setActiveTab('search');
      searchUsers(query);
    } else {
      setActiveTab('mutual');
      setSearchResults([]);
    }
  };

  // Handle starting a conversation
  const handleStartConversation = (selectedUser: User) => {
    onStartConversation(selectedUser);
    onClose();
  };

  // Load mutual followers when modal opens
  useEffect(() => {
    if (isOpen && activeTab === 'mutual') {
      fetchMutualFollowers();
    }
  }, [isOpen, activeTab, user?.id]);

  if (!isOpen) {
    console.log('Modal not open, returning null');
    return null;
  }

  const currentUsers = activeTab === 'mutual' ? mutualFollowers : searchResults;

  console.log('Modal is open, rendering modal');
  
  return (
    <div 
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000
      }}
      onClick={onClose}
    >
      <div 
        style={{
          background: 'white',
          borderRadius: '12px',
          width: '90%',
          maxWidth: '500px',
          maxHeight: '80vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
          overflow: 'hidden'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div 
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '20px 24px',
            borderBottom: '1px solid #e5e7eb',
            background: 'white'
          }}
        >
          <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: '#111827', margin: 0 }}>
            Start New Conversation
          </h2>
          <button 
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: '8px',
              borderRadius: '6px',
              color: '#6b7280'
            }}
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </div>

        <div style={{ padding: '16px 24px', borderBottom: '1px solid #e5e7eb' }}>
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <Search style={{ position: 'absolute', left: '12px', color: '#9ca3af', zIndex: 1 }} size={16} />
            <input
              type="text"
              placeholder="Search for users..."
              value={searchQuery}
              onChange={handleSearchChange}
              style={{
                width: '100%',
                padding: '12px 12px 12px 40px',
                border: '1px solid #d1d5db',
                borderRadius: '8px',
                fontSize: '14px',
                backgroundColor: '#f9fafb'
              }}
            />
          </div>
        </div>

        <div style={{ display: 'flex', borderBottom: '1px solid #e5e7eb', backgroundColor: '#f9fafb' }}>
          <button
            style={{
              flex: 1,
              padding: '12px 16px',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: 500,
              color: activeTab === 'mutual' ? '#3b82f6' : '#6b7280',
              borderBottom: activeTab === 'mutual' ? '2px solid #3b82f6' : '2px solid transparent',
              backgroundColor: activeTab === 'mutual' ? 'white' : 'transparent'
            }}
            onClick={() => setActiveTab('mutual')}
          >
            Mutual Followers ({mutualFollowers.length})
          </button>
          <button
            style={{
              flex: 1,
              padding: '12px 16px',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: 500,
              color: activeTab === 'search' ? '#3b82f6' : '#6b7280',
              borderBottom: activeTab === 'search' ? '2px solid #3b82f6' : '2px solid transparent',
              backgroundColor: activeTab === 'search' ? 'white' : 'transparent'
            }}
            onClick={() => setActiveTab('search')}
          >
            Search Results ({searchResults.length})
          </button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', minHeight: '200px' }}>
          {isLoading ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px 20px', color: '#6b7280' }}>
              <div style={{ width: '32px', height: '32px', border: '3px solid #e5e7eb', borderTop: '3px solid #3b82f6', borderRadius: '50%', animation: 'spin 1s linear infinite', marginBottom: '12px' }}></div>
              <p>Loading...</p>
            </div>
          ) : currentUsers.length === 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px 20px', textAlign: 'center' }}>
              <MessageCircle style={{ color: '#d1d5db', marginBottom: '16px' }} size={48} />
              <p style={{ color: '#6b7280', fontSize: '14px', lineHeight: 1.5, margin: 0 }}>
                {activeTab === 'mutual' 
                  ? 'No mutual followers found. Follow some users to see them here!'
                  : 'No users found. Try a different search term.'
                }
              </p>
            </div>
          ) : (
            <div style={{ padding: '8px 0' }}>
              {currentUsers.map((user) => (
                <div
                  key={user.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    padding: '12px 24px',
                    cursor: 'pointer',
                    transition: 'background-color 0.2s ease',
                    borderBottom: '1px solid #f3f4f6'
                  }}
                  onClick={() => handleStartConversation(user)}
                >
                  <div style={{ width: '48px', height: '48px', borderRadius: '50%', overflow: 'hidden', marginRight: '12px', flexShrink: 0 }}>
                    <img src={user.avatarUrl} alt={user.displayName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#111827', margin: '0 0 2px 0', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {user.displayName}
                    </h3>
                    <p style={{ fontSize: '13px', color: '#6b7280', margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      @{user.username}
                    </p>
                  </div>
                  <button style={{ background: '#3b82f6', border: 'none', borderRadius: '6px', padding: '8px', color: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <MessageCircle size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
