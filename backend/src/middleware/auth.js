import { getSupabaseAnon, getSupabaseForUser, getSupabaseAdmin } from '../config/supabase.js';
import { isSupabaseAuthConfigured } from '../config/env.js';
import { AppError, notConfiguredError } from '../utils/errors.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const ROLE_GROUPS = {
  ALL: ['super_admin', 'owner', 'admin', 'finance_manager', 'accountant', 'employee', 'viewer'],
  ADMINS: ['super_admin', 'owner', 'admin'],
  OWNERS: ['super_admin', 'owner'],
  APPROVERS: ['super_admin', 'owner', 'admin', 'finance_manager'],
  FINANCE_WRITE: ['super_admin', 'owner', 'admin', 'finance_manager', 'accountant'],
  EXPENSE_SUBMIT: ['super_admin', 'owner', 'admin', 'finance_manager', 'accountant', 'employee'],
};

/**
 * Validates the Supabase Bearer JWT and attaches `req.user`, `req.accessToken`, and `req.supabase`.
 */
export async function requireAuth(req, _res, next) {
  try {
    if (!isSupabaseAuthConfigured()) {
      return next(
        notConfiguredError(
          'Supabase Authentication',
          ['SUPABASE_URL', 'SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_ROLE_KEY'],
          'docs/SUPABASE_SETUP.md'
        )
      );
    }

    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return next(new AppError(401, 'UNAUTHORIZED', 'Authentication token is required.'));
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return next(new AppError(401, 'UNAUTHORIZED', 'Authentication token is empty.'));
    }

    const anon = getSupabaseAnon();
    const { data, error } = await anon.auth.getUser(token);
    if (error || !data?.user) {
      return next(new AppError(401, 'INVALID_TOKEN', 'Session is invalid or has expired.'));
    }

    req.user = data.user;
    req.accessToken = token;
    req.supabase = getSupabaseForUser(token);
    req.supabaseAdmin = getSupabaseAdmin();
    return next();
  } catch (err) {
    return next(err);
  }
}

/**
 * Verifies the caller belongs to the requested organization (`x-organization-id`)
 * and attaches `req.org = { id, role }`.
 */
export async function requireOrgContext(req, _res, next) {
  try {
    const orgId = req.headers['x-organization-id'] || req.params.orgId || req.query.organizationId;
    if (!orgId || !UUID_RE.test(String(orgId))) {
      return next(
        new AppError(400, 'MISSING_ORGANIZATION', 'A valid x-organization-id header is required.')
      );
    }

    const { data: membership, error } = await req.supabase
      .from('organization_members')
      .select('organization_id, role_key, status')
      .eq('organization_id', orgId)
      .eq('user_id', req.user.id)
      .eq('status', 'active')
      .maybeSingle();

    if (error) {
      return next(new AppError(500, 'ORG_LOOKUP_FAILED', 'Unable to verify organization membership.'));
    }

    if (!membership) {
      return next(
        new AppError(403, 'FORBIDDEN_ORGANIZATION', 'You do not have access to this organization.')
      );
    }

    req.org = {
      id: membership.organization_id,
      role: membership.role_key,
    };
    return next();
  } catch (err) {
    return next(err);
  }
}

/**
 * Enforces server-side RBAC against `req.org.role`.
 */
export function requireRole(allowedRoles) {
  return (req, _res, next) => {
    if (!req.org?.role) {
      return next(new AppError(403, 'FORBIDDEN', 'Organization role context is missing.'));
    }
    if (!allowedRoles.includes(req.org.role)) {
      return next(
        new AppError(
          403,
          'INSUFFICIENT_PERMISSIONS',
          `This action requires one of the following roles: ${allowedRoles.join(', ')}.`
        )
      );
    }
    return next();
  };
}
