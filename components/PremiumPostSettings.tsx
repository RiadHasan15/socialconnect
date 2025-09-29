"use client";

import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { 
  DollarSign, 
  Target, 
  Settings, 
  Save, 
  Plus, 
  Trash2, 
  Copy, 
  TrendingUp,
  Clock,
  Image,
  Video,
  FileText,
  Sparkles,
  CheckCircle,
  AlertCircle
} from "lucide-react";
import { Button } from "./Button";
import { Input } from "./Input";
import { Switch } from "./Switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./Tabs";
import { Badge } from "./Badge";
import { toast } from "sonner";
import supabase from '../utils/supabase/client';
import { useAuth } from "../helpers/useAuth";
import styles from "./PremiumPostSettings.module.css";

// Validation schemas
const defaultPricingSchema = z.object({
  defaultPayPerPostPrice: z.number().min(0.01, "Minimum price is £0.01").max(99.99, "Maximum price is £99.99"),
  enableDefaultPricing: z.boolean(),
});

const pricingTemplateSchema = z.object({
  name: z.string().min(1, "Template name is required"),
  price: z.number().min(0.01, "Price must be at least £0.01").max(99.99, "Price cannot exceed £99.99"),
  description: z.string().optional(),
});

const autoPricingRuleSchema = z.object({
  name: z.string().min(1, "Rule name is required"),
  enabled: z.boolean(),
  contentType: z.enum(["image", "video", "text", "mixed"]),
  minLength: z.number().min(0).optional(),
  maxLength: z.number().min(0).optional(),
  basePrice: z.number().min(0.01).max(99.99),
  lengthMultiplier: z.number().min(0).max(10).optional(),
  mediaCountMultiplier: z.number().min(0).max(10).optional(),
});

const revenueGoalSchema = z.object({
  monthlyGoal: z.number().min(0, "Goal must be positive"),
  yearlyGoal: z.number().min(0, "Goal must be positive"),
  enableNotifications: z.boolean(),
});

type DefaultPricingForm = z.infer<typeof defaultPricingSchema>;
type PricingTemplateForm = z.infer<typeof pricingTemplateSchema>;
type AutoPricingRuleForm = z.infer<typeof autoPricingRuleSchema>;
type RevenueGoalForm = z.infer<typeof revenueGoalSchema>;

interface PricingTemplate {
  id: string;
  name: string;
  price: number;
  description?: string;
  created_at: string;
}

interface AutoPricingRule {
  id: string;
  name: string;
  enabled: boolean;
  content_type: string;
  min_length?: number;
  max_length?: number;
  base_price: number;
  length_multiplier?: number;
  media_count_multiplier?: number;
  created_at: string;
}

interface RevenueGoals {
  monthly_goal: number;
  yearly_goal: number;
  enable_notifications: boolean;
  current_monthly_revenue: number;
  current_yearly_revenue: number;
}

interface PremiumPostSettingsProps {
  onClose?: () => void;
}

