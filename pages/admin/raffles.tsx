import React, { useState, useEffect } from 'react';

// Helper to extract count value from number or object
function getCountValue(val: any): number {
  if (typeof val === 'number') return val;
  if (val && typeof val === 'object' && 'count' in val) return val.count;
  return 0;
}
import Head from 'next/head';
import { raffleService, Raffle } from '../../helpers/raffleService';
import supabase from '../../utils/supabase/client';
import { Loading } from '../../components/Loading';
import { ErrorDisplay } from '../../components/ErrorDisplay';
import { Button } from '../../components/Button';
import { Modal } from '../../components/Modal';
import { 
  Gift, 
  Plus, 
  Edit, 
  Trash2, 
  Users, 
  Trophy, 
  Clock,
  Zap,
  Calendar,
  DollarSign,
  Settings
} from 'lucide-react';
import styles from './admin-raffles.module.css';

export default function AdminRafflesPage() {
  const [raffles, setRaffles] = useState<Raffle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editingRaffle, setEditingRaffle] = useState<Raffle | null>(null);
  const [eligibilityInfo, setEligibilityInfo] = useState<Record<string, any>>({});

  useEffect(() => {
    async function checkSessionAndLoad() {
      // Check Supabase session on mount
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        window.location.href = '/login';
        return;
      }
      await loadRaffles();
    }
    checkSessionAndLoad();
  }, []);

  const loadRaffles = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const result = await raffleService.getRaffles({ 
        limit: 100
      });
      
      console.log('[AdminRafflesPage] Loaded raffles:', result.raffles);
      if (Array.isArray(result.raffles)) {
        result.raffles.forEach(r => console.log(`[Raffle] id=${r.id} status=${r.status}`));
      }
      setRaffles(result.raffles);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load raffles');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateRaffle = async (raffleData: Partial<Raffle>) => {
    try {
      await raffleService.createRaffle(raffleData);
      await loadRaffles();
      setCreateModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create raffle');
    }
  };

  const handleUpdateRaffle = async (raffleId: string, raffleData: Partial<Raffle>) => {
    try {
      await raffleService.updateRaffle(raffleId, raffleData);
      await loadRaffles();
      setEditingRaffle(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update raffle');
    }
  };

  const handleDeleteRaffle = async (raffleId: string) => {
    if (!confirm('Are you sure you want to delete this raffle? This action cannot be undone.')) {
      return;
    }

    try {
      await raffleService.deleteRaffle(raffleId);
      await loadRaffles();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete raffle');
    }
  };

  const handleDrawWinners = async (raffleId: string) => {
    // Check eligibility first
    try {
      const eligibility = await raffleService.checkRaffleEligibility(raffleId);
      if (!eligibility.can_complete) {
        setError(`Cannot draw winners: ${eligibility.message}`);
        return;
      }
    } catch (err) {
      setError('Failed to check raffle eligibility');
      return;
    }

    if (!confirm('Are you sure you want to draw winners for this raffle? This action cannot be undone.')) {
      return;
    }

    try {
      await raffleService.drawWinners(raffleId);
      await loadRaffles();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to draw winners');
    }
  };

  const handleFailedRaffle = async (raffleId: string) => {
    if (!confirm('Are you sure you want to cancel this raffle and refund all participants? This action cannot be undone.')) {
      return;
    }

    try {
      const result = await raffleService.handleFailedRaffle(raffleId);
      alert(`Raffle cancelled successfully. Refunded ${result.refunds_processed} entries: ${result.total_coins_refunded} coins, ${result.total_rubies_refunded} rubies.`);
      await loadRaffles();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to handle failed raffle');
    }
  };

  const handleToggleFeed = async (raffleId: string, showOnFeed: boolean) => {
    try {
      await raffleService.updateRaffle(raffleId, { show_on_feed: showOnFeed });
      await loadRaffles();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update feed display setting');
    }
  };

  const checkEligibility = async (raffleId: string) => {
    try {
      const eligibility = await raffleService.checkRaffleEligibility(raffleId);
      setEligibilityInfo(prev => ({
        ...prev,
        [raffleId]: eligibility
      }));
    } catch (err) {
      console.error('Failed to check eligibility:', err);
    }
  };

  useEffect(() => {
    // Check eligibility for all raffles
    raffles.forEach(raffle => {
      if (raffle.status === 'live' || (raffle.status === 'closed' && !raffle.winners_drawn_at)) {
        checkEligibility(raffle.id);
      }
    });
  }, [raffles]);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'live': return <Zap className={styles.statusIcon} />;
      case 'coming_soon': return <Clock className={styles.statusIcon} />;
      case 'closed': return <Trophy className={styles.statusIcon} />;
      default: return <Gift className={styles.statusIcon} />;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'live': return 'Live Now';
      case 'coming_soon': return 'Coming Soon';
      case 'closed': return 'Ended';
      case 'cancelled': return 'Cancelled';
      default: return status;
    }
  };

  if (loading && raffles.length === 0) {
    return (
      <div className={styles.container}>
        <Loading variant="skeleton" className={styles.loading} />
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>Admin - Raffle Management - SocialConnect</title>
        <meta name="description" content="Manage raffles and prizes" />
      </Head>

      <div className={styles.container}>
        {/* Header */}
        <div className={styles.header}>
          <div className={styles.headerContent}>
            <div className={styles.headerText}>
              <h1 className={styles.title}>
                <Gift className={styles.titleIcon} />
                Raffle Management
              </h1>
              <p className={styles.subtitle}>
                Create and manage raffles, prizes, and winners
              </p>
            </div>
            
            <div className={styles.headerActions}>
              <Button 
                variant="primary" 
                size="lg"
                onClick={() => setCreateModalOpen(true)}
              >
                <Plus className={styles.buttonIcon} />
                Create Raffle
              </Button>
            </div>
          </div>
        </div>

        {/* Error Display */}
        {error && (
          <div className={styles.errorContainer}>
            <ErrorDisplay 
              variant="inline" 
              message={error}
            />
          </div>
        )}

        {/* Stats Summary */}
        <div className={styles.statsGrid}>
          <div className={styles.statCard}>
            <Zap className={styles.statIcon} />
            <div className={styles.statContent}>
              <span className={styles.statValue}>
                {raffles.filter(r => r.status === 'live').length}
              </span>
              <span className={styles.statLabel}>Live Raffles</span>
            </div>
          </div>
          
          <div className={styles.statCard}>
            <Clock className={styles.statIcon} />
            <div className={styles.statContent}>
              <span className={styles.statValue}>
                {raffles.filter(r => r.status === 'coming_soon').length}
              </span>
              <span className={styles.statLabel}>Coming Soon</span>
            </div>
          </div>
          
          <div className={styles.statCard}>
            <Trophy className={styles.statIcon} />
            <div className={styles.statContent}>
              <span className={styles.statValue}>
                {raffles.filter(r => r.status === 'closed').length}
              </span>
              <span className={styles.statLabel}>Completed</span>
            </div>
          </div>
          
          <div className={styles.statCard}>
            <Users className={styles.statIcon} />
            <div className={styles.statContent}>
              <span className={styles.statValue}>
                {raffles.reduce((sum, r) => sum + r.total_participants, 0)}
              </span>
              <span className={styles.statLabel}>Total Participants</span>
            </div>
          </div>
        </div>

        {/* Raffles Table */}
        <div className={styles.tableContainer}>
          <div className={styles.tableHeader}>
            <h2>All Raffles</h2>
            <div className={styles.tableFilters}>
              {/* Add filters here later */}
            </div>
          </div>

          {raffles.length === 0 ? (
            <div className={styles.emptyState}>
              <Gift className={styles.emptyIcon} />
              <h3>No raffles created yet</h3>
              <p>Create your first raffle to get started</p>
              <Button 
                variant="primary"
                onClick={() => setCreateModalOpen(true)}
              >
                <Plus className={styles.buttonIcon} />
                Create Raffle
              </Button>
            </div>
          ) : (
            <div className={styles.table}>
              <div className={styles.tableHead}>
                <div className={styles.tableRow}>
                  <div className={styles.tableCell}>Raffle</div>
                  <div className={styles.tableCell}>Status</div>
                  <div className={styles.tableCell}>Show on Feed</div>
                  <div className={styles.tableCell}>Timing</div>
                  <div className={styles.tableCell}>Participants</div>
                  <div className={styles.tableCell}>Entries</div>
                  <div className={styles.tableCell}>Eligibility</div>
                  <div className={styles.tableCell}>Actions</div>
                </div>
              </div>
              
              <div className={styles.tableBody}>
                {raffles.map((raffle) => (
                  <div key={raffle.id} className={styles.tableRow}>
                    <div className={styles.tableCell}>
                      <div className={styles.raffleInfo}>
                        {raffle.image_url && (
                          <img 
                            src={raffle.image_url} 
                            alt={raffle.title}
                            className={styles.raffleImage}
                          />
                        )}
                        <div>
                          <h4 className={styles.raffleTitle}>{raffle.title}</h4>
                          <p className={styles.raffleDescription}>
                            {raffle.description || 'No description'}
                          </p>
                        </div>
                      </div>
                    </div>
                    
                    <div className={styles.tableCell}>
                      <div className={`${styles.status} ${styles[`status-${raffle.status}`]}`}>
                        {getStatusIcon(raffle.status)}
                        {getStatusText(raffle.status)}
                      </div>
                    </div>
                    
                    <div className={styles.tableCell}>
                      <label className={styles.toggleContainer}>
                        <input
                          type="checkbox"
                          checked={raffle.show_on_feed || false}
                          onChange={(e) => handleToggleFeed(raffle.id, e.target.checked)}
                          className={styles.toggleInput}
                        />
                        <span className={styles.toggleSlider}></span>
                      </label>
                    </div>
                    
                    <div className={styles.tableCell}>
                      <div className={styles.timing}>
                        <div className={styles.timingItem}>
                          <span className={styles.timingLabel}>Start:</span>
                          <span className={styles.timingValue}>
                            {new Date(raffle.start_time).toLocaleDateString()}
                          </span>
                        </div>
                        <div className={styles.timingItem}>
                          <span className={styles.timingLabel}>End:</span>
                          <span className={styles.timingValue}>
                            {new Date(raffle.end_time).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    </div>
                    
                    <div className={styles.tableCell}>
                      <div className={styles.metric}>
                        <Users className={styles.metricIcon} />
                        <span>{raffle.total_participants}</span>
                      </div>
                    </div>
                    
                    <div className={styles.tableCell}>
                      <div className={styles.metric}>
                        <Gift className={styles.metricIcon} />
                        <span>{getCountValue(raffle.total_entries)}</span>
                      </div>
                    </div>
                    
                    <div className={styles.tableCell}>
                      {(() => {
                        const eligibility = eligibilityInfo[raffle.id];
                        const minRequired = raffle.min_entries_required || 0;
                        const current = getCountValue(raffle.total_entries);
  // Helper to extract count value from number or object
  function getCountValue(val: any): number {
    if (typeof val === 'number') return val;
    if (val && typeof val === 'object' && 'count' in val) return val.count;
    return 0;
  }
                        
                        if (!eligibility) {
                          return <span className={styles.eligibilityLoading}>Checking...</span>;
                        }

                        if (minRequired === 0) {
                          return <span className={styles.eligibilityGood}>No minimum</span>;
                        }

                        const progress = Math.round((current / minRequired) * 100);
                        const canComplete = eligibility.can_complete;

                        return (
                          <div className={styles.eligibilityInfo}>
                            <div className={`${styles.eligibilityStatus} ${canComplete ? styles.eligible : styles.notEligible}`}>
                              {current}/{minRequired} ({progress}%)
                            </div>
                            <div className={styles.eligibilityMessage}>
                              {eligibility.message}
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                    
                    <div className={styles.tableCell}>
                      <div className={styles.actions}>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditingRaffle(raffle)}
                          title="Edit raffle"
                        >
                          <Edit className={styles.actionIcon} />
                        </Button>
                        
                        {raffle.status === 'live' && raffle.total_entries > 0 && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDrawWinners(raffle.id)}
                            title="Draw winners"
                          >
                            <Trophy className={styles.actionIcon} />
                          </Button>
                        )}

                        {eligibilityInfo[raffle.id]?.status === 'failed_minimum' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleFailedRaffle(raffle.id)}
                            title="Refund participants (raffle failed to meet minimum)"
                            className={styles.warningAction}
                          >
                            💰
                          </Button>
                        )}
                        
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteRaffle(raffle.id)}
                          title="Delete raffle"
                          className={styles.deleteAction}
                        >
                          <Trash2 className={styles.actionIcon} />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Create Raffle Modal */}
        <RaffleFormModal
          open={createModalOpen}
          onClose={() => setCreateModalOpen(false)}
          onSubmit={handleCreateRaffle}
          title="Create New Raffle"
        />

        {/* Edit Raffle Modal */}
        {editingRaffle && (
          <RaffleFormModal
            open={true}
            onClose={() => setEditingRaffle(null)}
            onSubmit={(data) => handleUpdateRaffle(editingRaffle.id, data)}
            title="Edit Raffle"
            initialData={editingRaffle}
          />
        )}
      </div>
    </>
  );
}

// Raffle Form Modal Component
interface RaffleFormModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: Partial<Raffle>) => void;
  title: string;
  initialData?: Raffle;
}

function RaffleFormModal({ open, onClose, onSubmit, title, initialData }: RaffleFormModalProps) {
  const [formData, setFormData] = useState({
    title: initialData?.title || '',
    description: initialData?.description || '',
    image_url: initialData?.image_url || '',
    status: initialData?.status || 'coming_soon',
    start_time: initialData?.start_time ? new Date(initialData.start_time).toISOString().slice(0, 16) : '',
    end_time: initialData?.end_time ? new Date(initialData.end_time).toISOString().slice(0, 16) : '',
    max_entries_per_user: initialData?.max_entries_per_user || 10,
    max_total_entries: initialData?.max_total_entries || 1000,
    min_entries_required: initialData?.min_entries_required || 0,
    coin_entry_cost: initialData?.coin_entry_cost || 100,
    ruby_entry_cost: initialData?.ruby_entry_cost || 10,
    winner_count: initialData?.winner_count || 1,
    show_on_feed: initialData?.show_on_feed || false,
  });

  const [submitting, setSubmitting] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>(initialData?.image_url || '');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      setSubmitting(true);
      
      // Convert datetime-local strings to ISO strings
      const submitData: any = {
        ...formData,
        start_time: new Date(formData.start_time).toISOString(),
        end_time: new Date(formData.end_time).toISOString(),
      };
      
      // Remove min_entries_required if it's 0 (for databases that don't have the column yet)
      if (submitData.min_entries_required === 0) {
        delete submitData.min_entries_required;
      }
      
      await onSubmit(submitData);
    } catch (err) {
      console.error('Failed to submit raffle:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleChange = (field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        alert('Please select an image file');
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        alert('File size must be less than 5MB');
        return;
      }

      setUploadedFile(file);
      
      // Create preview
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        setImagePreview(result);
        // Update form data with the preview URL for now
        // In a real implementation, you'd upload to a server and get a URL
        handleChange('image_url', result);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={title} size="lg">
      <form onSubmit={handleSubmit} className={styles.raffleForm}>
        <div className={styles.formGrid}>
          <div className={styles.formGroup}>
            <label htmlFor="title">Title *</label>
            <input
              id="title"
              type="text"
              value={formData.title}
              onChange={(e) => handleChange('title', e.target.value)}
              required
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="status">Status *</label>
            <select
              id="status"
              value={formData.status}
              onChange={(e) => handleChange('status', e.target.value)}
            >
              <option value="coming_soon">Coming Soon</option>
              <option value="live">Live</option>
              <option value="closed">Closed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="description">Description</label>
            <textarea
              id="description"
              value={formData.description}
              onChange={(e) => handleChange('description', e.target.value)}
              rows={3}
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="raffle_image">Raffle Image</label>
            <div className={styles.uploadArea}>
              <input
                id="raffle_image"
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                className={styles.fileInput}
              />
              <label htmlFor="raffle_image" className={styles.uploadLabel}>
                {imagePreview ? (
                  <img 
                    src={imagePreview} 
                    alt="Preview" 
                    className={styles.imagePreview}
                  />
                ) : (
                  <div className={styles.uploadPlaceholder}>
                    <span>📸</span>
                    <span>Click to upload image</span>
                    <small>PNG, JPG up to 5MB</small>
                  </div>
                )}
              </label>
            </div>
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="start_time">Start Time *</label>
            <input
              id="start_time"
              type="datetime-local"
              value={formData.start_time}
              onChange={(e) => handleChange('start_time', e.target.value)}
              required
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="end_time">End Time *</label>
            <input
              id="end_time"
              type="datetime-local"
              value={formData.end_time}
              onChange={(e) => handleChange('end_time', e.target.value)}
              required
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="coin_entry_cost">Coin Cost per Entry</label>
            <input
              id="coin_entry_cost"
              type="number"
              min="0"
              value={formData.coin_entry_cost}
              onChange={(e) => handleChange('coin_entry_cost', parseInt(e.target.value) || 0)}
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="ruby_entry_cost">Ruby Cost per Entry</label>
            <input
              id="ruby_entry_cost"
              type="number"
              min="0"
              value={formData.ruby_entry_cost}
              onChange={(e) => handleChange('ruby_entry_cost', parseInt(e.target.value) || 0)}
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="max_entries_per_user">Max Entries per User</label>
            <input
              id="max_entries_per_user"
              type="number"
              min="1"
              value={formData.max_entries_per_user}
              onChange={(e) => handleChange('max_entries_per_user', parseInt(e.target.value) || 1)}
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="max_total_entries">Max Total Entries</label>
            <input
              id="max_total_entries"
              type="number"
              min="1"
              value={formData.max_total_entries}
              onChange={(e) => handleChange('max_total_entries', parseInt(e.target.value) || 1)}
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="min_entries_required">Minimum Entries Required</label>
            <input
              id="min_entries_required"
              type="number"
              min="0"
              value={formData.min_entries_required}
              onChange={(e) => handleChange('min_entries_required', parseInt(e.target.value) || 0)}
            />
            <small>Raffle can only complete when this minimum is reached (0 = no minimum)</small>
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="winner_count">Number of Winners</label>
            <input
              id="winner_count"
              type="number"
              min="1"
              value={formData.winner_count}
              onChange={(e) => handleChange('winner_count', parseInt(e.target.value) || 1)}
            />
          </div>

          <div className={styles.formGroup}>
            <label className={styles.checkboxLabel}>
              <input
                type="checkbox"
                checked={formData.show_on_feed}
                onChange={(e) => handleChange('show_on_feed', e.target.checked)}
                className={styles.checkbox}
              />
              Show on Feed Page
            </label>
            <small>Display this raffle in the "Latest Raffles" section on the feed page</small>
          </div>
        </div>

        <div className={styles.formActions}>
          <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={submitting}>
            {initialData ? 'Update Raffle' : 'Create Raffle'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}