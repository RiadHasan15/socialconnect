import { supabaseServer } from './supabaseServer';

export interface IdempotencyRequest {
  key: string;
  endpoint: string;
  method: string;
  user_id?: string;
  payload_hash?: string;
  response_data?: any;
  status_code?: number;
}

/**
 * Check if idempotency key has been used before
 */
export async function checkIdempotency(key: string, endpoint: string): Promise<{
  exists: boolean;
  response?: any;
  status_code?: number;
}> {
  if (!supabaseServer) throw new Error('Supabase server not configured');
  
  const { data, error } = await supabaseServer
    .from('idempotency_keys')
    .select('response_data, status_code')
    .eq('key', key)
    .eq('endpoint', endpoint)
    .single();
  
  if (error && error.code !== 'PGRST116') { // PGRST116 = not found
    throw error;
  }
  
  return {
    exists: !!data,
    response: data?.response_data,
    status_code: data?.status_code,
  };
}

/**
 * Store idempotency key with response
 */
export async function storeIdempotency(request: IdempotencyRequest): Promise<void> {
  if (!supabaseServer) throw new Error('Supabase server not configured');
  
  const { error } = await supabaseServer
    .from('idempotency_keys')
    .insert({
      key: request.key,
      endpoint: request.endpoint,
      method: request.method,
      user_id: request.user_id,
      payload_hash: request.payload_hash,
      response_data: request.response_data,
      status_code: request.status_code,
      created_at: new Date().toISOString(),
    });
  
  if (error) throw error;
}

/**
 * Generate payload hash for request deduplication
 */
export function generatePayloadHash(payload: any): string {
  const crypto = require('crypto');
  const normalizedPayload = JSON.stringify(payload, Object.keys(payload).sort());
  return crypto.createHash('sha256').update(normalizedPayload).digest('hex');
}

/**
 * Middleware function for API routes to handle idempotency
 */
export function withIdempotency(handler: Function) {
  return async (req: any, res: any, ...args: any[]) => {
    const idempotencyKey = req.headers['idempotency-key'] as string;
    
    // Skip idempotency for GET requests and if no key provided
    if (req.method === 'GET' || !idempotencyKey) {
      return handler(req, res, ...args);
    }
    
    const endpoint = req.url?.split('?')[0] || 'unknown';
    
    try {
      // Check if we've seen this request before
      const existing = await checkIdempotency(idempotencyKey, endpoint);
      
      if (existing.exists) {
        // Return cached response
        return res.status(existing.status_code || 200).json(existing.response);
      }
      
      // Create a wrapper to capture the response
      const originalJson = res.json;
      const originalStatus = res.status;
      let capturedResponse: any;
      let capturedStatus = 200;
      
      res.status = function(code: number) {
        capturedStatus = code;
        return originalStatus.call(this, code);
      };
      
      res.json = function(data: any) {
        capturedResponse = data;
        
        // Store idempotency record (fire and forget)
        storeIdempotency({
          key: idempotencyKey,
          endpoint,
          method: req.method,
          user_id: args[0]?.id, // Assuming user is first arg in authenticated routes
          payload_hash: generatePayloadHash(req.body),
          response_data: data,
          status_code: capturedStatus,
        }).catch(err => {
          console.error('Failed to store idempotency key:', err);
        });
        
        return originalJson.call(this, data);
      };
      
      // Execute the original handler
      return handler(req, res, ...args);
      
    } catch (error) {
      console.error('Idempotency check failed:', error);
      // Continue with normal processing if idempotency fails
      return handler(req, res, ...args);
    }
  };
}
