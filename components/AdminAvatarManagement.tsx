"use client";

import React, { useState, useEffect } from 'react';
import { Button } from './Button';
import { Input } from './Input';
import { Textarea } from './Textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './Select';
import { Switch } from './Switch';
import { Badge } from './Badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './Dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './Tabs';
import { AdminAvatarService, AvatarTemplate, AvatarCategory } from '../helpers/adminAvatarService';
import { AdminBulkAvatarUpload } from './AdminBulkAvatarUpload';
import { createClient } from '@supabase/supabase-js';
import { 
  Image, 
  Plus, 
  Edit, 
  Trash2, 
  Upload, 
  Star, 
  Eye, 
  ShoppingCart, 
  Crown,
  BarChart3,
  Copy,
  Move,
  Search,
  Filter,
  Download,
  Users,
  User
} from 'lucide-react';
import { toast } from 'sonner';
import styles from './AdminAvatarManagement.module.css';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

interface AdminAvatarManagementProps {}

export const AdminAvatarManagement: React.FC<AdminAvatarManagementProps> = () => {
  const [avatars, setAvatars] = useState<AvatarTemplate[]>([]);
  const [categories, setCategories] = useState<AvatarCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingAvatar, setEditingAvatar] = useState<AvatarTemplate | null>(null);
  const [analytics, setAnalytics] = useState<any>(null);
  const [newCategory, setNewCategory] = useState<{ 
    name: string; 
    description: string; 
    icon: string; 
    sort_order: number; 
    is_active: boolean 
  }>({
    name: '',
    description: '',
    icon: '',
    sort_order: 0,
    is_active: true
  });

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: '',
    tags: '',
    price_coins: 0,
    price_rubies: 0,
    is_premium: false,
    is_featured: false,
    is_active: true,
    rarity: 'common' as 'common' | 'rare' | 'epic' | 'legendary',
    access_level: 'all' as 'all' | 'pro' | 'elite' | 'creator'
  });

  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
  const [isUploading, setIsUploading] = useState(false);
  const [isCreatingCategory, setIsCreatingCategory] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      // Load avatars directly from API
      await loadAvatars();
    } catch (error) {
      console.error('Error loading data:', error);
      toast.error('Failed to load avatar data');
    } finally {
      setLoading(false);
    }
  };

  const loadAvatars = async () => {
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;

      const response = await fetch('/api/admin/avatars', {
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      });

      if (response.ok) {
        const data = await response.json();
        setAvatars(data.avatars || []);
      }
    } catch (error) {
      console.error('Error loading avatars:', error);
      throw error;
    }
  };

  const filteredAvatars = avatars.filter(avatar => {
    const matchesCategory = selectedCategory === 'all' || avatar.category === selectedCategory;
    const matchesSearch = avatar.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         avatar.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         avatar.tags.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        toast.error('Please select an image file');
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        toast.error('File size must be less than 5MB');
        return;
      }

      setUploadedFile(file);
      
      // Create preview
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!uploadedFile && !editingAvatar) {
      toast.error('Please select an avatar image');
      return;
    }

    if (!formData.name.trim()) {
      toast.error('Please enter an avatar name');
      return;
    }

    if (!formData.category) {
      toast.error('Please select a category');
      return;
    }

    setIsUploading(true);

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;

      let imageUrl = editingAvatar?.image_url || '';
      
      // Upload new image if provided
      if (uploadedFile) {
        // Use AdminAvatarService for image upload if it exists
        imageUrl = await AdminAvatarService.uploadAvatarImage(uploadedFile);
      }

      const avatarData = {
        ...formData,
        image_url: imageUrl,
        thumbnail_url: imageUrl // For now, use same image as thumbnail
      };

      const url = editingAvatar 
        ? `/api/admin/avatars/${editingAvatar.id}`
        : '/api/admin/avatars';
      
      const method = editingAvatar ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify(avatarData),
      });

      if (!response.ok) {
        throw new Error('Failed to save avatar');
      }

      toast.success(editingAvatar ? 'Avatar updated successfully' : 'Avatar created successfully');
      
      // Reset form
      resetForm();
      loadData();
      setShowCreateModal(false);

    } catch (error) {
      console.error('Error saving avatar:', error);
      toast.error('Failed to save avatar');
    } finally {
      setIsUploading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      category: '',
      tags: '',
      price_coins: 0,
      price_rubies: 0,
      is_premium: false,
      is_featured: false,
      is_active: true,
      rarity: 'common',
      access_level: 'all'
    });
    setUploadedFile(null);
    setImagePreview('');
    setEditingAvatar(null);
  };

  const handleEdit = (avatar: AvatarTemplate) => {
    setEditingAvatar(avatar);
    setFormData({
      name: avatar.name,
      description: avatar.description,
      category: avatar.category,
      tags: avatar.tags,
      price_coins: avatar.price_coins,
      price_rubies: avatar.price_rubies,
      is_premium: avatar.is_premium,
      is_featured: avatar.is_featured,
      is_active: avatar.is_active,
      rarity: avatar.rarity,
      access_level: (avatar as any).access_level || 'all'
    });
    setImagePreview(avatar.image_url);
    setShowCreateModal(true);
  };

  const handleDelete = async (avatar: AvatarTemplate) => {
    if (!confirm(`Are you sure you want to delete "${avatar.name}"?`)) {
      return;
    }

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;

      const response = await fetch(`/api/admin/avatars/${avatar.id}`, {
        method: 'DELETE',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
      });

      if (!response.ok) {
        throw new Error('Failed to delete avatar');
      }

      toast.success('Avatar deleted successfully');
      loadData();
    } catch (error) {
      console.error('Error deleting avatar:', error);
      toast.error('Failed to delete avatar');
    }
  };

  const handleDuplicate = async (avatar: AvatarTemplate) => {
    try {
      await AdminAvatarService.duplicateAvatarTemplate(avatar.id, `${avatar.name} (Copy)`);
      toast.success('Avatar duplicated successfully');
      loadData();
    } catch (error) {
      console.error('Error duplicating avatar:', error);
      toast.error('Failed to duplicate avatar');
    }
  };

  const toggleFeatured = async (avatar: AvatarTemplate) => {
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;

      const response = await fetch(`/api/admin/avatars/${avatar.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          is_featured: !avatar.is_featured
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to update avatar');
      }

      toast.success(`Avatar ${!avatar.is_featured ? 'featured' : 'unfeatured'}`);
      loadData();
    } catch (error) {
      console.error('Error updating avatar:', error);
      toast.error('Failed to update avatar');
    }
  };

  const toggleActive = async (avatar: AvatarTemplate) => {
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;

      const response = await fetch(`/api/admin/avatars/${avatar.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          is_active: !avatar.is_active
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to update avatar');
      }

      toast.success(`Avatar ${!avatar.is_active ? 'activated' : 'deactivated'}`);
      loadData();
    } catch (error) {
      console.error('Error updating avatar:', error);
      toast.error('Failed to update avatar');
    }
  };

  const getRarityColor = (rarity: string) => {
    switch (rarity) {
      case 'common': return '#6b7280';
      case 'rare': return '#3b82f6';
      case 'epic': return '#8b5cf6';
      case 'legendary': return '#f59e0b';
      default: return '#6b7280';
    }
  };

  const getAccessLevelColor = (level: string) => {
    switch (level) {
      case 'all': return 'bg-green-500';
      case 'pro': return 'bg-blue-500';
      case 'elite': return 'bg-purple-500';
      case 'creator': return 'bg-orange-500';
      default: return 'bg-gray-500';
    }
  };

  const getAccessLevelLabel = (level: string) => {
    switch (level) {
      case 'all': return 'All Users';
      case 'pro': return 'Pro+';
      case 'elite': return 'Elite+';
      case 'creator': return 'Creator Only';
      default: return level;
    }
  };

  if (loading) {
    return (
      <div className={styles.loading}>
        <div>Loading avatar management...</div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <Tabs defaultValue="avatars" className={styles.tabs}>
        <TabsList className={styles.tabsList}>
          <TabsTrigger value="avatars">Avatar Gallery</TabsTrigger>
          <TabsTrigger value="categories">Categories</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>

        <TabsContent value="avatars" className={styles.tabContent}>
          <div className={styles.header}>
            <div className={styles.headerContent}>
              <div className={styles.headerText}>
                <h1>Avatar Management</h1>
                <p>Manage avatar templates and categories</p>
              </div>
              
              <div className={styles.headerActions}>
                <AdminBulkAvatarUpload
                  categories={categories}
                  onUploadComplete={loadData}
                />
                
                <Dialog open={showCreateModal} onOpenChange={(open) => {
                  setShowCreateModal(open);
                  if (!open) {
                    resetForm();
                  }
                }}>
                  <DialogTrigger asChild>
                    <Button className={styles.createButton}>
                      <Plus size={16} />
                      Create Avatar
                    </Button>
                  </DialogTrigger>
                  <DialogContent className={styles.modal}>
                    <DialogHeader>
                      <DialogTitle>
                        {editingAvatar ? 'Edit Avatar' : 'Create New Avatar'}
                      </DialogTitle>
                    </DialogHeader>
                    
                    <form onSubmit={handleSubmit} className={styles.form}>
                      <div className={styles.formGrid}>
                        <div className={styles.leftColumn}>
                          <div className={styles.uploadArea}>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleFileSelect}
                              className={styles.fileInput}
                              id="avatar-upload"
                            />
                            <label htmlFor="avatar-upload" className={styles.uploadLabel}>
                              {imagePreview ? (
                                <img 
                                  src={imagePreview} 
                                  alt="Preview" 
                                  className={styles.preview}
                                />
                              ) : (
                                <div className={styles.uploadPlaceholder}>
                                  <User size={32} />
                                  <span>Click to upload avatar image</span>
                                  <span>500×500px recommended</span>
                                </div>
                              )}
                            </label>
                          </div>
                        </div>
                        
                        <div className={styles.rightColumn}>
                          <div className={styles.inputGroup}>
                            <label>Name*</label>
                            <Input
                              value={formData.name}
                              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                              placeholder="Enter avatar name"
                              required
                            />
                          </div>

                          <div className={styles.inputGroup}>
                            <label>Description</label>
                            <Textarea
                              value={formData.description}
                              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                              placeholder="Enter avatar description"
                              rows={3}
                            />
                          </div>

                          <div className={styles.inputGroup}>
                            <label>Category*</label>
                            <Select
                              value={formData.category}
                              onValueChange={(value) => setFormData(prev => ({ ...prev, category: value }))}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Select category" />
                              </SelectTrigger>
                              <SelectContent>
                                {categories.map((category) => (
                                  <SelectItem key={category.id} value={category.name}>
                                    {category.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>

                          <div className={styles.inputGroup}>
                            <label>Rarity</label>
                            <Select
                              value={formData.rarity}
                              onValueChange={(value: any) => setFormData(prev => ({ ...prev, rarity: value }))}
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="common">Common</SelectItem>
                                <SelectItem value="rare">Rare</SelectItem>
                                <SelectItem value="epic">Epic</SelectItem>
                                <SelectItem value="legendary">Legendary</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          <div className={styles.inputGroup}>
                            <label>Access Level</label>
                            <Select
                              value={formData.access_level}
                              onValueChange={(value: any) => setFormData(prev => ({ ...prev, access_level: value }))}
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="all">All Users</SelectItem>
                                <SelectItem value="pro">Pro+ Users</SelectItem>
                                <SelectItem value="elite">Elite+ Users</SelectItem>
                                <SelectItem value="creator">Creator Only</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          <div className={styles.inputGroup}>
                            <label>Tags</label>
                            <Input
                              value={formData.tags}
                              onChange={(e) => setFormData(prev => ({ ...prev, tags: e.target.value }))}
                              placeholder="Comma-separated tags"
                            />
                          </div>

                          <div className={styles.priceGroup}>
                            <div className={styles.inputGroup}>
                              <label>Price (Coins)</label>
                              <Input
                                type="number"
                                min="0"
                                value={formData.price_coins}
                                onChange={(e) => setFormData(prev => ({ ...prev, price_coins: parseInt(e.target.value) || 0 }))}
                              />
                            </div>

                            <div className={styles.inputGroup}>
                              <label>Price (Rubies)</label>
                              <Input
                                type="number"
                                min="0"
                                value={formData.price_rubies}
                                onChange={(e) => setFormData(prev => ({ ...prev, price_rubies: parseInt(e.target.value) || 0 }))}
                              />
                            </div>
                          </div>

                          <div className={styles.toggleGroup}>
                            <div className={styles.toggleItem}>
                              <label>Premium</label>
                              <Switch
                                checked={formData.is_premium}
                                onCheckedChange={(checked) => setFormData(prev => ({ ...prev, is_premium: checked }))}
                              />
                            </div>

                            <div className={styles.toggleItem}>
                              <label>Featured</label>
                              <Switch
                                checked={formData.is_featured}
                                onCheckedChange={(checked) => setFormData(prev => ({ ...prev, is_featured: checked }))}
                              />
                            </div>

                            <div className={styles.toggleItem}>
                              <label>Active</label>
                              <Switch
                                checked={formData.is_active}
                                onCheckedChange={(checked) => setFormData(prev => ({ ...prev, is_active: checked }))}
                              />
                            </div>
                          </div>

                          <div className={styles.formActions}>
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => setShowCreateModal(false)}
                            >
                              Cancel
                            </Button>
                            <Button type="submit" disabled={isUploading}>
                              {isUploading ? 'Saving...' : (editingAvatar ? 'Update Avatar' : 'Create Avatar')}
                            </Button>
                          </div>
                        </div>
                      </div>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>
            </div>

            <div className={styles.filters}>
              <div className={styles.searchBar}>
                <Search size={16} />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search avatars..."
                  className={styles.searchInput}
                />
              </div>

              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className={styles.categoryFilter}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories.map((category) => (
                    <SelectItem key={category.id} value={category.name}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className={styles.avatarGrid}>
              {filteredAvatars.map((avatar) => (
                <div key={avatar.id} className={styles.avatarCard}>
                  <div className={styles.avatarPreview}>
                    <img 
                      src={avatar.image_url} 
                      alt={avatar.name}
                      className={styles.avatarImage}
                    />
                    
                    <div className={styles.avatarOverlay}>
                      <div className={styles.avatarActions}>
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => handleEdit(avatar)}
                        >
                          <Edit size={14} />
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => handleDuplicate(avatar)}
                        >
                          <Copy size={14} />
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => handleDelete(avatar)}
                        >
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    </div>

                    <div className={styles.avatarBadges}>
                      {avatar.is_featured && (
                        <Badge className={styles.featuredBadge}>
                          <Star size={12} />
                          Featured
                        </Badge>
                      )}
                      {avatar.is_premium && (
                        <Badge className={styles.premiumBadge}>
                          <Crown size={12} />
                          Premium
                        </Badge>
                      )}
                      <Badge 
                        className={styles.rarityBadge}
                        style={{ backgroundColor: getRarityColor(avatar.rarity) }}
                      >
                        {avatar.rarity.charAt(0).toUpperCase() + avatar.rarity.slice(1)}
                      </Badge>
                      {((avatar as any).access_level && (avatar as any).access_level !== 'all') && (
                        <Badge className={getAccessLevelColor((avatar as any).access_level)}>
                          {getAccessLevelLabel((avatar as any).access_level)}
                        </Badge>
                      )}
                    </div>
                  </div>

                  <div className={styles.avatarInfo}>
                    <div className={styles.avatarHeader}>
                      <h3 className={styles.avatarName}>{avatar.name}</h3>
                      <div className={styles.avatarToggle}>
                        <Switch
                          checked={avatar.is_active}
                          onCheckedChange={() => toggleActive(avatar)}
                        />
                      </div>
                    </div>
                    
                    <p className={styles.avatarDescription}>{avatar.description}</p>
                    
                    <div className={styles.avatarStats}>
                      <div className={styles.stat}>
                        <span className={styles.statLabel}>Downloads</span>
                        <span className={styles.statValue}>{avatar.download_count || 0}</span>
                      </div>
                      <div className={styles.stat}>
                        <span className={styles.statLabel}>Purchases</span>
                        <span className={styles.statValue}>{avatar.purchase_count || 0}</span>
                      </div>
                    </div>

                    <div className={styles.avatarPrice}>
                      {avatar.price_coins > 0 && (
                        <span className={styles.coinPrice}>{avatar.price_coins} coins</span>
                      )}
                      {avatar.price_rubies > 0 && (
                        <span className={styles.rubyPrice}>{avatar.price_rubies} rubies</span>
                      )}
                      {avatar.price_coins === 0 && avatar.price_rubies === 0 && (
                        <span className={styles.freePrice}>Free</span>
                      )}
                    </div>

                    <div className={styles.avatarActions}>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => toggleFeatured(avatar)}
                        className={avatar.is_featured ? styles.featuredButton : ''}
                      >
                        <Star size={12} />
                        {avatar.is_featured ? 'Unfeature' : 'Feature'}
                      </Button>
                    </div>
                  </div>
                </div>
              ))}

              {filteredAvatars.length === 0 && (
                <div className={styles.emptyState}>
                  <User size={32} />
                  <h3>No avatars found</h3>
                  <p>Create your first avatar or adjust your filters</p>
                </div>
              )}
            </div>
          </div>
        </TabsContent>

        {/* Categories Tab Content */}
        <TabsContent value="categories" className={styles.tabContent}>
          <div className={styles.categoriesContainer}>
            <div className={styles.categoriesHeader}>
              <h2>Avatar Categories</h2>
              <p>Manage avatar categories and organization</p>
            </div>

            <div className={styles.categoriesGrid}>
              <div className={styles.categoryForm}>
                <h3>Create New Category</h3>
                
                <div className={styles.inputGroup}>
                  <label>Category Name</label>
                  <Input
                    value={newCategory.name}
                    onChange={(e) => setNewCategory(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="e.g. Fantasy, Sci-Fi, Animals"
                  />
                </div>
                <div className={styles.inputGroup}>
                  <label>Description</label>
                  <Textarea
                    value={newCategory.description}
                    onChange={(e) => setNewCategory(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Category description"
                    rows={3}
                  />
                </div>
                <div className={styles.inputGroup}>
                  <label>Icon (optional)</label>
                  <Input
                    value={newCategory.icon}
                    onChange={(e) => setNewCategory(prev => ({ ...prev, icon: e.target.value }))}
                    placeholder="e.g. Crown, User, Star"
                  />
                </div>
                <div className={styles.toggleGroup}>
                  <div className={styles.toggleItem}>
                    <label>Sort Order</label>
                    <Input
                      type="number"
                      value={newCategory.sort_order}
                      onChange={(e) => setNewCategory(prev => ({ ...prev, sort_order: parseInt(e.target.value) || 0 }))}
                      placeholder="0"
                    />
                  </div>
                  <div className={styles.toggleItem}>
                    <label>Active</label>
                    <Switch
                      checked={newCategory.is_active}
                      onCheckedChange={(checked) => setNewCategory(prev => ({ ...prev, is_active: checked }))}
                    />
                  </div>
                </div>
                <div className={styles.formActions}>
                  <Button
                    onClick={async () => {
                      if (!newCategory.name.trim()) {
                        toast.error('Please enter a category name');
                        return;
                      }
                      try {
                        setIsCreatingCategory(true);
                        await AdminAvatarService.createAvatarCategory(newCategory);
                        toast.success('Category created');
                        setNewCategory({ name: '', description: '', icon: '', sort_order: 0, is_active: true });
                        const updated = await AdminAvatarService.getAvatarCategories();
                        setCategories(updated);
                      } catch (err) {
                        console.error('Create category error:', err);
                        toast.error('Failed to create category');
                      } finally {
                        setIsCreatingCategory(false);
                      }
                    }}
                    disabled={isCreatingCategory}
                  >
                    {isCreatingCategory ? 'Creating...' : 'Create Category'}
                  </Button>
                </div>
              </div>

              <div className={styles.categoriesList}>
                <h3>Existing Categories</h3>
                {categories.length > 0 ? (
                  <div className={styles.categoryGrid}>
                    {categories.map((category) => (
                      <div key={category.id} className={styles.categoryCard}>
                        <div className={styles.categoryInfo}>
                          <h4>{category.name}</h4>
                          <p>{category.description}</p>
                          <div className={styles.categoryMeta}>
                            <span>Order: {category.sort_order}</span>
                            <Badge variant={category.is_active ? 'default' : 'secondary'}>
                              {category.is_active ? 'Active' : 'Inactive'}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className={styles.emptyState}>
                    <Filter size={32} />
                    <h3>No categories yet</h3>
                    <p>Create your first category using the form</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </TabsContent>

        {/* Analytics Tab */}
        <TabsContent value="analytics" className={styles.tabContent}>
          {analytics && (
            <div className={styles.analyticsContainer}>
              <div className={styles.statsGrid}>
                <div className={styles.statCard}>
                  <h3>Total Avatars</h3>
                  <p className={styles.statValue}>{analytics.totalAvatars}</p>
                </div>
                <div className={styles.statCard}>
                  <h3>Total Downloads</h3>
                  <p className={styles.statValue}>{analytics.totalDownloads}</p>
                </div>
                <div className={styles.statCard}>
                  <h3>Total Purchases</h3>
                  <p className={styles.statValue}>{analytics.totalPurchases}</p>
                </div>
                <div className={styles.statCard}>
                  <h3>Total Revenue</h3>
                  <p className={styles.statValue}>{analytics.totalRevenue} coins</p>
                </div>
              </div>

              <div className={styles.topAvatars}>
                <h3>Top Performing Avatars</h3>
                <div className={styles.avatarList}>
                  {analytics.avatars?.slice(0, 10).map((avatar: any) => (
                    <div key={avatar.id} className={styles.avatarListItem}>
                      <span className={styles.avatarListName}>{avatar.name}</span>
                      <div className={styles.avatarListStats}>
                        <span>{avatar.download_count} downloads</span>
                        <span>{avatar.purchase_count} purchases</span>
                        <span>{avatar.purchase_count * avatar.price_coins} coins</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AdminAvatarManagement;