"use client";

import React, { useState, useEffect } from 'react';
import { Gem, Plus, Edit, Trash2, Eye, EyeOff, Calendar, Clock, Users, Target, AlertCircle, CheckCircle2, XCircle } from 'lucide-react';
import { Button } from './Button';
import { Input } from './Input';
import { Badge } from './Badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './Dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './Tabs';
import { toast } from 'sonner';
import styles from './AdminQuestManagement.module.css';

interface Quest {
  id: string;
  slug: string;
  title: string;
  description?: string;
  ruby_reward: number;
  active: boolean;
  max_claims_per_user: number;
  cooldown_seconds: number;
  starts_at?: string;
  ends_at?: string;
  created_at: string;
  updated_at: string;
}

interface QuestFormData {
  slug: string;
  title: string;
  description: string;
  ruby_reward: number;
  active: boolean;
  max_claims_per_user: number;
  cooldown_seconds: number;
  starts_at: string;
  ends_at: string;
}

interface QuestModalProps {
  quest?: Quest;
  isOpen: boolean;
  onClose: () => void;
  onSave: (questData: QuestFormData, questId?: string) => void;
  isLoading: boolean;
}

const QuestModal: React.FC<QuestModalProps> = ({ quest, isOpen, onClose, onSave, isLoading }) => {
  const [formData, setFormData] = useState<QuestFormData>({
    slug: '',
    title: '',
    description: '',
    ruby_reward: 50,
    active: true,
    max_claims_per_user: 1,
    cooldown_seconds: 0,
    starts_at: '',
    ends_at: ''
  });

  useEffect(() => {
    if (quest) {
      setFormData({
        slug: quest.slug,
        title: quest.title,
        description: quest.description || '',
        ruby_reward: quest.ruby_reward,
        active: quest.active,
        max_claims_per_user: quest.max_claims_per_user,
        cooldown_seconds: quest.cooldown_seconds,
        starts_at: quest.starts_at ? new Date(quest.starts_at).toISOString().slice(0, 16) : '',
        ends_at: quest.ends_at ? new Date(quest.ends_at).toISOString().slice(0, 16) : ''
      });
    } else {
      setFormData({
        slug: '',
        title: '',
        description: '',
        ruby_reward: 50,
        active: true,
        max_claims_per_user: 1,
        cooldown_seconds: 0,
        starts_at: '',
        ends_at: ''
      });
    }
  }, [quest, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData, quest?.id);
  };

  const formatCooldown = (seconds: number): string => {
    if (seconds === 0) return 'None';
    if (seconds < 60) return `${seconds}s`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h`;
    return `${Math.floor(seconds / 86400)}d`;
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className={styles.modal}>
        <DialogHeader>
          <DialogTitle>
            <Gem size={20} />
            {quest ? 'Edit Quest' : 'Create New Quest'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.formGrid}>
            <div className={styles.formField}>
              <label className={styles.label}>Quest Slug *</label>
              <Input
                value={formData.slug}
                onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                placeholder="daily-login"
                required
                disabled={!!quest} // Don't allow editing slug for existing quests
              />
              <small className={styles.hint}>Unique identifier, used in URLs</small>
            </div>

            <div className={styles.formField}>
              <label className={styles.label}>Title *</label>
              <Input
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="Daily Login"
                required
              />
            </div>

            <div className={styles.formField}>
              <label className={styles.label}>Description</label>
              <Input
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Log in to the platform daily"
              />
            </div>

            <div className={styles.formField}>
              <label className={styles.label}>Ruby Reward *</label>
              <Input
                type="number"
                min="1"
                value={formData.ruby_reward}
                onChange={(e) => setFormData({ ...formData, ruby_reward: parseInt(e.target.value) || 1 })}
                required
              />
            </div>

            <div className={styles.formField}>
              <label className={styles.label}>Max Claims Per User</label>
              <Input
                type="number"
                min="1"
                value={formData.max_claims_per_user}
                onChange={(e) => setFormData({ ...formData, max_claims_per_user: parseInt(e.target.value) || 1 })}
              />
              <small className={styles.hint}>How many times a user can claim this quest</small>
            </div>

            <div className={styles.formField}>
              <label className={styles.label}>Cooldown</label>
              <div className={styles.cooldownContainer}>
                <Input
                  type="number"
                  min="0"
                  value={formData.cooldown_seconds}
                  onChange={(e) => setFormData({ ...formData, cooldown_seconds: parseInt(e.target.value) || 0 })}
                  placeholder="0"
                />
                <span className={styles.cooldownDisplay}>{formatCooldown(formData.cooldown_seconds)}</span>
              </div>
              <small className={styles.hint}>Seconds between claims (0 = no cooldown)</small>
            </div>

            <div className={styles.formField}>
              <label className={styles.label}>Start Date</label>
              <Input
                type="datetime-local"
                value={formData.starts_at}
                onChange={(e) => setFormData({ ...formData, starts_at: e.target.value })}
              />
            </div>

            <div className={styles.formField}>
              <label className={styles.label}>End Date</label>
              <Input
                type="datetime-local"
                value={formData.ends_at}
                onChange={(e) => setFormData({ ...formData, ends_at: e.target.value })}
              />
            </div>
          </div>

          <div className={styles.formField}>
            <label className={styles.checkboxLabel}>
              <input
                type="checkbox"
                checked={formData.active}
                onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
              />
              Active Quest
            </label>
          </div>

          <div className={styles.modalActions}>
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? 'Saving...' : (quest ? 'Update Quest' : 'Create Quest')}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export const AdminQuestManagement: React.FC = () => {
  const [quests, setQuests] = useState<Quest[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedQuest, setSelectedQuest] = useState<Quest | undefined>();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [filter, setFilter] = useState<'all' | 'active' | 'inactive'>('all');

  useEffect(() => {
    fetchQuests();
  }, []);

  const fetchQuests = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/admin/quests');
      if (!response.ok) throw new Error('Failed to fetch quests');
      const data = await response.json();
      setQuests(data.quests || []);
    } catch (error) {
      console.error('Error fetching quests:', error);
      toast.error('Failed to load quests');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveQuest = async (questData: QuestFormData, questId?: string) => {
    try {
      setIsLoading(true);
      
      const url = questId ? `/api/admin/quests/${questId}` : '/api/admin/quests';
      const method = questId ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(questData)
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to save quest');
      }

      toast.success(questId ? 'Quest updated successfully' : 'Quest created successfully');
      setIsModalOpen(false);
      setSelectedQuest(undefined);
      fetchQuests();
    } catch (error) {
      console.error('Error saving quest:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to save quest');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteQuest = async (questId: string) => {
    if (!confirm('Are you sure you want to delete this quest?')) return;

    try {
      const response = await fetch(`/api/admin/quests/${questId}`, {
        method: 'DELETE'
      });

      if (!response.ok) throw new Error('Failed to delete quest');

      toast.success('Quest deleted successfully');
      fetchQuests();
    } catch (error) {
      console.error('Error deleting quest:', error);
      toast.error('Failed to delete quest');
    }
  };

  const handleToggleActive = async (quest: Quest) => {
    try {
      const response = await fetch(`/api/admin/quests/${quest.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...quest, active: !quest.active })
      });

      if (!response.ok) throw new Error('Failed to update quest');

      toast.success(`Quest ${quest.active ? 'deactivated' : 'activated'} successfully`);
      fetchQuests();
    } catch (error) {
      console.error('Error toggling quest:', error);
      toast.error('Failed to update quest');
    }
  };

  const filteredQuests = quests.filter(quest => {
    const matchesSearch = quest.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         quest.slug.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filter === 'all' || 
                         (filter === 'active' && quest.active) || 
                         (filter === 'inactive' && !quest.active);
    return matchesSearch && matchesFilter;
  });

  const formatCooldown = (seconds: number): string => {
    if (seconds === 0) return 'None';
    if (seconds < 60) return `${seconds}s`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h`;
    return `${Math.floor(seconds / 86400)}d`;
  };

  if (loading) {
    return (
      <div className={styles.container}>
        <div className={styles.loading}>Loading quests...</div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.headerContent}>
          <div className={styles.headerLeft}>
            <Gem size={24} />
            <div>
              <h1 className={styles.title}>Quest Management</h1>
              <p className={styles.subtitle}>Manage quests, rewards, and user engagement</p>
            </div>
          </div>
          <Button onClick={() => {
            setSelectedQuest(undefined);
            setIsModalOpen(true);
          }}>
            <Plus size={18} />
            Create Quest
          </Button>
        </div>

        <div className={styles.controls}>
          <Input
            placeholder="Search quests..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={styles.searchInput}
          />
          <Tabs value={filter} onValueChange={(value) => setFilter(value as any)}>
            <TabsList>
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="active">Active</TabsTrigger>
              <TabsTrigger value="inactive">Inactive</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </div>

      <div className={styles.questGrid}>
        {filteredQuests.map((quest) => (
          <div key={quest.id} className={styles.questCard}>
            <div className={styles.questHeader}>
              <div className={styles.questTitle}>
                <Gem size={16} />
                {quest.title}
              </div>
              <div className={styles.questActions}>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleToggleActive(quest)}
                >
                  {quest.active ? <EyeOff size={14} /> : <Eye size={14} />}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setSelectedQuest(quest);
                    setIsModalOpen(true);
                  }}
                >
                  <Edit size={14} />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleDeleteQuest(quest.id)}
                  className={styles.deleteButton}
                >
                  <Trash2 size={14} />
                </Button>
              </div>
            </div>

            <div className={styles.questMeta}>
              <Badge variant={quest.active ? 'default' : 'secondary'}>
                {quest.active ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                {quest.active ? 'Active' : 'Inactive'}
              </Badge>
              <span className={styles.questSlug}>/{quest.slug}</span>
            </div>

            {quest.description && (
              <p className={styles.questDescription}>{quest.description}</p>
            )}

            <div className={styles.questStats}>
              <div className={styles.stat}>
                <span className={styles.statLabel}>Reward</span>
                <span className={styles.statValue}>� {quest.ruby_reward}</span>
              </div>
              <div className={styles.stat}>
                <span className={styles.statLabel}>Max Claims</span>
                <span className={styles.statValue}>{quest.max_claims_per_user}</span>
              </div>
              <div className={styles.stat}>
                <span className={styles.statLabel}>Cooldown</span>
                <span className={styles.statValue}>{formatCooldown(quest.cooldown_seconds)}</span>
              </div>
            </div>

            {(quest.starts_at || quest.ends_at) && (
              <div className={styles.questSchedule}>
                {quest.starts_at && (
                  <div className={styles.scheduleItem}>
                    <Calendar size={12} />
                    Starts: {new Date(quest.starts_at).toLocaleDateString()}
                  </div>
                )}
                {quest.ends_at && (
                  <div className={styles.scheduleItem}>
                    <Calendar size={12} />
                    Ends: {new Date(quest.ends_at).toLocaleDateString()}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {filteredQuests.length === 0 && (
        <div className={styles.emptyState}>
          <Gem size={48} />
          <h3>No quests found</h3>
          <p>Create your first quest to get started with user engagement</p>
          <Button onClick={() => {
            setSelectedQuest(undefined);
            setIsModalOpen(true);
          }}>
            <Plus size={18} />
            Create Quest
          </Button>
        </div>
      )}

      <QuestModal
        quest={selectedQuest}
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedQuest(undefined);
        }}
        onSave={handleSaveQuest}
        isLoading={isLoading}
      />
    </div>
  );
};

export default AdminQuestManagement;