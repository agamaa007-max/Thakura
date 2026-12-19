import { Router } from 'express';
import crypto from 'node:crypto';
import { requireAuth, requireOrgContext, requireRole, ROLE_GROUPS } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  inviteMemberSchema,
  organizationCreateSchema,
  profileUpdateSchema,
  updateMemberSchema,
} from '../validators/schemas.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { logActivity } from '../utils/audit.js';
import { sendEmail } from '../services/emailService.js';

const router = Router();

function makeSlug(name) {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'org';
  const suffix = crypto.randomBytes(3).toString('hex');
  return `${base}-${suffix}`;
}

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const [profileRes, membershipsRes] = await Promise.all([
      req.supabase.from('profiles').select('*').eq('id', req.user.id).maybeSingle(),
      req.supabase
        .from('organization_members')
        .select('id, role_key, status, joined_at, organizations(*)')
        .eq('user_id', req.user.id)
        .eq('status', 'active'),
    ]);

    const organizations = (membershipsRes.data || [])
      .filter((m) => m.organizations)
      .map((m) => ({
        ...m.organizations,
        membership_id: m.id,
        role_key: m.role_key,
        joined_at: m.joined_at,
      }));

    res.json({
      user: {
        id: req.user.id,
        email: req.user.email,
        email_confirmed_at: req.user.email_confirmed_at,
      },
      profile: profileRes.data || { id: req.user.id, email: req.user.email, full_name: '' },
      organizations,
    });
  })
);

router.put(
  '/me',
  requireAuth,
  validate(profileUpdateSchema),
  asyncHandler(async (req, res) => {
    const { data, error } = await req.supabase
      .from('profiles')
      .update(req.body)
      .eq('id', req.user.id)
      .select('*')
      .single();

    if (error) throw new AppError(400, 'PROFILE_UPDATE_FAILED', error.message);
    res.json({ profile: data });
  })
);

router.get(
  '/organizations',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { data, error } = await req.supabase
      .from('organization_members')
      .select('role_key, status, organizations(*)')
      .eq('user_id', req.user.id)
      .eq('status', 'active');

    if (error) throw new AppError(500, 'ORG_LIST_FAILED', error.message);

    res.json({
      organizations: (data || [])
        .filter((m) => m.organizations)
        .map((m) => ({ ...m.organizations, role_key: m.role_key })),
    });
  })
);

router.post(
  '/organizations',
  requireAuth,
  validate(organizationCreateSchema),
  asyncHandler(async (req, res) => {
    const payload = {
      ...req.body,
      email: req.body.email || null,
      slug: makeSlug(req.body.name),
      created_by: req.user.id,
    };

    const { data: org, error } = await req.supabase
      .from('organizations')
      .insert(payload)
      .select('*')
      .single();

    if (error) throw new AppError(400, 'ORG_CREATE_FAILED', error.message);

    const { error: memberError } = await req.supabase
      .from('organization_members')
      .insert({
        organization_id: org.id,
        user_id: req.user.id,
        role_key: 'owner',
        status: 'active',
        invited_by: req.user.id,
      });

    if (memberError) {
      throw new AppError(500, 'OWNER_ASSIGN_FAILED', memberError.message);
    }

    await logActivity(req.supabase, {
      organizationId: org.id,
      actorId: req.user.id,
      action: 'organization.created',
      entityType: 'organization',
      entityId: org.id,
      metadata: { name: org.name },
      ipAddress: req.ip,
    });

    res.status(201).json({ organization: { ...org, role_key: 'owner' } });
  })
);

router.get(
  '/organizations/:orgId/members',
  requireAuth,
  requireOrgContext,
  asyncHandler(async (req, res) => {
    const [membersRes, invitationsRes] = await Promise.all([
      req.supabase
        .from('organization_members')
        .select('id, user_id, role_key, status, joined_at, profiles:user_id(id, email, full_name, job_title)')
        .eq('organization_id', req.org.id)
        .order('joined_at', { ascending: true }),
      ROLE_GROUPS.ADMINS.includes(req.org.role)
        ? req.supabase
            .from('invitations')
            .select('id, email, role_key, status, expires_at, created_at')
            .eq('organization_id', req.org.id)
            .eq('status', 'pending')
            .order('created_at', { ascending: false })
        : Promise.resolve({ data: [] }),
    ]);

    if (membersRes.error) throw new AppError(500, 'MEMBERS_LIST_FAILED', membersRes.error.message);

    res.json({
      members: membersRes.data || [],
      invitations: invitationsRes.data || [],
    });
  })
);

