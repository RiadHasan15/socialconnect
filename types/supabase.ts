export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          username: string
          display_name: string
          email: string
          avatar_url: string | null
          plan: 'free' | 'pro' | 'elite' | 'creator'
          created_at: string
          updated_at: string
          is_verified: boolean
          is_banned: boolean
          last_active_at: string | null
          coin_balance: number
        }
        Insert: {
          id: string
          username: string
          display_name: string
          email: string
          avatar_url?: string | null
          plan?: 'free' | 'pro' | 'elite' | 'creator'
          created_at?: string
          updated_at?: string
          is_verified?: boolean
          is_banned?: boolean
          last_active_at?: string | null
          coin_balance?: number
        }
        Update: {
          id?: string
          username?: string
          display_name?: string
          email?: string
          avatar_url?: string | null
          plan?: 'free' | 'pro' | 'elite' | 'creator'
          created_at?: string
          updated_at?: string
          is_verified?: boolean
          is_banned?: boolean
          last_active_at?: string | null
          coin_balance?: number
        }
      }
      posts: {
        Row: {
          id: string
          creator_id: string
          title: string
          content: string
          media_url: string | null
          thumbnail_url: string | null
          category: string | null
          is_premium: boolean
          price: number | null
          currency: string
          likes_count: number
          comments_count: number
          views_count: number
          status: 'draft' | 'published' | 'rejected'
          rejection_reason: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          creator_id: string
          title: string
          content: string
          media_url?: string | null
          thumbnail_url?: string | null
          category?: string | null
          is_premium?: boolean
          price?: number | null
          currency?: string
          likes_count?: number
          comments_count?: number
          views_count?: number
          status?: 'draft' | 'published' | 'rejected'
          rejection_reason?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          creator_id?: string
          title?: string
          content?: string
          media_url?: string | null
          thumbnail_url?: string | null
          category?: string | null
          is_premium?: boolean
          price?: number | null
          currency?: string
          likes_count?: number
          comments_count?: number
          views_count?: number
          status?: 'draft' | 'published' | 'rejected'
          rejection_reason?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      post_likes: {
        Row: {
          id: string
          post_id: string
          user_id: string
          created_at: string
        }
        Insert: {
          id?: string
          post_id: string
          user_id: string
          created_at?: string
        }
        Update: {
          id?: string
          post_id?: string
          user_id?: string
          created_at?: string
        }
      }
      conversations: {
        Row: {
          id: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          created_at?: string
          updated_at?: string
        }
      }
      messages: {
        Row: {
          id: string
          conversation_id: string
          sender_id: string
          recipient_id: string
          content: string
          message_type: 'text' | 'admin_notification'
          admin_data: Json | null
          created_at: string
          read_at: string | null
        }
        Insert: {
          id?: string
          conversation_id: string
          sender_id: string
          recipient_id: string
          content: string
          message_type?: 'text' | 'admin_notification'
          admin_data?: Json | null
          created_at?: string
          read_at?: string | null
        }
        Update: {
          id?: string
          conversation_id?: string
          sender_id?: string
          recipient_id?: string
          content?: string
          message_type?: 'text' | 'admin_notification'
          admin_data?: Json | null
          created_at?: string
          read_at?: string | null
        }
      }
      message_read_status: {
        Row: {
          message_id: string
          user_id: string
          read_at: string
        }
        Insert: {
          message_id: string
          user_id: string
          read_at?: string
        }
        Update: {
          message_id?: string
          user_id?: string
          read_at?: string
        }
      }
      notifications: {
        Row: {
          id: string
          user_id: string
          type: string
          title: string
          content: string
          data: Json | null
          read_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          type: string
          title: string
          content: string
          data?: Json | null
          read_at?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          type?: string
          title?: string
          content?: string
          data?: Json | null
          read_at?: string | null
          created_at?: string
        }
      }
      creator_balances: {
        Row: {
          id: string
          creator_id: string
          available_amount: number
          on_hold_amount: number
          currency: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          creator_id: string
          available_amount?: number
          on_hold_amount?: number
          currency?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          creator_id?: string
          available_amount?: number
          on_hold_amount?: number
          currency?: string
          created_at?: string
          updated_at?: string
        }
      }
      ledger_entries: {
        Row: {
          id: string
          creator_id: string
          type: string
          amount: number
          currency: string
          description: string
          source: string
          created_at: string
        }
        Insert: {
          id?: string
          creator_id: string
          type: string
          amount: number
          currency?: string
          description: string
          source?: string
          created_at?: string
        }
        Update: {
          id?: string
          creator_id?: string
          type?: string
          amount?: number
          currency?: string
          description?: string
          source?: string
          created_at?: string
        }
      }
      payouts: {
        Row: {
          id: string
          creator_id: string
          amount_minor: number
          currency: string
          status: 'scheduled' | 'paid' | 'failed' | 'adjusted'
          method: string
          paypal_txn_id: string | null
          notes: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          creator_id: string
          amount_minor: number
          currency?: string
          status?: 'scheduled' | 'paid' | 'failed' | 'adjusted'
          method?: string
          paypal_txn_id?: string | null
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          creator_id?: string
          amount_minor?: number
          currency?: string
          status?: 'scheduled' | 'paid' | 'failed' | 'adjusted'
          method?: string
          paypal_txn_id?: string | null
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      admin_messages: {
        Row: {
          id: string
          report_id: string
          sender_id: string
          message: string
          is_internal: boolean
          created_at: string
        }
        Insert: {
          id?: string
          report_id: string
          sender_id: string
          message: string
          is_internal?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          report_id?: string
          sender_id?: string
          message?: string
          is_internal?: boolean
          created_at?: string
        }
      }
      content_reports: {
        Row: {
          id: string
          reporter_id: string
          target_type: 'post' | 'comment' | 'message' | 'conversation' | 'profile' | 'tipsnap_comment'
          target_id: string
          reason: 'spam' | 'harassment' | 'hate_speech' | 'violence' | 'nudity' | 'fake_news' | 'copyright' | 'impersonation' | 'scam' | 'inappropriate_content' | 'other'
          notes: string | null
          screenshot_url: string | null
          status: 'pending' | 'reviewed' | 'actioned' | 'dismissed'
          priority: 'low' | 'medium' | 'high' | 'urgent'
          assigned_to: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          action_taken: string | null
          action_details: Json | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          reporter_id: string
          target_type: 'post' | 'comment' | 'message' | 'conversation' | 'profile' | 'tipsnap_comment'
          target_id: string
          reason: 'spam' | 'harassment' | 'hate_speech' | 'violence' | 'nudity' | 'fake_news' | 'copyright' | 'impersonation' | 'scam' | 'inappropriate_content' | 'other'
          notes?: string | null
          screenshot_url?: string | null
          status?: 'pending' | 'reviewed' | 'actioned' | 'dismissed'
          priority?: 'low' | 'medium' | 'high' | 'urgent'
          assigned_to?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          action_taken?: string | null
          action_details?: Json | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          reporter_id?: string
          target_type?: 'post' | 'comment' | 'message' | 'conversation' | 'profile' | 'tipsnap_comment'
          target_id?: string
          reason?: 'spam' | 'harassment' | 'hate_speech' | 'violence' | 'nudity' | 'fake_news' | 'copyright' | 'impersonation' | 'scam' | 'inappropriate_content' | 'other'
          notes?: string | null
          screenshot_url?: string | null
          status?: 'pending' | 'reviewed' | 'actioned' | 'dismissed'
          priority?: 'low' | 'medium' | 'high' | 'urgent'
          assigned_to?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          action_taken?: string | null
          action_details?: Json | null
          created_at?: string
          updated_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
