import { createClient } from '@supabase/supabase-js';
import { env, isSupabaseAuthConfigured, isSupabaseConfigured } from './env.js';

let adminClient = null;
let publicClient = null;

/**
 * Server-side privileged Supabase client (service role).
 * NEVER expose this client or its key to the frontend.
 * Only used after explicit JWT + org membership + RBAC checks.
 */
export function getSupabaseAdmin() {
  if (!isSupabaseConfigured()) return null;
  if (!adminClient) {
    adminClient = createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }
  return adminClient;
}

/**
 * Anon Supabase client used for validating user JWTs.
 */
export function getSupabaseAnon() {
  if (!isSupabaseAuthConfigured()) return null;
  if (!publicClient) {
    publicClient = createClient(env.supabaseUrl, env.supabaseAnonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }
  return publicClient;
}

/**
 * Creates a request-scoped Supabase client acting as the authenticated user
 * so PostgreSQL Row Level Security (RLS) is enforced on every query.
 */
export function getSupabaseForUser(accessToken) {
  if (!isSupabaseAuthConfigured() || !accessToken) return null;
  return createClient(env.supabaseUrl, env.supabaseAnonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: {
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  });
}
