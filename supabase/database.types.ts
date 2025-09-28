export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.4"
  }
  public: {
    Tables: {
      additional_security_events: {
        Row: {
          action_taken: string | null
          created_at: string | null
          description: string | null
          event_type: string
          id: string
          ip_address: unknown | null
          metadata: Json | null
          resolved: boolean | null
          session_id: string | null
          severity: string
          source: string
          user_id: string | null
        }
        Insert: {
          action_taken?: string | null
          created_at?: string | null
          description?: string | null
          event_type: string
          id?: string
          ip_address?: unknown | null
          metadata?: Json | null
          resolved?: boolean | null
          session_id?: string | null
          severity: string
          source: string
          user_id?: string | null
        }
        Update: {
          action_taken?: string | null
          created_at?: string | null
          description?: string | null
          event_type?: string
          id?: string
          ip_address?: unknown | null
          metadata?: Json | null
          resolved?: boolean | null
          session_id?: string | null
          severity?: string
          source?: string
          user_id?: string | null
        }
        Relationships: []
      }
      admin_action_approvals: {
        Row: {
          action_id: number
          approved_at: string
          approver_admin_id: string
          decision: string
          id: number
          signature: string
        }
        Insert: {
          action_id: number
          approved_at?: string
          approver_admin_id: string
          decision: string
          id?: number
          signature: string
        }
        Update: {
          action_id?: number
          approved_at?: string
          approver_admin_id?: string
          decision?: string
          id?: number
          signature?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_action_approvals_action_id_fkey"
            columns: ["action_id"]
            isOneToOne: false
            referencedRelation: "admin_actions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "admin_action_approvals_action_id_fkey"
            columns: ["action_id"]
            isOneToOne: false
            referencedRelation: "v_admin_action_status"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_actions: {
        Row: {
          action_hash: string
          action_payload: Json
          action_type: string
          actor_admin_id: string
          approvals_required: number
          created_at: string
          id: number
          notes: string | null
          status: string
        }
        Insert: {
          action_hash: string
          action_payload: Json
          action_type: string
          actor_admin_id: string
          approvals_required?: number
          created_at?: string
          id?: number
          notes?: string | null
          status?: string
        }
        Update: {
          action_hash?: string
          action_payload?: Json
          action_type?: string
          actor_admin_id?: string
          approvals_required?: number
          created_at?: string
          id?: number
          notes?: string | null
          status?: string
        }
        Relationships: []
      }
      admin_messages: {
        Row: {
          admin_response: string | null
          created_at: string
          id: string
          message: string
          post_id: string | null
          priority: string | null
          refund_request_id: string | null
          responded_at: string | null
          responded_by: string | null
          status: string | null
          title: string
          type: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          admin_response?: string | null
          created_at?: string
          id?: string
          message: string
          post_id?: string | null
          priority?: string | null
          refund_request_id?: string | null
          responded_at?: string | null
          responded_by?: string | null
          status?: string | null
          title: string
          type: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          admin_response?: string | null
          created_at?: string
          id?: string
          message?: string
          post_id?: string | null
          priority?: string | null
          refund_request_id?: string | null
          responded_at?: string | null
          responded_by?: string | null
          status?: string | null
          title?: string
          type?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "admin_messages_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "post_analytics_summary"
            referencedColumns: ["post_id"]
          },
          {
            foreignKeyName: "admin_messages_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "admin_messages_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "safety_net_reviews"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "admin_messages_refund_request_id_fkey"
            columns: ["refund_request_id"]
            isOneToOne: false
            referencedRelation: "refund_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          created_at: string | null
          id: string
          ip_address: unknown | null
          new_values: Json | null
          old_values: Json | null
          record_id: string | null
          table_name: string
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          created_at?: string | null
          id?: string
          ip_address?: unknown | null
          new_values?: Json | null
          old_values?: Json | null
          record_id?: string | null
          table_name: string
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string | null
          id?: string
          ip_address?: unknown | null
          new_values?: Json | null
          old_values?: Json | null
          record_id?: string | null
          table_name?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      auto_pricing_rules: {
        Row: {
          base_price: number
          content_type: string
          created_at: string | null
          enabled: boolean | null
          id: string
          length_multiplier: number | null
          max_length: number | null
          media_count_multiplier: number | null
          min_length: number | null
          name: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          base_price: number
          content_type: string
          created_at?: string | null
          enabled?: boolean | null
          id?: string
          length_multiplier?: number | null
          max_length?: number | null
          media_count_multiplier?: number | null
          min_length?: number | null
          name: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          base_price?: number
          content_type?: string
          created_at?: string | null
          enabled?: boolean | null
          id?: string
          length_multiplier?: number | null
          max_length?: number | null
          media_count_multiplier?: number | null
          min_length?: number | null
          name?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      balance_holds: {
        Row: {
          amount: number
          created_at: string | null
          expires_at: string | null
          id: string
          reason: string
          reference_id: string | null
          status: string
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          amount: number
          created_at?: string | null
          expires_at?: string | null
          id?: string
          reason: string
          reference_id?: string | null
          status?: string
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          amount?: number
          created_at?: string | null
          expires_at?: string | null
          id?: string
          reason?: string
          reference_id?: string | null
          status?: string
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "balance_holds_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      banner_categories: {
        Row: {
          created_at: string | null
          description: string | null
          icon: string | null
          id: string
          is_active: boolean
          name: string
          sort_order: number | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean
          name: string
          sort_order?: number | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean
          name?: string
          sort_order?: number | null
        }
        Relationships: []
      }
      banner_templates: {
        Row: {
          access_level: string
          category: string
          created_at: string | null
          created_by: string | null
          description: string | null
          download_count: number | null
          id: string
          image_url: string
          is_active: boolean
          is_featured: boolean
          is_free: boolean
          name: string
          price_coins: number | null
          purchase_count: number | null
          sort_order: number | null
          thumbnail_url: string | null
          updated_at: string | null
        }
        Insert: {
          access_level?: string
          category?: string
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          download_count?: number | null
          id?: string
          image_url: string
          is_active?: boolean
          is_featured?: boolean
          is_free?: boolean
          name: string
          price_coins?: number | null
          purchase_count?: number | null
          sort_order?: number | null
          thumbnail_url?: string | null
          updated_at?: string | null
        }
        Update: {
          access_level?: string
          category?: string
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          download_count?: number | null
          id?: string
          image_url?: string
          is_active?: boolean
          is_featured?: boolean
          is_free?: boolean
          name?: string
          price_coins?: number | null
          purchase_count?: number | null
          sort_order?: number | null
          thumbnail_url?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "banner_templates_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      behavioral_rules: {
        Row: {
          action: string
          category: string
          created_at: string | null
          description: string | null
          enabled: boolean | null
          id: string
          name: string
          pattern: string
          threshold: number
          updated_at: string | null
          weight: number | null
        }
        Insert: {
          action: string
          category: string
          created_at?: string | null
          description?: string | null
          enabled?: boolean | null
          id?: string
          name: string
          pattern: string
          threshold: number
          updated_at?: string | null
          weight?: number | null
        }
        Update: {
          action?: string
          category?: string
          created_at?: string | null
          description?: string | null
          enabled?: boolean | null
          id?: string
          name?: string
          pattern?: string
          threshold?: number
          updated_at?: string | null
          weight?: number | null
        }
        Relationships: []
      }
      bot_behaviors: {
        Row: {
          average_response_time: number | null
          bot_type: string | null
          confidence: number | null
          created_at: string | null
          device_fingerprint: string | null
          first_seen: string | null
          id: string
          ip_address: unknown
          is_bot: boolean | null
          last_seen: string | null
          request_count: number | null
          request_frequency: number | null
          suspicious_patterns: string[] | null
          updated_at: string | null
          user_agent: string | null
        }
        Insert: {
          average_response_time?: number | null
          bot_type?: string | null
          confidence?: number | null
          created_at?: string | null
          device_fingerprint?: string | null
          first_seen?: string | null
          id?: string
          ip_address: unknown
          is_bot?: boolean | null
          last_seen?: string | null
          request_count?: number | null
          request_frequency?: number | null
          suspicious_patterns?: string[] | null
          updated_at?: string | null
          user_agent?: string | null
        }
        Update: {
          average_response_time?: number | null
          bot_type?: string | null
          confidence?: number | null
          created_at?: string | null
          device_fingerprint?: string | null
          first_seen?: string | null
          id?: string
          ip_address?: unknown
          is_bot?: boolean | null
          last_seen?: string | null
          request_count?: number | null
          request_frequency?: number | null
          suspicious_patterns?: string[] | null
          updated_at?: string | null
          user_agent?: string | null
        }
        Relationships: []
      }
      coin_packs: {
        Row: {
          amount_minor: number
          coins: number
          created_at: string
          currency: string
          id: string
          is_active: boolean
          label: string
          pack_id: string
        }
        Insert: {
          amount_minor: number
          coins: number
          created_at?: string
          currency?: string
          id?: string
          is_active?: boolean
          label: string
          pack_id: string
        }
        Update: {
          amount_minor?: number
          coins?: number
          created_at?: string
          currency?: string
          id?: string
          is_active?: boolean
          label?: string
          pack_id?: string
        }
        Relationships: []
      }
      comment_likes: {
        Row: {
          comment_id: string
          created_at: string | null
          id: string
          user_id: string
        }
        Insert: {
          comment_id: string
          created_at?: string | null
          id?: string
          user_id: string
        }
        Update: {
          comment_id?: string
          created_at?: string | null
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comment_likes_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "comment_stats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comment_likes_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "post_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comment_likes_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "post_comments_with_replies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comment_likes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      content_access_grants: {
        Row: {
          access_method: string
          expires_at: string | null
          granted_at: string | null
          id: string
          is_active: boolean
          paywall_id: string
          tip_amount: number | null
          transaction_id: string | null
          user_id: string
        }
        Insert: {
          access_method: string
          expires_at?: string | null
          granted_at?: string | null
          id?: string
          is_active?: boolean
          paywall_id: string
          tip_amount?: number | null
          transaction_id?: string | null
          user_id: string
        }
        Update: {
          access_method?: string
          expires_at?: string | null
          granted_at?: string | null
          id?: string
          is_active?: boolean
          paywall_id?: string
          tip_amount?: number | null
          transaction_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_access_grants_paywall_id_fkey"
            columns: ["paywall_id"]
            isOneToOne: false
            referencedRelation: "content_paywalls"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_access_grants_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      content_access_logs: {
        Row: {
          access_granted: boolean
          access_type: string | null
          content_id: string
          content_type: string
          created_at: string | null
          id: string
          ip_address: unknown | null
          reason: string | null
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          access_granted?: boolean
          access_type?: string | null
          content_id: string
          content_type: string
          created_at?: string | null
          id?: string
          ip_address?: unknown | null
          reason?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          access_granted?: boolean
          access_type?: string | null
          content_id?: string
          content_type?: string
          created_at?: string | null
          id?: string
          ip_address?: unknown | null
          reason?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "content_access_logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      content_access_rules: {
        Row: {
          content_id: string
          content_type: string
          created_at: string | null
          id: string
          is_active: boolean | null
          rule_data: Json
          rule_type: string
          updated_at: string | null
        }
        Insert: {
          content_id: string
          content_type: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          rule_data?: Json
          rule_type: string
          updated_at?: string | null
        }
        Update: {
          content_id?: string
          content_type?: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          rule_data?: Json
          rule_type?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      content_encryption_keys: {
        Row: {
          algorithm: string
          content_id: string
          content_type: string
          created_at: string | null
          encryption_key: string
          expires_at: string | null
          id: string
        }
        Insert: {
          algorithm?: string
          content_id: string
          content_type: string
          created_at?: string | null
          encryption_key: string
          expires_at?: string | null
          id?: string
        }
        Update: {
          algorithm?: string
          content_id?: string
          content_type?: string
          created_at?: string | null
          encryption_key?: string
          expires_at?: string | null
          id?: string
        }
        Relationships: []
      }
      content_mod_logs: {
        Row: {
          action: string
          actor_user_id: string
          after_state: Json | null
          before_state: Json | null
          content_id: string
          content_type: string
          id: number
          occurred_at: string
          reason: string | null
        }
        Insert: {
          action: string
          actor_user_id: string
          after_state?: Json | null
          before_state?: Json | null
          content_id: string
          content_type: string
          id?: number
          occurred_at?: string
          reason?: string | null
        }
        Update: {
          action?: string
          actor_user_id?: string
          after_state?: Json | null
          before_state?: Json | null
          content_id?: string
          content_type?: string
          id?: number
          occurred_at?: string
          reason?: string | null
        }
        Relationships: []
      }
      content_moderation: {
        Row: {
          action: string
          appeal_reason: string | null
          appeal_status: string
          appeal_submitted_at: string | null
          appeal_submitted_by: string | null
          confidence: number
          content: string
          content_id: string
          content_type: string
          flagged_categories: string[] | null
          id: string
          moderated_at: string
          moderated_by: string | null
          moderation_score: number
          reason: string | null
          user_id: string
        }
        Insert: {
          action: string
          appeal_reason?: string | null
          appeal_status?: string
          appeal_submitted_at?: string | null
          appeal_submitted_by?: string | null
          confidence?: number
          content: string
          content_id: string
          content_type: string
          flagged_categories?: string[] | null
          id: string
          moderated_at?: string
          moderated_by?: string | null
          moderation_score?: number
          reason?: string | null
          user_id: string
        }
        Update: {
          action?: string
          appeal_reason?: string | null
          appeal_status?: string
          appeal_submitted_at?: string | null
          appeal_submitted_by?: string | null
          confidence?: number
          content?: string
          content_id?: string
          content_type?: string
          flagged_categories?: string[] | null
          id?: string
          moderated_at?: string
          moderated_by?: string | null
          moderation_score?: number
          reason?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_moderation_appeal_submitted_by_fkey"
            columns: ["appeal_submitted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_moderation_moderated_by_fkey"
            columns: ["moderated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_moderation_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      content_paywalls: {
        Row: {
          access_type: string
          content_id: string
          content_type: string
          created_at: string | null
          creator_id: string
          description: string | null
          id: string
          is_active: boolean
          minimum_tip_amount: number | null
          preview_enabled: boolean | null
          subscription_required: boolean | null
          title: string | null
          updated_at: string | null
        }
        Insert: {
          access_type?: string
          content_id: string
          content_type: string
          created_at?: string | null
          creator_id: string
          description?: string | null
          id?: string
          is_active?: boolean
          minimum_tip_amount?: number | null
          preview_enabled?: boolean | null
          subscription_required?: boolean | null
          title?: string | null
          updated_at?: string | null
        }
        Update: {
          access_type?: string
          content_id?: string
          content_type?: string
          created_at?: string | null
          creator_id?: string
          description?: string | null
          id?: string
          is_active?: boolean
          minimum_tip_amount?: number | null
          preview_enabled?: boolean | null
          subscription_required?: boolean | null
          title?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "content_paywalls_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      content_privacy_settings: {
        Row: {
          allow_comments: boolean
          allow_reactions: boolean
          allow_shares: boolean
          allow_tagging: boolean
          created_at: string
          default_post_visibility: string
          id: string
          show_in_feed: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          allow_comments?: boolean
          allow_reactions?: boolean
          allow_shares?: boolean
          allow_tagging?: boolean
          created_at?: string
          default_post_visibility?: string
          id: string
          show_in_feed?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          allow_comments?: boolean
          allow_reactions?: boolean
          allow_shares?: boolean
          allow_tagging?: boolean
          created_at?: string
          default_post_visibility?: string
          id?: string
          show_in_feed?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_privacy_settings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      content_purchases: {
        Row: {
          amount: number
          content_id: string
          content_type: string
          created_at: string | null
          expires_at: string | null
          id: string
          purchased_at: string | null
          status: string
          transaction_id: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          amount: number
          content_id: string
          content_type: string
          created_at?: string | null
          expires_at?: string | null
          id?: string
          purchased_at?: string | null
          status?: string
          transaction_id?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          amount?: number
          content_id?: string
          content_type?: string
          created_at?: string | null
          expires_at?: string | null
          id?: string
          purchased_at?: string | null
          status?: string
          transaction_id?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "content_purchases_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "financial_transactions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_purchases_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      content_reports: {
        Row: {
          action_details: Json | null
          action_taken: string | null
          admin_notes: string | null
          assigned_to: string | null
          created_at: string
          description: string | null
          id: string
          notes: string | null
          post_id: string
          priority: string | null
          reason: string
          reporter_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          screenshot_url: string | null
          status: string | null
          target_id: string | null
          target_type: string | null
          updated_at: string
        }
        Insert: {
          action_details?: Json | null
          action_taken?: string | null
          admin_notes?: string | null
          assigned_to?: string | null
          created_at?: string
          description?: string | null
          id?: string
          notes?: string | null
          post_id: string
          priority?: string | null
          reason: string
          reporter_id: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          screenshot_url?: string | null
          status?: string | null
          target_id?: string | null
          target_type?: string | null
          updated_at?: string
        }
        Update: {
          action_details?: Json | null
          action_taken?: string | null
          admin_notes?: string | null
          assigned_to?: string | null
          created_at?: string
          description?: string | null
          id?: string
          notes?: string | null
          post_id?: string
          priority?: string | null
          reason?: string
          reporter_id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          screenshot_url?: string | null
          status?: string | null
          target_id?: string | null
          target_type?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_reports_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "post_analytics_summary"
            referencedColumns: ["post_id"]
          },
          {
            foreignKeyName: "content_reports_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_reports_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "safety_net_reviews"
            referencedColumns: ["id"]
          },
        ]
      }
      content_sharing_logs: {
        Row: {
          block_reason: string | null
          blocked: boolean | null
          content_id: string
          content_type: string
          created_at: string | null
          id: string
          ip_address: unknown | null
          shared_to: string | null
          sharing_method: string
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          block_reason?: string | null
          blocked?: boolean | null
          content_id: string
          content_type: string
          created_at?: string | null
          id?: string
          ip_address?: unknown | null
          shared_to?: string | null
          sharing_method: string
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          block_reason?: string | null
          blocked?: boolean | null
          content_id?: string
          content_type?: string
          created_at?: string | null
          id?: string
          ip_address?: unknown | null
          shared_to?: string | null
          sharing_method?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "content_sharing_logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      content_watermarks: {
        Row: {
          content_id: string
          content_type: string
          created_at: string | null
          id: string
          opacity: number | null
          position: string | null
          watermark_data: Json | null
          watermark_type: string
        }
        Insert: {
          content_id: string
          content_type: string
          created_at?: string | null
          id?: string
          opacity?: number | null
          position?: string | null
          watermark_data?: Json | null
          watermark_type: string
        }
        Update: {
          content_id?: string
          content_type?: string
          created_at?: string | null
          id?: string
          opacity?: number | null
          position?: string | null
          watermark_data?: Json | null
          watermark_type?: string
        }
        Relationships: []
      }
      conversations: {
        Row: {
          conversation_type: string | null
          created_at: string | null
          id: string
          is_archived: boolean | null
          is_locked: boolean | null
          is_pinned: boolean | null
          last_message_id: string | null
          participant1_id: string
          participant2_id: string
          reason: string | null
          required_plan: string | null
          unlock_price: number | null
          updated_at: string | null
        }
        Insert: {
          conversation_type?: string | null
          created_at?: string | null
          id?: string
          is_archived?: boolean | null
          is_locked?: boolean | null
          is_pinned?: boolean | null
          last_message_id?: string | null
          participant1_id: string
          participant2_id: string
          reason?: string | null
          required_plan?: string | null
          unlock_price?: number | null
          updated_at?: string | null
        }
        Update: {
          conversation_type?: string | null
          created_at?: string | null
          id?: string
          is_archived?: boolean | null
          is_locked?: boolean | null
          is_pinned?: boolean | null
          last_message_id?: string | null
          participant1_id?: string
          participant2_id?: string
          reason?: string | null
          required_plan?: string | null
          unlock_price?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "conversations_participant1_id_fkey"
            columns: ["participant1_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_participant2_id_fkey"
            columns: ["participant2_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      conversion_events: {
        Row: {
          created_at: string | null
          event_data: Json | null
          event_type: string
          id: string
          session_id: string
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          event_data?: Json | null
          event_type: string
          id?: string
          session_id: string
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          event_data?: Json | null
          event_type?: string
          id?: string
          session_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "conversion_events_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      creator_balances: {
        Row: {
          available_amount: number
          creator_id: string
          currency: string
          on_hold_amount: number
          updated_at: string
        }
        Insert: {
          available_amount?: number
          creator_id: string
          currency?: string
          on_hold_amount?: number
          updated_at?: string
        }
        Update: {
          available_amount?: number
          creator_id?: string
          currency?: string
          on_hold_amount?: number
          updated_at?: string
        }
        Relationships: []
      }
      creator_payouts: {
        Row: {
          amount: number
          created_at: string
          creator_id: string
          currency: string
          failure_reason: string | null
          id: string
          payment_details: Json | null
          payment_method: string
          processed_at: string | null
          status: string | null
          transaction_id: string | null
          updated_at: string
        }
        Insert: {
          amount: number
          created_at?: string
          creator_id: string
          currency?: string
          failure_reason?: string | null
          id?: string
          payment_details?: Json | null
          payment_method: string
          processed_at?: string | null
          status?: string | null
          transaction_id?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          created_at?: string
          creator_id?: string
          currency?: string
          failure_reason?: string | null
          id?: string
          payment_details?: Json | null
          payment_method?: string
          processed_at?: string | null
          status?: string | null
          transaction_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      creator_settings: {
        Row: {
          created_at: string | null
          default_pay_per_post_price: number | null
          enable_default_pricing: boolean | null
          id: string
          setting_type: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          default_pay_per_post_price?: number | null
          enable_default_pricing?: boolean | null
          id?: string
          setting_type: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          default_pay_per_post_price?: number | null
          enable_default_pricing?: boolean | null
          id?: string
          setting_type?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      creator_verifications: {
        Row: {
          business_info: Json | null
          created_at: string | null
          id: string
          personal_info: Json | null
          review_notes: string | null
          reviewed_at: string | null
          reviewer_id: string | null
          status: string
          submitted_at: string | null
          updated_at: string | null
          user_id: string
          verification_documents: Json | null
        }
        Insert: {
          business_info?: Json | null
          created_at?: string | null
          id?: string
          personal_info?: Json | null
          review_notes?: string | null
          reviewed_at?: string | null
          reviewer_id?: string | null
          status?: string
          submitted_at?: string | null
          updated_at?: string | null
          user_id: string
          verification_documents?: Json | null
        }
        Update: {
          business_info?: Json | null
          created_at?: string | null
          id?: string
          personal_info?: Json | null
          review_notes?: string | null
          reviewed_at?: string | null
          reviewer_id?: string | null
          status?: string
          submitted_at?: string | null
          updated_at?: string | null
          user_id?: string
          verification_documents?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "creator_verifications_reviewer_id_fkey"
            columns: ["reviewer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "creator_verifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      data_access_logs: {
        Row: {
          accessor_user_id: string | null
          action: string
          id: number
          lawful_basis: string | null
          metadata: Json
          occurred_at: string
          purpose: string | null
          resource: string
          subject_user_id: string
        }
        Insert: {
          accessor_user_id?: string | null
          action: string
          id?: number
          lawful_basis?: string | null
          metadata?: Json
          occurred_at?: string
          purpose?: string | null
          resource: string
          subject_user_id: string
        }
        Update: {
          accessor_user_id?: string | null
          action?: string
          id?: number
          lawful_basis?: string | null
          metadata?: Json
          occurred_at?: string
          purpose?: string | null
          resource?: string
          subject_user_id?: string
        }
        Relationships: []
      }
      emergency_contacts: {
        Row: {
          created_at: string
          email: string | null
          id: string
          is_primary: boolean
          name: string
          phone: string
          relationship: string
          user_id: string
        }
        Insert: {
          created_at?: string
          email?: string | null
          id: string
          is_primary?: boolean
          name: string
          phone: string
          relationship: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          is_primary?: boolean
          name?: string
          phone?: string
          relationship?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "emergency_contacts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      encrypted_fields: {
        Row: {
          created_at: string
          encrypted_value: string
          encryption_key_id: string
          field_name: string
          id: number
          record_id: string
          table_name: string
        }
        Insert: {
          created_at?: string
          encrypted_value: string
          encryption_key_id: string
          field_name: string
          id?: number
          record_id: string
          table_name: string
        }
        Update: {
          created_at?: string
          encrypted_value?: string
          encryption_key_id?: string
          field_name?: string
          id?: number
          record_id?: string
          table_name?: string
        }
        Relationships: []
      }
      encrypted_files: {
        Row: {
          created_at: string
          encrypted_content: string
          encryption_key: string
          file_name: string
          file_size: number
          file_type: string
          id: number
          iv: string
          tag: string
          user_id: string
        }
        Insert: {
          created_at?: string
          encrypted_content: string
          encryption_key: string
          file_name: string
          file_size: number
          file_type: string
          id?: number
          iv: string
          tag: string
          user_id: string
        }
        Update: {
          created_at?: string
          encrypted_content?: string
          encryption_key?: string
          file_name?: string
          file_size?: number
          file_type?: string
          id?: number
          iv?: string
          tag?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "encrypted_files_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      encrypted_messages: {
        Row: {
          created_at: string
          encrypted_content: string
          id: number
          recipient_id: string
          recipient_key_id: string
          sender_id: string
          sender_key_id: string
        }
        Insert: {
          created_at?: string
          encrypted_content: string
          id?: number
          recipient_id: string
          recipient_key_id: string
          sender_id: string
          sender_key_id: string
        }
        Update: {
          created_at?: string
          encrypted_content?: string
          id?: number
          recipient_id?: string
          recipient_key_id?: string
          sender_id?: string
          sender_key_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "encrypted_messages_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "encrypted_messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      encryption_keys: {
        Row: {
          active: boolean
          created_at: string
          encrypted_key: string
          expires_at: string | null
          id: number
          key_id: string
          key_type: string
          key_version: number
        }
        Insert: {
          active?: boolean
          created_at?: string
          encrypted_key: string
          expires_at?: string | null
          id?: number
          key_id: string
          key_type: string
          key_version?: number
        }
        Update: {
          active?: boolean
          created_at?: string
          encrypted_key?: string
          expires_at?: string | null
          id?: number
          key_id?: string
          key_type?: string
          key_version?: number
        }
        Relationships: []
      }
      entitlements: {
        Row: {
          created_at: string
          creator_id: string
          end_at: string | null
          last_invoice_id: string | null
          plan_id: string | null
          start_at: string | null
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          creator_id: string
          end_at?: string | null
          last_invoice_id?: string | null
          plan_id?: string | null
          start_at?: string | null
          status: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          creator_id?: string
          end_at?: string | null
          last_invoice_id?: string | null
          plan_id?: string | null
          start_at?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      financial_transactions: {
        Row: {
          amount: number
          created_at: string | null
          description: string | null
          id: string
          metadata: Json | null
          recipient_id: string | null
          reference_id: string | null
          requires_manual_review: boolean | null
          reviewed_at: string | null
          reviewed_by: string | null
          risk_score: number | null
          sender_id: string | null
          status: string
          transaction_type: string
          updated_at: string | null
        }
        Insert: {
          amount: number
          created_at?: string | null
          description?: string | null
          id?: string
          metadata?: Json | null
          recipient_id?: string | null
          reference_id?: string | null
          requires_manual_review?: boolean | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          risk_score?: number | null
          sender_id?: string | null
          status?: string
          transaction_type: string
          updated_at?: string | null
        }
        Update: {
          amount?: number
          created_at?: string | null
          description?: string | null
          id?: string
          metadata?: Json | null
          recipient_id?: string | null
          reference_id?: string | null
          requires_manual_review?: boolean | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          risk_score?: number | null
          sender_id?: string | null
          status?: string
          transaction_type?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "financial_transactions_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_transactions_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_transactions_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      follows: {
        Row: {
          created_at: string | null
          follower_id: string
          following_id: string
          id: string
        }
        Insert: {
          created_at?: string | null
          follower_id: string
          following_id: string
          id?: string
        }
        Update: {
          created_at?: string | null
          follower_id?: string
          following_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "follows_follower_id_fkey"
            columns: ["follower_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follows_following_id_fkey"
            columns: ["following_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      geo_fences: {
        Row: {
          action: string
          challenge_message: string | null
          coordinates: Json
          created_at: string | null
          description: string | null
          enabled: boolean | null
          id: string
          name: string
          priority: number | null
          radius: number | null
          redirect_url: string | null
          type: string
          updated_at: string | null
        }
        Insert: {
          action: string
          challenge_message?: string | null
          coordinates: Json
          created_at?: string | null
          description?: string | null
          enabled?: boolean | null
          id?: string
          name: string
          priority?: number | null
          radius?: number | null
          redirect_url?: string | null
          type: string
          updated_at?: string | null
        }
        Update: {
          action?: string
          challenge_message?: string | null
          coordinates?: Json
          created_at?: string | null
          description?: string | null
          enabled?: boolean | null
          id?: string
          name?: string
          priority?: number | null
          radius?: number | null
          redirect_url?: string | null
          type?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      geo_restrictions: {
        Row: {
          action: string
          challenge_message: string | null
          created_at: string | null
          description: string | null
          enabled: boolean | null
          id: string
          name: string
          priority: number | null
          redirect_url: string | null
          type: string
          updated_at: string | null
          value: string
        }
        Insert: {
          action: string
          challenge_message?: string | null
          created_at?: string | null
          description?: string | null
          enabled?: boolean | null
          id?: string
          name: string
          priority?: number | null
          redirect_url?: string | null
          type: string
          updated_at?: string | null
          value: string
        }
        Update: {
          action?: string
          challenge_message?: string | null
          created_at?: string | null
          description?: string | null
          enabled?: boolean | null
          id?: string
          name?: string
          priority?: number | null
          redirect_url?: string | null
          type?: string
          updated_at?: string | null
          value?: string
        }
        Relationships: []
      }
      honeypot_endpoints: {
        Row: {
          created_at: string | null
          delay_ms: number | null
          description: string | null
          enabled: boolean | null
          error_code: number | null
          fake_data: Json | null
          hit_count: number | null
          id: string
          last_hit: string | null
          name: string
          path: string
          redirect_url: string | null
          response_type: string
          type: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          delay_ms?: number | null
          description?: string | null
          enabled?: boolean | null
          error_code?: number | null
          fake_data?: Json | null
          hit_count?: number | null
          id?: string
          last_hit?: string | null
          name: string
          path: string
          redirect_url?: string | null
          response_type: string
          type: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          delay_ms?: number | null
          description?: string | null
          enabled?: boolean | null
          error_code?: number | null
          fake_data?: Json | null
          hit_count?: number | null
          id?: string
          last_hit?: string | null
          name?: string
          path?: string
          redirect_url?: string | null
          response_type?: string
          type?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      honeypot_hits: {
        Row: {
          bot_detected: boolean | null
          country: string | null
          created_at: string | null
          endpoint_id: string | null
          endpoint_name: string
          headers: Json | null
          id: string
          ip_address: unknown
          isp: string | null
          request_body: string | null
          request_method: string
          request_path: string
          response_time: number | null
          response_type: string
          suspicious: boolean | null
          user_agent: string | null
        }
        Insert: {
          bot_detected?: boolean | null
          country?: string | null
          created_at?: string | null
          endpoint_id?: string | null
          endpoint_name: string
          headers?: Json | null
          id?: string
          ip_address: unknown
          isp?: string | null
          request_body?: string | null
          request_method: string
          request_path: string
          response_time?: number | null
          response_type: string
          suspicious?: boolean | null
          user_agent?: string | null
        }
        Update: {
          bot_detected?: boolean | null
          country?: string | null
          created_at?: string | null
          endpoint_id?: string | null
          endpoint_name?: string
          headers?: Json | null
          id?: string
          ip_address?: unknown
          isp?: string | null
          request_body?: string | null
          request_method?: string
          request_path?: string
          response_time?: number | null
          response_type?: string
          suspicious?: boolean | null
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "honeypot_hits_endpoint_id_fkey"
            columns: ["endpoint_id"]
            isOneToOne: false
            referencedRelation: "honeypot_endpoints"
            referencedColumns: ["id"]
          },
        ]
      }
      ledger_entries: {
        Row: {
          amount: number
          created_at: string
          creator_id: string | null
          currency: string
          external_id: string | null
          fx_rate: number | null
          id: string
          metadata: Json | null
          reporting_amount: number | null
          source: string
          type: string
          user_id: string | null
        }
        Insert: {
          amount: number
          created_at?: string
          creator_id?: string | null
          currency: string
          external_id?: string | null
          fx_rate?: number | null
          id?: string
          metadata?: Json | null
          reporting_amount?: number | null
          source: string
          type: string
          user_id?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          creator_id?: string | null
          currency?: string
          external_id?: string | null
          fx_rate?: number | null
          id?: string
          metadata?: Json | null
          reporting_amount?: number | null
          source?: string
          type?: string
          user_id?: string | null
        }
        Relationships: []
      }
      location_data: {
        Row: {
          city: string
          country: string
          created_at: string | null
          id: string
          is_popular: boolean | null
          updated_at: string | null
          user_count: number | null
        }
        Insert: {
          city: string
          country: string
          created_at?: string | null
          id?: string
          is_popular?: boolean | null
          updated_at?: string | null
          user_count?: number | null
        }
        Update: {
          city?: string
          country?: string
          created_at?: string | null
          id?: string
          is_popular?: boolean | null
          updated_at?: string | null
          user_count?: number | null
        }
        Relationships: []
      }
      manual_review_queue: {
        Row: {
          assigned_to: string | null
          created_at: string | null
          id: string
          notes: string | null
          priority: string
          reasons: string[] | null
          reviewed_at: string | null
          risk_score: number
          status: string
          transaction_id: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          assigned_to?: string | null
          created_at?: string | null
          id?: string
          notes?: string | null
          priority?: string
          reasons?: string[] | null
          reviewed_at?: string | null
          risk_score: number
          status?: string
          transaction_id?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          assigned_to?: string | null
          created_at?: string | null
          id?: string
          notes?: string | null
          priority?: string
          reasons?: string[] | null
          reviewed_at?: string | null
          risk_score?: number
          status?: string
          transaction_id?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "manual_review_queue_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manual_review_queue_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "financial_transactions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manual_review_queue_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      media_moderation: {
        Row: {
          created_at: string | null
          id: string
          media_index: number
          media_type: string
          media_url: string
          moderated_at: string | null
          moderated_by: string | null
          moderation_notes: string | null
          moderation_status: string
          post_id: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          media_index?: number
          media_type: string
          media_url: string
          moderated_at?: string | null
          moderated_by?: string | null
          moderation_notes?: string | null
          moderation_status?: string
          post_id: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          media_index?: number
          media_type?: string
          media_url?: string
          moderated_at?: string | null
          moderated_by?: string | null
          moderation_notes?: string | null
          moderation_status?: string
          post_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "media_moderation_moderated_by_fkey"
            columns: ["moderated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "media_moderation_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "post_analytics_summary"
            referencedColumns: ["post_id"]
          },
          {
            foreignKeyName: "media_moderation_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "media_moderation_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "safety_net_reviews"
            referencedColumns: ["id"]
          },
        ]
      }
      message_reactions: {
        Row: {
          created_at: string | null
          emoji: string
          id: string
          message_id: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          emoji: string
          id?: string
          message_id: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          emoji?: string
          id?: string
          message_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_reactions_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_reactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      message_read_receipts: {
        Row: {
          created_at: string | null
          id: string
          message_id: string
          read_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          message_id: string
          read_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          message_id?: string
          read_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_read_receipts_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_read_receipts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      message_read_status: {
        Row: {
          id: string
          message_id: string
          read_at: string | null
          user_id: string
        }
        Insert: {
          id?: string
          message_id: string
          read_at?: string | null
          user_id: string
        }
        Update: {
          id?: string
          message_id?: string
          read_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_read_status_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_read_status_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          attachments: Json | null
          content: string
          conversation_id: string
          created_at: string | null
          deleted_at: string | null
          delivered_at: string | null
          file_size: number | null
          id: string
          is_deleted: boolean | null
          is_edited: boolean | null
          is_spam: boolean | null
          media_type: string | null
          media_url: string | null
          read_at: string | null
          reply_to_message_id: string | null
          sender_id: string
          status: string | null
          thumbnail_url: string | null
          type: string | null
          updated_at: string | null
        }
        Insert: {
          attachments?: Json | null
          content: string
          conversation_id: string
          created_at?: string | null
          deleted_at?: string | null
          delivered_at?: string | null
          file_size?: number | null
          id?: string
          is_deleted?: boolean | null
          is_edited?: boolean | null
          is_spam?: boolean | null
          media_type?: string | null
          media_url?: string | null
          read_at?: string | null
          reply_to_message_id?: string | null
          sender_id: string
          status?: string | null
          thumbnail_url?: string | null
          type?: string | null
          updated_at?: string | null
        }
        Update: {
          attachments?: Json | null
          content?: string
          conversation_id?: string
          created_at?: string | null
          deleted_at?: string | null
          delivered_at?: string | null
          file_size?: number | null
          id?: string
          is_deleted?: boolean | null
          is_edited?: boolean | null
          is_spam?: boolean | null
          media_type?: string | null
          media_url?: string | null
          read_at?: string | null
          reply_to_message_id?: string | null
          sender_id?: string
          status?: string | null
          thumbnail_url?: string | null
          type?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversation_summaries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_reply_to_message_id_fkey"
            columns: ["reply_to_message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      moderation_actions: {
        Row: {
          action_reason: string | null
          action_type: string
          created_at: string
          id: string
          moderator_id: string
          report_id: string
        }
        Insert: {
          action_reason?: string | null
          action_type: string
          created_at?: string
          id?: string
          moderator_id: string
          report_id: string
        }
        Update: {
          action_reason?: string | null
          action_type?: string
          created_at?: string
          id?: string
          moderator_id?: string
          report_id?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          content: string
          created_at: string | null
          data: Json | null
          id: string
          read_at: string | null
          title: string
          type: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string | null
          data?: Json | null
          id?: string
          read_at?: string | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string | null
          data?: Json | null
          id?: string
          read_at?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      page_views: {
        Row: {
          created_at: string | null
          id: string
          page_path: string
          page_title: string | null
          referrer: string | null
          session_id: string
          user_id: string | null
          utm_campaign: string | null
          utm_medium: string | null
          utm_source: string | null
          view_duration: number | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          page_path: string
          page_title?: string | null
          referrer?: string | null
          session_id: string
          user_id?: string | null
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          view_duration?: number | null
        }
        Update: {
          created_at?: string | null
          id?: string
          page_path?: string
          page_title?: string | null
          referrer?: string | null
          session_id?: string
          user_id?: string | null
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          view_duration?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "page_views_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payouts: {
        Row: {
          amount: number
          created_at: string
          created_by: string | null
          creator_id: string
          currency: string
          id: string
          method: string
          notes: string | null
          paypal_txn_id: string | null
          status: string
        }
        Insert: {
          amount: number
          created_at?: string
          created_by?: string | null
          creator_id: string
          currency: string
          id?: string
          method?: string
          notes?: string | null
          paypal_txn_id?: string | null
          status?: string
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string | null
          creator_id?: string
          currency?: string
          id?: string
          method?: string
          notes?: string | null
          paypal_txn_id?: string | null
          status?: string
        }
        Relationships: []
      }
      paywall_analytics: {
        Row: {
          date: string
          id: string
          paywall_id: string
          subscription_unlocks: number | null
          successful_unlocks: number | null
          tip_unlocks: number | null
          total_tip_revenue: number | null
          unlock_attempts: number | null
          view_count: number | null
        }
        Insert: {
          date?: string
          id?: string
          paywall_id: string
          subscription_unlocks?: number | null
          successful_unlocks?: number | null
          tip_unlocks?: number | null
          total_tip_revenue?: number | null
          unlock_attempts?: number | null
          view_count?: number | null
        }
        Update: {
          date?: string
          id?: string
          paywall_id?: string
          subscription_unlocks?: number | null
          successful_unlocks?: number | null
          tip_unlocks?: number | null
          total_tip_revenue?: number | null
          unlock_attempts?: number | null
          view_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "paywall_analytics_paywall_id_fkey"
            columns: ["paywall_id"]
            isOneToOne: false
            referencedRelation: "content_paywalls"
            referencedColumns: ["id"]
          },
        ]
      }
      permission_change_logs: {
        Row: {
          actor_user_id: string
          after_state: Json
          before_state: Json
          change_type: string
          id: number
          occurred_at: string
          signature: string
          target_user_id: string
        }
        Insert: {
          actor_user_id: string
          after_state?: Json
          before_state?: Json
          change_type: string
          id?: number
          occurred_at?: string
          signature: string
          target_user_id: string
        }
        Update: {
          actor_user_id?: string
          after_state?: Json
          before_state?: Json
          change_type?: string
          id?: number
          occurred_at?: string
          signature?: string
          target_user_id?: string
        }
        Relationships: []
      }
      pii_detection_logs: {
        Row: {
          action_taken: string
          confidence_score: number
          content_id: string
          content_type: string
          created_at: string
          detected_types: string[]
          id: number
          user_id: string | null
        }
        Insert: {
          action_taken: string
          confidence_score: number
          content_id: string
          content_type: string
          created_at?: string
          detected_types: string[]
          id?: number
          user_id?: string | null
        }
        Update: {
          action_taken?: string
          confidence_score?: number
          content_id?: string
          content_type?: string
          created_at?: string
          detected_types?: string[]
          id?: number
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pii_detection_logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_fee_configs: {
        Row: {
          created_at: string
          created_by: string | null
          effective_date: string
          fee_percentage: number
          id: string
          is_active: boolean
          maximum_fee: number
          minimum_fee: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          effective_date?: string
          fee_percentage: number
          id?: string
          is_active?: boolean
          maximum_fee?: number
          minimum_fee?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          effective_date?: string
          fee_percentage?: number
          id?: string
          is_active?: boolean
          maximum_fee?: number
          minimum_fee?: number
          updated_at?: string
        }
        Relationships: []
      }
      post_comments: {
        Row: {
          content: string
          created_at: string
          id: string
          parent_comment_id: string | null
          post_id: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          parent_comment_id?: string | null
          post_id: string
          user_id?: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          parent_comment_id?: string | null
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_comments_parent_comment_id_fkey"
            columns: ["parent_comment_id"]
            isOneToOne: false
            referencedRelation: "comment_stats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_comments_parent_comment_id_fkey"
            columns: ["parent_comment_id"]
            isOneToOne: false
            referencedRelation: "post_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_comments_parent_comment_id_fkey"
            columns: ["parent_comment_id"]
            isOneToOne: false
            referencedRelation: "post_comments_with_replies"
            referencedColumns: ["id"]
          },
        ]
      }
      post_likes: {
        Row: {
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          post_id: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: []
      }
      post_purchases: {
        Row: {
          amount_paid: number
          created_at: string
          currency: string
          id: string
          post_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          amount_paid: number
          created_at?: string
          currency?: string
          id?: string
          post_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount_paid?: number
          created_at?: string
          currency?: string
          id?: string
          post_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_purchases_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "post_analytics_summary"
            referencedColumns: ["post_id"]
          },
          {
            foreignKeyName: "post_purchases_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_purchases_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "safety_net_reviews"
            referencedColumns: ["id"]
          },
        ]
      }
      post_views: {
        Row: {
          country: string | null
          created_at: string
          device_type: string | null
          id: string
          post_id: string
          referrer: string | null
          session_id: string | null
          user_id: string | null
          view_duration: number | null
        }
        Insert: {
          country?: string | null
          created_at?: string
          device_type?: string | null
          id?: string
          post_id: string
          referrer?: string | null
          session_id?: string | null
          user_id?: string | null
          view_duration?: number | null
        }
        Update: {
          country?: string | null
          created_at?: string
          device_type?: string | null
          id?: string
          post_id?: string
          referrer?: string | null
          session_id?: string | null
          user_id?: string | null
          view_duration?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "post_views_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "post_analytics_summary"
            referencedColumns: ["post_id"]
          },
          {
            foreignKeyName: "post_views_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_views_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "safety_net_reviews"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          auto_approved: boolean | null
          caption: string | null
          comments_count: number | null
          content_text: string | null
          created_at: string
          free_preview: boolean | null
          hashtags: string[] | null
          id: string
          include_in_subscription: boolean | null
          is_premium: boolean | null
          likes_count: number | null
          location: string | null
          media_types: string[] | null
          media_urls: string[] | null
          moderation_notes: string | null
          moderation_status: string | null
          pay_per_post_price: number | null
          preview_length: number | null
          safety_net_reason: string | null
          scheduled_at: string | null
          subscription_tier: string | null
          tips_amount: number | null
          tips_count: number | null
          updated_at: string
          user_id: string
          views_count: number | null
        }
        Insert: {
          auto_approved?: boolean | null
          caption?: string | null
          comments_count?: number | null
          content_text?: string | null
          created_at?: string
          free_preview?: boolean | null
          hashtags?: string[] | null
          id?: string
          include_in_subscription?: boolean | null
          is_premium?: boolean | null
          likes_count?: number | null
          location?: string | null
          media_types?: string[] | null
          media_urls?: string[] | null
          moderation_notes?: string | null
          moderation_status?: string | null
          pay_per_post_price?: number | null
          preview_length?: number | null
          safety_net_reason?: string | null
          scheduled_at?: string | null
          subscription_tier?: string | null
          tips_amount?: number | null
          tips_count?: number | null
          updated_at?: string
          user_id: string
          views_count?: number | null
        }
        Update: {
          auto_approved?: boolean | null
          caption?: string | null
          comments_count?: number | null
          content_text?: string | null
          created_at?: string
          free_preview?: boolean | null
          hashtags?: string[] | null
          id?: string
          include_in_subscription?: boolean | null
          is_premium?: boolean | null
          likes_count?: number | null
          location?: string | null
          media_types?: string[] | null
          media_urls?: string[] | null
          moderation_notes?: string | null
          moderation_status?: string | null
          pay_per_post_price?: number | null
          preview_length?: number | null
          safety_net_reason?: string | null
          scheduled_at?: string | null
          subscription_tier?: string | null
          tips_amount?: number | null
          tips_count?: number | null
          updated_at?: string
          user_id?: string
          views_count?: number | null
        }
        Relationships: []
      }
      premium_disputes: {
        Row: {
          category: string
          created_at: string
          evidence: string[] | null
          id: string
          post_id: string
          reason: string
          resolution: string | null
          resolved_at: string | null
          resolved_by: string | null
          status: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          category: string
          created_at?: string
          evidence?: string[] | null
          id?: string
          post_id: string
          reason: string
          resolution?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string
          created_at?: string
          evidence?: string[] | null
          id?: string
          post_id?: string
          reason?: string
          resolution?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "premium_disputes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "post_analytics_summary"
            referencedColumns: ["post_id"]
          },
          {
            foreignKeyName: "premium_disputes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "premium_disputes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "safety_net_reviews"
            referencedColumns: ["id"]
          },
        ]
      }
      premium_post_audit_log: {
        Row: {
          action: string
          created_at: string | null
          details: Json | null
          id: string
          ip_address: unknown | null
          post_id: string | null
          user_agent: string | null
          user_id: string
        }
        Insert: {
          action: string
          created_at?: string | null
          details?: Json | null
          id?: string
          ip_address?: unknown | null
          post_id?: string | null
          user_agent?: string | null
          user_id: string
        }
        Update: {
          action?: string
          created_at?: string | null
          details?: Json | null
          id?: string
          ip_address?: unknown | null
          post_id?: string | null
          user_agent?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "premium_post_audit_log_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "post_analytics_summary"
            referencedColumns: ["post_id"]
          },
          {
            foreignKeyName: "premium_post_audit_log_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "premium_post_audit_log_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "safety_net_reviews"
            referencedColumns: ["id"]
          },
        ]
      }
      premium_refunds: {
        Row: {
          created_at: string
          currency: string
          id: string
          post_id: string
          processed_at: string | null
          processed_by: string | null
          reason: string
          refund_amount: number
          rejection_reason: string | null
          status: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          currency?: string
          id?: string
          post_id: string
          processed_at?: string | null
          processed_by?: string | null
          reason: string
          refund_amount: number
          rejection_reason?: string | null
          status?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          currency?: string
          id?: string
          post_id?: string
          processed_at?: string | null
          processed_by?: string | null
          reason?: string
          refund_amount?: number
          rejection_reason?: string | null
          status?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "premium_refunds_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "post_analytics_summary"
            referencedColumns: ["post_id"]
          },
          {
            foreignKeyName: "premium_refunds_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "premium_refunds_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "safety_net_reviews"
            referencedColumns: ["id"]
          },
        ]
      }
      pricing_templates: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          name: string
          price: number
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          name: string
          price: number
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          name?: string
          price?: number
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      privacy_settings: {
        Row: {
          allow_analytics: boolean
          allow_comments: string
          allow_data_collection: boolean
          allow_friend_requests: boolean
          allow_marketing: boolean
          allow_messages: string
          allow_shares: string
          allow_tagging: boolean
          created_at: string
          id: string
          profile_visibility: string
          show_birthday: boolean
          show_email: boolean
          show_in_search: boolean
          show_last_seen: boolean
          show_location: boolean
          show_online_status: boolean
          show_phone: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          allow_analytics?: boolean
          allow_comments?: string
          allow_data_collection?: boolean
          allow_friend_requests?: boolean
          allow_marketing?: boolean
          allow_messages?: string
          allow_shares?: string
          allow_tagging?: boolean
          created_at?: string
          id: string
          profile_visibility?: string
          show_birthday?: boolean
          show_email?: boolean
          show_in_search?: boolean
          show_last_seen?: boolean
          show_location?: boolean
          show_online_status?: boolean
          show_phone?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          allow_analytics?: boolean
          allow_comments?: string
          allow_data_collection?: boolean
          allow_friend_requests?: boolean
          allow_marketing?: boolean
          allow_messages?: string
          allow_shares?: string
          allow_tagging?: boolean
          created_at?: string
          id?: string
          profile_visibility?: string
          show_birthday?: boolean
          show_email?: boolean
          show_in_search?: boolean
          show_last_seen?: boolean
          show_location?: boolean
          show_online_status?: boolean
          show_phone?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "privacy_settings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_photo_views: {
        Row: {
          created_at: string | null
          id: string
          last_viewed_at: string | null
          photo_url: string
          updated_at: string | null
          user_id: string
          view_count: number
        }
        Insert: {
          created_at?: string | null
          id?: string
          last_viewed_at?: string | null
          photo_url: string
          updated_at?: string | null
          user_id: string
          view_count?: number
        }
        Update: {
          created_at?: string | null
          id?: string
          last_viewed_at?: string | null
          photo_url?: string
          updated_at?: string | null
          user_id?: string
          view_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "profile_photo_views_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_views: {
        Row: {
          id: string
          ip_address: unknown | null
          profile_user_id: string
          user_agent: string | null
          viewed_at: string
          viewer_user_id: string | null
        }
        Insert: {
          id?: string
          ip_address?: unknown | null
          profile_user_id: string
          user_agent?: string | null
          viewed_at?: string
          viewer_user_id?: string | null
        }
        Update: {
          id?: string
          ip_address?: unknown | null
          profile_user_id?: string
          user_agent?: string | null
          viewed_at?: string
          viewer_user_id?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          banner_url: string | null
          bio: string | null
          coin_balance: number | null
          created_at: string
          creator_mode_status: string | null
          date_of_birth: string | null
          display_name: string
          email: string
          held_balance: number | null
          id: string
          interests: string[] | null
          is_18_content_creator: boolean | null
          is_admin: boolean | null
          is_creator: boolean | null
          is_online: boolean | null
          joined_date: string | null
          last_seen: string | null
          location: string | null
          monthly_subscription_price: number | null
          plan: string
          profession: string[] | null
          show_last_seen: boolean | null
          social_links: Json | null
          subscription_revenue: number | null
          updated_at: string | null
          username: string
        }
        Insert: {
          avatar_url?: string | null
          banner_url?: string | null
          bio?: string | null
          coin_balance?: number | null
          created_at?: string
          creator_mode_status?: string | null
          date_of_birth?: string | null
          display_name: string
          email: string
          held_balance?: number | null
          id: string
          interests?: string[] | null
          is_18_content_creator?: boolean | null
          is_admin?: boolean | null
          is_creator?: boolean | null
          is_online?: boolean | null
          joined_date?: string | null
          last_seen?: string | null
          location?: string | null
          monthly_subscription_price?: number | null
          plan?: string
          profession?: string[] | null
          show_last_seen?: boolean | null
          social_links?: Json | null
          subscription_revenue?: number | null
          updated_at?: string | null
          username: string
        }
        Update: {
          avatar_url?: string | null
          banner_url?: string | null
          bio?: string | null
          coin_balance?: number | null
          created_at?: string
          creator_mode_status?: string | null
          date_of_birth?: string | null
          display_name?: string
          email?: string
          held_balance?: number | null
          id?: string
          interests?: string[] | null
          is_18_content_creator?: boolean | null
          is_admin?: boolean | null
          is_creator?: boolean | null
          is_online?: boolean | null
          joined_date?: string | null
          last_seen?: string | null
          location?: string | null
          monthly_subscription_price?: number | null
          plan?: string
          profession?: string[] | null
          show_last_seen?: boolean | null
          social_links?: Json | null
          subscription_revenue?: number | null
          updated_at?: string | null
          username?: string
        }
        Relationships: []
      }
      refund_requests: {
        Row: {
          admin_notes: string | null
          amount_paid: number
          created_at: string
          id: string
          post_id: string
          processed_at: string | null
          processed_by: string | null
          reason: string
          screenshot_url: string | null
          status: string | null
          transaction_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          admin_notes?: string | null
          amount_paid: number
          created_at?: string
          id?: string
          post_id: string
          processed_at?: string | null
          processed_by?: string | null
          reason: string
          screenshot_url?: string | null
          status?: string | null
          transaction_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_notes?: string | null
          amount_paid?: number
          created_at?: string
          id?: string
          post_id?: string
          processed_at?: string | null
          processed_by?: string | null
          reason?: string
          screenshot_url?: string | null
          status?: string | null
          transaction_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "refund_requests_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "post_analytics_summary"
            referencedColumns: ["post_id"]
          },
          {
            foreignKeyName: "refund_requests_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refund_requests_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "safety_net_reviews"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refund_requests_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      revenue_goals: {
        Row: {
          created_at: string | null
          current_monthly_revenue: number | null
          current_yearly_revenue: number | null
          enable_notifications: boolean | null
          id: string
          monthly_goal: number | null
          updated_at: string | null
          user_id: string
          yearly_goal: number | null
        }
        Insert: {
          created_at?: string | null
          current_monthly_revenue?: number | null
          current_yearly_revenue?: number | null
          enable_notifications?: boolean | null
          id?: string
          monthly_goal?: number | null
          updated_at?: string | null
          user_id: string
          yearly_goal?: number | null
        }
        Update: {
          created_at?: string | null
          current_monthly_revenue?: number | null
          current_yearly_revenue?: number | null
          enable_notifications?: boolean | null
          id?: string
          monthly_goal?: number | null
          updated_at?: string | null
          user_id?: string
          yearly_goal?: number | null
        }
        Relationships: []
      }
      safety_checks: {
        Row: {
          check_type: string
          completed_at: string | null
          created_at: string
          emergency_contact_notified: boolean
          id: string
          response: string | null
          scheduled_for: string
          status: string
          user_id: string
        }
        Insert: {
          check_type: string
          completed_at?: string | null
          created_at?: string
          emergency_contact_notified?: boolean
          id: string
          response?: string | null
          scheduled_for: string
          status?: string
          user_id: string
        }
        Update: {
          check_type?: string
          completed_at?: string | null
          created_at?: string
          emergency_contact_notified?: boolean
          id?: string
          response?: string | null
          scheduled_for?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "safety_checks_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      safety_incidents: {
        Row: {
          assigned_to: string | null
          created_at: string
          description: string
          evidence: string[] | null
          id: string
          incident_type: string
          priority: string
          reported_at: string
          resolution: string | null
          resolved_at: string | null
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          assigned_to?: string | null
          created_at?: string
          description: string
          evidence?: string[] | null
          id: string
          incident_type: string
          priority?: string
          reported_at?: string
          resolution?: string | null
          resolved_at?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          assigned_to?: string | null
          created_at?: string
          description?: string
          evidence?: string[] | null
          id?: string
          incident_type?: string
          priority?: string
          reported_at?: string
          resolution?: string | null
          resolved_at?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "safety_incidents_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "safety_incidents_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      safety_notifications: {
        Row: {
          contact_id: string
          id: string
          incident_id: string | null
          notification_type: string
          sent_at: string
          status: string
          user_id: string
        }
        Insert: {
          contact_id: string
          id: string
          incident_id?: string | null
          notification_type: string
          sent_at?: string
          status?: string
          user_id: string
        }
        Update: {
          contact_id?: string
          id?: string
          incident_id?: string | null
          notification_type?: string
          sent_at?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "safety_notifications_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "emergency_contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "safety_notifications_incident_id_fkey"
            columns: ["incident_id"]
            isOneToOne: false
            referencedRelation: "safety_incidents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "safety_notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      safety_score_logs: {
        Row: {
          change: number
          created_at: string
          id: string
          new_score: number
          previous_score: number
          reason: string
          user_id: string
        }
        Insert: {
          change: number
          created_at?: string
          id: string
          new_score: number
          previous_score: number
          reason: string
          user_id: string
        }
        Update: {
          change?: number
          created_at?: string
          id?: string
          new_score?: number
          previous_score?: number
          reason?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "safety_score_logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      secure_sessions: {
        Row: {
          created_at: string
          device_info: string
          encrypted_token: string
          expires_at: string
          id: string
          ip_address: unknown
          last_used: string
          user_id: string
        }
        Insert: {
          created_at?: string
          device_info: string
          encrypted_token: string
          expires_at: string
          id: string
          ip_address: unknown
          last_used?: string
          user_id: string
        }
        Update: {
          created_at?: string
          device_info?: string
          encrypted_token?: string
          expires_at?: string
          id?: string
          ip_address?: unknown
          last_used?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "secure_sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      security_events: {
        Row: {
          created_at: string | null
          details: Json | null
          event_type: string
          id: string
          ip_address: unknown | null
          resolved: boolean | null
          resolved_at: string | null
          resolved_by: string | null
          severity: string
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          details?: Json | null
          event_type: string
          id?: string
          ip_address?: unknown | null
          resolved?: boolean | null
          resolved_at?: string | null
          resolved_by?: string | null
          severity: string
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          details?: Json | null
          event_type?: string
          id?: string
          ip_address?: unknown | null
          resolved?: boolean | null
          resolved_at?: string | null
          resolved_by?: string | null
          severity?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "security_events_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      sms_2fa_codes: {
        Row: {
          code: string
          created_at: string
          expires_at: string
          id: number
          phone_number: string
          used: boolean
          user_id: string
        }
        Insert: {
          code: string
          created_at?: string
          expires_at: string
          id?: number
          phone_number: string
          used?: boolean
          user_id: string
        }
        Update: {
          code?: string
          created_at?: string
          expires_at?: string
          id?: number
          phone_number?: string
          used?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sms_2fa_codes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      subscription_sales: {
        Row: {
          created_at: string | null
          creator_id: string
          description: string | null
          discount_percent: number
          end_at: string
          id: string
          is_active: boolean | null
          name: string
          start_at: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          creator_id: string
          description?: string | null
          discount_percent: number
          end_at: string
          id?: string
          is_active?: boolean | null
          name: string
          start_at: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          creator_id?: string
          description?: string | null
          discount_percent?: number
          end_at?: string
          id?: string
          is_active?: boolean | null
          name?: string
          start_at?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "subscription_sales_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          billing_cycle: string | null
          cancelled_at: string | null
          created_at: string | null
          creator_id: string
          ends_at: string | null
          id: string
          price: number
          started_at: string | null
          status: string
          stripe_subscription_id: string | null
          subscriber_id: string
          updated_at: string | null
        }
        Insert: {
          billing_cycle?: string | null
          cancelled_at?: string | null
          created_at?: string | null
          creator_id: string
          ends_at?: string | null
          id?: string
          price: number
          started_at?: string | null
          status?: string
          stripe_subscription_id?: string | null
          subscriber_id: string
          updated_at?: string | null
        }
        Update: {
          billing_cycle?: string | null
          cancelled_at?: string | null
          created_at?: string | null
          creator_id?: string
          ends_at?: string | null
          id?: string
          price?: number
          started_at?: string | null
          status?: string
          stripe_subscription_id?: string | null
          subscriber_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_subscriber_id_fkey"
            columns: ["subscriber_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      threat_intelligence_data: {
        Row: {
          asn: string | null
          city: string | null
          confidence: number | null
          country: string | null
          country_code: string | null
          created_at: string | null
          first_seen: string | null
          id: string
          ip_address: unknown
          is_botnet: boolean | null
          is_brute_force: boolean | null
          is_ddos: boolean | null
          is_malware: boolean | null
          is_phishing: boolean | null
          is_proxy: boolean | null
          is_scanning: boolean | null
          is_spam: boolean | null
          is_tor: boolean | null
          is_vpn: boolean | null
          isp: string | null
          last_seen: string | null
          latitude: number | null
          longitude: number | null
          organization: string | null
          region: string | null
          region_code: string | null
          reputation: number | null
          sources: string[] | null
          threat_level: string
          threat_types: string[] | null
          timezone: string | null
          updated_at: string | null
        }
        Insert: {
          asn?: string | null
          city?: string | null
          confidence?: number | null
          country?: string | null
          country_code?: string | null
          created_at?: string | null
          first_seen?: string | null
          id?: string
          ip_address: unknown
          is_botnet?: boolean | null
          is_brute_force?: boolean | null
          is_ddos?: boolean | null
          is_malware?: boolean | null
          is_phishing?: boolean | null
          is_proxy?: boolean | null
          is_scanning?: boolean | null
          is_spam?: boolean | null
          is_tor?: boolean | null
          is_vpn?: boolean | null
          isp?: string | null
          last_seen?: string | null
          latitude?: number | null
          longitude?: number | null
          organization?: string | null
          region?: string | null
          region_code?: string | null
          reputation?: number | null
          sources?: string[] | null
          threat_level: string
          threat_types?: string[] | null
          timezone?: string | null
          updated_at?: string | null
        }
        Update: {
          asn?: string | null
          city?: string | null
          confidence?: number | null
          country?: string | null
          country_code?: string | null
          created_at?: string | null
          first_seen?: string | null
          id?: string
          ip_address?: unknown
          is_botnet?: boolean | null
          is_brute_force?: boolean | null
          is_ddos?: boolean | null
          is_malware?: boolean | null
          is_phishing?: boolean | null
          is_proxy?: boolean | null
          is_scanning?: boolean | null
          is_spam?: boolean | null
          is_tor?: boolean | null
          is_vpn?: boolean | null
          isp?: string | null
          last_seen?: string | null
          latitude?: number | null
          longitude?: number | null
          organization?: string | null
          region?: string | null
          region_code?: string | null
          reputation?: number | null
          sources?: string[] | null
          threat_level?: string
          threat_types?: string[] | null
          timezone?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      tiphighlights: {
        Row: {
          aspect_ratio: string | null
          category: string | null
          comments_count: number | null
          created_at: string | null
          description: string | null
          display_order: number | null
          duration: number | null
          expiration_date: string | null
          file_name: string | null
          file_size: number | null
          id: string
          is_featured: boolean | null
          is_pinned: boolean | null
          is_private: boolean | null
          likes_count: number | null
          original_source: string | null
          resolution: string | null
          source_platform: string | null
          thumbnail_url: string | null
          tips_received: number | null
          title: string
          updated_at: string | null
          user_id: string
          video_format: string | null
          video_url: string
          views_count: number | null
        }
        Insert: {
          aspect_ratio?: string | null
          category?: string | null
          comments_count?: number | null
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          duration?: number | null
          expiration_date?: string | null
          file_name?: string | null
          file_size?: number | null
          id?: string
          is_featured?: boolean | null
          is_pinned?: boolean | null
          is_private?: boolean | null
          likes_count?: number | null
          original_source?: string | null
          resolution?: string | null
          source_platform?: string | null
          thumbnail_url?: string | null
          tips_received?: number | null
          title: string
          updated_at?: string | null
          user_id: string
          video_format?: string | null
          video_url: string
          views_count?: number | null
        }
        Update: {
          aspect_ratio?: string | null
          category?: string | null
          comments_count?: number | null
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          duration?: number | null
          expiration_date?: string | null
          file_name?: string | null
          file_size?: number | null
          id?: string
          is_featured?: boolean | null
          is_pinned?: boolean | null
          is_private?: boolean | null
          likes_count?: number | null
          original_source?: string | null
          resolution?: string | null
          source_platform?: string | null
          thumbnail_url?: string | null
          tips_received?: number | null
          title?: string
          updated_at?: string | null
          user_id?: string
          video_format?: string | null
          video_url?: string
          views_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "tiphighlights_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      tiphighlights_categories: {
        Row: {
          created_at: string | null
          description: string | null
          display_order: number | null
          id: string
          is_default: boolean | null
          name: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          id?: string
          is_default?: boolean | null
          name: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          id?: string
          is_default?: boolean | null
          name?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tiphighlights_categories_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      tiphighlights_comments: {
        Row: {
          content: string
          created_at: string | null
          highlight_id: string
          id: string
          likes_count: number | null
          parent_comment_id: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string | null
          highlight_id: string
          id?: string
          likes_count?: number | null
          parent_comment_id?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string | null
          highlight_id?: string
          id?: string
          likes_count?: number | null
          parent_comment_id?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tiphighlights_comments_highlight_id_fkey"
            columns: ["highlight_id"]
            isOneToOne: false
            referencedRelation: "tiphighlights"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tiphighlights_comments_parent_comment_id_fkey"
            columns: ["parent_comment_id"]
            isOneToOne: false
            referencedRelation: "tiphighlights_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tiphighlights_comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      tiphighlights_likes: {
        Row: {
          created_at: string | null
          highlight_id: string
          id: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          highlight_id: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          highlight_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tiphighlights_likes_highlight_id_fkey"
            columns: ["highlight_id"]
            isOneToOne: false
            referencedRelation: "tiphighlights"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tiphighlights_likes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      tiphighlights_tips: {
        Row: {
          amount: number
          created_at: string | null
          highlight_id: string
          id: string
          message: string | null
          recipient_id: string
          sender_id: string
        }
        Insert: {
          amount: number
          created_at?: string | null
          highlight_id: string
          id?: string
          message?: string | null
          recipient_id: string
          sender_id: string
        }
        Update: {
          amount?: number
          created_at?: string | null
          highlight_id?: string
          id?: string
          message?: string | null
          recipient_id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tiphighlights_tips_highlight_id_fkey"
            columns: ["highlight_id"]
            isOneToOne: false
            referencedRelation: "tiphighlights"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tiphighlights_tips_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tiphighlights_tips_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      tipsnaps: {
        Row: {
          aspect_ratio: string | null
          comments_count: number | null
          created_at: string | null
          description: string | null
          duration: number | null
          file_size: number | null
          hashtags: string[] | null
          id: string
          is_private: boolean | null
          likes_count: number | null
          location: string | null
          music_track: string | null
          original_source: string | null
          resolution: string | null
          shares_count: number | null
          source_platform: string | null
          thumbnail_url: string | null
          tips_received: number | null
          title: string
          updated_at: string | null
          user_id: string
          video_format: string | null
          video_url: string
          views_count: number | null
        }
        Insert: {
          aspect_ratio?: string | null
          comments_count?: number | null
          created_at?: string | null
          description?: string | null
          duration?: number | null
          file_size?: number | null
          hashtags?: string[] | null
          id?: string
          is_private?: boolean | null
          likes_count?: number | null
          location?: string | null
          music_track?: string | null
          original_source?: string | null
          resolution?: string | null
          shares_count?: number | null
          source_platform?: string | null
          thumbnail_url?: string | null
          tips_received?: number | null
          title: string
          updated_at?: string | null
          user_id: string
          video_format?: string | null
          video_url: string
          views_count?: number | null
        }
        Update: {
          aspect_ratio?: string | null
          comments_count?: number | null
          created_at?: string | null
          description?: string | null
          duration?: number | null
          file_size?: number | null
          hashtags?: string[] | null
          id?: string
          is_private?: boolean | null
          likes_count?: number | null
          location?: string | null
          music_track?: string | null
          original_source?: string | null
          resolution?: string | null
          shares_count?: number | null
          source_platform?: string | null
          thumbnail_url?: string | null
          tips_received?: number | null
          title?: string
          updated_at?: string | null
          user_id?: string
          video_format?: string | null
          video_url?: string
          views_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "tipsnaps_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      tipsnaps_comment_likes: {
        Row: {
          comment_id: string
          created_at: string | null
          id: string
          user_id: string
        }
        Insert: {
          comment_id: string
          created_at?: string | null
          id?: string
          user_id: string
        }
        Update: {
          comment_id?: string
          created_at?: string | null
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tipsnaps_comment_likes_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "tipsnaps_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tipsnaps_comment_likes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      tipsnaps_comments: {
        Row: {
          content: string
          created_at: string | null
          id: string
          likes_count: number | null
          parent_comment_id: string | null
          tipsnap_id: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string | null
          id?: string
          likes_count?: number | null
          parent_comment_id?: string | null
          tipsnap_id: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string | null
          id?: string
          likes_count?: number | null
          parent_comment_id?: string | null
          tipsnap_id?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tipsnaps_comments_parent_comment_id_fkey"
            columns: ["parent_comment_id"]
            isOneToOne: false
            referencedRelation: "tipsnaps_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tipsnaps_comments_tipsnap_id_fkey"
            columns: ["tipsnap_id"]
            isOneToOne: false
            referencedRelation: "tipsnaps"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tipsnaps_comments_tipsnap_id_fkey"
            columns: ["tipsnap_id"]
            isOneToOne: false
            referencedRelation: "tipsnaps_tips_analytics"
            referencedColumns: ["tipsnap_id"]
          },
          {
            foreignKeyName: "tipsnaps_comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      tipsnaps_likes: {
        Row: {
          created_at: string | null
          id: string
          tipsnap_id: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          tipsnap_id: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          tipsnap_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tipsnaps_likes_tipsnap_id_fkey"
            columns: ["tipsnap_id"]
            isOneToOne: false
            referencedRelation: "tipsnaps"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tipsnaps_likes_tipsnap_id_fkey"
            columns: ["tipsnap_id"]
            isOneToOne: false
            referencedRelation: "tipsnaps_tips_analytics"
            referencedColumns: ["tipsnap_id"]
          },
          {
            foreignKeyName: "tipsnaps_likes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      tipsnaps_tips: {
        Row: {
          amount: number
          created_at: string | null
          id: string
          message: string | null
          recipient_id: string
          sender_id: string
          tipsnap_id: string
        }
        Insert: {
          amount: number
          created_at?: string | null
          id?: string
          message?: string | null
          recipient_id: string
          sender_id: string
          tipsnap_id: string
        }
        Update: {
          amount?: number
          created_at?: string | null
          id?: string
          message?: string | null
          recipient_id?: string
          sender_id?: string
          tipsnap_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tipsnaps_tips_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tipsnaps_tips_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tipsnaps_tips_tipsnap_id_fkey"
            columns: ["tipsnap_id"]
            isOneToOne: false
            referencedRelation: "tipsnaps"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tipsnaps_tips_tipsnap_id_fkey"
            columns: ["tipsnap_id"]
            isOneToOne: false
            referencedRelation: "tipsnaps_tips_analytics"
            referencedColumns: ["tipsnap_id"]
          },
        ]
      }
      tipsnaps_views: {
        Row: {
          created_at: string | null
          id: string
          ip_address: unknown | null
          tipsnap_id: string
          user_agent: string | null
          user_id: string | null
          view_duration: number | null
          watched_to_end: boolean | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          ip_address?: unknown | null
          tipsnap_id: string
          user_agent?: string | null
          user_id?: string | null
          view_duration?: number | null
          watched_to_end?: boolean | null
        }
        Update: {
          created_at?: string | null
          id?: string
          ip_address?: unknown | null
          tipsnap_id?: string
          user_agent?: string | null
          user_id?: string | null
          view_duration?: number | null
          watched_to_end?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "tipsnaps_views_tipsnap_id_fkey"
            columns: ["tipsnap_id"]
            isOneToOne: false
            referencedRelation: "tipsnaps"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tipsnaps_views_tipsnap_id_fkey"
            columns: ["tipsnap_id"]
            isOneToOne: false
            referencedRelation: "tipsnaps_tips_analytics"
            referencedColumns: ["tipsnap_id"]
          },
          {
            foreignKeyName: "tipsnaps_views_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      transaction_audit_log: {
        Row: {
          action: string
          admin_id: string | null
          created_at: string | null
          details: Json | null
          id: string
          ip_address: unknown | null
          transaction_id: string | null
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          admin_id?: string | null
          created_at?: string | null
          details?: Json | null
          id?: string
          ip_address?: unknown | null
          transaction_id?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          admin_id?: string | null
          created_at?: string | null
          details?: Json | null
          id?: string
          ip_address?: unknown | null
          transaction_id?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "transaction_audit_log_admin_id_fkey"
            columns: ["admin_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      transaction_ledger: {
        Row: {
          account_type: string
          balance_after: number
          created_at: string | null
          credit_amount: number | null
          debit_amount: number | null
          description: string | null
          id: string
          transaction_id: string | null
          user_id: string | null
        }
        Insert: {
          account_type: string
          balance_after: number
          created_at?: string | null
          credit_amount?: number | null
          debit_amount?: number | null
          description?: string | null
          id?: string
          transaction_id?: string | null
          user_id?: string | null
        }
        Update: {
          account_type?: string
          balance_after?: number
          created_at?: string | null
          credit_amount?: number | null
          debit_amount?: number | null
          description?: string | null
          id?: string
          transaction_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "transaction_ledger_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "financial_transactions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transaction_ledger_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      transaction_limits: {
        Row: {
          created_at: string | null
          id: string
          limit_amount: number
          limit_exceeded: boolean | null
          period_end: string
          period_start: string
          period_type: string
          total_spent: number | null
          transaction_count: number | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          limit_amount: number
          limit_exceeded?: boolean | null
          period_end: string
          period_start: string
          period_type: string
          total_spent?: number | null
          transaction_count?: number | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          limit_amount?: number
          limit_exceeded?: boolean | null
          period_end?: string
          period_start?: string
          period_type?: string
          total_spent?: number | null
          transaction_count?: number | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "transaction_limits_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      transactions: {
        Row: {
          amount: number
          created_at: string | null
          currency: string | null
          description: string | null
          id: string
          metadata: Json | null
          net_amount: number | null
          platform_fee: number | null
          recipient_id: string | null
          related_post_id: string | null
          related_subscription_id: string | null
          sender_id: string | null
          status: string | null
          stripe_payment_intent_id: string | null
          type: string
          updated_at: string | null
        }
        Insert: {
          amount: number
          created_at?: string | null
          currency?: string | null
          description?: string | null
          id?: string
          metadata?: Json | null
          net_amount?: number | null
          platform_fee?: number | null
          recipient_id?: string | null
          related_post_id?: string | null
          related_subscription_id?: string | null
          sender_id?: string | null
          status?: string | null
          stripe_payment_intent_id?: string | null
          type: string
          updated_at?: string | null
        }
        Update: {
          amount?: number
          created_at?: string | null
          currency?: string | null
          description?: string | null
          id?: string
          metadata?: Json | null
          net_amount?: number | null
          platform_fee?: number | null
          recipient_id?: string | null
          related_post_id?: string | null
          related_subscription_id?: string | null
          sender_id?: string | null
          status?: string | null
          stripe_payment_intent_id?: string | null
          type?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "transactions_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_related_subscription_id_fkey"
            columns: ["related_subscription_id"]
            isOneToOne: false
            referencedRelation: "subscriptions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      trust_scores: {
        Row: {
          factors: Json
          id: string
          last_updated: string
          level: string
          score: number
          user_id: string
        }
        Insert: {
          factors?: Json
          id: string
          last_updated?: string
          level?: string
          score?: number
          user_id: string
        }
        Update: {
          factors?: Json
          id?: string
          last_updated?: string
          level?: string
          score?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trust_scores_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      trusted_devices: {
        Row: {
          created_at: string
          device_id: string
          device_name: string | null
          id: number
          last_used: string
          user_id: string
        }
        Insert: {
          created_at?: string
          device_id: string
          device_name?: string | null
          id?: number
          last_used?: string
          user_id: string
        }
        Update: {
          created_at?: string
          device_id?: string
          device_name?: string | null
          id?: number
          last_used?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trusted_devices_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      twofa_attempts: {
        Row: {
          attempt_type: string
          attempted_at: string
          id: number
          ip_address: unknown | null
          success: boolean
          user_agent: string | null
          user_id: string
        }
        Insert: {
          attempt_type: string
          attempted_at?: string
          id?: number
          ip_address?: unknown | null
          success: boolean
          user_agent?: string | null
          user_id: string
        }
        Update: {
          attempt_type?: string
          attempted_at?: string
          id?: number
          ip_address?: unknown | null
          success?: boolean
          user_agent?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "twofa_attempts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      twofa_recovery_tokens: {
        Row: {
          created_at: string
          expires_at: string
          id: number
          reason: string
          token: string
          used: boolean
          used_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          expires_at: string
          id?: number
          reason: string
          token: string
          used?: boolean
          used_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: number
          reason?: string
          token?: string
          used?: boolean
          used_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "twofa_recovery_tokens_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      typing_indicators: {
        Row: {
          conversation_id: string
          id: string
          is_typing: boolean | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          conversation_id: string
          id?: string
          is_typing?: boolean | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          conversation_id?: string
          id?: string
          is_typing?: boolean | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "typing_indicators_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversation_summaries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "typing_indicators_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "typing_indicators_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_2fa_settings: {
        Row: {
          backup_codes: string[] | null
          created_at: string
          id: number
          is_enabled: boolean
          last_used_backup_code: string | null
          totp_secret: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          backup_codes?: string[] | null
          created_at?: string
          id?: number
          is_enabled?: boolean
          last_used_backup_code?: string | null
          totp_secret?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          backup_codes?: string[] | null
          created_at?: string
          id?: number
          is_enabled?: boolean
          last_used_backup_code?: string | null
          totp_secret?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_2fa_settings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_banner_purchases: {
        Row: {
          banner_id: string
          id: string
          price_paid: number
          purchased_at: string | null
          user_id: string
        }
        Insert: {
          banner_id: string
          id?: string
          price_paid?: number
          purchased_at?: string | null
          user_id: string
        }
        Update: {
          banner_id?: string
          id?: string
          price_paid?: number
          purchased_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_banner_purchases_banner_id_fkey"
            columns: ["banner_id"]
            isOneToOne: false
            referencedRelation: "banner_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_banner_purchases_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_behaviors: {
        Row: {
          average_response_time: number | null
          behavior_profile: Json
          created_at: string | null
          device_fingerprint: string | null
          error_rate: number | null
          first_seen: string | null
          id: string
          ip_address: unknown
          is_blocked: boolean | null
          is_bot: boolean | null
          is_suspicious: boolean | null
          last_seen: string | null
          request_count: number | null
          request_frequency: number | null
          risk_score: number | null
          session_id: string
          suspicious_patterns: string[] | null
          updated_at: string | null
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          average_response_time?: number | null
          behavior_profile: Json
          created_at?: string | null
          device_fingerprint?: string | null
          error_rate?: number | null
          first_seen?: string | null
          id?: string
          ip_address: unknown
          is_blocked?: boolean | null
          is_bot?: boolean | null
          is_suspicious?: boolean | null
          last_seen?: string | null
          request_count?: number | null
          request_frequency?: number | null
          risk_score?: number | null
          session_id: string
          suspicious_patterns?: string[] | null
          updated_at?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          average_response_time?: number | null
          behavior_profile?: Json
          created_at?: string | null
          device_fingerprint?: string | null
          error_rate?: number | null
          first_seen?: string | null
          id?: string
          ip_address?: unknown
          is_blocked?: boolean | null
          is_bot?: boolean | null
          is_suspicious?: boolean | null
          last_seen?: string | null
          request_count?: number | null
          request_frequency?: number | null
          risk_score?: number | null
          session_id?: string
          suspicious_patterns?: string[] | null
          updated_at?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      user_blocks: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string | null
          id: string
          type: string | null
        }
        Insert: {
          blocked_id: string
          blocker_id: string
          created_at?: string | null
          id?: string
          type?: string | null
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string | null
          id?: string
          type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "user_blocks_blocked_id_fkey"
            columns: ["blocked_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_blocks_blocker_id_fkey"
            columns: ["blocker_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_location_preferences: {
        Row: {
          id: string
          last_updated: string | null
          selected_city: string | null
          selected_country: string | null
          user_id: string
        }
        Insert: {
          id?: string
          last_updated?: string | null
          selected_city?: string | null
          selected_country?: string | null
          user_id: string
        }
        Update: {
          id?: string
          last_updated?: string | null
          selected_city?: string | null
          selected_country?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_location_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_message_keys: {
        Row: {
          created_at: string
          id: number
          private_key: string
          public_key: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: number
          private_key: string
          public_key: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: number
          private_key?: string
          public_key?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_message_keys_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_reports: {
        Row: {
          action: string | null
          category: string
          content_id: string | null
          content_type: string
          created_at: string
          description: string
          evidence: string[] | null
          id: string
          notes: string | null
          reason: string
          reported_id: string
          reporter_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
        }
        Insert: {
          action?: string | null
          category: string
          content_id?: string | null
          content_type: string
          created_at?: string
          description: string
          evidence?: string[] | null
          id: string
          notes?: string | null
          reason: string
          reported_id: string
          reporter_id: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
        }
        Update: {
          action?: string | null
          category?: string
          content_id?: string | null
          content_type?: string
          created_at?: string
          description?: string
          evidence?: string[] | null
          id?: string
          notes?: string | null
          reason?: string
          reported_id?: string
          reporter_id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_reports_reported_id_fkey"
            columns: ["reported_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_reports_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_safety_profiles: {
        Row: {
          created_at: string
          id: string
          last_safety_check: string
          risk_level: string
          safety_score: number
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id: string
          last_safety_check?: string
          risk_level?: string
          safety_score?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          last_safety_check?: string
          risk_level?: string
          safety_score?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_safety_profiles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_security_audits: {
        Row: {
          audit_data: Json
          completed: boolean
          completed_at: string | null
          created_at: string
          id: number
          user_id: string
        }
        Insert: {
          audit_data?: Json
          completed?: boolean
          completed_at?: string | null
          created_at?: string
          id?: number
          user_id: string
        }
        Update: {
          audit_data?: Json
          completed?: boolean
          completed_at?: string | null
          created_at?: string
          id?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_security_audits_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_security_badges: {
        Row: {
          badge_id: string
          earned_at: string
          id: number
          user_id: string
        }
        Insert: {
          badge_id: string
          earned_at?: string
          id?: number
          user_id: string
        }
        Update: {
          badge_id?: string
          earned_at?: string
          id?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_security_badges_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_warnings: {
        Row: {
          id: string
          issued_at: string
          reason: string
          status: string
          user_id: string
        }
        Insert: {
          id: string
          issued_at?: string
          reason: string
          status?: string
          user_id: string
        }
        Update: {
          id?: string
          issued_at?: string
          reason?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_warnings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      verification_badges: {
        Row: {
          badge_name: string
          badge_type: string
          description: string
          earned_at: string
          expires_at: string | null
          id: string
          is_active: boolean
          user_id: string
        }
        Insert: {
          badge_name: string
          badge_type: string
          description: string
          earned_at?: string
          expires_at?: string | null
          id: string
          is_active?: boolean
          user_id: string
        }
        Update: {
          badge_name?: string
          badge_type?: string
          description?: string
          earned_at?: string
          expires_at?: string | null
          id?: string
          is_active?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "verification_badges_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      verification_documents: {
        Row: {
          document_image: string
          document_number: string
          document_type: string
          expires_at: string | null
          id: string
          rejection_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          submitted_at: string
          user_id: string
        }
        Insert: {
          document_image: string
          document_number: string
          document_type: string
          expires_at?: string | null
          id: string
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          submitted_at?: string
          user_id: string
        }
        Update: {
          document_image?: string
          document_number?: string
          document_type?: string
          expires_at?: string | null
          id?: string
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          submitted_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "verification_documents_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "verification_documents_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      visitor_sessions: {
        Row: {
          city: string | null
          country: string | null
          created_at: string | null
          first_visit_at: string | null
          id: string
          ip_address: unknown | null
          is_bot: boolean | null
          last_visit_at: string | null
          referrer: string | null
          session_id: string
          updated_at: string | null
          user_agent: string | null
          user_id: string | null
          utm_campaign: string | null
          utm_medium: string | null
          utm_source: string | null
          visit_count: number | null
        }
        Insert: {
          city?: string | null
          country?: string | null
          created_at?: string | null
          first_visit_at?: string | null
          id?: string
          ip_address?: unknown | null
          is_bot?: boolean | null
          last_visit_at?: string | null
          referrer?: string | null
          session_id: string
          updated_at?: string | null
          user_agent?: string | null
          user_id?: string | null
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          visit_count?: number | null
        }
        Update: {
          city?: string | null
          country?: string | null
          created_at?: string | null
          first_visit_at?: string | null
          id?: string
          ip_address?: unknown | null
          is_bot?: boolean | null
          last_visit_at?: string | null
          referrer?: string | null
          session_id?: string
          updated_at?: string | null
          user_agent?: string | null
          user_id?: string | null
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          visit_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "visitor_sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      waf_incidents: {
        Row: {
          action: string
          asn: string | null
          blocked: boolean | null
          country: string | null
          created_at: string | null
          headers: Json | null
          id: string
          ip_address: unknown
          isp: string | null
          matched_pattern: string | null
          request_body: string | null
          request_method: string
          request_path: string
          rule_id: string
          rule_name: string
          severity: string
          user_agent: string | null
        }
        Insert: {
          action: string
          asn?: string | null
          blocked?: boolean | null
          country?: string | null
          created_at?: string | null
          headers?: Json | null
          id?: string
          ip_address: unknown
          isp?: string | null
          matched_pattern?: string | null
          request_body?: string | null
          request_method: string
          request_path: string
          rule_id: string
          rule_name: string
          severity: string
          user_agent?: string | null
        }
        Update: {
          action?: string
          asn?: string | null
          blocked?: boolean | null
          country?: string | null
          created_at?: string | null
          headers?: Json | null
          id?: string
          ip_address?: unknown
          isp?: string | null
          matched_pattern?: string | null
          request_body?: string | null
          request_method?: string
          request_path?: string
          rule_id?: string
          rule_name?: string
          severity?: string
          user_agent?: string | null
        }
        Relationships: []
      }
      wallets: {
        Row: {
          coin_balance: number
          hold_balance: number
          updated_at: string
          user_id: string
        }
        Insert: {
          coin_balance?: number
          hold_balance?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          coin_balance?: number
          hold_balance?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      webauthn_credentials: {
        Row: {
          active: boolean
          counter: number
          created_at: string
          credential_id: string
          device_type: string
          id: number
          last_used: string | null
          name: string
          public_key: string
          transports: string[] | null
          user_id: string
        }
        Insert: {
          active?: boolean
          counter?: number
          created_at?: string
          credential_id: string
          device_type: string
          id?: number
          last_used?: string | null
          name: string
          public_key: string
          transports?: string[] | null
          user_id: string
        }
        Update: {
          active?: boolean
          counter?: number
          created_at?: string
          credential_id?: string
          device_type?: string
          id?: number
          last_used?: string | null
          name?: string
          public_key?: string
          transports?: string[] | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "webauthn_credentials_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      withdrawal_limit_overrides: {
        Row: {
          created_at: string
          currency: string
          min_withdrawal_minor: number | null
          monthly_limit_minor: number | null
          notes: string | null
          updated_at: string
          user_id: string
          weekly_limit_minor: number | null
        }
        Insert: {
          created_at?: string
          currency?: string
          min_withdrawal_minor?: number | null
          monthly_limit_minor?: number | null
          notes?: string | null
          updated_at?: string
          user_id: string
          weekly_limit_minor?: number | null
        }
        Update: {
          created_at?: string
          currency?: string
          min_withdrawal_minor?: number | null
          monthly_limit_minor?: number | null
          notes?: string | null
          updated_at?: string
          user_id?: string
          weekly_limit_minor?: number | null
        }
        Relationships: []
      }
      withdrawal_tier_defaults: {
        Row: {
          created_at: string
          currency: string
          min_withdrawal_minor: number | null
          monthly_limit_minor: number | null
          tier: string
          updated_at: string
          weekly_limit_minor: number | null
        }
        Insert: {
          created_at?: string
          currency?: string
          min_withdrawal_minor?: number | null
          monthly_limit_minor?: number | null
          tier: string
          updated_at?: string
          weekly_limit_minor?: number | null
        }
        Update: {
          created_at?: string
          currency?: string
          min_withdrawal_minor?: number | null
          monthly_limit_minor?: number | null
          tier?: string
          updated_at?: string
          weekly_limit_minor?: number | null
        }
        Relationships: []
      }
    }
    Views: {
      admin_pending_disputes: {
        Row: {
          category: string | null
          created_at: string | null
          id: string | null
          post_caption: string | null
          post_id: string | null
          reason: string | null
          user_id: string | null
          username: string | null
        }
        Relationships: [
          {
            foreignKeyName: "premium_disputes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "post_analytics_summary"
            referencedColumns: ["post_id"]
          },
          {
            foreignKeyName: "premium_disputes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "premium_disputes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "safety_net_reviews"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_pending_refunds: {
        Row: {
          created_at: string | null
          currency: string | null
          id: string | null
          post_caption: string | null
          post_id: string | null
          reason: string | null
          refund_amount: number | null
          user_id: string | null
          username: string | null
        }
        Relationships: [
          {
            foreignKeyName: "premium_refunds_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "post_analytics_summary"
            referencedColumns: ["post_id"]
          },
          {
            foreignKeyName: "premium_refunds_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "premium_refunds_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "safety_net_reviews"
            referencedColumns: ["id"]
          },
        ]
      }
      comment_stats: {
        Row: {
          content: string | null
          created_at: string | null
          id: string | null
          like_count: number | null
          parent_comment_id: string | null
          post_id: string | null
          reply_count: number | null
          user_id: string | null
        }
        Relationships: [
          {
            foreignKeyName: "post_comments_parent_comment_id_fkey"
            columns: ["parent_comment_id"]
            isOneToOne: false
            referencedRelation: "comment_stats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_comments_parent_comment_id_fkey"
            columns: ["parent_comment_id"]
            isOneToOne: false
            referencedRelation: "post_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_comments_parent_comment_id_fkey"
            columns: ["parent_comment_id"]
            isOneToOne: false
            referencedRelation: "post_comments_with_replies"
            referencedColumns: ["id"]
          },
        ]
      }
      conversation_summaries: {
        Row: {
          created_at: string | null
          id: string | null
          is_archived: boolean | null
          is_pinned: boolean | null
          last_message_content: string | null
          last_message_sender_id: string | null
          last_message_time: string | null
          participant1_avatar_url: string | null
          participant1_display_name: string | null
          participant1_id: string | null
          participant1_username: string | null
          participant2_avatar_url: string | null
          participant2_display_name: string | null
          participant2_id: string | null
          participant2_username: string | null
          unread_count: number | null
          updated_at: string | null
        }
        Relationships: [
          {
            foreignKeyName: "conversations_participant1_id_fkey"
            columns: ["participant1_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_participant2_id_fkey"
            columns: ["participant2_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["last_message_sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      current_platform_fee: {
        Row: {
          effective_date: string | null
          fee_percentage: number | null
          id: string | null
          maximum_fee: number | null
          minimum_fee: number | null
        }
        Relationships: []
      }
      post_analytics_summary: {
        Row: {
          creator_id: string | null
          is_premium: boolean | null
          pay_per_post_price: number | null
          post_id: string | null
          total_views: number | null
          unique_viewers: number | null
        }
        Relationships: []
      }
      post_comments_with_replies: {
        Row: {
          content: string | null
          created_at: string | null
          id: string | null
          parent_comment_id: string | null
          post_id: string | null
          reply_count: number | null
          user_id: string | null
        }
        Relationships: [
          {
            foreignKeyName: "post_comments_parent_comment_id_fkey"
            columns: ["parent_comment_id"]
            isOneToOne: false
            referencedRelation: "comment_stats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_comments_parent_comment_id_fkey"
            columns: ["parent_comment_id"]
            isOneToOne: false
            referencedRelation: "post_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_comments_parent_comment_id_fkey"
            columns: ["parent_comment_id"]
            isOneToOne: false
            referencedRelation: "post_comments_with_replies"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_view_summary: {
        Row: {
          profile_user_id: string | null
          total_views: number | null
          unique_viewers: number | null
          views_this_month: number | null
          views_this_week: number | null
          views_today: number | null
        }
        Relationships: []
      }
      recent_tipsnaps_tips: {
        Row: {
          amount: number | null
          created_at: string | null
          id: string | null
          message: string | null
          recipient_avatar: string | null
          recipient_display_name: string | null
          recipient_id: string | null
          recipient_username: string | null
          sender_avatar: string | null
          sender_display_name: string | null
          sender_id: string | null
          sender_username: string | null
          tipsnap_id: string | null
          tipsnap_thumbnail: string | null
          tipsnap_title: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tipsnaps_tips_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tipsnaps_tips_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tipsnaps_tips_tipsnap_id_fkey"
            columns: ["tipsnap_id"]
            isOneToOne: false
            referencedRelation: "tipsnaps"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tipsnaps_tips_tipsnap_id_fkey"
            columns: ["tipsnap_id"]
            isOneToOne: false
            referencedRelation: "tipsnaps_tips_analytics"
            referencedColumns: ["tipsnap_id"]
          },
        ]
      }
      safety_net_reviews: {
        Row: {
          auto_approved: boolean | null
          avatar_url: string | null
          caption: string | null
          created_at: string | null
          display_name: string | null
          id: string | null
          media_types: string[] | null
          media_urls: string[] | null
          moderation_status: string | null
          review_type: string | null
          safety_net_reason: string | null
          username: string | null
        }
        Relationships: []
      }
      tipsnaps_tips_analytics: {
        Row: {
          avg_tip_amount: number | null
          creator_display_name: string | null
          creator_id: string | null
          creator_username: string | null
          first_tip_date: string | null
          last_tip_date: string | null
          tipsnap_id: string | null
          title: string | null
          total_amount: number | null
          total_tips: number | null
        }
        Relationships: [
          {
            foreignKeyName: "tipsnaps_user_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      v_additional_security_overview: {
        Row: {
          blocked_count: number | null
          category: string | null
          count_24h: number | null
          critical_count: number | null
          total_count: number | null
        }
        Relationships: []
      }
      v_admin_action_status: {
        Row: {
          action_hash: string | null
          action_type: string | null
          actor_admin_id: string | null
          approvals_count: number | null
          approvals_required: number | null
          created_at: string | null
          id: number | null
          status: string | null
        }
        Insert: {
          action_hash?: string | null
          action_type?: string | null
          actor_admin_id?: string | null
          approvals_count?: never
          approvals_required?: number | null
          created_at?: string | null
          id?: number | null
          status?: string | null
        }
        Update: {
          action_hash?: string | null
          action_type?: string | null
          actor_admin_id?: string | null
          approvals_count?: never
          approvals_required?: number | null
          created_at?: string | null
          id?: number | null
          status?: string | null
        }
        Relationships: []
      }
      v_content_reports_bridge: {
        Row: {
          created_at: string | null
          hours_ago: number | null
          post_author_display_name: string | null
          post_author_id: string | null
          post_author_username: string | null
          post_content: string | null
          post_id: string | null
          report_description: string | null
          report_id: string | null
          report_reason: string | null
          reported_by_id: string | null
          reported_by_username: string | null
          status: string | null
          updated_at: string | null
        }
        Relationships: []
      }
      v_security_overview: {
        Row: {
          audit_24h: number | null
          content_changes_24h: number | null
          events_24h: number | null
          permission_changes_24h: number | null
        }
        Relationships: []
      }
    }
    Functions: {
      _assert_positive: {
        Args: { amount: number }
        Returns: undefined
      }
      are_mutual_followers: {
        Args: { user1_id: string; user2_id: string }
        Returns: boolean
      }
      calculate_platform_fee: {
        Args: { transaction_amount: number }
        Returns: {
          calculated_fee: number
          fee_percentage: number
          final_fee: number
          net_amount: number
          original_amount: number
        }[]
      }
      calculate_suggested_price: {
        Args: {
          p_caption_length?: number
          p_content_type: string
          p_media_count?: number
          p_user_id: string
        }
        Returns: number
      }
      can_access_premium_content: {
        Args: { post_user_id: string; requesting_user_id: string }
        Returns: boolean
      }
      can_create_tiphighlights: {
        Args: { user_id: string }
        Returns: boolean
      }
      can_user_create_premium_posts: {
        Args: { user_uuid: string }
        Returns: boolean
      }
      can_view_profile: {
        Args: { profile_id: string; requesting_user_id: string }
        Returns: boolean
      }
      check_content_access: {
        Args: {
          p_content_id: string
          p_content_type: string
          p_user_id: string
        }
        Returns: Json
      }
      check_message_rate_limit: {
        Args: { user_id: string }
        Returns: boolean
      }
      check_post_rate_limit: {
        Args: { user_id: string }
        Returns: boolean
      }
      cleanup_expired_holds: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      cleanup_expired_keys: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      cleanup_old_data: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      cleanup_orphaned_tipsnaps_tips: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      compute_action_hash: {
        Args: { p_action_type: string; p_payload: Json }
        Returns: string
      }
      create_content_purchase: {
        Args: {
          p_amount: number
          p_content_id: string
          p_content_type: string
          p_transaction_id: string
          p_user_id: string
        }
        Returns: string
      }
      create_secure_financial_transaction: {
        Args: {
          p_amount: number
          p_description?: string
          p_metadata?: Json
          p_recipient_id: string
          p_reference_id?: string
          p_sender_id: string
          p_transaction_type: string
        }
        Returns: Json
      }
      credit_coins: {
        Args: {
          p_amount: number
          p_metadata?: Json
          p_reason?: string
          p_user_id: string
        }
        Returns: {
          new_balance: number
        }[]
      }
      decrement_tiphighlight_comments: {
        Args: { highlight_id: string }
        Returns: undefined
      }
      decrement_tiphighlight_likes: {
        Args: { highlight_id: string }
        Returns: undefined
      }
      decrement_tipsnap_comment_likes: {
        Args: { comment_id: string }
        Returns: undefined
      }
      decrement_tipsnap_comments: {
        Args: { tipsnap_id: string }
        Returns: undefined
      }
      decrement_tipsnap_tips: {
        Args: { tipsnap_id: string }
        Returns: undefined
      }
      delete_tiphighlight: {
        Args: { highlight_id: string }
        Returns: boolean
      }
      exec_sql: {
        Args: { sql_query: string }
        Returns: string
      }
      get_content_access_stats: {
        Args: { p_creator_id: string; p_timeframe_days?: number }
        Returns: Json
      }
      get_creator_analytics: {
        Args: { creator_id: string; requesting_user_id: string }
        Returns: {
          monthly_revenue: number
          monthly_tips: number
          total_followers: number
          total_posts: number
          total_revenue: number
          total_subscribers: number
          total_tips: number
        }[]
      }
      get_current_platform_fee_config: {
        Args: Record<PropertyKey, never>
        Returns: {
          effective_date: string
          fee_percentage: number
          id: string
          is_active: boolean
          maximum_fee: number
          minimum_fee: number
        }[]
      }
      get_effective_withdrawal_limits: {
        Args: { p_user_id: string }
        Returns: {
          currency: string
          min_withdrawal_minor: number
          monthly_limit_minor: number
          remaining_month_minor: number
          remaining_week_minor: number
          tier: string
          user_id: string
          weekly_limit_minor: number
          withdrawn_this_month_minor: number
          withdrawn_this_week_minor: number
        }[]
      }
      get_moderation_queue: {
        Args: { limit_count?: number; offset_count?: number }
        Returns: {
          created_at: string
          hours_ago: number
          post_author_display_name: string
          post_author_id: string
          post_author_username: string
          post_content: string
          post_id: string
          report_description: string
          report_id: string
          report_reason: string
          reported_by_id: string
          reported_by_username: string
          status: string
          updated_at: string
        }[]
      }
      get_or_create_conversation: {
        Args: { p_user1_id: string; p_user2_id: string }
        Returns: string
      }
      get_page_views: {
        Args: { end_date?: string; start_date?: string }
        Returns: number
      }
      get_photo_view_counts: {
        Args: { p_photo_urls: string[]; p_user_id: string }
        Returns: {
          photo_url: string
          view_count: number
        }[]
      }
      get_prioritized_tipsnaps_feed: {
        Args: {
          page_limit?: number
          page_offset?: number
          target_user_id: string
        }
        Returns: {
          avatar_url: string
          comments_count: number
          created_at: string
          description: string
          display_name: string
          duration: number
          engagement_score: number
          feed_position: number
          is_creator: boolean
          is_verified: boolean
          likes_count: number
          priority_tier: string
          thumbnail_url: string
          tips_received: number
          tipsnap_id: string
          title: string
          user_id: string
          user_plan: string
          username: string
          video_url: string
          views_count: number
        }[]
      }
      get_profile_view_stats: {
        Args: { profile_user_uuid: string }
        Returns: {
          total_views: number
          unique_views_this_month: number
          unique_views_this_week: number
          unique_views_today: number
        }[]
      }
      get_tiphighlights_limit: {
        Args: { user_id: string }
        Returns: number
      }
      get_tipsnap_total_tips: {
        Args: { tipsnap_id: string }
        Returns: number
      }
      get_trending_tipsnaps: {
        Args: { days_back?: number; result_limit?: number }
        Returns: {
          comments_count: number
          description: string
          id: string
          likes_count: number
          thumbnail_url: string
          title: string
          trend_score: number
          video_url: string
          views_count: number
        }[]
      }
      get_unique_viewers_for_post: {
        Args: { end_date?: string; post_uuid: string; start_date?: string }
        Returns: number
      }
      get_unique_visitors: {
        Args: { end_date?: string; start_date?: string }
        Returns: number
      }
      get_unread_notification_count: {
        Args: { user_uuid: string }
        Returns: number
      }
      get_user_banner_access: {
        Args: { banner_id: string; user_id: string }
        Returns: boolean
      }
      get_user_feed: {
        Args: {
          page_limit?: number
          page_offset?: number
          requesting_user_id: string
        }
        Returns: {
          avatar_url: string
          can_access: boolean
          caption: string
          comments_count: number
          created_at: string
          display_name: string
          is_premium: boolean
          likes_count: number
          media_urls: Json
          post_id: string
          tips_count: number
          user_id: string
          username: string
        }[]
      }
      get_user_plan: {
        Args: { p_user_id: string }
        Returns: string
      }
      get_user_tipsnap_stats: {
        Args: { user_id: string }
        Returns: {
          avg_tip_amount: number
          tipsnap_count: number
          total_tips_received: number
          total_tips_sent: number
        }[]
      }
      get_user_transaction_limits: {
        Args: { p_user_id: string }
        Returns: Json
      }
      get_user_withdrawn_minor: {
        Args: { p_period: string; p_user_id: string }
        Returns: number
      }
      get_view_count_for_post: {
        Args: { end_date?: string; post_uuid: string; start_date?: string }
        Returns: number
      }
      grant_tip_access: {
        Args: {
          p_content_id: string
          p_content_type: string
          p_tip_amount: number
        }
        Returns: Json
      }
      hold_user_balance: {
        Args: { p_amount: number; p_reason?: string; p_user_id: string }
        Returns: Json
      }
      increment_photo_view_count: {
        Args: { p_photo_url: string; p_user_id: string }
        Returns: undefined
      }
      increment_tiphighlight_comments: {
        Args: { highlight_id: string }
        Returns: undefined
      }
      increment_tiphighlight_likes: {
        Args: { highlight_id: string }
        Returns: undefined
      }
      increment_tiphighlight_tips: {
        Args: { highlight_id: string }
        Returns: undefined
      }
      increment_tiphighlight_views: {
        Args: { highlight_id: string }
        Returns: undefined
      }
      increment_tipsnap_comment_likes: {
        Args: { comment_id: string }
        Returns: undefined
      }
      increment_tipsnap_comments: {
        Args: { tipsnap_id: string }
        Returns: undefined
      }
      increment_tipsnap_tips: {
        Args: { tipsnap_id: string }
        Returns: undefined
      }
      increment_tipsnap_views: {
        Args: { tipsnap_id: string }
        Returns: undefined
      }
      is_moderator_or_admin: {
        Args: { user_id: string }
        Returns: boolean
      }
      log_additional_security_event: {
        Args: {
          p_action_taken?: string
          p_description?: string
          p_event_type: string
          p_ip_address?: unknown
          p_metadata?: Json
          p_session_id?: string
          p_severity: string
          p_source: string
          p_user_id?: string
        }
        Returns: string
      }
      log_bot_behavior: {
        Args: {
          p_bot_type?: string
          p_confidence: number
          p_device_fingerprint: string
          p_ip_address: unknown
          p_is_bot: boolean
          p_request_count: number
          p_request_frequency: number
          p_user_agent: string
        }
        Returns: string
      }
      log_content_access: {
        Args: {
          p_access_granted: boolean
          p_access_type?: string
          p_content_id: string
          p_content_type: string
          p_ip_address?: unknown
          p_reason?: string
          p_user_agent?: string
          p_user_id: string
        }
        Returns: undefined
      }
      log_honeypot_hit: {
        Args: {
          p_bot_detected?: boolean
          p_endpoint_id: string
          p_endpoint_name: string
          p_headers?: Json
          p_ip_address: unknown
          p_request_body?: string
          p_request_method: string
          p_request_path: string
          p_response_type: string
          p_suspicious?: boolean
          p_user_agent: string
        }
        Returns: string
      }
      log_threat_intelligence: {
        Args: {
          p_asn: string
          p_city: string
          p_confidence: number
          p_country: string
          p_country_code: string
          p_ip_address: unknown
          p_is_proxy?: boolean
          p_is_tor?: boolean
          p_is_vpn?: boolean
          p_isp: string
          p_latitude: number
          p_longitude: number
          p_organization: string
          p_region: string
          p_reputation: number
          p_sources?: string[]
          p_threat_level: string
          p_threat_types: string[]
        }
        Returns: string
      }
      log_user_behavior: {
        Args: {
          p_behavior_profile: Json
          p_device_fingerprint: string
          p_ip_address: unknown
          p_is_bot?: boolean
          p_is_suspicious?: boolean
          p_request_count: number
          p_request_frequency: number
          p_risk_score: number
          p_session_id: string
          p_user_agent: string
          p_user_id: string
        }
        Returns: string
      }
      log_waf_incident: {
        Args: {
          p_action: string
          p_blocked?: boolean
          p_headers?: Json
          p_ip_address: unknown
          p_matched_pattern: string
          p_request_body?: string
          p_request_method: string
          p_request_path: string
          p_rule_id: string
          p_rule_name: string
          p_severity: string
          p_user_agent: string
        }
        Returns: string
      }
      mark_messages_as_read: {
        Args: { p_conversation_id: string; p_user_id: string }
        Returns: undefined
      }
      purchase_banner: {
        Args: { banner_id: string }
        Returns: Json
      }
      release_balance_hold: {
        Args: { p_hold_id: string }
        Returns: Json
      }
      resolve_content_report: {
        Args: {
          action_reason_param?: string
          action_type_param: string
          moderator_uuid: string
          report_uuid: string
        }
        Returns: Json
      }
      send_message: {
        Args: {
          p_content: string
          p_conversation_id: string
          p_media_url?: string
          p_reply_to_message_id?: string
          p_sender_id: string
          p_type?: string
        }
        Returns: string
      }
      set_user_activity: {
        Args: { p_is_online?: boolean; p_user_id: string }
        Returns: undefined
      }
      spend_coins: {
        Args: {
          p_amount: number
          p_metadata?: Json
          p_reason?: string
          p_user_id: string
        }
        Returns: {
          new_balance: number
        }[]
      }
      sync_user_coin_balance: {
        Args: { p_user_id: string }
        Returns: boolean
      }
      toggle_tiphighlight_pin: {
        Args: { highlight_id: string; user_id: string }
        Returns: boolean
      }
      track_banner_download: {
        Args: { banner_id: string }
        Returns: undefined
      }
      track_paywall_view: {
        Args: { p_paywall_id: string }
        Returns: undefined
      }
      track_profile_view: {
        Args: {
          profile_user_uuid: string
          viewer_ip?: unknown
          viewer_user_agent?: string
          viewer_user_uuid?: string
        }
        Returns: Json
      }
      track_unlock_attempt: {
        Args: { p_paywall_id: string }
        Returns: undefined
      }
      update_tiphighlight_order: {
        Args: { highlight_id: string; new_order: number }
        Returns: undefined
      }
      update_typing_indicator: {
        Args: {
          p_conversation_id: string
          p_is_typing: boolean
          p_user_id: string
        }
        Returns: undefined
      }
      user_has_2fa_enabled: {
        Args: { p_user_id: string }
        Returns: boolean
      }
      user_has_premium_post_access: {
        Args: { post_uuid: string; user_uuid: string }
        Returns: boolean
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
