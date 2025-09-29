import supabase from '../utils/supabase/client';

export interface VisitorSession {
  session_id: string;
  user_id?: string;
  ip_address?: string;
  user_agent?: string;
  country?: string;
  city?: string;
  referrer?: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  is_bot?: boolean;
}

export interface PageView {
  session_id: string;
  user_id?: string;
  page_path: string;
  page_title?: string;
  referrer?: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  view_duration?: number;
}

export interface ConversionEvent {
  session_id: string;
  user_id?: string;
  event_type: 'registration' | 'subscription' | 'tip' | 'profile_view' | 'follow' | 'unfollow';
  event_data?: Record<string, any>;
}

class VisitorTrackingService {
  private sessionId: string | null = null;
  private sessionStartTime: number = 0;

  constructor() {
    this.initializeSession();
  }

  private initializeSession() {
    // Generate or retrieve session ID
    this.sessionId = this.getOrCreateSessionId();
    this.sessionStartTime = Date.now();
  }

  private getOrCreateSessionId(): string {
    // Check if we're on the client side
    if (typeof window === 'undefined' || typeof sessionStorage === 'undefined') {
      // Return a temporary session ID for server-side rendering
      return this.generateSessionId();
    }
    
    // Check if session ID exists in sessionStorage
    let sessionId = sessionStorage.getItem('visitor_session_id');
    
    if (!sessionId) {
      // Generate new session ID
      sessionId = this.generateSessionId();
      sessionStorage.setItem('visitor_session_id', sessionId);
    }
    
    return sessionId;
  }

  private generateSessionId(): string {
    // Generate a unique session ID
    const timestamp = Date.now().toString(36);
    const randomStr = Math.random().toString(36).substring(2, 15);
    return `${timestamp}_${randomStr}`;
  }

  private async getLocationData(): Promise<{ country?: string; city?: string }> {
    try {
      // You can integrate with IP geolocation services here
      // For now, we'll return empty data
      return {};
    } catch (error) {
      console.error('Error getting location data:', error);
      return {};
    }
  }

  private isBot(userAgent: string): boolean {
    const botPatterns = [
      /bot/i, /crawler/i, /spider/i, /scraper/i,
      /googlebot/i, /bingbot/i, /slurp/i, /duckduckbot/i,
      /baiduspider/i, /yandexbot/i, /facebookexternalhit/i,
      /twitterbot/i, /linkedinbot/i, /whatsapp/i, /telegram/i
    ];
    
    return botPatterns.some(pattern => pattern.test(userAgent));
  }

  private extractUTMParams(): { utm_source?: string; utm_medium?: string; utm_campaign?: string } {
    if (typeof window === 'undefined') {
      return {};
    }
    
    const urlParams = new URLSearchParams(window.location.search);
    return {
      utm_source: urlParams.get('utm_source') || undefined,
      utm_medium: urlParams.get('utm_medium') || undefined,
      utm_campaign: urlParams.get('utm_campaign') || undefined,
    };
  }

  async trackVisitor(userId?: string): Promise<void> {
    if (!this.sessionId || typeof window === 'undefined') return;

    try {
      const userAgent = navigator.userAgent;
      const isBotUser = this.isBot(userAgent);
      const utmParams = this.extractUTMParams();
      const locationData = await this.getLocationData();

      const visitorData: VisitorSession = {
        session_id: this.sessionId,
        user_id: userId,
        user_agent: userAgent,
        referrer: document.referrer || undefined,
        is_bot: isBotUser,
        ...utmParams,
        ...locationData,
      };

      // Check if session already exists
      const { data: existingSession } = await supabase
        .from('visitor_sessions')
        .select('id')
        .eq('session_id', this.sessionId)
        .single();

      if (existingSession) {
        // Update existing session
        await (supabase as any)
          .from('visitor_sessions')
          .update({
            user_id: userId,
            last_visit_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          } as any)
          .eq('session_id', this.sessionId);
      } else {
        // Insert new session
        await (supabase as any)
          .from('visitor_sessions')
          .insert(visitorData as any);
      }
    } catch (error) {
      console.error('Error tracking visitor:', error);
    }
  }

