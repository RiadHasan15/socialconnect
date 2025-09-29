
import { createMiddlewareClient } from './utils/supabase/server';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// In-memory stores (per instance) for rate limiting and basic IP/user tracking
const ipRequestCounters = new Map<string, { count: number; windowStart: number }>();
const userRequestCounters = new Map<string, { count: number; windowStart: number }>();

// Simple allowlist/denylist (extendable)
const allowedOrigins = new Set<string>([
  process.env.NEXT_PUBLIC_SITE_URL || '',
  process.env.NEXT_PUBLIC_APP_URL || '',
  'https://www.tipzoapp.com',
  'https://tipzoapp.com',
  // Only allow localhost in development
  ...(process.env.NODE_ENV === 'development' ? ['http://localhost:3000', 'https://localhost:3000'] : [])
].filter(Boolean));

const blockedCountries = new Set<string>(
  (process.env.BLOCKED_COUNTRIES || '').split(',').map(c => c.trim()).filter(Boolean)
);
export async function middleware(request: NextRequest) {
  // Supabase SSR session refresh/cookie sync (middleware-compatible)
  let response = NextResponse.next();
  const supabase = await createMiddlewareClient(request, response);
  await supabase.auth.getUser(); // This will refresh the session if needed

  // Only apply custom middleware to API routes
  if (!request.nextUrl.pathname.startsWith('/api/')) {
    return response;
  }

  // Skip middleware for public API routes
  const publicRoutes = [
    '/api/auth/',
    '/api/tiphighlights/public/',
    '/api/tiphighlights/[id]/view',
    '/api/health',
    '/api/debug-production',
    '/api/debug-auth',
    '/api/test-auth',
    '/api/auth-debug',
    '/api/test-login'
  ];

  const isPublicRoute = publicRoutes.some(route => 
    request.nextUrl.pathname.startsWith(route.replace('[id]', ''))
  );

  if (isPublicRoute) {
    return NextResponse.next();
  }

  // Handle CORS preflight
  if (request.method === 'OPTIONS') {
    const preflight = new NextResponse(null, { status: 204 });
    setCORSHeaders(preflight, request); 
    return preflight;
  }

  // Basic CSRF origin check for unsafe methods
  if (!['GET','HEAD'].includes(request.method)) {
    const origin = request.headers.get('origin');
    if (origin && !isAllowedOrigin(origin, request)) {
      return NextResponse.json({ error: 'Forbidden origin' }, { status: 403 });
    }
  }

  // Geolocation-based blocking (uses Vercel geo headers if available)
  const country = request.headers.get('x-vercel-ip-country') || '';
  if (country && blockedCountries.has(country)) {
    return NextResponse.json({ error: 'Access blocked from your region' }, { status: 451 });
  }

  // Request size limiting (Content-Length if provided)
  const maxBytes = Number(process.env.API_MAX_REQUEST_BYTES || 1_000_000); // 1MB default
  const contentLengthHeader = request.headers.get('content-length');
  if (contentLengthHeader && Number(contentLengthHeader) > maxBytes) {
    return NextResponse.json({ error: 'Payload too large' }, { status: 413 });
  }

  // User-Agent validation (very basic)
  const userAgent = request.headers.get('user-agent') || '';
  if (!userAgent || userAgent.length < 5) {
    return NextResponse.json({ error: 'Invalid user agent' }, { status: 400 });
  }

  // Skip authentication check in middleware - let individual API endpoints handle auth
  // This prevents the middleware from blocking legitimate requests from logged-in users
  // The individual API endpoints should verify authentication as needed

  // Rate limiting per IP and per user (if auth present)
  const ip = getClientIP(request);
  if (!consumeToken(ipRequestCounters, ip, 60_000, Number(process.env.API_RATE_LIMIT_IP || 120))) {
    return NextResponse.json({ error: 'Too many requests (IP limit)' }, { status: 429 });
  }

  const bearer = request.headers.get('authorization');
  const userKey = bearer ? bearer.slice(0, 32) : ''; // do not log full token
  if (userKey) {
    if (!consumeToken(userRequestCounters, userKey, 60_000, Number(process.env.API_RATE_LIMIT_USER || 240))) {
      return NextResponse.json({ error: 'Too many requests (user limit)' }, { status: 429 });
    }
  }

  // Add security headers
  // Security headers
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('Referrer-Policy', 'origin-when-cross-origin');
  response.headers.set('X-XSS-Protection', '1; mode=block');
  response.headers.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
  response.headers.set('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
  // Basic CSP (adjust as needed)
  response.headers.set('Content-Security-Policy', "default-src 'self'; frame-ancestors 'none'; base-uri 'self'");
  // CORS headers for API routes
  setCORSHeaders(response, request);
  return response;
}

export const config = {
  matcher: [
    '/api/:path*'
  ]
};

// Helpers
function consumeToken(
  store: Map<string, { count: number; windowStart: number }>,
  key: string,
  windowMs: number,
  max: number
): boolean {
  const now = Date.now();
  const entry = store.get(key) || { count: 0, windowStart: now };
  if (now - entry.windowStart >= windowMs) {
    entry.count = 0;
    entry.windowStart = now;
  }
  entry.count += 1;
  store.set(key, entry);
  return entry.count <= max;
}

function getClientIP(request: NextRequest): string {
  const fwd = request.headers.get('x-forwarded-for');
  return (fwd?.split(',')[0]?.trim()) || request.headers.get('x-real-ip') || 'unknown';
}

function isAllowedOrigin(origin: string, request: NextRequest): boolean {
  // Always allow same-origin
  const host = request.headers.get('host') || '';
  const sameHttp = `http://${host}`;
  const sameHttps = `https://${host}`;
  if (origin === sameHttp || origin === sameHttps) return true;
  return allowedOrigins.has(origin);
}

function setCORSHeaders(response: NextResponse, request: NextRequest) {
  const origin = request.headers.get('origin');
  const allowOrigin = origin && isAllowedOrigin(origin, request) ? origin : '*';
  response.headers.set('Access-Control-Allow-Origin', allowOrigin);
  response.headers.set('Vary', 'Origin');
  response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With, X-API-Key');
  response.headers.set('Access-Control-Max-Age', '86400');
}
