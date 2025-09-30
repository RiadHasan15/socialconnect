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
import { AdminBannerService, BannerTemplate, BannerCategory } from '../helpers/adminBannerService';
import { AdminBulkBannerUpload } from './AdminBulkBannerUpload';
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
  Users
} from 'lucide-react';
import { toast } from 'sonner';
import styles from './AdminBannerManagement.module.css';

interface AdminBannerManagementProps {}

export const AdminBannerManagement: React.FC<AdminBannerManagementProps> = () => {
  const [banners, setBanners] = useState<BannerTemplate[]>([]);
  const [categories, setCategories] = useState<BannerCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingBanner, setEditingBanner] = useState<BannerTemplate | null>(null);
  const [analytics, setAnalytics] = useState<any>(null);
  const [newCategory, setNewCategory] = useState<{ name: string; description: string; icon: string; sort_order: number; is_active: boolean }>({
    name: '',
    description: '',
    icon: '',
    sort_order: 0,
    is_active: true
  });
  const [isCreatingCategory, setIsCreatingCategory] = useState(false);

  // Form state for banner creation/editing
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: '',
    is_free: true,
    price_coins: 0,
    access_level: 'all' as 'all' | 'pro' | 'elite' | 'creator',
    is_featured: false,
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
      const [bannersData, categoriesData, analyticsData] = await Promise.all([
        AdminBannerService.getAllBannerTemplates(true),
        AdminBannerService.getBannerCategories(),
        AdminBannerService.getBannerAnalytics()
      ]);
      
      setBanners(bannersData);
      setCategories(categoriesData);
      setAnalytics(analyticsData);
    } catch (error) {
      console.error('Error loading banner data:', error);
      toast.error('Failed to load banner data');
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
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
    
    if (!uploadedFile && !editingBanner) {
      toast.error('Please select an image');
      return;
    }

    if (!formData.name.trim()) {
      toast.error('Please enter a banner name');
      return;
    }

    if (!formData.category) {
      toast.error('Please select a category');
      return;
    }

    setIsUploading(true);

    try {
      let imageUrl = editingBanner?.image_url || '';
      
      // Upload new image if provided
      if (uploadedFile) {
        imageUrl = await AdminBannerService.uploadBannerImage(uploadedFile);
      }

      const bannerData = {
        ...formData,
        image_url: imageUrl,
        thumbnail_url: imageUrl // For now, use same image as thumbnail
      };

      if (editingBanner) {
        // Update existing banner
        await AdminBannerService.updateBannerTemplate(editingBanner.id, bannerData);
        toast.success('Banner updated successfully');
      } else {
        // Create new banner
        await AdminBannerService.createBannerTemplate(bannerData);
        toast.success('Banner created successfully');
      }

      // Reset form and reload data
      resetForm();
      loadData();
      setShowCreateModal(false);
      setEditingBanner(null);
    } catch (error) {
      console.error('Error saving banner:', error);
      toast.error('Failed to save banner');
    } finally {
      setIsUploading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      category: '',
      is_free: true,
      price_coins: 0,
      access_level: 'all',
      is_featured: false,
      is_active: true
    });
    setUploadedFile(null);
    setImagePreview('');
  };

  const handleEdit = (banner: BannerTemplate) => {
    setEditingBanner(banner);
    setFormData({
      name: banner.name,
      description: banner.description || '',
      category: banner.category,
      is_free: banner.is_free,
      price_coins: banner.price_coins,
      access_level: banner.access_level,
      is_featured: banner.is_featured,
      is_active: banner.is_active
    });
    setImagePreview(banner.image_url);
    setShowCreateModal(true);
  };

  const handleDelete = async (banner: BannerTemplate) => {
    if (!confirm(`Are you sure you want to delete "${banner.name}"?`)) {
      return;
    }

    try {
      await AdminBannerService.deleteBannerTemplate(banner.id);
      toast.success('Banner deleted successfully');
      loadData();
    } catch (error) {
      console.error('Error deleting banner:', error);
      toast.error('Failed to delete banner');
    }
  };

  const handleDuplicate = async (banner: BannerTemplate) => {
    try {
      await AdminBannerService.duplicateBannerTemplate(banner.id, `${banner.name} (Copy)`);
      toast.success('Banner duplicated successfully');
      loadData();
    } catch (error) {
      console.error('Error duplicating banner:', error);
      toast.error('Failed to duplicate banner');
    }
  };

  const toggleFeatured = async (banner: BannerTemplate) => {
    try {
      await AdminBannerService.updateBannerTemplate(banner.id, {
        is_featured: !banner.is_featured
      });
      toast.success(`Banner ${!banner.is_featured ? 'featured' : 'unfeatured'}`);
      loadData();
    } catch (error) {
      console.error('Error updating banner:', error);
      toast.error('Failed to update banner');
    }
  };

  const toggleActive = async (banner: BannerTemplate) => {
    try {
      await AdminBannerService.updateBannerTemplate(banner.id, {
        is_active: !banner.is_active
      });
      toast.success(`Banner ${!banner.is_active ? 'activated' : 'deactivated'}`);
      loadData();
    } catch (error) {
      console.error('Error updating banner:', error);
      toast.error('Failed to update banner');
    }
  };

  // Filter banners based on category and search
  const filteredBanners = banners.filter(banner => {
    const matchesCategory = selectedCategory === 'all' || banner.category === selectedCategory;
    const matchesSearch = banner.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         banner.description?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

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
    return <div className={styles.loading}>Loading banner management...</div>;
  }

  return (
    <div className={styles.container}>
      <Tabs defaultValue="banners" className={styles.tabs}>
        <TabsList>
          <TabsTrigger value="banners">
            <Image size={16} />
            Banners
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

        <TabsContent value="banners" className={styles.tabContent}>
          <div className={styles.header}>
            <div className={styles.headerContent}>
              <h2 className={styles.title}>Banner Management</h2>
              <p className={styles.subtitle}>Manage banner templates, pricing, and access levels</p>
              
              <div className={styles.headerActions}>
                <AdminBulkBannerUpload
                  categories={categories}
                  onUploadComplete={loadData}
                />
              </div>
            </div>
            
            <Dialog open={showCreateModal} onOpenChange={(open) => {
              setShowCreateModal(open);
              if (!open) {
                setEditingBanner(null);
                resetForm();
              }
            }}>
              <DialogTrigger asChild>
                <Button className={styles.createButton}>
                  <Plus size={16} />
                  Create Banner
                </Button>
              </DialogTrigger>
              <DialogContent className={styles.modal}>
                <DialogHeader>
                  <DialogTitle>
                    {editingBanner ? 'Edit Banner' : 'Create New Banner'}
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
                          id="banner-upload"
                        />
                        <label htmlFor="banner-upload" className={styles.uploadLabel}>
                          {imagePreview ? (
                            <img 
                              src={imagePreview} 
                              alt="Preview" 
                              className={styles.preview}
                            />
                          ) : (
                            <div className={styles.uploadPlaceholder}>
                              <Upload size={32} />
                              <span>Click to upload banner image</span>
                              <span>1200×300px recommended</span>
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
                          placeholder="Enter banner name"
                          required
                        />
                      </div>

                      <div className={styles.inputGroup}>
                        <label>Description</label>
                        <Textarea
                          value={formData.description}
                          onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                          placeholder="Enter banner description"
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
                          <label>Free Banner</label>
                          <Switch
                            checked={formData.is_free}
                            onCheckedChange={(checked) => setFormData(prev => ({ 
                              ...prev, 
                              is_free: checked,
                              price_coins: checked ? 0 : prev.price_coins
                            }))}
                          />
                        </div>

                        {!formData.is_free && (
                          <div className={styles.inputGroup}>
                            <label>Price (Coins)</label>
                            <Input
                              type="number"
                              min="1"
                              value={formData.price_coins}
                              onChange={(e) => setFormData(prev => ({ 
                                ...prev, 
                                price_coins: parseInt(e.target.value) || 0 
                              }))}
                              placeholder="Enter price in coins"
                            />
                          </div>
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
                            <SelectItem value="creator">Creator Only</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className={styles.toggleGroup}>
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
                      {isUploading ? 'Saving...' : editingBanner ? 'Update Banner' : 'Create Banner'}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <div className={styles.filters}>
            <div className={styles.searchFilter}>
              <Search size={16} className={styles.searchIcon} />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search banners..."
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

          <div className={styles.bannerGrid}>
            {filteredBanners.map((banner) => (
              <div key={banner.id} className={styles.bannerCard}>
                <div className={styles.bannerPreview}>
                  <img 
                    src={banner.image_url} 
                    alt={banner.name}
                    className={styles.bannerImage}
                  />
                  
                  <div className={styles.bannerOverlay}>
                    <div className={styles.bannerActions}>
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => handleEdit(banner)}
                      >
                        <Edit size={14} />
                      </Button>
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => handleDuplicate(banner)}
                      >
                        <Copy size={14} />
                      </Button>
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => handleDelete(banner)}
                      >
                        <Trash2 size={14} />
                      </Button>
                    </div>
                  </div>

                  <div className={styles.bannerBadges}>
                    {banner.is_featured && (
                      <Badge className={styles.featuredBadge}>
                        <Star size={12} />
                        Featured
                      </Badge>
                    )}
                    {!banner.is_active && (
                      <Badge variant="secondary">Inactive</Badge>
                    )}
                  </div>
                </div>

                <div className={styles.bannerInfo}>
                  <h3 className={styles.bannerName}>{banner.name}</h3>
                  <p className={styles.bannerDescription}>{banner.description}</p>
                  
                  <div className={styles.bannerMeta}>
                    <Badge variant="outline" className={styles.categoryBadge}>
                      {banner.category}
                    </Badge>
                    <Badge className={getAccessLevelColor(banner.access_level)}>
                      {getAccessLevelLabel(banner.access_level)}
                    </Badge>
                  </div>

                  <div className={styles.bannerStats}>
                    <div className={styles.stat}>
                      <Download size={14} />
                      <span>{banner.download_count}</span>
                    </div>
                    <div className={styles.stat}>
                      <ShoppingCart size={14} />
                      <span>{banner.purchase_count}</span>
                    </div>
                    <div className={styles.stat}>
                      <span className={styles.price}>
                        {banner.is_free ? 'Free' : `${banner.price_coins} coins`}
                      </span>
                    </div>
                  </div>

                  <div className={styles.bannerControls}>
                    <Button 
                      size="sm" 
                      variant={banner.is_featured ? "primary" : "outline"}
                      onClick={() => toggleFeatured(banner)}
                    >
                      <Star size={14} />
                      {banner.is_featured ? 'Unfeature' : 'Feature'}
                    </Button>
                    <Button 
                      size="sm" 
                      variant={banner.is_active ? "outline" : "primary"}
                      onClick={() => toggleActive(banner)}
                    >
                      {banner.is_active ? 'Deactivate' : 'Activate'}
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {filteredBanners.length === 0 && (
            <div className={styles.emptyState}>
              <Image size={48} />
              <h3>No banners found</h3>
              <p>Create your first banner template to get started</p>
            </div>
          )}
        </TabsContent>

        <TabsContent value="categories" className={styles.tabContent}>
          <div className={styles.header}>
            <div className={styles.headerContent}>
              <h2 className={styles.title}>Banner Categories</h2>
              <p className={styles.subtitle}>Create and manage categories shown in the Shop → Assets filters</p>
            </div>
          </div>

          <div className={styles.categoriesGrid}>
            <div className={styles.categoryFormCard}>
              <h3 className={styles.sectionTitle}>Create Category</h3>
              <div className={styles.inputGroup}>
                <label>Name*</label>
                <Input
                  value={newCategory.name}
                  onChange={(e) => setNewCategory(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g. Gradient"
                />
              </div>
              <div className={styles.inputGroup}>
                <label>Description</label>
                <Textarea
                  value={newCategory.description}
                  onChange={(e) => setNewCategory(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Describe this category"
                  rows={2}
                />
              </div>
              <div className={styles.inputGroup}>
                <label>Icon (optional)</label>
                <Input
                  value={newCategory.icon}
                  onChange={(e) => setNewCategory(prev => ({ ...prev, icon: e.target.value }))}
                  placeholder="e.g. Crown, Palette"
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
                      await AdminBannerService.createBannerCategory(newCategory);
                      toast.success('Category created');
                      setNewCategory({ name: '', description: '', icon: '', sort_order: 0, is_active: true });
                      const updated = await AdminBannerService.getBannerCategories();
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

            <div className={styles.categoryListCard}>
              <h3 className={styles.sectionTitle}>Existing Categories</h3>
              <div className={styles.categoryList}>
                {categories.map((cat) => (
                  <div key={cat.id} className={styles.categoryItem}>
                    <div className={styles.categoryMain}>
                      <span className={styles.categoryName}>{cat.name}</span>
                      <span className={styles.categoryMeta}>Sort: {cat.sort_order} • {cat.is_active ? 'Active' : 'Inactive'}</span>
                    </div>
                    <Badge variant="outline">{cat.icon || '—'}</Badge>
                  </div>
                ))}
                {categories.length === 0 && (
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

        <TabsContent value="analytics" className={styles.tabContent}>
          {analytics && (
            <div className={styles.analyticsContainer}>
              <div className={styles.statsGrid}>
                <div className={styles.statCard}>
                  <h3>Total Banners</h3>
                  <p className={styles.statValue}>{analytics.totalBanners}</p>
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

              <div className={styles.topBanners}>
                <h3>Top Performing Banners</h3>
                <div className={styles.bannerList}>
                  {analytics.banners.slice(0, 10).map((banner: any) => (
                    <div key={banner.id} className={styles.bannerListItem}>
                      <span className={styles.bannerListName}>{banner.name}</span>
                      <div className={styles.bannerListStats}>
                        <span>{banner.download_count} downloads</span>
                        <span>{banner.purchase_count} purchases</span>
                        <span>{banner.purchase_count * banner.price_coins} coins</span>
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

export default AdminBannerManagement;
