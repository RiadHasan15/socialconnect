import { createClient } from '@supabase/supabase-js'
import { Database } from './types'

// Supabase configuration
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

// Create Supabase client with TypeScript support
export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
    flowType: 'pkce',
    storageKey: 'sb-kycpcmsfvawtvmtjseat-auth-token',
    storage: typeof window !== 'undefined' ? window.localStorage : undefined
  },
  realtime: {
    params: {
      eventsPerSecond: 10
    }
  },
  global: {
    headers: {
      'X-Client-Info': 'supabase-js-web'
    }
  }
})

// Service role client for admin operations (server-side only)
// Only create this client when we're on the server and have the service role key
export const supabaseAdmin: ReturnType<typeof createClient<Database>> | null = 
  typeof window === 'undefined' && process.env.SUPABASE_SERVICE_ROLE_KEY
    ? createClient<Database>(
        supabaseUrl,
        process.env.SUPABASE_SERVICE_ROLE_KEY,
        {
          auth: {
            autoRefreshToken: false,
            persistSession: false
          }
        }
      )
    : null;

// Helper functions for common operations
export const supabaseHelpers = {
  // Authentication helpers
  auth: {
    async signInWithGoogle() {
      return await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          queryParams: {
            access_type: 'offline',
            prompt: 'consent',
          }
        }
      })
    },

    async signOut() {
      return await supabase.auth.signOut()
    },

    async getUser() {
      return await supabase.auth.getUser()
    },

    async getSession() {
      return await supabase.auth.getSession()
    }
  },

  // Profile helpers
  profiles: {
    async getProfile(userId: string) {
      return await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single()
    },

    async updateProfile(userId: string, updates: Partial<Database['public']['Tables']['profiles']['Update']>) {
      return await (supabase as any)
        .from('profiles')
        .update(updates)
        .eq('id', userId)
        .select()
        .single()
    },

    async createProfile(profile: Database['public']['Tables']['profiles']['Insert']) {
      return await (supabase as any)
        .from('profiles')
        .insert(profile)
        .select()
        .single()
    },

    async searchProfiles(query: string, limit: number = 10) {
      return await supabase
        .from('profiles')
        .select('id, username, display_name, avatar_url, bio, is_creator')
        .or(`username.ilike.%${query}%, display_name.ilike.%${query}%`)
        .limit(limit)
    }
  },

  // Posts helpers
  posts: {
    async getFeed(userId?: string, offset: number = 0, limit: number = 10) {
      if (userId) {
        // Use the database function for authenticated users
        return await (supabase.rpc as any)('get_user_feed', {
          requesting_user_id: userId,
          page_offset: offset,
          page_limit: limit
        })
      } else {
        // Public feed for non-authenticated users
        return await supabase
          .from('posts')
          .select(`
            id,
            user_id,
            caption,
            media_urls,
            likes_count,
            comments_count,
            tips_count,
            is_premium,
            created_at,
            profiles:user_id (
              username,
              display_name,
              avatar_url
            )
          `)
          .eq('is_premium', false)
          .order('created_at', { ascending: false })
          .range(offset, offset + limit - 1)
      }
    },

    async createPost(post: Database['public']['Tables']['posts']['Insert']) {
      return await (supabase as any)
        .from('posts')
        .insert(post)
        .select()
        .single()
    },

    async likePost(postId: string, userId: string) {
      return await (supabase as any)
        .from('post_likes')
        .insert({ post_id: postId, user_id: userId })
    },

    async unlikePost(postId: string, userId: string) {
      return await (supabase as any)
        .from('post_likes')
        .delete()
        .eq('post_id', postId)
        .eq('user_id', userId)
    },

    async addComment(comment: any) {
      return await (supabase as any)
        .from('post_comments')
        .insert(comment)
        .select()
        .single()
    }
  },

  // Messages helpers
  messages: {
    async getConversations(userId: string) {
      return await supabase
        .from('conversations')
        .select(`
          id,
          participant1_id,
          participant2_id,
          updated_at,
          last_message_id,
          profiles:participant1_id (username, display_name, avatar_url),
          profiles:participant2_id (username, display_name, avatar_url),
          messages:last_message_id (content, created_at)
        `)
        .or(`participant1_id.eq.${userId}, participant2_id.eq.${userId}`)
        .order('updated_at', { ascending: false })
    },

    async getMessages(conversationId: string, offset: number = 0, limit: number = 50) {
      return await supabase
        .from('messages')
        .select(`
          id,
          sender_id,
          content,
          read_at,
          created_at,
          profiles:sender_id (username, display_name, avatar_url)
        `)
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1)
    },

    async sendMessage(message: Database['public']['Tables']['messages']['Insert']) {
      return await (supabase as any)
        .from('messages')
        .insert(message)
        .select()
        .single()
    },

    async markAsRead(messageIds: string[]) {
      return await (supabase as any)
        .from('messages')
        .update({ read_at: new Date().toISOString() })
        .in('id', messageIds)
    }
  },

  // Subscriptions helpers
  subscriptions: {
    async getSubscriptions(userId: string) {
      return await supabase
        .from('subscriptions')
        .select(`
          id,
          creator_id,
          status,
          price,
          billing_cycle,
          started_at,
          ends_at,
          profiles:creator_id (username, display_name, avatar_url)
        `)
        .eq('subscriber_id', userId)
        .eq('status', 'active')
    },

    async getSubscribers(creatorId: string) {
      return await supabase
        .from('subscriptions')
        .select(`
          id,
          subscriber_id,
          status,
          price,
          started_at,
          profiles:subscriber_id (username, display_name, avatar_url)
        `)
        .eq('creator_id', creatorId)
        .eq('status', 'active')
    },

    async createSubscription(subscription: Database['public']['Tables']['subscriptions']['Insert']) {
      return await (supabase as any)
        .from('subscriptions')
        .insert(subscription)
        .select()
        .single()
    }
  },

  // Transactions helpers
  transactions: {
    async getUserTransactions(userId: string, offset: number = 0, limit: number = 20) {
      return await supabase
        .from('transactions')
        .select('*')
        .or(`sender_id.eq.${userId}, recipient_id.eq.${userId}`)
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1)
    },

    async createTransaction(transaction: Database['public']['Tables']['transactions']['Insert']) {
      return await (supabase as any)
        .from('transactions')
        .insert(transaction)
        .select()
        .single()
    },

    async getCreatorAnalytics(creatorId: string, requestingUserId: string) {
      return await (supabase.rpc as any)('get_creator_analytics', {
        creator_id: creatorId,
        requesting_user_id: requestingUserId
      })
    }
  },

  // Storage helpers
  storage: {
    async uploadAvatar(userId: string, file: File) {
      const fileExt = file.name.split('.').pop()
      const fileName = `${userId}.${fileExt}`
      const filePath = `avatars/${fileName}`

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, { upsert: true })

      if (uploadError) throw uploadError

      const { data } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath)

      return data.publicUrl
    },

    async uploadPostMedia(userId: string, file: File) {
      const fileExt = file.name.split('.').pop()
      const fileName = `${userId}/${Date.now()}.${fileExt}`
      const filePath = `posts/${fileName}`

      const { error: uploadError } = await supabase.storage
        .from('posts')
        .upload(filePath, file)

      if (uploadError) throw uploadError

      const { data } = supabase.storage
        .from('posts')
        .getPublicUrl(filePath)

      return data.publicUrl
    },

    async uploadVerificationDoc(userId: string, file: File) {
      const fileExt = file.name.split('.').pop()
      const fileName = `${userId}/${Date.now()}-${file.name}`
      const filePath = `verification-docs/${fileName}`

      const { error: uploadError } = await supabase.storage
        .from('verification-docs')
        .upload(filePath, file)

      if (uploadError) throw uploadError

      const { data } = supabase.storage
        .from('verification-docs')
        .getPublicUrl(filePath)

      return data.publicUrl
    }
  },

  // Real-time helpers
  realtime: {
    subscribeToMessages(conversationId: string, callback: (payload: any) => void) {
      return supabase
        .channel(`messages:${conversationId}`)
        .on('postgres_changes', {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`
        }, callback)
        .subscribe()
    },

    subscribeToNotifications(userId: string, callback: (payload: any) => void) {
      return supabase
        .channel(`notifications:${userId}`)
        .on('postgres_changes', {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`
        }, callback)
        .subscribe()
    },

    subscribeToPostLikes(postId: string, callback: (payload: any) => void) {
      return supabase
        .channel(`post_likes:${postId}`)
        .on('postgres_changes', {
          event: '*',
          schema: 'public',
          table: 'post_likes',
          filter: `post_id=eq.${postId}`
        }, callback)
        .subscribe()
    }
  }
}

// Export types for use in components
export type { Database } from './types'
export type Profile = Database['public']['Tables']['profiles']['Row']
export type Post = Database['public']['Tables']['posts']['Row']
export type Message = Database['public']['Tables']['messages']['Row']
export type Conversation = Database['public']['Tables']['conversations']['Row']
export type Subscription = Database['public']['Tables']['subscriptions']['Row']
export type Transaction = Database['public']['Tables']['transactions']['Row']
