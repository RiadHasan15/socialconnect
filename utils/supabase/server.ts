

import { createServerClient } from '@supabase/ssr';
import { Database } from '../../supabase/database.types';

// --- API Route SSR Client (Node.js req/res) ---
function getCookieFromNodeReq(req, name) {
  const cookies = req.headers.cookie?.split('; ') || [];
  const cookie = cookies.find(c => c.startsWith(name + '='));
  return cookie ? decodeURIComponent(cookie.split('=')[1]) : undefined;
}

type CookieOptions = Partial<{
  maxAge: number;
  path: string;
  httpOnly: boolean;
  secure: boolean;
  sameSite: string;
}>;

function setCookieOnNodeRes(res, name: string, value: string, options: CookieOptions = {}) {
  const isProd = process.env.NODE_ENV === 'production';
  const domain = isProd ? '.tipzoapp.com' : undefined;
  const path = '/';
  const sameSite = isProd ? 'None' : 'Lax';
  const secure = isProd ? true : false;
  let cookieStr = `${name}=${encodeURIComponent(value)}`;
  if (options.maxAge) cookieStr += `; Max-Age=${options.maxAge}`;
  cookieStr += `; Path=${path}`;
  if (domain) cookieStr += `; Domain=${domain}`;
  if (options.httpOnly) cookieStr += '; HttpOnly';
  if (secure) cookieStr += '; Secure';
  cookieStr += `; SameSite=${sameSite}`;
  // Debug log for cookie setting
  if (process.env.NODE_ENV !== 'production') {
    // eslint-disable-next-line no-console
    console.log('[SSR setCookieOnNodeRes]', { name, value, domain, path, sameSite, secure, cookieStr });
  }
  res.setHeader('Set-Cookie', cookieStr);
}

function sanitizeOptions(options: any) {
  const { sameSite, ...rest } = options || {};
  return {
    ...rest,
    ...(typeof sameSite === 'string' ? { sameSite } : {})
  };
}

export async function createApiRouteClient(req, res) {
  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get: (name) => getCookieFromNodeReq(req, name),
        set: (name, value, options) => setCookieOnNodeRes(res, name, value, sanitizeOptions(options)),
        remove: (name, options) => setCookieOnNodeRes(res, name, '', { ...sanitizeOptions(options), maxAge: -1 }),
      }
    }
  );
}

// --- Middleware SSR Client (NextRequest/NextResponse) ---
export async function createMiddlewareClient(request, response) {
  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get: (name) => request.cookies.get(name)?.value,
        set: (name, value, options) => {
          const isProd = process.env.NODE_ENV === 'production';
          const domain = isProd ? '.tipzoapp.com' : undefined;
          const path = '/';
          const sameSite = isProd ? 'None' : 'Lax';
          const secure = isProd ? true : false;
          // Debug log for cookie setting
          if (process.env.NODE_ENV !== 'production') {
            // eslint-disable-next-line no-console
            console.log('[SSR middleware setCookie]', { name, value, domain, path, sameSite, secure, options });
          }
          response.cookies.set({
            name,
            value,
            path,
            domain,
            sameSite,
            secure,
            ...options,
          });
        },
        remove: (name, options) => {
          if (process.env.NODE_ENV !== 'production') {
            // eslint-disable-next-line no-console
            console.log('[SSR middleware removeCookie]', { name, options });
          }
          response.cookies.set({
            name,
            value: '',
            maxAge: -1,
            ...options,
          });
        },
      },
    }
  );
}