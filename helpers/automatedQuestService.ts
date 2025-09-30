import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export interface QuestTrigger {
  questSlug: string;
  triggerType: 'login' | 'post_created' | 'profile_updated' | 'subscription_created' | 'tip_sent' | 'follow' | 'comment';
  conditions?: {
    minAmount?: number;
    requiredFields?: string[];
    daily?: boolean;
    weekly?: boolean;
  };
}

export class AutomatedQuestService {
  
  /**
   * Process user login and check for daily login quest
   */
  static async processLoginQuest(userId: string): Promise<void> {
    try {
      console.log('🎯 Processing login quest for user:', userId);
      
      const quest = await this.getQuestBySlug('daily_login');
      if (!quest || !quest.active) return;

      const canComplete = await this.canCompleteQuest(userId, quest.id);
      if (canComplete) {
        await this.completeQuestAutomatically(userId, quest);
      }
    } catch (error) {
      console.error('Error processing login quest:', error);
    }
  }

  /**
   * Process post creation and check for first post quest
   */
  static async processPostCreationQuest(userId: string): Promise<void> {
    try {
      console.log('📝 Processing post creation quest for user:', userId);
      
      // Check for first post quest
      const firstPostQuest = await this.getQuestBySlug('first_post');
      if (firstPostQuest && firstPostQuest.active) {
        const userPostCount = await this.getUserPostCount(userId);
        if (userPostCount === 1) { // First post
          await this.completeQuestAutomatically(userId, firstPostQuest);
        }
      }

      // Check for weekly post quest
      const weeklyPostQuest = await this.getQuestBySlug('weekly_posts');
      if (weeklyPostQuest && weeklyPostQuest.active) {
        const weeklyPostCount = await this.getUserWeeklyPostCount(userId);
        if (weeklyPostCount >= 5) { // 5 posts this week
          const canComplete = await this.canCompleteQuest(userId, weeklyPostQuest.id);
          if (canComplete) {
            await this.completeQuestAutomatically(userId, weeklyPostQuest);
          }
        }
      }
    } catch (error) {
      console.error('Error processing post creation quest:', error);
    }
  }

  /**
   * Process profile completion quest
   */
  static async processProfileCompletionQuest(userId: string): Promise<void> {
    try {
      console.log('👤 Processing profile completion quest for user:', userId);
      
      const quest = await this.getQuestBySlug('profile_complete');
      if (!quest || !quest.active) return;

      const isProfileComplete = await this.isUserProfileComplete(userId);
      if (isProfileComplete) {
        const canComplete = await this.canCompleteQuest(userId, quest.id);
        if (canComplete) {
          await this.completeQuestAutomatically(userId, quest);
        }
      }
    } catch (error) {
      console.error('Error processing profile completion quest:', error);
    }
  }

  /**
   * Process tip sending quest
   */
  static async processTipQuest(senderId: string, amount: number): Promise<void> {
    try {
      console.log('💰 Processing tip quest for user:', senderId, 'amount:', amount);
      
      const quest = await this.getQuestBySlug('first_tip');
      if (!quest || !quest.active) return;

      const canComplete = await this.canCompleteQuest(senderId, quest.id);
      if (canComplete && amount >= 10) { // Minimum tip amount
        await this.completeQuestAutomatically(senderId, quest);
      }
    } catch (error) {
      console.error('Error processing tip quest:', error);
    }
  }

  /**
   * Process subscription quest
   */
  static async processSubscriptionQuest(userId: string): Promise<void> {
    try {
      console.log('⭐ Processing subscription quest for user:', userId);
      
      const quest = await this.getQuestBySlug('first_subscription');
      if (!quest || !quest.active) return;

      const canComplete = await this.canCompleteQuest(userId, quest.id);
      if (canComplete) {
        await this.completeQuestAutomatically(userId, quest);
      }
    } catch (error) {
      console.error('Error processing subscription quest:', error);
    }
  }

  /**
   * Process invite friend quest
   */
  static async processInviteFriendQuest(userId: string): Promise<void> {
    try {
      console.log('👥 Processing invite friend quest for user:', userId);
      
      const quest = await this.getQuestBySlug('invite_friend');
      if (!quest || !quest.active) return;

      const canComplete = await this.canCompleteQuest(userId, quest.id);
      if (canComplete) {
        await this.completeQuestAutomatically(userId, quest);
      }
    } catch (error) {
      console.error('Error processing invite friend quest:', error);
    }
  }

