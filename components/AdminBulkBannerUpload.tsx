"use client";

import React, { useState, useCallback } from 'react';
import { Button } from './Button';
import { Input } from './Input';
import { Textarea } from './Textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './Select';
import { Switch } from './Switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './Dialog';
import { Progress } from './Progress';
import { AdminBannerService, BannerCategory } from '../helpers/adminBannerService';
import { 
  Upload, 
  X, 
  Image as ImageIcon, 
  CheckCircle, 
  AlertCircle,
  FileText,
  Loader2,
  Download,
  Plus
} from 'lucide-react';
import { toast } from 'sonner';
import styles from './AdminBulkBannerUpload.module.css';

interface FileUploadStatus {
  file: File;
  preview: string;
  status: 'pending' | 'uploading' | 'success' | 'error';
  error?: string;
  bannerId?: string;
  formData: {
    name: string;
    description: string;
    category: string;
    tags: string;
    price_coins: number;
    price_rubies: number;
    is_premium: boolean;
    is_featured: boolean;
    is_active: boolean;
  };
}

interface AdminBulkBannerUploadProps {
  categories: BannerCategory[];
  onUploadComplete: () => void;
}

export const AdminBulkBannerUpload: React.FC<AdminBulkBannerUploadProps> = ({
  categories,
  onUploadComplete
}) => {
  const [files, setFiles] = useState<FileUploadStatus[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [globalSettings, setGlobalSettings] = useState({
    category: '',
    tags: '',
    price_coins: 0,
    price_rubies: 0,
    is_premium: false,
    is_featured: false,
    is_active: true
  });
  const [applyGlobalSettings, setApplyGlobalSettings] = useState(true);

  const handleFileSelect = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(event.target.files || []);
    
    const validFiles = selectedFiles.filter(file => {
      if (!file.type.startsWith('image/')) {
        toast.error(`${file.name} is not an image file`);
        return false;
      }
      
      if (file.size > 5 * 1024 * 1024) {
        toast.error(`${file.name} is too large (max 5MB)`);
        return false;
      }
      
      return true;
    });

    const newFiles: FileUploadStatus[] = validFiles.map(file => {
      const preview = URL.createObjectURL(file);
      const baseName = file.name.replace(/\.[^/.]+$/, "");
      
      return {
        file,
        preview,
        status: 'pending',
        formData: {
          name: baseName,
          description: '',
          category: globalSettings.category,
          tags: globalSettings.tags,
          price_coins: globalSettings.price_coins,
          price_rubies: globalSettings.price_rubies,
          is_premium: globalSettings.is_premium,
          is_featured: globalSettings.is_featured,
          is_active: globalSettings.is_active
        }
      };
    });

    setFiles(prev => [...prev, ...newFiles]);
  }, [globalSettings]);

  const handleDrop = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    const droppedFiles = Array.from(event.dataTransfer.files);
    
    const fakeEvent = {
      target: {
        files: droppedFiles
      }
    } as unknown as React.ChangeEvent<HTMLInputElement>;
    
    handleFileSelect(fakeEvent);
  }, [handleFileSelect]);

  const handleDragOver = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
  }, []);

  const removeFile = (index: number) => {
    setFiles(prev => {
      const newFiles = [...prev];
      URL.revokeObjectURL(newFiles[index].preview);
      newFiles.splice(index, 1);
      return newFiles;
    });
  };

  const updateFileData = (index: number, field: string, value: any) => {
    setFiles(prev => {
      const newFiles = [...prev];
      newFiles[index] = {
        ...newFiles[index],
        formData: {
          ...newFiles[index].formData,
          [field]: value
        }
      };
      return newFiles;
    });
  };

  const applyGlobalToAll = () => {
    setFiles(prev => prev.map(file => ({
      ...file,
      formData: {
        ...file.formData,
        category: globalSettings.category,
        tags: globalSettings.tags,
        price_coins: globalSettings.price_coins,
        price_rubies: globalSettings.price_rubies,
        is_premium: globalSettings.is_premium,
        is_featured: globalSettings.is_featured,
        is_active: globalSettings.is_active
      }
    })));
    toast.success('Global settings applied to all banners');
  };

  const handleBulkUpload = async () => {
    if (files.length === 0) {
      toast.error('Please select at least one file');
      return;
    }

    // Validate all files have required fields
    const invalidFiles = files.filter(f => 
      !f.formData.name.trim() || 
      !f.formData.category
    );

    if (invalidFiles.length > 0) {
      toast.error('Please fill in name and category for all banners');
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);

    try {
      for (let i = 0; i < files.length; i++) {
        const fileStatus = files[i];
        
        // Update status to uploading
        setFiles(prev => {
          const newFiles = [...prev];
          newFiles[i] = { ...newFiles[i], status: 'uploading' };
          return newFiles;
        });

        try {
          // Upload image
          const imageUrl = await AdminBannerService.uploadBannerImage(fileStatus.file);
          
          // Create banner
          const bannerData = {
            ...fileStatus.formData,
            image_url: imageUrl,
            thumbnail_url: imageUrl
          };

          const result = await AdminBannerService.createBannerTemplate(bannerData);
          
          // Update status to success
          setFiles(prev => {
            const newFiles = [...prev];
            newFiles[i] = { 
              ...newFiles[i], 
              status: 'success',
              bannerId: result.id
            };
            return newFiles;
          });

        } catch (error) {
          console.error(`Error uploading ${fileStatus.file.name}:`, error);
          
          // Update status to error
          setFiles(prev => {
            const newFiles = [...prev];
            newFiles[i] = { 
              ...newFiles[i], 
              status: 'error',
              error: error instanceof Error ? error.message : 'Upload failed'
            };
            return newFiles;
          });
        }

        // Update progress
        setUploadProgress(((i + 1) / files.length) * 100);
      }

      const successCount = files.filter(f => f.status === 'success').length;
      const errorCount = files.filter(f => f.status === 'error').length;

      if (successCount > 0) {
        toast.success(`Successfully uploaded ${successCount} banners`);
      }
      if (errorCount > 0) {
        toast.error(`Failed to upload ${errorCount} banners`);
      }

      onUploadComplete();

    } catch (error) {
      console.error('Bulk upload error:', error);
      toast.error('Failed to upload banners');
    } finally {
      setIsUploading(false);
    }
  };

  const clearCompleted = () => {
    setFiles(prev => prev.filter(f => f.status !== 'success'));
    setUploadProgress(0);
  };

  const clearAll = () => {
    files.forEach(f => URL.revokeObjectURL(f.preview));
    setFiles([]);
    setUploadProgress(0);
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className={styles.triggerButton}>
          <Upload size={16} />
          Bulk Upload Banners
        </Button>
      </DialogTrigger>
      
      <DialogContent className={styles.modal}>
        <DialogHeader>
          <DialogTitle>Bulk Banner Upload</DialogTitle>
        </DialogHeader>

        <div className={styles.content}>
          {/* Global Settings */}
          <div className={styles.globalSettings}>
            <h3>Global Settings</h3>
            <p>Apply these settings to all banners</p>
            
            <div className={styles.settingsGrid}>
              <div className={styles.inputGroup}>
                <label>Default Category</label>
                <Select
                  value={globalSettings.category}
                  onValueChange={(value) => setGlobalSettings(prev => ({ ...prev, category: value }))}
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
                <label>Default Tags</label>
                <Input
                  value={globalSettings.tags}
                  onChange={(e) => setGlobalSettings(prev => ({ ...prev, tags: e.target.value }))}
                  placeholder="Comma-separated tags"
                />
              </div>

              <div className={styles.inputRow}>
                <div className={styles.inputGroup}>
                  <label>Price (Coins)</label>
                  <Input
                    type="number"
                    min="0"
                    value={globalSettings.price_coins}
                    onChange={(e) => setGlobalSettings(prev => ({ ...prev, price_coins: parseInt(e.target.value) || 0 }))}
                  />
                </div>

                <div className={styles.inputGroup}>
                  <label>Price (Rubies)</label>
                  <Input
                    type="number"
                    min="0"
                    value={globalSettings.price_rubies}
                    onChange={(e) => setGlobalSettings(prev => ({ ...prev, price_rubies: parseInt(e.target.value) || 0 }))}
                  />
                </div>
              </div>

              <div className={styles.toggleRow}>
                <div className={styles.toggleGroup}>
                  <label>Premium</label>
                  <Switch
                    checked={globalSettings.is_premium}
                    onCheckedChange={(checked) => setGlobalSettings(prev => ({ ...prev, is_premium: checked }))}
                  />
                </div>

                <div className={styles.toggleGroup}>
                  <label>Featured</label>
                  <Switch
                    checked={globalSettings.is_featured}
                    onCheckedChange={(checked) => setGlobalSettings(prev => ({ ...prev, is_featured: checked }))}
                  />
                </div>

                <div className={styles.toggleGroup}>
                  <label>Active</label>
                  <Switch
                    checked={globalSettings.is_active}
                    onCheckedChange={(checked) => setGlobalSettings(prev => ({ ...prev, is_active: checked }))}
                  />
                </div>
              </div>

              <Button
                onClick={applyGlobalToAll}
                variant="outline"
                disabled={files.length === 0}
                className={styles.applyButton}
              >
                Apply to All Banners
              </Button>
            </div>
          </div>

          {/* File Upload Area */}
          <div
            className={styles.uploadArea}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
          >
            <input
              type="file"
              multiple
              accept="image/*"
              onChange={handleFileSelect}
              className={styles.fileInput}
              id="bulk-banner-upload"
            />
            <label htmlFor="bulk-banner-upload" className={styles.uploadLabel}>
              <Upload size={32} />
              <h3>Drop images here or click to browse</h3>
              <p>Select multiple banner images (max 5MB each)</p>
              <p>Recommended: 1200×300px for banners</p>
            </label>
          </div>

          {/* Progress Bar */}
          {isUploading && (
            <div className={styles.progressSection}>
              <div className={styles.progressHeader}>
                <span>Uploading banners...</span>
                <span>{Math.round(uploadProgress)}%</span>
              </div>
              <Progress value={uploadProgress} className={styles.progressBar} />
            </div>
          )}

          {/* File List */}
          {files.length > 0 && (
            <div className={styles.fileList}>
              <div className={styles.fileListHeader}>
                <h3>Selected Banners ({files.length})</h3>
                <div className={styles.bulkActions}>
                  <Button
                    onClick={clearCompleted}
                    variant="outline"
                    size="sm"
                    disabled={!files.some(f => f.status === 'success')}
                  >
                    Clear Completed
                  </Button>
                  <Button
                    onClick={clearAll}
                    variant="outline"
                    size="sm"
                    disabled={isUploading}
                  >
                    Clear All
                  </Button>
                </div>
              </div>

              <div className={styles.filesGrid}>
                {files.map((fileStatus, index) => (
                  <div key={index} className={`${styles.fileCard} ${styles[fileStatus.status]}`}>
                    <div className={styles.filePreview}>
                      <img src={fileStatus.preview} alt="Preview" />
                      
                      <div className={styles.fileStatus}>
                        {fileStatus.status === 'pending' && <FileText size={16} />}
                        {fileStatus.status === 'uploading' && <Loader2 size={16} className={styles.spinning} />}
                        {fileStatus.status === 'success' && <CheckCircle size={16} />}
                        {fileStatus.status === 'error' && <AlertCircle size={16} />}
                      </div>

                      {!isUploading && fileStatus.status !== 'success' && (
                        <button
                          onClick={() => removeFile(index)}
                          className={styles.removeButton}
                        >
                          <X size={14} />
                        </button>
                      )}
                    </div>

                    <div className={styles.fileForm}>
                      <div className={styles.inputGroup}>
                        <Input
                          value={fileStatus.formData.name}
                          onChange={(e) => updateFileData(index, 'name', e.target.value)}
                          placeholder="Banner name"
                          disabled={isUploading || fileStatus.status === 'success'}
                        />
                      </div>

                      <div className={styles.inputGroup}>
                        <Textarea
                          value={fileStatus.formData.description}
                          onChange={(e) => updateFileData(index, 'description', e.target.value)}
                          placeholder="Description (optional)"
                          rows={2}
                          disabled={isUploading || fileStatus.status === 'success'}
                        />
                      </div>

                      <div className={styles.inputRow}>
                        <Select
                          value={fileStatus.formData.category}
                          onValueChange={(value) => updateFileData(index, 'category', value)}
                          disabled={isUploading || fileStatus.status === 'success'}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Category" />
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

                      {fileStatus.status === 'error' && (
                        <div className={styles.errorMessage}>
                          <AlertCircle size={14} />
                          {fileStatus.error}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className={styles.actions}>
            <Button
              onClick={() => setIsOpen(false)}
              variant="outline"
              disabled={isUploading}
            >
              Cancel
            </Button>
            <Button
              onClick={handleBulkUpload}
              disabled={files.length === 0 || isUploading}
              className={styles.uploadButton}
            >
              {isUploading ? (
                <>
                  <Loader2 size={16} className={styles.spinning} />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload size={16} />
                  Upload {files.length} Banners
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AdminBulkBannerUpload;