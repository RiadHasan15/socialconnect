"use client";

import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { 
  DollarSign, 
  Copy, 
  CheckCircle, 
  AlertCircle, 
  Search,
  Filter,
  Edit3,
  Save,
  X,
  Loader2
} from "lucide-react";
import { Button } from "./Button";
import { Input } from "./Input";
import { Badge } from "./Badge";
import { Switch } from "./Switch";
import { toast } from "sonner";
import supabase from '../utils/supabase/client';
import { useAuth } from "../helpers/useAuth";
import styles from "./BulkPricingTools.module.css";

// Validation schemas
const bulkPricingSchema = z.object({
  selectedPosts: z.array(z.string()).min(1, "Select at least one post"),
  pricingType: z.enum(["template", "custom", "auto"]),
  templateId: z.string().optional(),
  customPrice: z.number().min(0.01, "Price must be at least £0.01").max(99.99, "Price cannot exceed £99.99").optional(),
  autoRuleId: z.string().optional(),
});

type BulkPricingForm = z.infer<typeof bulkPricingSchema>;

interface Post {
  id: string;
  caption: string;
  media_urls: string[];
  media_types: string[];
  pay_per_post_price?: number;
  is_premium: boolean;
  created_at: string;
  content_type: "free" | "subscription" | "pay-per-post";
}

interface PricingTemplate {
  id: string;
  name: string;
  price: number;
  description?: string;
}

interface AutoPricingRule {
  id: string;
  name: string;
  content_type: string;
  base_price: number;
  length_multiplier?: number;
  media_count_multiplier?: number;
}

interface BulkPricingToolsProps {
  onClose?: () => void;
}

