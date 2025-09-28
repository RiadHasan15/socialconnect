import type { NextApiHandler, NextApiRequest, NextApiResponse } from 'next';
import { z } from 'zod';

// Very simple in-memory rate limiter (per process). For production, use Redis.
const ipBuckets = new Map<string, { count: number; resetAt: number }>();

export function withRateLimit(options: { windowMs: number; max: number }) {
  const { windowMs, max } = options;
  return (handler: NextApiHandler): NextApiHandler => async (req, res) => {
    const ip = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const bucket = ipBuckets.get(ip) || { count: 0, resetAt: now + windowMs };
    if (now > bucket.resetAt) {
      bucket.count = 0;
      bucket.resetAt = now + windowMs;
    }
    bucket.count += 1;
    ipBuckets.set(ip, bucket);

    res.setHeader('X-RateLimit-Limit', String(max));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, max - bucket.count)));
    res.setHeader('X-RateLimit-Reset', String(Math.ceil(bucket.resetAt / 1000)));

    if (bucket.count > max) {
      return res.status(429).json({ error: 'Rate limit exceeded' });
    }

    return handler(req, res);
  };
}

export function withValidation<T extends z.ZodTypeAny>(schema: T) {
  return (handler: NextApiHandler): NextApiHandler => async (req, res) => {
    const body = req.method === 'GET' ? req.query : req.body;
    const result = schema.safeParse(body);
    if (!result.success) {
      return res.status(400).json({ error: 'Invalid request', details: result.error.flatten() });
    }
    // Attach parsed data for downstream handlers
    (req as any).validated = result.data;
    return handler(req, res);
  };
}

export function withErrorHandling(handler: NextApiHandler): NextApiHandler {
  return async (req: NextApiRequest, res: NextApiResponse) => {
    try {
      return await handler(req, res);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      console.error('API error:', err);
      return res.status(500).json({ error: message });
    }
  };
}

// Request logging for audit trails
export function withAuditLogging(handler: NextApiHandler): NextApiHandler {
  return async (req: NextApiRequest, res: NextApiResponse) => {
    const startTime = Date.now();
    const ip = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.socket.remoteAddress || 'unknown';
    const userAgent = req.headers['user-agent'] || 'unknown';
    
    console.log(`[AUDIT] ${req.method} ${req.url} - IP: ${ip} - User-Agent: ${userAgent}`);
    
    // Override res.json to capture response
    const originalJson = res.json;
    let responseData: any;
    res.json = function(body: any) {
      responseData = body;
      return originalJson.call(this, body);
    };

    const result = await handler(req, res);
    
    const duration = Date.now() - startTime;
    const status = res.statusCode;
    const success = status >= 200 && status < 400;
    
    console.log(`[AUDIT] ${req.method} ${req.url} - ${status} - ${duration}ms - ${success ? 'SUCCESS' : 'FAILED'}`);
    
    // Log to database for critical endpoints
    try {
      const shouldPersist = Boolean(
        req.url?.includes('/admin/') ||
        req.url?.includes('/payouts') ||
        req.url?.includes('/manage-coins') ||
        req.url?.startsWith('/api/')
      );
      if (shouldPersist) {
        // lazy import to avoid server bundle issues
        const { supabaseServer } = await import('./supabaseServer');
        if (supabaseServer) {
          const authHeader = req.headers['authorization'] as string | undefined;
          let userId: string | null = null;
          try {
            if (authHeader?.startsWith('Bearer ')) {
              const token = authHeader.substring(7);
              const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64').toString());
              userId = payload?.sub ?? null;
            }
          } catch {}

          await supabaseServer.from('audit_logs').insert({
            user_id: userId,
            ip,
            method: req.method,
            path: req.url,
            status,
            duration_ms: duration,
            user_agent: userAgent,
            request_body: sanitizeForLog(req.body),
            response_body: sanitizeForLog(responseData),
          });
        }
      }
    } catch (e) {
      console.error('Failed to persist audit log:', e);
    }
    
    return result;
  };
}

function sanitizeForLog(data: any) {
  if (!data) return null;
  try {
    const clone = JSON.parse(JSON.stringify(data));
    const redact = (obj: any) => {
      if (!obj || typeof obj !== 'object') return;
      for (const k of Object.keys(obj)) {
        const key = k.toLowerCase();
        if (['password', 'token', 'api_key', 'secret', 'authorization'].includes(key)) {
          obj[k] = '[REDACTED]';
          continue;
        }
        if (typeof obj[k] === 'object') redact(obj[k]);
      }
    };
    redact(clone);
    return clone;
  } catch {
    return null;
  }
}