  async trackPageView(pagePath: string, pageTitle?: string, userId?: string): Promise<void> {
    if (!this.sessionId || typeof window === 'undefined') return;

    try {
      const utmParams = this.extractUTMParams();
      const viewDuration = this.sessionStartTime ? Math.floor((Date.now() - this.sessionStartTime) / 1000) : undefined;

      const pageViewData: PageView = {
        session_id: this.sessionId,
        user_id: userId,
        page_path: pagePath,
        page_title: pageTitle || document.title,
        referrer: document.referrer || undefined,
        view_duration: viewDuration,
        ...utmParams,
      };

      await (supabase as any)
        .from('page_views')
        .insert(pageViewData as any);

      // Reset session start time for next page view
      this.sessionStartTime = Date.now();
    } catch (error) {
      console.error('Error tracking page view:', error);
    }
  }

  async trackConversion(eventType: ConversionEvent['event_type'], eventData?: Record<string, any>, userId?: string): Promise<void> {
    if (!this.sessionId) return;

    try {
      const conversionData: ConversionEvent = {
        session_id: this.sessionId,
        user_id: userId,
        event_type: eventType,
        event_data: eventData,
      };

      await (supabase as any)
        .from('conversion_events')
        .insert(conversionData as any);
    } catch (error) {
      console.error('Error tracking conversion:', error);
    }
  }

  // Analytics functions
  async getUniqueVisitors(startDate?: Date, endDate?: Date): Promise<number> {
    try {
      const start = startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000); // 30 days ago
      const end = endDate || new Date();

      const { data, error } = await (supabase as any)
        .rpc('get_unique_visitors', {
          start_date: start.toISOString(),
          end_date: end.toISOString(),
        } as any);

      if (error) throw error;
      return data || 0;
    } catch (error) {
      console.error('Error getting unique visitors:', error);
      return 0;
    }
  }

  async getPageViews(startDate?: Date, endDate?: Date): Promise<number> {
    try {
      const start = startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000); // 30 days ago
      const end = endDate || new Date();

      const { data, error } = await (supabase as any)
        .rpc('get_page_views', {
          start_date: start.toISOString(),
          end_date: end.toISOString(),
        } as any);

      if (error) throw error;
      return data || 0;
    } catch (error) {
      console.error('Error getting page views:', error);
      return 0;
    }
  }

  async getConversionFunnelData(): Promise<Array<{ stage: string; count: number; percentage: number }>> {
    try {
      // Get unique visitors (last 30 days)
      const uniqueVisitors = await this.getUniqueVisitors();

      // Get registered users
      const { count: registeredUsers } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true });

      // Get subscribers (pro/elite users)
      const { count: subscribers } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .in('plan', ['pro', 'elite']);

      // Get active subscriptions
      const { count: activeSubscriptions } = await supabase
        .from('subscriptions')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'active');

      const total = uniqueVisitors;
      const registered = registeredUsers || 0;
      const subs = subscribers || 0;
      const activeSubs = activeSubscriptions || 0;

      return [
        { 
          stage: 'Visitors', 
          count: total, 
          percentage: 100 
        },
        { 
          stage: 'Registered', 
          count: registered, 
          percentage: total > 0 ? Math.round((registered / total) * 100 * 10) / 10 : 0 
        },
        { 
          stage: 'Subscribers', 
          count: subs, 
          percentage: total > 0 ? Math.round((subs / total) * 100 * 10) / 10 : 0 
        },
        { 
          stage: 'Active Subscribers', 
          count: activeSubs, 
          percentage: total > 0 ? Math.round((activeSubs / total) * 100 * 10) / 10 : 0 
        },
      ].filter(stage => stage.count > 0 || stage.stage === 'Visitors');
    } catch (error) {
      console.error('Error getting conversion funnel data:', error);
      return [];
    }
  }
}

// Export singleton instance
export const visitorTracker = new VisitorTrackingService();
