/**
 * Rate My Fit Admin Component
 * Integrated into main admin dashboard
 */

import React, { useState, useEffect } from 'react';
import {
  Shield,
  Trophy,
  Flag,
  CheckCircle,
  XCircle,
  Calendar,
  AlertTriangle,
} from 'lucide-react';
import type {
  FitEntry,
  FitPrize,
  FitAbuseFlag,
  FitEntryStatus,
} from '../types/rate-my-fit';
import { getCurrentMonthKey } from '../helpers/rateMyFitValidation';
import supabase from '../utils/supabase/client';
import styles from './AdminRateMyFit.module.css';

const AdminRateMyFit: React.FC = () => {
  // State
  const [activeTab, setActiveTab] = useState<'moderation' | 'prizes' | 'abuse' | 'finalize'>('moderation');
  const [entries, setEntries] = useState<FitEntry[]>([]);
  const [prizes, setPrizes] = useState<FitPrize[]>([]);
  const [abuseFlags, setAbuseFlags] = useState<FitAbuseFlag[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthKey());
  const [showPrizeForm, setShowPrizeForm] = useState(false);
  const [editingPrize, setEditingPrize] = useState<FitPrize | null>(null);
  const [prizeForm, setPrizeForm] = useState({
    month_key: getCurrentMonthKey(),
    title: '',
    description: '',
    image_url: '',
    terms_md: '',
    start_at: '',
    end_at: '',
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Helper to get auth token
  const getAuthToken = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token || null;
  };

  // Handle image file selection
  const handleImageSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        alert('Please select an image file');
        return;
      }
      
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        alert('Image size must be less than 5MB');
        return;
      }
      
      setImageFile(file);
      
      // Create preview
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Upload image to Supabase Storage
  const uploadImage = async (file: File): Promise<string> => {
    setUploadingImage(true);
    
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `prize-${Date.now()}.${fileExt}`;
      const filePath = `prizes/${fileName}`;
      
      const { data, error } = await supabase.storage
        .from('rate-my-fit-images')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false
        });
      
      if (error) {
        throw error;
      }
      
      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('rate-my-fit-images')
        .getPublicUrl(filePath);
      
      return publicUrl;
    } catch (error) {
      console.error('Error uploading image:', error);
      throw new Error('Failed to upload image');
    } finally {
      setUploadingImage(false);
    }
  };

  // Fetch pending entries
  const fetchPendingEntries = async () => {
    try {
      setLoading(true);
      const token = await getAuthToken();
      
      const response = await fetch(
        `/api/rate-my-fit/entries?status=pending&page=1&limit=50`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (!response.ok) throw new Error('Failed to fetch entries');
      
      const data = await response.json();
      setEntries(data.entries);
    } catch (error) {
      console.error('Failed to fetch entries:', error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch prizes
  const fetchPrizes = async () => {
    try {
      setLoading(true);
      const token = await getAuthToken();
      
      const response = await fetch('/api/admin/rate-my-fit/prizes', {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) throw new Error('Failed to fetch prizes');
      
      const data = await response.json();
      setPrizes(data.prizes);
    } catch (error) {
      console.error('Failed to fetch prizes:', error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch abuse flags
  const fetchAbuseFlags = async () => {
    try {
      setLoading(true);
      const token = await getAuthToken();
      
      const response = await fetch('/api/admin/rate-my-fit/abuse?resolved=false', {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) throw new Error('Failed to fetch abuse flags');
      
      const data = await response.json();
      setAbuseFlags(data.flags);
    } catch (error) {
      console.error('Failed to fetch abuse flags:', error);
    } finally {
      setLoading(false);
    }
  };

  // Load data based on active tab
  useEffect(() => {
    switch (activeTab) {
      case 'moderation':
        fetchPendingEntries();
        break;
      case 'prizes':
        fetchPrizes();
        break;
      case 'abuse':
        fetchAbuseFlags();
        break;
    }
  }, [activeTab]);

  // Moderate entry
  const handleModerate = async (entryId: string, status: FitEntryStatus, notes?: string) => {
    try {
      const token = await getAuthToken();
      
      const response = await fetch(`/api/admin/rate-my-fit/entries/${entryId}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status, moderation_notes: notes }),
      });

      if (!response.ok) throw new Error('Failed to moderate entry');
      
      // Refresh entries
      fetchPendingEntries();
      alert(`Entry ${status} successfully`);
    } catch (error) {
      console.error('Failed to moderate entry:', error);
      alert('Failed to moderate entry');
    }
  };

  // Create prize
  const handleCreatePrize = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const token = await getAuthToken();
      
      // Upload image if selected
      let imageUrl = prizeForm.image_url;
      if (imageFile) {
        imageUrl = await uploadImage(imageFile);
      }
      
      const formData = {
        ...prizeForm,
        image_url: imageUrl,
      };
      
      const response = await fetch('/api/admin/rate-my-fit/prizes', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to create prize');
      }
      
      const data = await response.json();
      alert(data.message);
      setShowPrizeForm(false);
      setEditingPrize(null);
      setPrizeForm({
        month_key: getCurrentMonthKey(),
        title: '',
        description: '',
        image_url: '',
        terms_md: '',
        start_at: '',
        end_at: '',
      });
      setImageFile(null);
      setImagePreview(null);
      fetchPrizes();
    } catch (error: any) {
      alert(error.message);
    }
  };

  // Edit prize
  const handleEditPrize = (prize: FitPrize) => {
    setEditingPrize(prize);
    setPrizeForm({
      month_key: prize.month_key,
      title: prize.title,
      description: prize.description || '',
      image_url: prize.image_url || '',
      terms_md: prize.terms_md || '',
      start_at: new Date(prize.start_at).toISOString().slice(0, 16), // Convert to datetime-local format
      end_at: new Date(prize.end_at).toISOString().slice(0, 16),
    });
    setImageFile(null);
    setImagePreview(prize.image_url || null);
    setShowPrizeForm(true);
  };

  // Update prize
  const handleUpdatePrize = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!editingPrize) return;
    
    try {
      const token = await getAuthToken();
      
      // Upload image if selected
      let imageUrl = prizeForm.image_url;
      if (imageFile) {
        imageUrl = await uploadImage(imageFile);
      }
      
      const formData = {
        ...prizeForm,
        image_url: imageUrl,
      };
      
      const response = await fetch(`/api/admin/rate-my-fit/prizes/${editingPrize.id}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to update prize');
      }
      
      const data = await response.json();
      alert(data.message);
      setShowPrizeForm(false);
      setEditingPrize(null);
      setPrizeForm({
        month_key: getCurrentMonthKey(),
        title: '',
        description: '',
        image_url: '',
        terms_md: '',
        start_at: '',
        end_at: '',
      });
      setImageFile(null);
      setImagePreview(null);
      fetchPrizes();
    } catch (error: any) {
      alert(error.message);
    }
  };

  // Delete prize
  const handleDeletePrize = async (prize: FitPrize) => {
    if (!confirm(`Are you sure you want to delete the prize "${prize.title}"? This action cannot be undone.`)) {
      return;
    }
    
    try {
      const token = await getAuthToken();
      
      const response = await fetch(`/api/admin/rate-my-fit/prizes/${prize.id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to delete prize');
      }
      
      alert('Prize deleted successfully');
      fetchPrizes();
    } catch (error: any) {
      alert(error.message);
    }
  };

  // Finalize month
  const handleFinalize = async () => {
    if (!confirm(`Finalize leaderboard for ${selectedMonth}? This cannot be undone.`)) {
      return;
    }

    try {
      const token = await getAuthToken();
      
      const response = await fetch('/api/admin/rate-my-fit/finalize', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ month_key: selectedMonth }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to finalize');
      }
      
      const data = await response.json();
      alert(data.message);
    } catch (error: any) {
      alert(error.message);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h2 className={styles.title}>
          <Trophy className={styles.titleIcon} />
          Rate My Fit Management
        </h2>
        <p className={styles.subtitle}>Manage outfit competition, prizes, and moderation</p>
      </div>

      {/* Sub-tabs */}
      <div className={styles.tabs}>
        <button
          className={`${styles.tab} ${activeTab === 'moderation' ? styles.active : ''}`}
          onClick={() => setActiveTab('moderation')}
        >
          <CheckCircle size={18} />
          Moderation
          {entries.length > 0 && (
            <span className={styles.badge}>{entries.length}</span>
          )}
        </button>
        <button
          className={`${styles.tab} ${activeTab === 'prizes' ? styles.active : ''}`}
          onClick={() => setActiveTab('prizes')}
        >
          <Trophy size={18} />
          Prizes
        </button>
        <button
          className={`${styles.tab} ${activeTab === 'abuse' ? styles.active : ''}`}
          onClick={() => setActiveTab('abuse')}
        >
          <Flag size={18} />
          Abuse Flags
          {abuseFlags.length > 0 && (
            <span className={styles.badge}>{abuseFlags.length}</span>
          )}
        </button>
        <button
          className={`${styles.tab} ${activeTab === 'finalize' ? styles.active : ''}`}
          onClick={() => setActiveTab('finalize')}
        >
          <Calendar size={18} />
          Finalize Month
        </button>
      </div>

      {/* Content */}
      <div className={styles.content}>
        {activeTab === 'moderation' && (
          <div className={styles.moderation}>
            <h3>Pending Entries</h3>
            {loading ? (
              <p className={styles.loadingText}>Loading...</p>
            ) : entries.length === 0 ? (
              <p className={styles.emptyText}>No pending entries</p>
            ) : (
              <div className={styles.entriesGrid}>
                {entries.map((entry) => (
                  <div key={entry.id} className={styles.entryCard}>
                    <img src={entry.image_url_large} alt="Entry" className={styles.entryImage} />
                    <div className={styles.entryInfo}>
                      <p className={styles.entryDate}>
                        {new Date(entry.created_at).toLocaleDateString()}
                      </p>
                      {entry.promo_link && (
                        <a 
                          href={entry.promo_link} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className={styles.promoLink}
                        >
                          View Link
                        </a>
                      )}
                    </div>
                    <div className={styles.entryActions}>
                      <button
                        className={styles.approveButton}
                        onClick={() => handleModerate(entry.id, 'approved')}
                      >
                        <CheckCircle size={16} />
                        Approve
                      </button>
                      <button
                        className={styles.rejectButton}
                        onClick={() => handleModerate(entry.id, 'rejected', 'Does not meet guidelines')}
                      >
                        <XCircle size={16} />
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'prizes' && (
          <div className={styles.prizes}>
            <div className={styles.prizesHeader}>
              <div>
                <h3>Manage Prizes</h3>
                <p className={styles.infoText}>
                  Create and manage monthly prizes for the Rate My Fit competition
                </p>
              </div>
              <button
                className={styles.addButton}
                onClick={() => setShowPrizeForm(!showPrizeForm)}
              >
                {showPrizeForm ? 'Cancel' : '+ Add Prize'}
              </button>
            </div>

            {showPrizeForm && (
              <form className={styles.prizeForm} onSubmit={editingPrize ? handleUpdatePrize : handleCreatePrize}>
                <div className={styles.formRow}>
                  <label className={styles.formLabel}>
                    Month (YYYY-MM)*
                    <input
                      type="month"
                      value={prizeForm.month_key}
                      onChange={(e) => setPrizeForm({ ...prizeForm, month_key: e.target.value })}
                      required
                      className={styles.formInput}
                    />
                  </label>
                  <label className={styles.formLabel}>
                    Title*
                    <input
                      type="text"
                      value={prizeForm.title}
                      onChange={(e) => setPrizeForm({ ...prizeForm, title: e.target.value })}
                      placeholder="October 2025 Rate My Fit Prize"
                      required
                      className={styles.formInput}
                    />
                  </label>
                </div>
                <label className={styles.formLabel}>
                  Description
                  <textarea
                    value={prizeForm.description}
                    onChange={(e) => setPrizeForm({ ...prizeForm, description: e.target.value })}
                    placeholder="Win amazing prizes by showing off your best outfits..."
                    rows={3}
                    className={styles.formTextarea}
                  />
                </label>
                <div className={styles.formRow}>
                  <label className={styles.formLabel}>
                    Start Date*
                    <input
                      type="datetime-local"
                      value={prizeForm.start_at}
                      onChange={(e) => setPrizeForm({ ...prizeForm, start_at: e.target.value })}
                      required
                      className={styles.formInput}
                    />
                  </label>
                  <label className={styles.formLabel}>
                    End Date*
                    <input
                      type="datetime-local"
                      value={prizeForm.end_at}
                      onChange={(e) => setPrizeForm({ ...prizeForm, end_at: e.target.value })}
                      required
                      className={styles.formInput}
                    />
                  </label>
                </div>
                <label className={styles.formLabel}>
                  Prize Image
                  <div className={styles.imageUploadSection}>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageSelect}
                      className={styles.fileInput}
                      id="prize-image-upload"
                    />
                    <label htmlFor="prize-image-upload" className={styles.fileInputLabel}>
                      {uploadingImage ? 'Uploading...' : 'Choose Image'}
                    </label>
                    {imagePreview && (
                      <div className={styles.imagePreview}>
                        <img src={imagePreview} alt="Prize preview" className={styles.previewImage} />
                        <button
                          type="button"
                          onClick={() => {
                            setImageFile(null);
                            setImagePreview(null);
                            setPrizeForm({ ...prizeForm, image_url: '' });
                          }}
                          className={styles.removeImageButton}
                        >
                          Remove Image
                        </button>
                      </div>
                    )}
                    {!imagePreview && prizeForm.image_url && (
                      <div className={styles.currentImage}>
                        <img src={prizeForm.image_url} alt="Current prize" className={styles.previewImage} />
                        <p className={styles.currentImageText}>Current image</p>
                      </div>
                    )}
                  </div>
                </label>
                <label className={styles.formLabel}>
                  Terms & Conditions (Markdown)
                  <textarea
                    value={prizeForm.terms_md}
                    onChange={(e) => setPrizeForm({ ...prizeForm, terms_md: e.target.value })}
                    placeholder="## Terms\n\n- Must be 18+\n- One entry per person..."
                    rows={5}
                    className={styles.formTextarea}
                  />
                </label>
                <div className={styles.formActions}>
                  <button type="submit" className={styles.submitButton}>
                    {editingPrize ? 'Update Prize' : 'Create Prize'}
                  </button>
                  <button 
                    type="button" 
                    className={styles.cancelButton}
                    onClick={() => {
                      setShowPrizeForm(false);
                      setEditingPrize(null);
                      setPrizeForm({
                        month_key: getCurrentMonthKey(),
                        title: '',
                        description: '',
                        image_url: '',
                        terms_md: '',
                        start_at: '',
                        end_at: '',
                      });
                      setImageFile(null);
                      setImagePreview(null);
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {loading ? (
              <p className={styles.loadingText}>Loading...</p>
            ) : (
              <div className={styles.prizesList}>
                {prizes.length === 0 ? (
                  <p className={styles.emptyText}>No prizes configured yet. Click "Add Prize" to create one!</p>
                ) : (
                  prizes.map((prize) => (
                    <div key={prize.id} className={styles.prizeItem}>
                      <div className={styles.prizeHeader}>
                        <div className={styles.prizeHeaderLeft}>
                          <strong>{prize.month_key}</strong>
                          <span className={prize.is_active ? styles.activeBadge : styles.inactiveBadge}>
                            {prize.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                        <div className={styles.prizeActions}>
                          <button
                            className={styles.editButton}
                            onClick={() => handleEditPrize(prize)}
                            title="Edit prize"
                          >
                            ✏️
                          </button>
                          <button
                            className={styles.deleteButton}
                            onClick={() => handleDeletePrize(prize)}
                            title="Delete prize"
                          >
                            🗑️
                          </button>
                        </div>
                      </div>
                      <p className={styles.prizeTitle}>{prize.title}</p>
                      {prize.description && (
                        <p className={styles.prizeDescription}>{prize.description}</p>
                      )}
                      <div className={styles.prizeDates}>
                        <small>
                          {new Date(prize.start_at).toLocaleDateString()} - {new Date(prize.end_at).toLocaleDateString()}
                        </small>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === 'abuse' && (
          <div className={styles.abuse}>
            <h3>Abuse Detection Flags</h3>
            {loading ? (
              <p className={styles.loadingText}>Loading...</p>
            ) : abuseFlags.length === 0 ? (
              <p className={styles.emptyText}>No unresolved abuse flags</p>
            ) : (
              <div className={styles.flagsList}>
                {abuseFlags.map((flag) => (
                  <div key={flag.id} className={styles.flagItem}>
                    <AlertTriangle size={20} className={styles.flagIcon} />
                    <div className={styles.flagDetails}>
                      <div className={styles.flagHeader}>
                        <strong>{flag.flag_type.replace('_', ' ')}</strong>
                        <span className={`${styles.severityBadge} ${styles[flag.severity]}`}>
                          {flag.severity}
                        </span>
                      </div>
                      <p className={styles.flagDate}>
                        {new Date(flag.created_at).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'finalize' && (
          <div className={styles.finalize}>
            <h3>Finalize Monthly Leaderboard</h3>
            <p className={styles.infoText}>
              Lock the leaderboard and declare the winner for a completed month. This action is irreversible.
            </p>
            <div className={styles.finalizeForm}>
              <label className={styles.formLabel}>
                Select Month:
                <input
                  type="month"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className={styles.monthInput}
                />
              </label>
              <button
                className={styles.finalizeButton}
                onClick={handleFinalize}
              >
                <Shield size={18} />
                Finalize {selectedMonth}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminRateMyFit;

