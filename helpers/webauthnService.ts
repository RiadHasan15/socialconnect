import { supabaseServer } from './supabaseServer';

export interface WebAuthnCredential {
  id: string;
  publicKey: string;
  counter: number;
  deviceType: 'cross-platform' | 'platform';
  transports: string[];
  name: string;
}

export class WebAuthnService {
  // Register a new WebAuthn credential
  static async registerCredential(
    userId: string, 
    credential: WebAuthnCredential
  ): Promise<void> {
    if (!supabaseServer) throw new Error('Supabase not configured');

    const { error } = await supabaseServer
      .from('webauthn_credentials')
      .insert({
        user_id: userId,
        credential_id: credential.id,
        public_key: credential.publicKey,
        counter: credential.counter,
        device_type: credential.deviceType,
        transports: credential.transports,
        name: credential.name,
        created_at: new Date().toISOString()
      });

    if (error) throw error;
  }

  // Get user's WebAuthn credentials
  static async getUserCredentials(userId: string): Promise<WebAuthnCredential[]> {
    if (!supabaseServer) return [];

    const { data, error } = await supabaseServer
      .from('webauthn_credentials')
      .select('*')
      .eq('user_id', userId)
      .eq('active', true);

    if (error || !data) return [];

    return data.map(cred => ({
      id: cred.credential_id,
      publicKey: cred.public_key,
      counter: cred.counter,
      deviceType: cred.device_type,
      transports: cred.transports || [],
      name: cred.name
    }));
  }

  // Verify WebAuthn authentication
  static async verifyAuthentication(
    userId: string, 
    credentialId: string, 
    signature: string,
    authenticatorData: string,
    clientDataJSON: string
  ): Promise<boolean> {
    if (!supabaseServer) return false;

    try {
      // Get stored credential
      const { data: credential, error } = await supabaseServer
        .from('webauthn_credentials')
        .select('*')
        .eq('user_id', userId)
        .eq('credential_id', credentialId)
        .eq('active', true)
        .single();

      if (error || !credential) return false;

      // In a real implementation, you would:
      // 1. Verify the signature using the stored public key
      // 2. Check the authenticator data
      // 3. Verify the client data JSON
      // 4. Update the counter
      
      // For now, we'll do a basic verification
      const isValid = credential.public_key && signature && authenticatorData && clientDataJSON;
      
      if (isValid) {
        // Update counter
        await supabaseServer
          .from('webauthn_credentials')
          .update({ 
            counter: credential.counter + 1,
            last_used: new Date().toISOString()
          })
          .eq('id', credential.id);
      }

      return isValid;
    } catch (error) {
      console.error('WebAuthn verification error:', error);
      return false;
    }
  }

  // Remove a WebAuthn credential
  static async removeCredential(userId: string, credentialId: string): Promise<void> {
    if (!supabaseServer) throw new Error('Supabase not configured');

    const { error } = await supabaseServer
      .from('webauthn_credentials')
      .update({ active: false })
      .eq('user_id', userId)
      .eq('credential_id', credentialId);

    if (error) throw error;
  }

  // Check if user has WebAuthn enabled
  static async hasWebAuthnEnabled(userId: string): Promise<boolean> {
    const credentials = await this.getUserCredentials(userId);
    return credentials.length > 0;
  }
}
