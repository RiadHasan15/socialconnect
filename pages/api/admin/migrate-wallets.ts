import type { NextApiRequest, NextApiResponse } from 'next';
import { supabaseServer } from '../../../helpers/supabaseServer';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    if (!supabaseServer) {
      return res.status(500).json({ error: 'Supabase server not configured' });
    }

    console.log('Starting wallet migration...');
    
    let migratedUsers = 0;
    let syncedUsers = 0;
    let errors = 0;
    const errorDetails: string[] = [];

    // Get all users from profiles table
    const { data: profiles, error: profilesError } = await supabaseServer
      .from('profiles')
      .select('id, coin_balance, username, display_name')
      .order('created_at', { ascending: true });

    if (profilesError) {
      console.error('Error fetching profiles:', profilesError);
      return res.status(500).json({ error: 'Failed to fetch user profiles' });
    }

    if (!profiles || profiles.length === 0) {
      return res.status(200).json({ 
        message: 'No users found to migrate',
        migratedUsers: 0,
        syncedUsers: 0,
        errors: 0
      });
    }

    console.log(`Found ${profiles.length} users to process`);

    // Process users in batches to avoid overwhelming the database
    const batchSize = 50;
    for (let i = 0; i < profiles.length; i += batchSize) {
      const batch = profiles.slice(i, i + batchSize);
      
      for (const profile of batch) {
        try {
          // Check if wallet exists for this user
          const { data: existingWallet, error: walletCheckError } = await supabaseServer
            .from('wallets')
            .select('user_id, coin_balance')
            .eq('user_id', profile.id)
            .single();

          if (walletCheckError && walletCheckError.code === 'PGRST116') {
            // Wallet doesn't exist, create it
            const { error: createError } = await supabaseServer
              .from('wallets')
              .insert({
                user_id: profile.id,
                coin_balance: profile.coin_balance || 0,
                hold_balance: 0,
                updated_at: new Date().toISOString()
              });

            if (createError) {
              console.error(`Error creating wallet for user ${profile.id}:`, createError);
              errors++;
              errorDetails.push(`Create wallet failed for ${profile.username || profile.id}: ${createError.message}`);
            } else {
              migratedUsers++;
              console.log(`✅ Created wallet for user ${profile.username || profile.id} with balance ${profile.coin_balance || 0}`);
            }
          } else if (walletCheckError) {
            console.error(`Error checking wallet for user ${profile.id}:`, walletCheckError);
            errors++;
            errorDetails.push(`Wallet check failed for ${profile.username || profile.id}: ${walletCheckError.message}`);
          } else if (existingWallet) {
            // Wallet exists, check if it needs syncing
            if (existingWallet.coin_balance !== (profile.coin_balance || 0)) {
              const { error: syncError } = await supabaseServer
                .from('wallets')
                .update({ 
                  coin_balance: profile.coin_balance || 0,
                  updated_at: new Date().toISOString()
                })
                .eq('user_id', profile.id);

              if (syncError) {
                console.error(`Error syncing wallet for user ${profile.id}:`, syncError);
                errors++;
                errorDetails.push(`Wallet sync failed for ${profile.username || profile.id}: ${syncError.message}`);
              } else {
                syncedUsers++;
                console.log(`🔄 Synced wallet for user ${profile.username || profile.id}: ${existingWallet.coin_balance} → ${profile.coin_balance || 0}`);
              }
            }
            // If balances match, no action needed
          }
        } catch (error) {
          console.error(`Unexpected error processing user ${profile.id}:`, error);
          errors++;
          errorDetails.push(`Unexpected error for ${profile.username || profile.id}: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
      }

      // Add a small delay between batches to be gentle on the database
      if (i + batchSize < profiles.length) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }

    const result = {
      message: 'Wallet migration completed',
      totalUsers: profiles.length,
      migratedUsers,
      syncedUsers,
      errors,
      errorDetails: errors > 0 ? errorDetails.slice(0, 10) : [], // Limit error details to first 10
      summary: {
        created: migratedUsers,
        synced: syncedUsers,
        unchanged: profiles.length - migratedUsers - syncedUsers - errors,
        failed: errors
      }
    };

    console.log('Migration summary:', result.summary);
    
    return res.status(200).json(result);

  } catch (error) {
    console.error('Fatal error in wallet migration:', error);
    return res.status(500).json({ 
      error: 'Migration failed', 
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}
