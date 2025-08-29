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
      audit_logs: {
        Row: {
          id: string
          user_id: string | null
          action: string
          table_name: string
          record_id: string | null
          old_values: Json | null
          new_values: Json | null
          ip_address: string | null
          user_agent: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id?: string | null
          action: string
          table_name: string
          record_id?: string | null
          old_values?: Json | null
          new_values?: Json | null
          ip_address?: string | null
          user_agent?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string | null
          action?: string
          table_name?: string
          record_id?: string | null
          old_values?: Json | null
          new_values?: Json | null
          ip_address?: string | null
          user_agent?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_user_id_fkey"
            columns: ["user_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      conversations: {
        Row: {
          id: string
          participant1_id: string
          participant2_id: string
          last_message_id: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          participant1_id: string
          participant2_id: string
          last_message_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          participant1_id?: string
          participant2_id?: string
          last_message_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversations_participant1_id_fkey"
            columns: ["participant1_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_participant2_id_fkey"
            columns: ["participant2_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      creator_verifications: {
        Row: {
          id: string
          user_id: string
          status: string
          verification_documents: Json
          business_info: Json
          personal_info: Json
          review_notes: string | null
          submitted_at: string
          reviewed_at: string | null
          reviewer_id: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          status?: string
          verification_documents?: Json
          business_info?: Json
          personal_info?: Json
          review_notes?: string | null
          submitted_at?: string
          reviewed_at?: string | null
          reviewer_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          status?: string
          verification_documents?: Json
          business_info?: Json
          personal_info?: Json
          review_notes?: string | null
          submitted_at?: string
          reviewed_at?: string | null
          reviewer_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "creator_verifications_reviewer_id_fkey"
            columns: ["reviewer_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "creator_verifications_user_id_fkey"
            columns: ["user_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      follows: {
        Row: {
          id: string
          follower_id: string
          following_id: string
          created_at: string
        }
        Insert: {
          id?: string
          follower_id: string
          following_id: string
          created_at?: string
        }
        Update: {
          id?: string
          follower_id?: string
          following_id?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "follows_follower_id_fkey"
            columns: ["follower_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follows_following_id_fkey"
            columns: ["following_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      location_data: {
        Row: {
          id: string
          country: string
          city: string
          user_count: number
          is_popular: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          country: string
          city: string
          user_count?: number
          is_popular?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          country?: string
          city?: string
          user_count?: number
          is_popular?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      messages: {
        Row: {
          id: string
          conversation_id: string
          sender_id: string
          content: string
          read_at: string | null
          attachments: Json
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          conversation_id: string
          sender_id: string
          content: string
          read_at?: string | null
          attachments?: Json
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          conversation_id?: string
          sender_id?: string
          content?: string
          read_at?: string | null
          attachments?: Json
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      notifications: {
        Row: {
          id: string
          user_id: string
          type: string
          title: string
          content: string
          data: Json
          read_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          type: string
          title: string
          content: string
          data?: Json
          read_at?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          type?: string
          title?: string
          content?: string
          data?: Json
          read_at?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      post_comments: {
        Row: {
          id: string
          post_id: string
          user_id: string
          content: string
          parent_comment_id: string | null
          likes_count: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          post_id: string
          user_id: string
          content: string
          parent_comment_id?: string | null
          likes_count?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          post_id?: string
          user_id?: string
          content?: string
          parent_comment_id?: string | null
          likes_count?: number
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_comments_parent_comment_id_fkey"
            columns: ["parent_comment_id"]
            referencedRelation: "post_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_comments_post_id_fkey"
            columns: ["post_id"]
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_comments_user_id_fkey"
            columns: ["user_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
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
        Relationships: [
          {
            foreignKeyName: "post_likes_post_id_fkey"
            columns: ["post_id"]
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_likes_user_id_fkey"
            columns: ["user_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      posts: {
        Row: {
          id: string
          user_id: string
          caption: string | null
          content_text: string | null
          media_urls: Json
          media_types: Json
          is_premium: boolean
          location: string | null
          hashtags: string[]
          likes_count: number
          comments_count: number
          tips_count: number
          tips_amount: number
          scheduled_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          caption?: string | null
          content_text?: string | null
          media_urls?: Json
          media_types?: Json
          is_premium?: boolean
          location?: string | null
          hashtags?: string[]
          likes_count?: number
          comments_count?: number
          tips_count?: number
          tips_amount?: number
          scheduled_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          caption?: string | null
          content_text?: string | null
          media_urls?: Json
          media_types?: Json
          is_premium?: boolean
          location?: string | null
          hashtags?: string[]
          likes_count?: number
          comments_count?: number
          tips_count?: number
          tips_amount?: number
          scheduled_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "posts_user_id_fkey"
            columns: ["user_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      profiles: {
        Row: {
          id: string
          email: string
          username: string
          display_name: string
          bio: string | null
          location: string | null
          avatar_url: string | null
          banner_url: string | null
          profession: string[]
          is_18_content_creator: boolean | null
          plan: string
          is_creator: boolean
          is_admin: boolean
          monthly_subscription_price: number | null
          subscription_revenue: number
          coin_balance: number
          creator_mode_status: string
          social_links: Json
          interests: string[]
          joined_date: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          username: string
          display_name: string
          bio?: string | null
          location?: string | null
          avatar_url?: string | null
          banner_url?: string | null
          profession?: string[]
          is_18_content_creator?: boolean | null
          plan?: string
          is_creator?: boolean
          is_admin?: boolean
          monthly_subscription_price?: number | null
          subscription_revenue?: number
          coin_balance?: number
          creator_mode_status?: string
          social_links?: Json
          interests?: string[]
          joined_date?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          username?: string
          display_name?: string
          bio?: string | null
          location?: string | null
          avatar_url?: string | null
          banner_url?: string | null
          profession?: string[]
          is_18_content_creator?: boolean | null
          plan?: string
          is_creator?: boolean
          is_admin?: boolean
          monthly_subscription_price?: number | null
          subscription_revenue?: number
          coin_balance?: number
          creator_mode_status?: string
          social_links?: Json
          interests?: string[]
          joined_date?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_id_fkey"
            columns: ["id"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      subscriptions: {
        Row: {
          id: string
          subscriber_id: string
          creator_id: string
          status: string
          price: number
          billing_cycle: string
          started_at: string
          ends_at: string | null
          cancelled_at: string | null
          stripe_subscription_id: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          subscriber_id: string
          creator_id: string
          status?: string
          price: number
          billing_cycle?: string
          started_at?: string
          ends_at?: string | null
          cancelled_at?: string | null
          stripe_subscription_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          subscriber_id?: string
          creator_id?: string
          status?: string
          price?: number
          billing_cycle?: string
          started_at?: string
          ends_at?: string | null
          cancelled_at?: string | null
          stripe_subscription_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_creator_id_fkey"
            columns: ["creator_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_subscriber_id_fkey"
            columns: ["subscriber_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      transactions: {
        Row: {
          id: string
          sender_id: string | null
          recipient_id: string | null
          amount: number
          currency: string
          type: string
          status: string
          description: string | null
          stripe_payment_intent_id: string | null
          platform_fee: number
          net_amount: number | null
          related_post_id: string | null
          related_subscription_id: string | null
          metadata: Json
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          sender_id?: string | null
          recipient_id?: string | null
          amount: number
          currency?: string
          type: string
          status?: string
          description?: string | null
          stripe_payment_intent_id?: string | null
          platform_fee?: number
          net_amount?: number | null
          related_post_id?: string | null
          related_subscription_id?: string | null
          metadata?: Json
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          sender_id?: string | null
          recipient_id?: string | null
          amount?: number
          currency?: string
          type?: string
          status?: string
          description?: string | null
          stripe_payment_intent_id?: string | null
          platform_fee?: number
          net_amount?: number | null
          related_post_id?: string | null
          related_subscription_id?: string | null
          metadata?: Json
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "transactions_recipient_id_fkey"
            columns: ["recipient_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_related_post_id_fkey"
            columns: ["related_post_id"]
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_related_subscription_id_fkey"
            columns: ["related_subscription_id"]
            referencedRelation: "subscriptions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_sender_id_fkey"
            columns: ["sender_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      user_blocks: {
        Row: {
          id: string
          blocker_id: string
          blocked_id: string
          type: string
          created_at: string
        }
        Insert: {
          id?: string
          blocker_id: string
          blocked_id: string
          type?: string
          created_at?: string
        }
        Update: {
          id?: string
          blocker_id?: string
          blocked_id?: string
          type?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_blocks_blocked_id_fkey"
            columns: ["blocked_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_blocks_blocker_id_fkey"
            columns: ["blocker_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      user_location_preferences: {
        Row: {
          id: string
          user_id: string
          selected_country: string | null
          selected_city: string | null
          last_updated: string
        }
        Insert: {
          id?: string
          user_id: string
          selected_country?: string | null
          selected_city?: string | null
          last_updated?: string
        }
        Update: {
          id?: string
          user_id?: string
          selected_country?: string | null
          selected_city?: string | null
          last_updated?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_location_preferences_user_id_fkey"
            columns: ["user_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_access_premium_content: {
        Args: {
          post_user_id: string
          requesting_user_id: string
        }
        Returns: boolean
      }
      can_view_profile: {
        Args: {
          profile_id: string
          requesting_user_id: string
        }
        Returns: boolean
      }
      check_message_rate_limit: {
        Args: {
          user_id: string
        }
        Returns: boolean
      }
      check_post_rate_limit: {
        Args: {
          user_id: string
        }
        Returns: boolean
      }
      cleanup_old_data: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      get_creator_analytics: {
        Args: {
          creator_id: string
          requesting_user_id: string
        }
        Returns: {
          total_followers: number
          total_subscribers: number
          total_posts: number
          total_revenue: number
          monthly_revenue: number
          total_tips: number
          monthly_tips: number
        }[]
      }
      get_user_feed: {
        Args: {
          requesting_user_id: string
          page_offset?: number
          page_limit?: number
        }
        Returns: {
          post_id: string
          user_id: string
          username: string
          display_name: string
          avatar_url: string | null
          caption: string | null
          media_urls: Json
          likes_count: number
          comments_count: number
          tips_count: number
          is_premium: boolean
          can_access: boolean
          created_at: string
        }[]
      }
      is_moderator_or_admin: {
        Args: {
          user_id: string
        }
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