  /**
   * Get quest by slug
   */
  private static async getQuestBySlug(slug: string): Promise<any> {
    const { data: quest, error } = await supabase
      .from('quests')
      .select('*')
      .eq('slug', slug)
      .eq('active', true)
      .single();

    if (error && error.code !== 'PGRST116') {
      console.error('Error fetching quest:', error);
      return null;
    }

    return quest;
  }

  /**
   * Check if user can complete a quest (considering cooldowns and max claims)
   */
  private static async canCompleteQuest(userId: string, questId: string): Promise<boolean> {
    const { data: progress, error } = await supabase
      .from('user_quest_progress')
      .select('*')
      .eq('user_id', userId)
      .eq('quest_id', questId)
      .single();

    if (error && error.code !== 'PGRST116') {
      console.error('Error checking quest progress:', error);
      return false;
    }

    // Get quest details for max claims and cooldown
    const { data: quest } = await supabase
      .from('quests')
      .select('max_claims_per_user, cooldown_seconds')
      .eq('id', questId)
      .single();

    if (!quest) return false;

    // No progress record = can complete
    if (!progress) return true;

    // Check max claims
    if (progress.claims_count >= quest.max_claims_per_user) {
      return false;
    }

    // Check cooldown
    if (quest.cooldown_seconds > 0 && progress.last_action_at) {
      const lastActionTime = new Date(progress.last_action_at);
      const cooldownEndTime = new Date(lastActionTime.getTime() + quest.cooldown_seconds * 1000);
      const now = new Date();
      
      if (cooldownEndTime > now) {
        return false; // Still on cooldown
      }
    }

    return true;
  }

  /**
   * Automatically complete a quest and award rubies
   */
  private static async completeQuestAutomatically(userId: string, quest: any): Promise<void> {
    try {
      console.log('🎉 Auto-completing quest:', quest.slug, 'for user:', userId);

      // Call the quest completion function
      const { data: result, error } = await supabase.rpc('complete_quest_transaction', {
        p_user_id: userId,
        p_quest_id: quest.id,
        p_ruby_reward: quest.ruby_reward,
        p_quest_slug: quest.slug
      });

      if (error) {
        console.error('Error completing quest:', error);
        return;
      }

      console.log('✅ Quest completed successfully:', result);

      // Optional: Send notification to user
      await this.notifyUser(userId, quest);

    } catch (error) {
      console.error('Error in completeQuestAutomatically:', error);
    }
  }

  /**
   * Send notification to user about quest completion
   */
  private static async notifyUser(userId: string, quest: any): Promise<void> {
    try {
      // This could integrate with your notification system
      console.log(`🔔 Notification: User ${userId} completed quest "${quest.title}" and earned ${quest.ruby_reward} rubies!`);
      
      // You could add a notifications table entry here
      // Or send a real-time notification via websocket
      // Or add to user's inbox/messages
      
    } catch (error) {
      console.error('Error sending notification:', error);
    }
  }

  /**
   * Get user's total post count
   */
  private static async getUserPostCount(userId: string): Promise<number> {
    const { count, error } = await supabase
      .from('posts')
      .select('id', { count: 'exact' })
      .eq('user_id', userId);

    if (error) {
      console.error('Error getting user post count:', error);
      return 0;
    }

    return count || 0;
  }

  /**
   * Get user's posts from this week
   */
  private static async getUserWeeklyPostCount(userId: string): Promise<number> {
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

    const { count, error } = await supabase
      .from('posts')
      .select('id', { count: 'exact' })
      .eq('user_id', userId)
      .gte('created_at', oneWeekAgo.toISOString());

    if (error) {
      console.error('Error getting user weekly post count:', error);
      return 0;
    }

    return count || 0;
  }

  /**
   * Check if user profile is complete
   */
  private static async isUserProfileComplete(userId: string): Promise<boolean> {
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('display_name, bio, avatar_url, profession')
      .eq('id', userId)
      .single();

    if (error || !profile) return false;

    // Profile is complete if it has display name, bio, avatar, and profession
    return !!(
      profile.display_name && 
      profile.bio && 
      profile.avatar_url && 
      profile.profession && 
      profile.profession.length > 0
    );
  }
}

export default AutomatedQuestService;