import supabase from '../utils/supabase/client';

export interface SubscriptionSale {
  id: string;
  creator_id: string;
  name: string;
  description?: string;
  discount_percent: number;
  start_at: string;
  end_at: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export class SubscriptionSalesService {
  static async getActiveSale(creatorId: string): Promise<SubscriptionSale | null> {
    const supabaseClient = supabase as any;
    const { data, error } = await supabaseClient
      .from('subscription_sales')
      .select('*')
      .eq('creator_id', creatorId)
      .eq('is_active', true)
      .lte('start_at', new Date().toISOString())
      .gte('end_at', new Date().toISOString())
      .order('start_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) return null;
    return (data as any) || null;
  }

  static async upsertSale(creatorId: string, sale: Partial<SubscriptionSale>) {
    const payload = {
      creator_id: creatorId,
      name: sale.name || 'Sale',
      description: sale.description || null,
      discount_percent: sale.discount_percent,
      start_at: sale.start_at,
      end_at: sale.end_at,
      is_active: sale.is_active ?? true
    };
    const supabaseClient = supabase as any;
    const { data, error } = await supabaseClient
      .from('subscription_sales')
      .upsert(payload, { onConflict: 'id' })
      .select()
      .single();
    if (error) {
      return { success: false, message: error.message };
    }
    // Notify subscribers if sale is active and in window
    try {
      const nowIso = new Date().toISOString();
      const activeWindow = (payload.is_active ?? true) && payload.start_at! <= nowIso && payload.end_at! >= nowIso;
      if (activeWindow) {
        await this.notifySubscribersOfSale(creatorId, data as SubscriptionSale);
      }
    } catch {}
    return { success: true, sale: data as SubscriptionSale };
  }

  private static async notifySubscribersOfSale(creatorId: string, sale: SubscriptionSale) {
    // Get active subscribers
    const { data: subs, error: subsError } = await supabase
      .from('subscriptions')
      .select('subscriber_id')
      .eq('creator_id', creatorId)
      .eq('status', 'active');
    if (subsError || !subs || subs.length === 0) return;

    const rows = subs.map(s => ({
      user_id: (s as any).subscriber_id,
      type: 'system',
      content: `New subscription sale: ${sale.name} - ${Math.round(sale.discount_percent)}% off`,
      metadata: {
        creator_id: creatorId,
        sale_id: sale.id,
        discount_percent: sale.discount_percent,
        end_at: sale.end_at
      }
    }));

    // Insert in chunks to avoid payload limits
    const chunkSize = 500;
    const supabaseClient = supabase as any;
    for (let i = 0; i < rows.length; i += chunkSize) {
      const chunk = rows.slice(i, i + chunkSize);
      await supabaseClient.from('notifications').insert(chunk as any);
    }
  }
}


