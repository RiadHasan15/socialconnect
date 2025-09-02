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
          email: string
          username: string
          display_name: string
          bio: string | null
          location: string | null
          avatar_url: string | null
          banner_url: string | null
          profession: string[]
          is_18_content_creator: boolean | null
          plan: 'free' | 'pro' | 'elite'
          is_creator: boolean
          is_admin: boolean
          monthly_subscription_price: number | null
          subscription_revenue: number
          coin_balance: number
          creator_mode_status: 'off' | 'pending' | 'approved'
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
          plan?: 'free' | 'pro' | 'elite'
          is_creator?: boolean
          is_admin?: boolean
          monthly_subscription_price?: number | null
          subscription_revenue?: number
          coin_balance?: number
          creator_mode_status?: 'off' | 'pending' | 'approved'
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
          plan?: 'free' | 'pro' | 'elite'
          is_creator?: boolean
          is_admin?: boolean
          monthly_subscription_price?: number | null
          subscription_revenue?: number
          coin_balance?: number
          creator_mode_status?: 'off' | 'pending' | 'approved'
          social_links?: Json
          interests?: string[]
          joined_date?: string
          created_at?: string
          updated_at?: string
        }
      }
      creator_verifications: {
        Row: {
          id: string
          user_id: string
          status: 'pending' | 'approved' | 'denied'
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
          status?: 'pending' | 'approved' | 'denied'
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
          status?: 'pending' | 'approved' | 'denied'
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
      conversation_participants: {
        Row: {
          id: string
          conversation_id: string
          user_id: string
          joined_at: string
          left_at: string | null
        }
        Insert: {
          id?: string
          conversation_id: string
          user_id: string
          joined_at?: string
          left_at?: string | null
        }
        Update: {
          id?: string
          conversation_id?: string
          user_id?: string
          joined_at?: string
          left_at?: string | null
        }
      }
      messages: {
        Row: {
          id: string
          conversation_id: string
          sender_id: string
          content: string
          media_url: string | null
          message_type: 'text' | 'image' | 'video' | 'audio' | 'file'
          created_at: string
          updated_at: string
          is_edited: boolean
          reply_to_message_id: string | null
          tip_amount: number | null
        }
        Insert: {
          id?: string
          conversation_id: string
          sender_id: string
          content: string
          media_url?: string | null
          message_type?: 'text' | 'image' | 'video' | 'audio' | 'file'
          created_at?: string
          updated_at?: string
          is_edited?: boolean
          reply_to_message_id?: string | null
          tip_amount?: number | null
        }
        Update: {
          id?: string
          conversation_id?: string
          sender_id?: string
          content?: string
          media_url?: string | null
          message_type?: 'text' | 'image' | 'video' | 'audio' | 'file'
          created_at?: string
          updated_at?: string
          is_edited?: boolean
          reply_to_message_id?: string | null
          tip_amount?: number | null
        }
      }
      posts: {
        Row: {
          id: string
          creator_id: string
          title: string
          content: string
          media_urls: string[]
          post_type: 'free' | 'premium' | 'subscription' | 'pay_per_post'
          pricing_type: 'subscription' | 'pay_per_post' | null
          price: number | null
          created_at: string
          updated_at: string
          is_published: boolean
          published_at: string | null
        }
        Insert: {
          id?: string
          creator_id: string
          title: string
          content: string
          media_urls?: string[]
          post_type?: 'free' | 'premium' | 'subscription' | 'pay_per_post'
          pricing_type?: 'subscription' | 'pay_per_post' | null
          price?: number | null
          created_at?: string
          updated_at?: string
          is_published?: boolean
          published_at?: string | null
        }
        Update: {
          id?: string
          creator_id?: string
          title?: string
          content?: string
          media_urls?: string[]
          post_type?: 'free' | 'premium' | 'subscription' | 'pay_per_post'
          pricing_type?: 'subscription' | 'pay_per_post' | null
          price?: number | null
          created_at?: string
          updated_at?: string
          is_published?: boolean
          published_at?: string | null
        }
      }
      subscriptions: {
        Row: {
          id: string
          subscriber_id: string
          creator_id: string
          subscription_date: string
          expiry_date: string
          monthly_price: number
          status: 'active' | 'cancelled' | 'expired'
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          subscriber_id: string
          creator_id: string
          subscription_date?: string
          expiry_date: string
          monthly_price: number
          status?: 'active' | 'cancelled' | 'expired'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          subscriber_id?: string
          creator_id?: string
          subscription_date?: string
          expiry_date?: string
          monthly_price?: number
          status?: 'active' | 'cancelled' | 'expired'
          created_at?: string
          updated_at?: string
        }
      }
      transactions: {
        Row: {
          id: string
          user_id: string
          transaction_type: 'spend' | 'add' | 'subscription' | 'subscription_revenue'
          amount: number
          description: string
          timestamp: string
          creator_id: string | null
          related_transaction_id: string | null
        }
        Insert: {
          id?: string
          user_id: string
          transaction_type: 'spend' | 'add' | 'subscription' | 'subscription_revenue'
          amount: number
          description: string
          timestamp?: string
          creator_id?: string | null
          related_transaction_id?: string | null
        }
        Update: {
          id?: string
          user_id?: string
          transaction_type?: 'spend' | 'add' | 'subscription' | 'subscription_revenue'
          amount?: number
          description?: string
          timestamp?: string
          creator_id?: string | null
          related_transaction_id?: string | null
        }
      }
      notifications: {
        Row: {
          id: string
          user_id: string
          type: 'follow' | 'like' | 'comment' | 'subscription' | 'tip' | 'system'
          title: string
          message: string
          is_read: boolean
          created_at: string
          related_user_id: string | null
          related_post_id: string | null
        }
        Insert: {
          id?: string
          user_id: string
          type: 'follow' | 'like' | 'comment' | 'subscription' | 'tip' | 'system'
          title: string
          message: string
          is_read?: boolean
          created_at?: string
          related_user_id?: string | null
          related_post_id?: string | null
        }
        Update: {
          id?: string
          user_id?: string
          type?: 'follow' | 'like' | 'comment' | 'subscription' | 'tip' | 'system'
          title?: string
          message?: string
          is_read?: boolean
          created_at?: string
          related_user_id?: string | null
          related_post_id?: string | null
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
  }
}
