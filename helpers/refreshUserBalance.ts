import supabase from '../utils/supabase/client';

// Type-safe wrapper for supabase operations
const supabaseClient = supabase as any;

/**
 * Force refresh user balance from the wallets table to the profiles table
 * Call this after a successful payment to ensure UI shows updated balance
 */
export async function refreshUserBalance(userId: string): Promise<boolean> {
  try {
    // Call a Supabase RPC function that syncs wallet balance to profile
    const { error } = await supabaseClient.rpc('sync_user_coin_balance', {
      p_user_id: userId
    });
    
    if (error) {
      console.error('Error syncing user balance:', error);
      return false;
    }
    
    return true;
  } catch (error) {
    console.error('Error in refreshUserBalance:', error);
    return false;
  }
}

/**
 * Get current coin balance from wallets table
 */
export async function getCurrentCoinBalance(userId: string): Promise<number> {
  try {
    const supabaseClient = supabase as any;
    const { data, error } = await supabaseClient
      .from('wallets')
      .select('coin_balance')
      .eq('user_id', userId)
      .single();
    
    if (error || !data) {
      console.error('Error fetching coin balance:', error);
      return 0;
    }
    
    return (data as any).coin_balance || 0;
  } catch (error) {
    console.error('Error in getCurrentCoinBalance:', error);
    return 0;
  }
}
