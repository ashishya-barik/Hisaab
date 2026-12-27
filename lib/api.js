// Shared wrapper for API routes: sign-in check, super admin check, same-site check and error handling.
import { NextResponse } from 'next/server';
import { getSession } from './auth';

export const ok = (data = {}, status = 200) => NextResponse.json(data, { status });
export const fail = (message, status = 400) => NextResponse.json({ error: message }, { status });

export async function readJson(request) {
  try { const b = await request.json(); return b && typeof b === 'object' ? b : {}; } catch (e) { return {}; }
}

function sameSite(request) {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  try { return new URL(origin).host === request.headers.get('host'); } catch (e) { return false; }
}

// route(handler, { auth: false })  -> anyone may call it
// route(handler, { admin: true })  -> only a signed-in super admin (not while viewing as a customer)
export function route(handler, { auth = true, admin = false } = {}) {
  return async (request, context) => {
    try {
      if (request.method !== 'GET' && !sameSite(request)) return fail('Request blocked.', 403);
      let session = null;
      if (auth) {
        session = await getSession();
        if (!session) return fail('Please sign in again.', 401);
        if (admin && (session.user.role !== 'admin' || session.impersonator)) return fail('Only the super admin can do this.', 403);
      }
      return await handler(request, { session, params: context?.params });
    } catch (e) {
      console.error('[hisaab api]', e);
      return fail('Something went wrong. Please try again.', 500);
    }
  };
}