// IP blocking for suspicious activity
const blockedIPs = new Set<string>();
const suspiciousActivity = new Map<string, { count: number; lastActivity: number }>();

export function withIPBlocking(handler: NextApiHandler): NextApiHandler {
  return async (req: NextApiRequest, res: NextApiResponse) => {
    const ip = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.socket.remoteAddress || 'unknown';
    
    // Check if IP is blocked
    if (blockedIPs.has(ip)) {
      console.warn(`[SECURITY] Blocked IP ${ip} attempted access to ${req.url}`);
      return res.status(403).json({ error: 'Access denied' });
    }
    
    // Track suspicious activity
    const now = Date.now();
    const activity = suspiciousActivity.get(ip) || { count: 0, lastActivity: now };
    
    // Reset counter if more than 1 hour since last activity
    if (now - activity.lastActivity > 3600000) {
      activity.count = 0;
    }
    
    activity.count += 1;
    activity.lastActivity = now;
    suspiciousActivity.set(ip, activity);
    
    // Block IP if too many requests (more than 100 in an hour)
    if (activity.count > 100) {
      blockedIPs.add(ip);
      console.warn(`[SECURITY] IP ${ip} blocked for suspicious activity (${activity.count} requests)`);
      return res.status(403).json({ error: 'Access denied due to suspicious activity' });
    }
    
    return handler(req, res);
  };
}

// Session timeout middleware
export function withSessionTimeout(timeoutMs: number = 3600000) { // 1 hour default
  return (handler: NextApiHandler): NextApiHandler => async (req, res) => {
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith('Bearer ')) {
      try {
        const token = authHeader.substring(7);
        // Decode JWT to check timestamp (simplified - in production use proper JWT library)
        const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64').toString());
        const now = Math.floor(Date.now() / 1000);
        
        if (payload.exp && payload.exp < now) {
          return res.status(401).json({ error: 'Session expired' });
        }
        
        // Check if session is too old
        if (payload.iat && (now - payload.iat) > (timeoutMs / 1000)) {
          return res.status(401).json({ error: 'Session timeout' });
        }
      } catch (e) {
        console.warn('Failed to parse JWT for session timeout check:', e);
      }
    }
    
    return handler(req, res);
  };
}

// CSRF protection
export function withCSRFProtection(handler: NextApiHandler): NextApiHandler {
  return async (req: NextApiRequest, res: NextApiResponse) => {
    // Skip CSRF for GET, HEAD, OPTIONS
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method || '')) {
      return handler(req, res);
    }
    
    const origin = req.headers.origin as string | undefined;
    const referer = req.headers.referer;
    const host = req.headers.host as string | undefined;
    
    // Allow same-origin requests
    const allowedOrigins = [
      `http://${host}`,
      `https://${host}`,
      process.env.NEXT_PUBLIC_SITE_URL,
      process.env.NEXT_PUBLIC_APP_URL,
      // Only allow localhost in development
      ...(process.env.NODE_ENV === 'development' ? ['http://localhost:3000', 'https://localhost:3000'] : [])
    ].filter(Boolean);
    
    if (origin && !allowedOrigins.includes(origin)) {
      console.warn(`[CSRF] Blocked request from origin: ${origin}`);
      return res.status(403).json({ error: 'CSRF protection: Invalid origin' });
    }
    
    if (referer && typeof referer === 'string') {
      const refererValue = referer as string;
      let isValidReferer = false;
      for (const allowed of allowedOrigins) {
        if ((refererValue as string).startsWith(allowed as string)) {
          isValidReferer = true;
          break;
        }
      }
      if (!isValidReferer) {
        console.warn(`[CSRF] Blocked request with referer: ${refererValue}`);
        return res.status(403).json({ error: 'CSRF protection: Invalid referer' });
      }
    }
    
    return handler(req, res);
  };
}

// API key validation for external integrations
const validAPIKeys = new Set([
  process.env.ADMIN_API_KEY,
  process.env.WEBHOOK_API_KEY,
  process.env.INTEGRATION_API_KEY
].filter(Boolean));

export function withAPIKeyAuth(handler: NextApiHandler): NextApiHandler {
  return async (req: NextApiRequest, res: NextApiResponse) => {
    const apiKey = req.headers['x-api-key'] as string;
    
    if (!apiKey) {
      return res.status(401).json({ error: 'API key required' });
    }
    
    if (!validAPIKeys.has(apiKey)) {
      console.warn(`[SECURITY] Invalid API key attempted: ${apiKey.substring(0, 8)}...`);
      return res.status(401).json({ error: 'Invalid API key' });
    }
    
    return handler(req, res);
  };
}


