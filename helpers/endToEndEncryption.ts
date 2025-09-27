import * as crypto from 'crypto';
import { EncryptionService } from './encryptionService';
import { supabaseServer } from './supabaseServer';

export interface MessageKey {
  userId: string;
  publicKey: string;
  privateKey: string; // Encrypted with user's master key
  createdAt: string;
}

export class EndToEndEncryption {
  // Generate key pair for user
  static async generateKeyPair(userId: string, masterKey: string): Promise<MessageKey> {
    const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', {
      modulusLength: 2048,
      publicKeyEncoding: { type: 'spki', format: 'pem' },
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' }
    });

    // Encrypt private key with user's master key
    const encryptedPrivateKey = EncryptionService.encrypt(privateKey, masterKey);

    const messageKey: MessageKey = {
      userId,
      publicKey,
      privateKey: JSON.stringify(encryptedPrivateKey),
      createdAt: new Date().toISOString()
    };

    // Store in database
    if (supabaseServer) {
      await supabaseServer
        .from('user_message_keys')
        .upsert({
          user_id: userId,
          public_key: publicKey,
          private_key: messageKey.privateKey,
          created_at: messageKey.createdAt
        });
    }

    return messageKey;
  }

  // Get user's public key
  static async getPublicKey(userId: string): Promise<string | null> {
    if (!supabaseServer) return null;

    const { data, error } = await supabaseServer
      .from('user_message_keys')
      .select('public_key')
      .eq('user_id', userId)
      .single();

    return error ? null : data?.public_key;
  }

  // Encrypt message for recipient
  static async encryptMessage(content: string, recipientId: string, senderId: string): Promise<{
    encryptedContent: string;
    encryptedMessageKey: string;
    senderKeyId: string;
    recipientKeyId: string;
  }> {
    // Get recipient's public key
    const recipientPublicKey = await this.getPublicKey(recipientId);
    if (!recipientPublicKey) {
      throw new Error('Recipient public key not found');
    }

    // Generate a random symmetric key for this message
    const messageKey = EncryptionService.generateKey();
    
    // Encrypt message content with symmetric key
    const encryptedContent = EncryptionService.encrypt(content, messageKey);
    
    // Encrypt the symmetric key with recipient's public key
    const encryptedMessageKey = crypto.publicEncrypt(
      { key: recipientPublicKey, padding: crypto.constants.RSA_PKCS1_OAEP_PADDING },
      Buffer.from(messageKey, 'base64')
    );

    return {
      encryptedContent: JSON.stringify(encryptedContent),
      encryptedMessageKey: encryptedMessageKey.toString('base64'),
      senderKeyId: senderId,
      recipientKeyId: recipientId
    };
  }

  // Decrypt message for recipient
  static async decryptMessage(
    encryptedMessage: {
      encryptedContent: string;
      encryptedMessageKey: string;
      senderKeyId: string;
      recipientKeyId: string;
    },
    recipientId: string,
    masterKey: string
  ): Promise<string> {
    if (!supabaseServer) throw new Error('Supabase not configured');

    // Get recipient's private key
    const { data: keyData, error } = await supabaseServer
      .from('user_message_keys')
      .select('private_key')
      .eq('user_id', recipientId)
      .single();

    if (error || !keyData) {
      throw new Error('Private key not found');
    }

    // Decrypt private key with master key
    const encryptedPrivateKey = JSON.parse(keyData.private_key);
    const privateKey = EncryptionService.decrypt(encryptedPrivateKey, masterKey);

    // Decrypt the message key with private key
    const messageKeyBuffer = crypto.privateDecrypt(
      { key: privateKey, padding: crypto.constants.RSA_PKCS1_OAEP_PADDING },
      Buffer.from(encryptedMessage.encryptedMessageKey, 'base64')
    );

    const messageKey = messageKeyBuffer.toString('base64');

    // Decrypt message content
    const encryptedContent = JSON.parse(encryptedMessage.encryptedContent);
    return EncryptionService.decrypt(encryptedContent, messageKey);
  }

  // Store encrypted message
  static async storeEncryptedMessage(
    senderId: string,
    recipientId: string,
    encryptedData: {
      encryptedContent: string;
      senderKeyId: string;
      recipientKeyId: string;
    }
  ): Promise<void> {
    if (!supabaseServer) throw new Error('Supabase not configured');

    const { error } = await supabaseServer
      .from('encrypted_messages')
      .insert({
        sender_id: senderId,
        recipient_id: recipientId,
        encrypted_content: encryptedData.encryptedContent,
        sender_key_id: encryptedData.senderKeyId,
        recipient_key_id: encryptedData.recipientKeyId,
        created_at: new Date().toISOString()
      });

    if (error) throw error;
  }

  // Get encrypted messages for user
  static async getEncryptedMessages(userId: string, masterKey: string): Promise<Array<{
    id: string;
    senderId: string;
    recipientId: string;
    content: string;
    createdAt: string;
  }>> {
    if (!supabaseServer) return [];

    const { data: messages, error } = await supabaseServer
      .from('encrypted_messages')
      .select('*')
      .or(`sender_id.eq.${userId},recipient_id.eq.${userId}`)
      .order('created_at', { ascending: false });

    if (error || !messages) return [];

    // Decrypt messages
    const decryptedMessages: Array<{
      id: any;
      senderId: any;
      recipientId: any;
      content: string;
      createdAt: any;
    }> = [];
    for (const message of messages) {
      try {
        const content = await this.decryptMessage({
          encryptedContent: message.encrypted_content,
          encryptedMessageKey: message.encrypted_message_key,
          senderKeyId: message.sender_key_id,
          recipientKeyId: message.recipient_key_id
        }, userId, masterKey);

        decryptedMessages.push({
          id: message.id,
          senderId: message.sender_id,
          recipientId: message.recipient_id,
          content,
          createdAt: message.created_at
        });
      } catch (error) {
        console.error('Failed to decrypt message:', error);
        // Skip messages that can't be decrypted
      }
    }

    return decryptedMessages;
  }
}
