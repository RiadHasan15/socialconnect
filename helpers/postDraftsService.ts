import supabase from '../utils/supabase/client';
import { toast } from 'sonner';

export interface PostDraft {
  id?: string;
  user_id?: string;
  title?: string;
  draft_content?: string;
  content_text?: string;
  media_urls?: string[];
  media_types?: string[];
  is_premium?: boolean;
  pay_per_post_price?: number;
  location?: string;
  hashtags?: string[];
  is_scheduled?: boolean;
  scheduled_for?: Date | string;
  embed_url?: string;
  social_media_platform?: string;
  created_at?: Date | string;
  updated_at?: Date | string;
}

export interface CreateDraftData {
  title?: string;
  draft_content?: string;
  content_text?: string;
  media_urls?: string[];
  media_types?: string[];
  is_premium?: boolean;
  pay_per_post_price?: number;
  location?: string;
  hashtags?: string[];
  is_scheduled?: boolean;
  scheduled_for?: Date | string;
  embed_url?: string;
  social_media_platform?: string;
}

export interface DraftsResponse {
  drafts: PostDraft[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

class PostDraftsService {
  private async getAuthHeaders() {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) {
      throw new Error('No authentication token available');
    }
    
    return {
      'Authorization': `Bearer ${session.access_token}`,
      'Content-Type': 'application/json',
    };
  }

  /**
   * Fetch all drafts for the current user
   */
  async getDrafts(page: number = 1, limit: number = 10, search?: string): Promise<DraftsResponse> {
    try {
      const headers = await this.getAuthHeaders();
      const searchParams = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
      });
      
      if (search) {
        searchParams.append('search', search);
      }

      const response = await fetch(`/api/posts/drafts?${searchParams}`, {
        method: 'GET',
        headers,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to fetch drafts');
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching drafts:', error);
      toast.error('Failed to fetch drafts');
      throw error;
    }
  }

  /**
   * Get a specific draft by ID
   */
  async getDraft(draftId: string): Promise<PostDraft> {
    try {
      const headers = await this.getAuthHeaders();
      
      const response = await fetch(`/api/posts/drafts/${draftId}`, {
        method: 'GET',
        headers,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to fetch draft');
      }

      const result = await response.json();
      return result.draft;
    } catch (error) {
      console.error('Error fetching draft:', error);
      toast.error('Failed to fetch draft');
      throw error;
    }
  }

  /**
   * Create a new draft
   */
  async createDraft(draftData: CreateDraftData): Promise<PostDraft> {
    try {
      const headers = await this.getAuthHeaders();
      
      const response = await fetch('/api/posts/drafts', {
        method: 'POST',
        headers,
        body: JSON.stringify(draftData),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to create draft');
      }

      const result = await response.json();
      toast.success('Draft saved successfully');
      return result.draft;
    } catch (error) {
      console.error('Error creating draft:', error);
      toast.error('Failed to save draft');
      throw error;
    }
  }

  /**
   * Update an existing draft
   */
  async updateDraft(draftId: string, draftData: Partial<CreateDraftData>): Promise<PostDraft> {
    try {
      const headers = await this.getAuthHeaders();
      
      const response = await fetch(`/api/posts/drafts/${draftId}`, {
        method: 'PUT',
        headers,
        body: JSON.stringify(draftData),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to update draft');
      }

      const result = await response.json();
      return result.draft;
    } catch (error) {
      console.error('Error updating draft:', error);
      toast.error('Failed to update draft');
      throw error;
    }
  }

  /**
   * Delete a draft
   */
  async deleteDraft(draftId: string): Promise<void> {
    try {
      const headers = await this.getAuthHeaders();
      
      const response = await fetch(`/api/posts/drafts/${draftId}`, {
        method: 'DELETE',
        headers,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to delete draft');
      }

      toast.success('Draft deleted successfully');
    } catch (error) {
      console.error('Error deleting draft:', error);
      toast.error('Failed to delete draft');
      throw error;
    }
  }

  /**
   * Publish a draft as a post
   */
  async publishDraft(draftId: string): Promise<any> {
    try {
      const headers = await this.getAuthHeaders();
      
      const response = await fetch(`/api/posts/drafts/${draftId}`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ action: 'publish' }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to publish draft');
      }

      const result = await response.json();
      toast.success('Draft published successfully!');
      return result.post;
    } catch (error) {
      console.error('Error publishing draft:', error);
      toast.error('Failed to publish draft');
      throw error;
    }
  }

  /**
   * Duplicate a draft
   */
  async duplicateDraft(draftId: string): Promise<PostDraft> {
    try {
      const headers = await this.getAuthHeaders();
      
      const response = await fetch(`/api/posts/drafts/${draftId}`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ action: 'duplicate' }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to duplicate draft');
      }

      const result = await response.json();
      toast.success('Draft duplicated successfully');
      return result.draft;
    } catch (error) {
      console.error('Error duplicating draft:', error);
      toast.error('Failed to duplicate draft');
      throw error;
    }
  }

  /**
   * Auto-save functionality for draft content
   */
  async autoSave(currentContent: CreateDraftData, draftId?: string): Promise<PostDraft> {
    try {
      if (draftId) {
        // Update existing draft
        return await this.updateDraft(draftId, currentContent);
      } else {
        // Create new draft with auto-generated title
        const title = currentContent.title || 
          currentContent.draft_content?.substring(0, 50) + '...' || 
          'Untitled Draft';
        
        return await this.createDraft({
          ...currentContent,
          title
        });
      }
    } catch (error) {
      console.error('Auto-save failed:', error);
      // Don't show error toast for auto-save failures to avoid spam
      throw error;
    }
  }
}

export const postDraftsService = new PostDraftsService();