import { Router } from 'express';
import {
  env,
  isEmailConfigured,
  isStripeConfigured,
  isSupabaseAuthConfigured,
  isSupabaseConfigured,
} from '../config/env.js';
import { getSupabaseAdmin, getSupabaseAnon } from '../config/supabase.js';
import { contactLimiter } from '../middleware/rateLimit.js';
import { validate } from '../middleware/validate.js';
import { contactSchema } from '../validators/schemas.js';
import { AppError, asyncHandler, notConfiguredError } from '../utils/errors.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'thakura-api',
    version: '1.0.0',
    environment: env.nodeEnv,
    timestamp: new Date().toISOString(),
    integrations: {
      supabaseDatabase: isSupabaseAuthConfigured() ? 'configured' : 'unconfigured',
      supabaseServiceRole: isSupabaseConfigured() ? 'configured' : 'optional-not-set',
      supabaseAuth: isSupabaseAuthConfigured() ? 'configured' : 'unconfigured',
      emailSmtp: isEmailConfigured() ? 'configured' : 'unconfigured',
      stripeBilling: isStripeConfigured() ? 'configured' : 'unconfigured',
    },
  });
});

router.post(
  '/contact',
  contactLimiter,
  validate(contactSchema),
  asyncHandler(async (req, res) => {
    const supabaseAdmin = getSupabaseAdmin();
    const supabasePublic = getSupabaseAnon();
    const client = supabaseAdmin || supabasePublic;

    if (!client) {
      throw notConfiguredError(
        'Contact form database storage',
        ['SUPABASE_URL', 'SUPABASE_ANON_KEY'],
        'docs/SUPABASE_SETUP.md'
      );
    }

    const { name, email, company, subject, message } = req.body;
    const payload = {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      company: company ? company.trim() : null,
      subject: subject.trim(),
      message: message.trim(),
      status: 'new',
    };

    if (supabaseAdmin) {
      const { data, error } = await supabaseAdmin
        .from('contact_inquiries')
        .insert(payload)
        .select('id, created_at')
        .single();
      if (error) throw new AppError(500, 'INQUIRY_SAVE_FAILED', error.message);
      return res.status(201).json({
        message: 'Thank you for contacting Thakura. Our team has received your inquiry.',
        saved: true,
        inquiry: data,
      });
    }

    // Public INSERT via RLS-validated anon/publishable client (no SELECT allowed for public)
    const { error } = await supabasePublic.from('contact_inquiries').insert(payload);
    if (error) throw new AppError(500, 'INQUIRY_SAVE_FAILED', error.message);

    return res.status(201).json({
      message: 'Thank you for contacting Thakura. Our team has received your inquiry.',
      saved: true,
    });
  })
);

export default router;