export const PremiumPostSettings: React.FC<PremiumPostSettingsProps> = ({ onClose }) => {
  const auth = useAuth();
  const user = auth?.user;
  const [activeTab, setActiveTab] = useState("defaults");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  
  // State for different settings
  const [pricingTemplates, setPricingTemplates] = useState<PricingTemplate[]>([]);
  const [autoPricingRules, setAutoPricingRules] = useState<AutoPricingRule[]>([]);
  const [revenueGoals, setRevenueGoals] = useState<RevenueGoals | null>(null);
  const [showTemplateForm, setShowTemplateForm] = useState(false);
  const [showRuleForm, setShowRuleForm] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<PricingTemplate | null>(null);
  const [editingRule, setEditingRule] = useState<AutoPricingRule | null>(null);

  // Forms
  const defaultPricingForm = useForm<DefaultPricingForm>({
    resolver: zodResolver(defaultPricingSchema),
    defaultValues: {
      defaultPayPerPostPrice: 2.99,
      enableDefaultPricing: false,
    },
  });

  const templateForm = useForm<PricingTemplateForm>({
    resolver: zodResolver(pricingTemplateSchema),
    defaultValues: {
      name: "",
      price: 0,
      description: "",
    },
  });

  const ruleForm = useForm<AutoPricingRuleForm>({
    resolver: zodResolver(autoPricingRuleSchema),
    defaultValues: {
      name: "",
      enabled: true,
      contentType: "image",
      basePrice: 1.99,
      lengthMultiplier: 0.1,
      mediaCountMultiplier: 0.5,
    },
  });

  const revenueGoalForm = useForm<RevenueGoalForm>({
    resolver: zodResolver(revenueGoalSchema),
    defaultValues: {
      monthlyGoal: 0,
      yearlyGoal: 0,
      enableNotifications: true,
    },
  });

  // Load settings on mount
  useEffect(() => {
    if (user) {
      loadSettings();
    }
  }, [user]);

  const loadSettings = async () => {
    if (!user) return;
    
    setIsLoading(true);
    try {
      // Load default pricing settings

      const { data: defaultSettings } = await supabase
        .from('creator_settings')
        .select('*')
        .eq('user_id', user.id)
        .eq('setting_type', 'default_pricing')
        .single() as { data: { default_pay_per_post_price?: number; enable_default_pricing?: boolean } | null };

      if (defaultSettings) {
        defaultPricingForm.setValue("defaultPayPerPostPrice", defaultSettings.default_pay_per_post_price || 2.99);
        defaultPricingForm.setValue("enableDefaultPricing", defaultSettings.enable_default_pricing || false);
      }

      // Load pricing templates
      const { data: templates } = await supabase
        .from('pricing_templates')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (templates) {
        setPricingTemplates(
          templates.map((t: any) => ({
            ...t,
            description: t.description === null ? undefined : t.description,
          }))
        );
      }

      // Load auto-pricing rules
      const { data: rules } = await supabase
        .from('auto_pricing_rules')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (rules) {
        setAutoPricingRules(
          rules.map((r: any) => ({
            ...r,
            enabled: r.enabled === null ? false : r.enabled,
            length_multiplier: r.length_multiplier === null ? undefined : r.length_multiplier,
            max_length: r.max_length === null ? undefined : r.max_length,
            media_count_multiplier: r.media_count_multiplier === null ? undefined : r.media_count_multiplier,
            min_length: r.min_length === null ? undefined : r.min_length,
          }))
        );
      }

      // Load revenue goals
      const { data: goals } = await supabase
        .from('revenue_goals')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (goals) {
        setRevenueGoals({
          ...goals,
          monthly_goal: goals.monthly_goal === null ? 0 : goals.monthly_goal,
          yearly_goal: goals.yearly_goal === null ? 0 : goals.yearly_goal,
          current_monthly_revenue: goals.current_monthly_revenue === null ? 0 : goals.current_monthly_revenue,
          current_yearly_revenue: goals.current_yearly_revenue === null ? 0 : goals.current_yearly_revenue,
          enable_notifications: goals.enable_notifications === null ? false : goals.enable_notifications,
        });
        revenueGoalForm.setValue("monthlyGoal", goals.monthly_goal || 0);
        revenueGoalForm.setValue("yearlyGoal", goals.yearly_goal || 0);
        revenueGoalForm.setValue("enableNotifications", goals.enable_notifications || true);
      }

    } catch (error) {
      console.error('Error loading premium post settings:', error);
      toast.error('Failed to load settings');
    } finally {
      setIsLoading(false);
    }
  };

  const saveDefaultPricing = async (data: DefaultPricingForm) => {
    if (!user) return;
    
    setIsSaving(true);
    try {
      const { error } = await supabase
        .from('creator_settings')
        .upsert({
          user_id: user.id,
          setting_type: 'default_pricing',
          default_pay_per_post_price: data.defaultPayPerPostPrice,
          enable_default_pricing: data.enableDefaultPricing,
          updated_at: new Date().toISOString(),
        });

      if (error) throw error;

      toast.success('Default pricing settings saved!');
    } catch (error) {
      console.error('Error saving default pricing:', error);
      toast.error('Failed to save default pricing settings');
    } finally {
      setIsSaving(false);
    }
  };

  const saveTemplate = async (data: PricingTemplateForm) => {
    if (!user) return;
    
    setIsSaving(true);
    try {
      const templateData = {
        user_id: user.id,
        name: data.name,
        price: data.price,
        description: data.description || null,
        updated_at: new Date().toISOString(),
      };

      if (editingTemplate) {
        const { error } = await supabase
          .from('pricing_templates')
          .update(templateData)
          .eq('id', editingTemplate.id);

        if (error) throw error;
        toast.success('Template updated!');
      } else {
        const { error } = await supabase
          .from('pricing_templates')
          .insert(templateData);

        if (error) throw error;
        toast.success('Template created!');
      }

      setShowTemplateForm(false);
      setEditingTemplate(null);
      templateForm.reset();
      loadSettings();
    } catch (error) {
      console.error('Error saving template:', error);
      toast.error('Failed to save template');
    } finally {
      setIsSaving(false);
    }
  };

  const saveRule = async (data: AutoPricingRuleForm) => {
    if (!user) return;
    
    setIsSaving(true);
    try {
      const ruleData = {
        user_id: user.id,
        name: data.name,
        enabled: data.enabled,
        content_type: data.contentType,
        min_length: data.minLength || null,
        max_length: data.maxLength || null,
        base_price: data.basePrice,
        length_multiplier: data.lengthMultiplier || null,
        media_count_multiplier: data.mediaCountMultiplier || null,
        updated_at: new Date().toISOString(),
      };

      if (editingRule) {
        const { error } = await supabase
          .from('auto_pricing_rules')
          .update(ruleData)
          .eq('id', editingRule.id);

        if (error) throw error;
        toast.success('Rule updated!');
      } else {
        const { error } = await supabase
          .from('auto_pricing_rules')
          .insert(ruleData);

        if (error) throw error;
        toast.success('Rule created!');
      }

      setShowRuleForm(false);
      setEditingRule(null);
      ruleForm.reset();
      loadSettings();
    } catch (error) {
      console.error('Error saving rule:', error);
      toast.error('Failed to save rule');
    } finally {
      setIsSaving(false);
    }
  };

  const saveRevenueGoals = async (data: RevenueGoalForm) => {
    if (!user) return;
    
    setIsSaving(true);
    try {
      const { error } = await supabase
        .from('revenue_goals')
        .upsert({
          user_id: user.id,
          monthly_goal: data.monthlyGoal,
          yearly_goal: data.yearlyGoal,
          enable_notifications: data.enableNotifications,
          updated_at: new Date().toISOString(),
        });

      if (error) throw error;

      toast.success('Revenue goals saved!');
      loadSettings();
    } catch (error) {
      console.error('Error saving revenue goals:', error);
      toast.error('Failed to save revenue goals');
    } finally {
      setIsSaving(false);
    }
  };

  const deleteTemplate = async (templateId: string) => {
    try {
      const { error } = await supabase
        .from('pricing_templates')
        .delete()
        .eq('id', templateId);

      if (error) throw error;

      toast.success('Template deleted!');
      loadSettings();
    } catch (error) {
      console.error('Error deleting template:', error);
      toast.error('Failed to delete template');
    }
  };

  const deleteRule = async (ruleId: string) => {
    try {
      const { error } = await supabase
        .from('auto_pricing_rules')
        .delete()
        .eq('id', ruleId);

      if (error) throw error;

      toast.success('Rule deleted!');
      loadSettings();
    } catch (error) {
      console.error('Error deleting rule:', error);
      toast.error('Failed to delete rule');
    }
  };

  const duplicateTemplate = async (template: PricingTemplate) => {
    templateForm.setValue("name", `${template.name} (Copy)`);
    templateForm.setValue("price", template.price);
    templateForm.setValue("description", template.description || "");
    setShowTemplateForm(true);
  };

  const editTemplate = (template: PricingTemplate) => {
    templateForm.setValue("name", template.name);
    templateForm.setValue("price", template.price);
    templateForm.setValue("description", template.description || "");
    setEditingTemplate(template);
    setShowTemplateForm(true);
  };

  const editRule = (rule: AutoPricingRule) => {
    ruleForm.setValue("name", rule.name);
    ruleForm.setValue("enabled", rule.enabled);
    ruleForm.setValue("contentType", rule.content_type as any);
    ruleForm.setValue("minLength", rule.min_length || undefined);
    ruleForm.setValue("maxLength", rule.max_length || undefined);
    ruleForm.setValue("basePrice", rule.base_price);
    ruleForm.setValue("lengthMultiplier", rule.length_multiplier || undefined);
    ruleForm.setValue("mediaCountMultiplier", rule.media_count_multiplier || undefined);
    setEditingRule(rule);
    setShowRuleForm(true);
  };

  const calculateSuggestedPrice = (contentType: string, captionLength: number, mediaCount: number) => {
    const basePrice = 1.99;
    const lengthMultiplier = 0.1;
    const mediaMultiplier = 0.5;
    
    let suggestedPrice = basePrice;
    
    // Add length-based pricing
    if (captionLength > 100) {
      suggestedPrice += (captionLength - 100) * lengthMultiplier;
    }
    
    // Add media-based pricing
    if (mediaCount > 1) {
      suggestedPrice += (mediaCount - 1) * mediaMultiplier;
    }
    
    // Content type adjustments
    if (contentType === 'video') {
      suggestedPrice += 1.0;
    } else if (contentType === 'mixed') {
      suggestedPrice += 0.5;
    }
    
    return Math.min(Math.max(suggestedPrice, 0.99), 99.99);
  };

  if (isLoading) {
    return (
      <div className={styles.container}>
        <div className={styles.loading}>
          <div className={styles.spinner}></div>
          <p>Loading premium post settings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.headerContent}>
          <div className={styles.titleSection}>
            <Settings size={24} className={styles.headerIcon} />
            <div>
              <h2 className={styles.title}>Premium Post Settings</h2>
              <p className={styles.subtitle}>Manage your premium content pricing and automation</p>
            </div>
          </div>
          {onClose && (
            <Button variant="ghost" size="sm" onClick={onClose}>
              Close
            </Button>
          )}
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className={styles.tabs}>
        <TabsList className={styles.tabsList}>
          <TabsTrigger value="defaults" className={styles.tabTrigger}>
            <DollarSign size={16} />
            Default Pricing
          </TabsTrigger>
          <TabsTrigger value="templates" className={styles.tabTrigger}>
            <Copy size={16} />
            Templates
          </TabsTrigger>
          <TabsTrigger value="auto" className={styles.tabTrigger}>
            <Sparkles size={16} />
            Auto-Pricing
          </TabsTrigger>
          <TabsTrigger value="goals" className={styles.tabTrigger}>
            <Target size={16} />
            Revenue Goals
          </TabsTrigger>
        </TabsList>

        {/* Default Pricing Tab */}
        <TabsContent value="defaults" className={styles.tabContent}>
          <div className={styles.section}>
            <div className={styles.sectionHeader}>
              <h3 className={styles.sectionTitle}>Default Pricing Preferences</h3>
              <p className={styles.sectionDescription}>
                Set your default pay-per-post price and enable automatic pricing for new posts.
              </p>
            </div>

            <form onSubmit={defaultPricingForm.handleSubmit(saveDefaultPricing)} className={styles.form}>
              <div className={styles.formGroup}>
                <div className={styles.switchField}>
                  <div className={styles.switchInfo}>
                    <h4>Enable Default Pricing</h4>
                    <p>Automatically apply default price to new premium posts</p>
                  </div>
                  <Switch
                    checked={defaultPricingForm.watch('enableDefaultPricing')}
                    onCheckedChange={(checked) => 
                      defaultPricingForm.setValue('enableDefaultPricing', checked)
                    }
                  />
                </div>

                {defaultPricingForm.watch('enableDefaultPricing') && (
                  <div className={styles.priceField}>
                    <label className={styles.label}>Default Pay-per-Post Price</label>
                    <div className={styles.priceInput}>
                      <span className={styles.pricePrefix}>£</span>
                      <Input
                        type="number"
                        min="0.01"
                        max="99.99"
                        step="0.01"
                        placeholder="2.99"
                        {...defaultPricingForm.register('defaultPayPerPostPrice', { valueAsNumber: true })}
                        className={styles.priceInputField}
                      />
                    </div>
                    <p className={styles.helpText}>
                      This price will be automatically applied to new pay-per-post content
                    </p>
                  </div>
                )}
              </div>

              <div className={styles.formActions}>
                <Button 
                  type="submit" 
                  disabled={isSaving}
                  className={styles.saveButton}
                >
                  {isSaving ? (
                    <>
                      <div className={styles.spinner} />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save size={16} />
                      Save Settings
                    </>
                  )}
                </Button>
              </div>
            </form>
          </div>
        </TabsContent>

        {/* Templates Tab */}
        <TabsContent value="templates" className={styles.tabContent}>
          <div className={styles.section}>
            <div className={styles.sectionHeader}>
              <h3 className={styles.sectionTitle}>Pricing Templates</h3>
              <p className={styles.sectionDescription}>
                Create reusable pricing templates for quick post pricing.
              </p>
              <Button 
                onClick={() => setShowTemplateForm(true)}
                className={styles.addButton}
              >
                <Plus size={16} />
                Add Template
              </Button>
            </div>

            {showTemplateForm && (
              <div className={styles.formCard}>
                <div className={styles.formCardHeader}>
                  <h4>{editingTemplate ? 'Edit Template' : 'Create New Template'}</h4>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => {
                      setShowTemplateForm(false);
                      setEditingTemplate(null);
                      templateForm.reset();
                    }}
                  >
                    Cancel
                  </Button>
                </div>

                <form onSubmit={templateForm.handleSubmit(saveTemplate)} className={styles.form}>
                  <div className={styles.formRow}>
                    <div className={styles.formField}>
                      <label className={styles.label}>Template Name</label>
                      <Input
                        placeholder="e.g., Standard Post"
                        {...templateForm.register('name')}
                      />
                    </div>
                    <div className={styles.formField}>
                      <label className={styles.label}>Price (£)</label>
                      <Input
                        type="number"
                        min="0.01"
                        max="99.99"
                        step="0.01"
                        placeholder="2.99"
                        {...templateForm.register('price', { valueAsNumber: true })}
                      />
                    </div>
                  </div>
                  <div className={styles.formField}>
                    <label className={styles.label}>Description (Optional)</label>
                    <Input
                      placeholder="e.g., For regular content posts"
                      {...templateForm.register('description')}
                    />
                  </div>
                  <div className={styles.formActions}>
                    <Button type="submit" disabled={isSaving}>
                      {isSaving ? 'Saving...' : (editingTemplate ? 'Update Template' : 'Create Template')}
                    </Button>
                  </div>
                </form>
              </div>
            )}

            <div className={styles.templatesGrid}>
              {pricingTemplates.map((template) => (
                <div key={template.id} className={styles.templateCard}>
                  <div className={styles.templateHeader}>
                    <h4 className={styles.templateName}>{template.name}</h4>
                    <div className={styles.templatePrice}>£{template.price.toFixed(2)}</div>
                  </div>
                  {template.description && (
                    <p className={styles.templateDescription}>{template.description}</p>
                  )}
                  <div className={styles.templateActions}>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => editTemplate(template)}
                    >
                      Edit
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => duplicateTemplate(template)}
                    >
                      <Copy size={14} />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => deleteTemplate(template.id)}
                      className={styles.deleteButton}
                    >
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </div>
              ))}

              {pricingTemplates.length === 0 && (
                <div className={styles.emptyState}>
                  <Copy size={48} className={styles.emptyIcon} />
                  <h4>No Templates Yet</h4>
                  <p>Create your first pricing template to speed up post creation</p>
                </div>
              )}
            </div>
          </div>
        </TabsContent>

        {/* Auto-Pricing Tab */}
        <TabsContent value="auto" className={styles.tabContent}>
          <div className={styles.section}>
            <div className={styles.sectionHeader}>
              <h3 className={styles.sectionTitle}>Auto-Pricing Rules</h3>
              <p className={styles.sectionDescription}>
                Set up automatic pricing based on content type, length, and media count.
              </p>
              <Button 
                onClick={() => setShowRuleForm(true)}
                className={styles.addButton}
              >
                <Plus size={16} />
                Add Rule
              </Button>
            </div>

            {showRuleForm && (
              <div className={styles.formCard}>
                <div className={styles.formCardHeader}>
                  <h4>{editingRule ? 'Edit Rule' : 'Create New Rule'}</h4>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => {
                      setShowRuleForm(false);
                      setEditingRule(null);
                      ruleForm.reset();
                    }}
                  >
                    Cancel
                  </Button>
                </div>

                <form onSubmit={ruleForm.handleSubmit(saveRule)} className={styles.form}>
                  <div className={styles.formRow}>
                    <div className={styles.formField}>
                      <label className={styles.label}>Rule Name</label>
                      <Input
                        placeholder="e.g., Video Content Pricing"
                        {...ruleForm.register('name')}
                      />
                    </div>
                    <div className={styles.formField}>
                      <label className={styles.label}>Content Type</label>
                      <select 
                        {...ruleForm.register('contentType')}
                        className={styles.select}
                      >
                        <option value="image">Image</option>
                        <option value="video">Video</option>
                        <option value="text">Text</option>
                        <option value="mixed">Mixed Media</option>
                      </select>
                    </div>
                  </div>

                  <div className={styles.formRow}>
                    <div className={styles.formField}>
                      <label className={styles.label}>Base Price (£)</label>
                      <Input
                        type="number"
                        min="0.01"
                        max="99.99"
                        step="0.01"
                        placeholder="1.99"
                        {...ruleForm.register('basePrice', { valueAsNumber: true })}
                      />
                    </div>
                    <div className={styles.formField}>
                      <label className={styles.label}>Length Multiplier</label>
                      <Input
                        type="number"
                        min="0"
                        max="10"
                        step="0.1"
                        placeholder="0.1"
                        {...ruleForm.register('lengthMultiplier', { valueAsNumber: true })}
                      />
                    </div>
                  </div>

                  <div className={styles.formRow}>
                    <div className={styles.formField}>
                      <label className={styles.label}>Media Count Multiplier</label>
                      <Input
                        type="number"
                        min="0"
                        max="10"
                        step="0.1"
                        placeholder="0.5"
                        {...ruleForm.register('mediaCountMultiplier', { valueAsNumber: true })}
                      />
                    </div>
                    <div className={styles.formField}>
                      <label className={styles.label}>Min Length (characters)</label>
                      <Input
                        type="number"
                        min="0"
                        placeholder="100"
                        {...ruleForm.register('minLength', { valueAsNumber: true })}
                      />
                    </div>
                  </div>

                  <div className={styles.switchField}>
                    <div className={styles.switchInfo}>
                      <h4>Enable Rule</h4>
                      <p>This rule will be applied to matching content</p>
                    </div>
                    <Switch
                      checked={ruleForm.watch('enabled')}
                      onCheckedChange={(checked) => 
                        ruleForm.setValue('enabled', checked)
                      }
                    />
                  </div>

                  <div className={styles.formActions}>
                    <Button type="submit" disabled={isSaving}>
                      {isSaving ? 'Saving...' : (editingRule ? 'Update Rule' : 'Create Rule')}
                    </Button>
                  </div>
                </form>
              </div>
            )}

            <div className={styles.rulesList}>
              {autoPricingRules.map((rule) => (
                <div key={rule.id} className={styles.ruleCard}>
                  <div className={styles.ruleHeader}>
                    <div className={styles.ruleInfo}>
                      <h4 className={styles.ruleName}>{rule.name}</h4>
                      <div className={styles.ruleStatus}>
                        <Badge variant={rule.enabled ? "default" : "secondary"}>
                          {rule.enabled ? "Active" : "Inactive"}
                        </Badge>
                        <span className={styles.ruleType}>{rule.content_type}</span>
                      </div>
                    </div>
                    <div className={styles.rulePrice}>£{rule.base_price.toFixed(2)}</div>
                  </div>
                  
                  <div className={styles.ruleDetails}>
                    <div className={styles.ruleDetail}>
                      <span className={styles.ruleDetailLabel}>Base Price:</span>
                      <span>£{rule.base_price.toFixed(2)}</span>
                    </div>
                    {rule.length_multiplier && (
                      <div className={styles.ruleDetail}>
                        <span className={styles.ruleDetailLabel}>Length Multiplier:</span>
                        <span>{rule.length_multiplier}x</span>
                      </div>
                    )}
                    {rule.media_count_multiplier && (
                      <div className={styles.ruleDetail}>
                        <span className={styles.ruleDetailLabel}>Media Multiplier:</span>
                        <span>{rule.media_count_multiplier}x</span>
                      </div>
                    )}
                  </div>

                  <div className={styles.ruleActions}>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => editRule(rule)}
                    >
                      Edit
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => deleteRule(rule.id)}
                      className={styles.deleteButton}
                    >
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </div>
              ))}

              {autoPricingRules.length === 0 && (
                <div className={styles.emptyState}>
                  <Sparkles size={48} className={styles.emptyIcon} />
                  <h4>No Auto-Pricing Rules</h4>
                  <p>Create rules to automatically price your content based on type and length</p>
                </div>
              )}
            </div>
          </div>
        </TabsContent>

        {/* Revenue Goals Tab */}
        <TabsContent value="goals" className={styles.tabContent}>
          <div className={styles.section}>
            <div className={styles.sectionHeader}>
              <h3 className={styles.sectionTitle}>Revenue Goals</h3>
              <p className={styles.sectionDescription}>
                Set and track your monthly and yearly revenue targets.
              </p>
            </div>

            {revenueGoals && (
              <div className={styles.goalsOverview}>
                <div className={styles.goalCard}>
                  <div className={styles.goalHeader}>
                    <h4>Monthly Goal</h4>
                    <TrendingUp size={20} className={styles.goalIcon} />
                  </div>
                  <div className={styles.goalProgress}>
                    <div className={styles.goalAmount}>
                      £{revenueGoals.current_monthly_revenue.toFixed(2)} / £{revenueGoals.monthly_goal.toFixed(2)}
                    </div>
                    <div className={styles.progressBar}>
                      <div 
                        className={styles.progressFill}
                        style={{ 
                          width: `${Math.min((revenueGoals.current_monthly_revenue / revenueGoals.monthly_goal) * 100, 100)}%` 
                        }}
                      />
                    </div>
                    <div className={styles.goalPercentage}>
                      {((revenueGoals.current_monthly_revenue / revenueGoals.monthly_goal) * 100).toFixed(1)}%
                    </div>
                  </div>
                </div>

                <div className={styles.goalCard}>
                  <div className={styles.goalHeader}>
                    <h4>Yearly Goal</h4>
                    <Target size={20} className={styles.goalIcon} />
                  </div>
                  <div className={styles.goalProgress}>
                    <div className={styles.goalAmount}>
                      £{revenueGoals.current_yearly_revenue.toFixed(2)} / £{revenueGoals.yearly_goal.toFixed(2)}
                    </div>
                    <div className={styles.progressBar}>
                      <div 
                        className={styles.progressFill}
                        style={{ 
                          width: `${Math.min((revenueGoals.current_yearly_revenue / revenueGoals.yearly_goal) * 100, 100)}%` 
                        }}
                      />
                    </div>
                    <div className={styles.goalPercentage}>
                      {((revenueGoals.current_yearly_revenue / revenueGoals.yearly_goal) * 100).toFixed(1)}%
                    </div>
                  </div>
                </div>
              </div>
            )}

            <form onSubmit={revenueGoalForm.handleSubmit(saveRevenueGoals)} className={styles.form}>
              <div className={styles.formRow}>
                <div className={styles.formField}>
                  <label className={styles.label}>Monthly Goal (£)</label>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="1000"
                    {...revenueGoalForm.register('monthlyGoal', { valueAsNumber: true })}
                  />
                </div>
                <div className={styles.formField}>
                  <label className={styles.label}>Yearly Goal (£)</label>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="12000"
                    {...revenueGoalForm.register('yearlyGoal', { valueAsNumber: true })}
                  />
                </div>
              </div>

              <div className={styles.switchField}>
                <div className={styles.switchInfo}>
                  <h4>Enable Goal Notifications</h4>
                  <p>Get notified when you reach milestone percentages of your goals</p>
                </div>
                <Switch
                  checked={revenueGoalForm.watch('enableNotifications')}
                  onCheckedChange={(checked) => 
                    revenueGoalForm.setValue('enableNotifications', checked)
                  }
                />
              </div>

              <div className={styles.formActions}>
                <Button 
                  type="submit" 
                  disabled={isSaving}
                  className={styles.saveButton}
                >
                  {isSaving ? (
                    <>
                      <div className={styles.spinner} />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save size={16} />
                      Save Goals
                    </>
                  )}
                </Button>
              </div>
            </form>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default PremiumPostSettings;