export const BulkPricingTools: React.FC<BulkPricingToolsProps> = ({ onClose }) => {
  const auth = useAuth();
  const user = auth?.user;
  const [posts, setPosts] = useState<Post[]>([]);
  const [filteredPosts, setFilteredPosts] = useState<Post[]>([]);
  const [selectedPosts, setSelectedPosts] = useState<Set<string>>(new Set());
  const [pricingTemplates, setPricingTemplates] = useState<PricingTemplate[]>([]);
  const [autoPricingRules, setAutoPricingRules] = useState<AutoPricingRule[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState<"all" | "free" | "premium">("all");
  const [showPreview, setShowPreview] = useState(false);

  const form = useForm<BulkPricingForm>({
    resolver: zodResolver(bulkPricingSchema),
    defaultValues: {
      selectedPosts: [],
      pricingType: "template",
      templateId: "",
      customPrice: undefined,
      autoRuleId: "",
    },
  });

  const watchPricingType = form.watch("pricingType");
  const watchTemplateId = form.watch("templateId");
  const watchCustomPrice = form.watch("customPrice");
  const watchAutoRuleId = form.watch("autoRuleId");

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user]);

  useEffect(() => {
    filterPosts();
  }, [posts, searchTerm, filterType]);

  useEffect(() => {
    // Update form when selected posts change
    form.setValue("selectedPosts", Array.from(selectedPosts));
  }, [selectedPosts, form]);

  const loadData = async () => {
    if (!user) return;
    
    setIsLoading(true);
    try {
      // Load user's posts

      const { data: postsData, error: postsError } = await supabase
        .from('posts')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false }) as { data: Post[] | null, error: any };

      if (postsError) throw postsError;

      if (postsData) {
        const formattedPosts = postsData.map(post => ({
          ...post,
          content_type: post.is_premium 
            ? (post.pay_per_post_price ? "pay-per-post" : "subscription")
            : "free"
        })) as Post[];
        setPosts(formattedPosts);
      }

      // Load pricing templates
      const { data: templatesData, error: templatesError } = await supabase
        .from('pricing_templates')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (templatesError) throw templatesError;
      if (templatesData) setPricingTemplates(
        templatesData.map((t: any) => ({
          ...t,
          description: t.description === null ? undefined : t.description,
        }))
      );

      // Load auto-pricing rules
      const { data: rulesData, error: rulesError } = await supabase
        .from('auto_pricing_rules')
        .select('*')
        .eq('user_id', user.id)
        .eq('enabled', true)
        .order('created_at', { ascending: false });

      if (rulesError) throw rulesError;
      if (rulesData) setAutoPricingRules(
        rulesData.map((r: any) => ({
          ...r,
          length_multiplier: r.length_multiplier === null ? undefined : r.length_multiplier,
          max_length: r.max_length === null ? undefined : r.max_length,
          media_count_multiplier: r.media_count_multiplier === null ? undefined : r.media_count_multiplier,
          min_length: r.min_length === null ? undefined : r.min_length,
        }))
      );

    } catch (error) {
      console.error('Error loading bulk pricing data:', error);
      toast.error('Failed to load posts and templates');
    } finally {
      setIsLoading(false);
    }
  };

  const filterPosts = () => {
    let filtered = posts;

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(post => 
        post.caption.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Filter by type
    if (filterType === "free") {
      filtered = filtered.filter(post => !post.is_premium);
    } else if (filterType === "premium") {
      filtered = filtered.filter(post => post.is_premium);
    }

    setFilteredPosts(filtered);
  };

  const handleSelectPost = (postId: string) => {
    const newSelected = new Set(selectedPosts);
    if (newSelected.has(postId)) {
      newSelected.delete(postId);
    } else {
      newSelected.add(postId);
    }
    setSelectedPosts(newSelected);
  };

  const handleSelectAll = () => {
    if (selectedPosts.size === filteredPosts.length) {
      setSelectedPosts(new Set());
    } else {
      setSelectedPosts(new Set(filteredPosts.map(post => post.id)));
    }
  };

  const calculateSuggestedPrice = (post: Post, rule?: AutoPricingRule) => {
    if (!rule) return 1.99;

    let price = rule.base_price;
    const captionLength = post.caption?.length || 0;
    const mediaCount = post.media_urls?.length || 0;

    // Apply length multiplier
    if (rule.length_multiplier && captionLength > 0) {
      price += captionLength * rule.length_multiplier;
    }

    // Apply media count multiplier
    if (rule.media_count_multiplier && mediaCount > 1) {
      price += (mediaCount - 1) * rule.media_count_multiplier;
    }

    return Math.min(Math.max(price, 0.99), 99.99);
  };

  const getPreviewPrices = () => {
    const selectedPostsData = filteredPosts.filter(post => selectedPosts.has(post.id));
    
    return selectedPostsData.map(post => {
      let newPrice = 0;
      
      if (watchPricingType === "template" && watchTemplateId) {
        const template = pricingTemplates.find(t => t.id === watchTemplateId);
        newPrice = template?.price || 0;
      } else if (watchPricingType === "custom" && watchCustomPrice) {
        newPrice = watchCustomPrice;
      } else if (watchPricingType === "auto" && watchAutoRuleId) {
        const rule = autoPricingRules.find(r => r.id === watchAutoRuleId);
        newPrice = calculateSuggestedPrice(post, rule);
      }
      
      return {
        post,
        newPrice,
        currentPrice: post.pay_per_post_price || 0,
        change: newPrice - (post.pay_per_post_price || 0)
      };
    });
  };

  const onSubmit = async (data: BulkPricingForm) => {
    if (!user) return;
    
    setIsSaving(true);
    try {
      const selectedPostsData = filteredPosts.filter(post => selectedPosts.has(post.id));
      const updates: any[] = [];

      for (const post of selectedPostsData) {
        let newPrice = 0;
        let isPremium = post.is_premium;

        if (data.pricingType === "template" && data.templateId) {
          const template = pricingTemplates.find(t => t.id === data.templateId);
          newPrice = template?.price || 0;
          isPremium = true;
        } else if (data.pricingType === "custom" && data.customPrice) {
          newPrice = data.customPrice;
          isPremium = true;
        } else if (data.pricingType === "auto" && data.autoRuleId) {
          const rule = autoPricingRules.find(r => r.id === data.autoRuleId);
          newPrice = calculateSuggestedPrice(post, rule);
          isPremium = true;
        }

        updates.push({
          id: post.id,
          pay_per_post_price: newPrice,
          is_premium: isPremium,
          updated_at: new Date().toISOString()
        });
      }

      // Batch update posts
      const { error } = await supabase
        .from('posts')
  .upsert(updates as unknown as never);

      if (error) throw error;

      toast.success(`Successfully updated ${updates.length} posts!`);
      setSelectedPosts(new Set());
      form.reset();
      loadData();
      
      if (onClose) onClose();
    } catch (error) {
      console.error('Error updating posts:', error);
      toast.error('Failed to update posts');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className={styles.container}>
        <div className={styles.loading}>
          <Loader2 size={32} className={styles.spinner} />
          <p>Loading posts and templates...</p>
        </div>
      </div>
    );
  }

  const previewPrices = getPreviewPrices();

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.headerContent}>
          <div className={styles.titleSection}>
            <DollarSign size={24} className={styles.headerIcon} />
            <div>
              <h2 className={styles.title}>Bulk Pricing Tools</h2>
              <p className={styles.subtitle}>Update pricing for multiple posts at once</p>
            </div>
          </div>
          {onClose && (
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X size={16} />
            </Button>
          )}
        </div>
      </div>

      <div className={styles.content}>
        {/* Search and Filter */}
        <div className={styles.searchSection}>
          <div className={styles.searchBar}>
            <Search size={16} className={styles.searchIcon} />
            <Input
              placeholder="Search posts by caption..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={styles.searchInput}
            />
          </div>
          <div className={styles.filters}>
            <Button
              variant={filterType === "all" ? "primary" : "outline"}
              size="sm"
              onClick={() => setFilterType("all")}
            >
              All ({posts.length})
            </Button>
            <Button
              variant={filterType === "free" ? "primary" : "outline"}
              size="sm"
              onClick={() => setFilterType("free")}
            >
              Free ({posts.filter(p => !p.is_premium).length})
            </Button>
            <Button
              variant={filterType === "premium" ? "primary" : "outline"}
              size="sm"
              onClick={() => setFilterType("premium")}
            >
              Premium ({posts.filter(p => p.is_premium).length})
            </Button>
          </div>
        </div>

        {/* Posts List */}
        <div className={styles.postsSection}>
          <div className={styles.postsHeader}>
            <div className={styles.postsTitle}>
              <h3>Select Posts ({selectedPosts.size} selected)</h3>
              <Button
                variant="outline"
                size="sm"
                onClick={handleSelectAll}
              >
                {selectedPosts.size === filteredPosts.length ? "Deselect All" : "Select All"}
              </Button>
            </div>
          </div>

          <div className={styles.postsList}>
            {filteredPosts.map((post) => (
              <div
                key={post.id}
                className={`${styles.postCard} ${selectedPosts.has(post.id) ? styles.selected : ""}`}
                onClick={() => handleSelectPost(post.id)}
              >
                <div className={styles.postCheckbox}>
                  <input
                    type="checkbox"
                    checked={selectedPosts.has(post.id)}
                    onChange={() => handleSelectPost(post.id)}
                    className={styles.checkbox}
                  />
                </div>
                <div className={styles.postContent}>
                  <div className={styles.postHeader}>
                    <div className={styles.postCaption}>
                      {post.caption ? (
                        <p>{post.caption.length > 100 ? `${post.caption.substring(0, 100)}...` : post.caption}</p>
                      ) : (
                        <p className={styles.noCaption}>No caption</p>
                      )}
                    </div>
                    <div className={styles.postMeta}>
                      <Badge variant={post.is_premium ? "default" : "secondary"}>
                        {post.content_type}
                      </Badge>
                      {post.pay_per_post_price && (
                        <span className={styles.currentPrice}>£{post.pay_per_post_price.toFixed(2)}</span>
                      )}
                    </div>
                  </div>
                  <div className={styles.postDetails}>
                    <span className={styles.mediaCount}>
                      {post.media_urls?.length || 0} media files
                    </span>
                    <span className={styles.postDate}>
                      {new Date(post.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>
            ))}

            {filteredPosts.length === 0 && (
              <div className={styles.emptyState}>
                <AlertCircle size={48} className={styles.emptyIcon} />
                <h4>No posts found</h4>
                <p>Try adjusting your search or filter criteria</p>
              </div>
            )}
          </div>
        </div>

        {/* Pricing Configuration */}
        {selectedPosts.size > 0 && (
          <div className={styles.pricingSection}>
            <div className={styles.sectionHeader}>
              <h3>Pricing Configuration</h3>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowPreview(!showPreview)}
              >
                {showPreview ? "Hide Preview" : "Show Preview"}
              </Button>
            </div>

            <form onSubmit={form.handleSubmit(onSubmit)} className={styles.pricingForm}>
              <div className={styles.pricingOptions}>
                <div className={styles.optionGroup}>
                  <label className={styles.optionLabel}>
                    <input
                      type="radio"
                      value="template"
                      checked={watchPricingType === "template"}
                      onChange={() => form.setValue("pricingType", "template")}
                      className={styles.radio}
                    />
                    <span>Use Template</span>
                  </label>
                  {watchPricingType === "template" && (
                    <select
                      {...form.register("templateId")}
                      className={styles.select}
                    >
                      <option value="">Select a template</option>
                      {pricingTemplates.map(template => (
                        <option key={template.id} value={template.id}>
                          {template.name} - £{template.price.toFixed(2)}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div className={styles.optionGroup}>
                  <label className={styles.optionLabel}>
                    <input
                      type="radio"
                      value="custom"
                      checked={watchPricingType === "custom"}
                      onChange={() => form.setValue("pricingType", "custom")}
                      className={styles.radio}
                    />
                    <span>Custom Price</span>
                  </label>
                  {watchPricingType === "custom" && (
                    <div className={styles.priceInput}>
                      <span className={styles.pricePrefix}>£</span>
                      <Input
                        type="number"
                        min="0.01"
                        max="99.99"
                        step="0.01"
                        placeholder="2.99"
                        {...form.register("customPrice", { valueAsNumber: true })}
                        className={styles.priceInputField}
                      />
                    </div>
                  )}
                </div>

                <div className={styles.optionGroup}>
                  <label className={styles.optionLabel}>
                    <input
                      type="radio"
                      value="auto"
                      checked={watchPricingType === "auto"}
                      onChange={() => form.setValue("pricingType", "auto")}
                      className={styles.radio}
                    />
                    <span>Auto-Pricing Rule</span>
                  </label>
                  {watchPricingType === "auto" && (
                    <select
                      {...form.register("autoRuleId")}
                      className={styles.select}
                    >
                      <option value="">Select a rule</option>
                      {autoPricingRules.map(rule => (
                        <option key={rule.id} value={rule.id}>
                          {rule.name} - Base: £{rule.base_price.toFixed(2)}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              {showPreview && previewPrices.length > 0 && (
                <div className={styles.previewSection}>
                  <h4>Price Preview</h4>
                  <div className={styles.previewList}>
                    {previewPrices.map(({ post, newPrice, currentPrice, change }) => (
                      <div key={post.id} className={styles.previewItem}>
                        <div className={styles.previewContent}>
                          <span className={styles.previewCaption}>
                            {post.caption?.substring(0, 50)}...
                          </span>
                          <div className={styles.previewPrices}>
                            <span className={styles.currentPrice}>£{currentPrice.toFixed(2)}</span>
                            <span className={styles.arrow}>→</span>
                            <span className={styles.newPrice}>£{newPrice.toFixed(2)}</span>
                            {change !== 0 && (
                              <span className={`${styles.change} ${change > 0 ? styles.increase : styles.decrease}`}>
                                {change > 0 ? "+" : ""}£{change.toFixed(2)}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className={styles.formActions}>
                <Button
                  type="submit"
                  disabled={isSaving || selectedPosts.size === 0}
                  className={styles.updateButton}
                >
                  {isSaving ? (
                    <>
                      <Loader2 size={16} className={styles.spinner} />
                      Updating...
                    </>
                  ) : (
                    <>
                      <Save size={16} />
                      Update {selectedPosts.size} Posts
                    </>
                  )}
                </Button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

export default BulkPricingTools;
