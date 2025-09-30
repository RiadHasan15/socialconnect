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
  const [newCategory, setNewCategory] = useState<{ name: string; description: string; icon: string; sort_order: number; is_active: boolean }>({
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
    rarity: 'common',
    price_coins: 0,
    price_rubies: 0,
    access_level: 'all',
    tags: '',
    is_featured: false,
    is_premium: false,
    is_active: true
  });

  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        loadAvatars(),
        loadCategories(),
        loadAnalytics()
      ]);
    } catch (error) {
      console.error('Failed to load data:', error);
      toast.error('Failed to load avatar data');
    } finally {
      setLoading(false);
    }
  };

  const loadAvatars = async () => {
    try {
      const data = await AdminAvatarService.getAvatars();
      setAvatars(data);
    } catch (error) {
      console.error('Failed to load avatars:', error);
    }
  };

  const loadCategories = async () => {
    try {
      const data = await AdminAvatarService.getCategories();
      setCategories(data);
    } catch (error) {
      console.error('Failed to load categories:', error);
    }
  };

  const loadAnalytics = async () => {
    try {
      const data = await AdminAvatarService.getAnalytics();
      setAnalytics(data);
    } catch (error) {
      console.error('Failed to load analytics:', error);
    }
  };

  const filteredAvatars = avatars.filter(avatar => {
    const matchesSearch = avatar.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         avatar.description?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || avatar.category === selectedCategory;
    return matchesSearch && matchesCategory;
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
      toast.error('Please select an image');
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
      let imageUrl = editingAvatar?.image_url || '';
      
      // Upload new image if provided
      if (uploadedFile) {
        imageUrl = await AdminAvatarService.uploadAvatarImage(uploadedFile);
      }

      const avatarData = {
        ...formData,
        rarity: formData.rarity as 'common' | 'rare' | 'epic' | 'legendary',
        image_url: imageUrl,
        thumbnail_url: imageUrl // For now, use same image as thumbnail
      };

      if (editingAvatar) {
        await AdminAvatarService.updateAvatar(editingAvatar.id, avatarData);
        toast.success('Avatar updated successfully');
      } else {
        await AdminAvatarService.createAvatar(avatarData);
        toast.success('Avatar created successfully');
      }

      // Reset form and reload data
      setShowCreateModal(false);
      setEditingAvatar(null);
      resetForm();
      await loadData();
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
      rarity: 'common',
      price_coins: 0,
      price_rubies: 0,
      access_level: 'all',
      tags: '',
      is_featured: false,
      is_premium: false,
      is_active: true
    });
    setUploadedFile(null);
    setImagePreview('');
  };

  const handleEdit = (avatar: AvatarTemplate) => {
    setEditingAvatar(avatar);
    setFormData({
      name: avatar.name,
      description: avatar.description || '',
      category: avatar.category,
      rarity: avatar.rarity,
      price_coins: avatar.price_coins,
      price_rubies: avatar.price_rubies,
      access_level: (avatar as any).access_level || 'all',
      tags: (avatar as any).tags || '',
      is_featured: avatar.is_featured,
      is_premium: avatar.is_premium,
      is_active: avatar.is_active
    });
    setImagePreview(avatar.image_url);
    setShowCreateModal(true);
  };

  const handleDelete = async (avatar: AvatarTemplate) => {
    if (!confirm('Are you sure you want to delete this avatar?')) {
      return;
    }

    try {
      await AdminAvatarService.deleteAvatar(avatar.id);
      toast.success('Avatar deleted successfully');
      await loadData();
    } catch (error) {
      console.error('Error deleting avatar:', error);
      toast.error('Failed to delete avatar');
    }
  };

  const handleDuplicate = async (avatar: AvatarTemplate) => {
    try {
      const duplicateData = {
        ...avatar,
        name: `${avatar.name} (Copy)`,
        id: undefined // Remove ID so it creates a new one
      };
      await AdminAvatarService.createAvatar(duplicateData);
      toast.success('Avatar duplicated successfully');
      await loadData();
    } catch (error) {
      console.error('Error duplicating avatar:', error);
      toast.error('Failed to duplicate avatar');
    }
  };

  const toggleActive = async (avatar: AvatarTemplate) => {
    try {
      await AdminAvatarService.updateAvatar(avatar.id, { 
        is_active: !avatar.is_active 
      });
      toast.success(`Avatar ${!avatar.is_active ? 'activated' : 'deactivated'}`);
      await loadData();
    } catch (error) {
      console.error('Error updating avatar:', error);
      toast.error('Failed to update avatar');
    }
  };

  const handleFeature = async (avatar: AvatarTemplate) => {
    try {
      await AdminAvatarService.updateAvatar(avatar.id, { 
        is_featured: !avatar.is_featured 
      });
      toast.success(`Avatar ${!avatar.is_featured ? 'featured' : 'unfeatured'}`);
      await loadData();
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
        <TabsList>
          <TabsTrigger value="avatars">
            <User size={16} />
            Avatars
          </TabsTrigger>
          <TabsTrigger value="categories">
            <Filter size={16} />
            Categories
          </TabsTrigger>
          <TabsTrigger value="analytics">
            <BarChart3 size={16} />
            Analytics
          </TabsTrigger>
        </TabsList>

        <TabsContent value="avatars" className={styles.tabContent}>
          <div className={styles.header}>
            <div className={styles.headerContent}>
              <h2 className={styles.title}>Avatar Management</h2>
              <p className={styles.subtitle}>Manage avatar templates and categories</p>
              
              <div className={styles.headerActions}>
                <AdminBulkAvatarUpload
                  categories={categories}
                  onUploadComplete={loadData}
                />
              </div>
            </div>
            
            <Dialog open={showCreateModal} onOpenChange={(open) => {
              setShowCreateModal(open);
              if (!open) {
                setEditingAvatar(null);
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

                      <div className={styles.toggleGroup}>
                        <div className={styles.toggleItem}>
                          <label>Free Avatar</label>
                          <Switch
                            checked={formData.price_coins === 0 && formData.price_rubies === 0}
                            onCheckedChange={(checked) => setFormData(prev => ({ 
                              ...prev, 
                              price_coins: checked ? 0 : prev.price_coins,
                              price_rubies: checked ? 0 : prev.price_rubies
                            }))}
                          />
                        </div>

                        {(formData.price_coins > 0 || formData.price_rubies > 0) && (
                          <>
                            <div className={styles.inputGroup}>
                              <label>Price (Coins)</label>
                              <Input
                                type="number"
                                min="0"
                                value={formData.price_coins}
                                onChange={(e) => setFormData(prev => ({ 
                                  ...prev, 
                                  price_coins: parseInt(e.target.value) || 0 
                                }))}
                                placeholder="Enter price in coins"
                              />
                            </div>
                            <div className={styles.inputGroup}>
                              <label>Price (Rubies)</label>
                              <Input
                                type="number"
                                min="0"
                                value={formData.price_rubies}
                                onChange={(e) => setFormData(prev => ({ 
                                  ...prev, 
                                  price_rubies: parseInt(e.target.value) || 0 
                                }))}
                                placeholder="Enter price in rubies"
                              />
                            </div>
                          </>
                        )}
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
                          </SelectContent>
                        </Select>
                      </div>

                      <div className={styles.toggleGroup}>
                        <div className={styles.toggleItem}>
                          <label>Featured Avatar</label>
                          <Switch
                            checked={formData.is_featured}
                            onCheckedChange={(checked) => setFormData(prev => ({ 
                              ...prev, 
                              is_featured: checked 
                            }))}
                          />
                        </div>

                        <div className={styles.toggleItem}>
                          <label>Premium Avatar</label>
                          <Switch
                            checked={formData.is_premium}
                            onCheckedChange={(checked) => setFormData(prev => ({ 
                              ...prev, 
                              is_premium: checked 
                            }))}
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
                      variant={avatar.is_featured ? "primary" : "outline"}
                      onClick={() => handleFeature(avatar)}
                    >
                      <Star size={14} />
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
        </TabsContent>

        <TabsContent value="categories" className={styles.tabContent}>
          <div className={styles.categoriesContainer}>
            <div className={styles.categoriesHeader}>
              <h2>Avatar Categories</h2>
              <p>Manage avatar categories and organization</p>
            </div>
            
            <div className={styles.categoriesList}>
              {categories.map((category) => (
                <div key={category.id} className={styles.categoryCard}>
                  <div className={styles.categoryInfo}>
                    <h3>{category.name}</h3>
                    <p>{category.description}</p>
                  </div>
                  <div className={styles.categoryActions}>
                    <Button size="sm" variant="outline">
                      <Edit size={14} />
                    </Button>
                    <Button size="sm" variant="outline">
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="analytics" className={styles.tabContent}>
          {analytics && (
            <div className={styles.analyticsContainer}>
              <h2>Avatar Analytics</h2>
              <div className={styles.analyticsGrid}>
                <div className={styles.analyticsCard}>
                  <h3>Total Avatars</h3>
                  <p className={styles.analyticsValue}>{analytics.total_avatars || 0}</p>
                </div>
                <div className={styles.analyticsCard}>
                  <h3>Total Downloads</h3>
                  <p className={styles.analyticsValue}>{analytics.total_downloads || 0}</p>
                </div>
                <div className={styles.analyticsCard}>
                  <h3>Total Purchases</h3>
                  <p className={styles.analyticsValue}>{analytics.total_purchases || 0}</p>
                </div>
                <div className={styles.analyticsCard}>
                  <h3>Revenue</h3>
                  <p className={styles.analyticsValue}>{analytics.total_revenue || 0} coins</p>
                </div>
              </div>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};