router.post(
  '/organizations/:orgId/invitations',
  requireAuth,
  requireOrgContext,
  requireRole(ROLE_GROUPS.ADMINS),
  validate(inviteMemberSchema),
  asyncHandler(async (req, res) => {
    const { email, role_key } = req.body;
    const { data: org } = await req.supabase
      .from('organizations')
      .select('name')
      .eq('id', req.org.id)
      .single();

    const { data: invitation, error } = await req.supabase
      .from('invitations')
      .insert({
        organization_id: req.org.id,
        email: email.toLowerCase(),
        role_key,
        invited_by: req.user.id,
      })
      .select('id, email, role_key, status, expires_at, created_at')
      .single();

    if (error) throw new AppError(400, 'INVITE_FAILED', error.message);

    const emailResult = await sendEmail({
      to: email,
      subject: `You're invited to join ${org?.name || 'an organization'} on Thakura`,
      text: `You have been invited to join ${org?.name || 'Thakura'} as ${role_key}. Sign up with ${email} to get started.`,
      html: `<p>You have been invited to join <strong>${org?.name || 'Thakura'}</strong> with the role <strong>${role_key}</strong>.</p><p>Create your account using <strong>${email}</strong> to accept the invitation.</p>`,
    });

    await logActivity(req.supabase, {
      organizationId: req.org.id,
      actorId: req.user.id,
      action: 'member.invited',
      entityType: 'invitation',
      entityId: invitation.id,
      metadata: { email: invitation.email, role_key },
      ipAddress: req.ip,
    });

    res.status(201).json({ invitation, emailDelivery: emailResult });
  })
);

router.patch(
  '/organizations/:orgId/members/:memberId',
  requireAuth,
  requireOrgContext,
  requireRole(ROLE_GROUPS.ADMINS),
  validate(updateMemberSchema),
  asyncHandler(async (req, res) => {
    if (req.body.role_key === 'owner' && req.org.role !== 'owner' && req.org.role !== 'super_admin') {
      throw new AppError(403, 'INSUFFICIENT_PERMISSIONS', 'Only an Organization Owner can assign the Owner role.');
    }

    const { data, error } = await req.supabase
      .from('organization_members')
      .update(req.body)
      .eq('id', req.params.memberId)
      .eq('organization_id', req.org.id)
      .select('id, user_id, role_key, status')
      .single();

    if (error) throw new AppError(400, 'MEMBER_UPDATE_FAILED', error.message);

    await logActivity(req.supabase, {
      organizationId: req.org.id,
      actorId: req.user.id,
      action: 'member.updated',
      entityType: 'organization_member',
      entityId: data.id,
      metadata: req.body,
      ipAddress: req.ip,
    });

    res.json({ member: data });
  })
);

router.delete(
  '/organizations/:orgId/members/:memberId',
  requireAuth,
  requireOrgContext,
  requireRole(ROLE_GROUPS.ADMINS),
  asyncHandler(async (req, res) => {
    const { data: target } = await req.supabase
      .from('organization_members')
      .select('id, user_id, role_key')
      .eq('id', req.params.memberId)
      .eq('organization_id', req.org.id)
      .maybeSingle();

    if (!target) throw new AppError(404, 'MEMBER_NOT_FOUND', 'Member not found.');
    if (target.role_key === 'owner') {
      throw new AppError(400, 'CANNOT_REMOVE_OWNER', 'Organization owner cannot be removed directly.');
    }

    const { error } = await req.supabase
      .from('organization_members')
      .delete()
      .eq('id', req.params.memberId)
      .eq('organization_id', req.org.id);

    if (error) throw new AppError(400, 'MEMBER_DELETE_FAILED', error.message);

    await logActivity(req.supabase, {
      organizationId: req.org.id,
      actorId: req.user.id,
      action: 'member.removed',
      entityType: 'organization_member',
      entityId: req.params.memberId,
      ipAddress: req.ip,
    });

    res.json({ message: 'Member removed.' });
  })
);

export default router;
