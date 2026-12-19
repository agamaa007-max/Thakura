import React, { useState } from 'react';
import { ShieldCheck, Lock, Server, Eye, Mail, CheckCircle2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '../../components/ui/index.jsx';
import { apiRequest } from '../../lib/api.js';
import { useToast } from '../../contexts/ToastContext.jsx';

export function AboutPage() {
  const pillars = [
    {
      num: '01',
      title: 'Trustworthy Ledger Discipline',
      desc: 'Every calculation, tax rate, discount, status transition, and approval decision is persisted in PostgreSQL with full auditability—never fake frontend numbers.',
    },
    {
      num: '02',
      title: 'Structured Operational Control',
      desc: 'Role-based approval queues, mandatory rejection reasons, and private document vaults keep every bill, invoice, and receipt firmly in human hands.',
    },
    {
      num: '03',
      title: 'Global Multi-Tenant Architecture',
      desc: 'Built for multi-currency teams operating across borders, with 7 role tiers and strict database Row Level Security separating every organization.',
    },
  ];

  const principles = [
    ['No Fake Reviews', 'We publish real operator workflows rather than invented customer testimonials.'],
    ['No Hidden Transfers', 'Manual payment tracking never pretends to move money without an authorized provider.'],
    ['No Browser Secrets', 'Private credentials and database service keys remain strictly server-side.'],
    ['No Vendor Lock-In', 'Clean CSV & PDF exports keep your financial records portable at any time.'],
  ];

  return (
    <div className="bg-surface">
      <section className="bg-navy text-white bg-grid-dark py-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-amber-300">
            About Thakura
          </span>
          <h1 className="text-4xl sm:text-5xl font-extrabold mt-5 tracking-tight leading-tight max-w-3xl">
            Calm, trustworthy financial operations for modern global teams
          </h1>
          <p className="text-lg text-slate-300 mt-5 max-w-2xl leading-relaxed">
            Small businesses, startups, and accounting firms shouldn’t have to stitch together spreadsheets, email threads, and fragile plugins just to approve a bill or issue a clean invoice.
          </p>
        </div>
      </section>

      <section className="py-16 bg-white border-b border-surface-border">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-3 gap-6">
            {pillars.map((p) => (
              <div key={p.num} className="card-interactive p-6 bg-surface">
                <span className="text-xs font-extrabold tracking-widest text-gold">{p.num}</span>
                <h2 className="text-xl font-extrabold text-navy mt-2">{p.title}</h2>
                <p className="text-sm text-ink-muted mt-3 leading-relaxed">{p.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 bg-surface bg-grid-warm">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-extrabold text-navy mb-6">Our Product Honesty Principles</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            {principles.map(([title, desc]) => (
              <div key={title} className="card-interactive p-5 bg-white flex items-start gap-3.5">
                <CheckCircle2 className="w-5 h-5 text-brand shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-bold text-navy">{title}</h3>
                  <p className="text-sm text-ink-muted mt-1 leading-relaxed">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

const contactSchema = z.object({
  name: z.string().min(2, 'Please enter your name'),
  email: z.string().email('Enter a valid email address'),
  company: z.string().optional(),
  subject: z.string().min(2, 'Enter a subject'),
  message: z.string().min(10, 'Message must be at least 10 characters'),
});

export function ContactPage() {
  const toast = useToast();
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState('');
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(contactSchema),
  });

  const onSubmit = async (values) => {
    setServerError('');
    try {
      await apiRequest('/contact', { method: 'POST', body: values });
      setSubmitted(true);
      reset();
      toast.success('Inquiry submitted successfully.');
    } catch (err) {
      setServerError(err.message);
      toast.error(err.message);
    }
  };

  return (
    <div className="py-16 lg:py-20 bg-surface">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand">
            <Mail className="w-4 h-4" /> Contact Us
          </span>
          <h1 className="text-4xl font-extrabold text-navy mt-2">Get in touch with Thakura</h1>
          <p className="text-ink-muted mt-3">Questions about onboarding, multi-role workflows, security, or deployment? Send us a message.</p>
        </div>

        <div className="card p-7 sm:p-8 bg-white">
          {submitted ? (
            <div className="text-center py-8">
              <CheckCircle2 className="w-12 h-12 text-brand mx-auto mb-3" />
              <h2 className="text-xl font-bold text-navy">Message received</h2>
              <p className="text-sm text-ink-muted mt-2">Your inquiry has been stored securely. Our team will follow up shortly.</p>
              <Button variant="secondary" className="mt-6" onClick={() => setSubmitted(false)}>
                Send another message
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {serverError && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                  {serverError}
                </div>
              )}
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="label-base">Full Name</label>
                  <input className="input-base" placeholder="Alex Morgan" {...register('name')} />
                  {errors.name && <p className="text-xs text-red-600 mt-1">{errors.name.message}</p>}
                </div>
                <div>
                  <label className="label-base">Work Email</label>
                  <input className="input-base" type="email" placeholder="alex@company.com" {...register('email')} />
                  {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email.message}</p>}
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="label-base">Company (Optional)</label>
                  <input className="input-base" placeholder="Acme Inc." {...register('company')} />
                </div>
                <div>
                  <label className="label-base">Subject</label>
                  <input className="input-base" placeholder="Platform inquiry" {...register('subject')} />
                  {errors.subject && <p className="text-xs text-red-600 mt-1">{errors.subject.message}</p>}
                </div>
              </div>
              <div>
                <label className="label-base">Message</label>
                <textarea className="input-base min-h-[130px]" placeholder="Tell us about your team and financial workflow needs..." {...register('message')} />
                {errors.message && <p className="text-xs text-red-600 mt-1">{errors.message.message}</p>}
              </div>
              <Button type="submit" variant="primary" size="lg" loading={isSubmitting} className="w-full sm:w-auto">
                Send Inquiry
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export function SecurityPage() {
  return (
    <div className="py-16 lg:py-20 bg-white">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand">
          <ShieldCheck className="w-4 h-4" /> Security Architecture
        </span>
        <h1 className="text-4xl font-extrabold text-navy mt-2">Engineered to protect sensitive business finances</h1>
        <p className="text-lg text-ink-muted mt-4 max-w-3xl">
          Financial records demand defense-in-depth. Thakura enforces authentication, authorization, tenant isolation, and secret hygiene across every layer.
        </p>
        <div className="grid sm:grid-cols-2 gap-6 mt-12">
          {[
            [Lock, 'Multi-Tenant PostgreSQL RLS', 'Every table enforces Row Level Security verifying active organization membership and role before allowing access.'],
            [Server, 'Server-Side RBAC & Secrets', 'Express verifies Supabase JWTs and roles on every endpoint. Private service keys never reach browser code.'],
            [ShieldCheck, 'Private Document Vault', 'Bills and receipts live in a private Supabase Storage bucket with MIME/size limits and short-lived signed download URLs.'],
            [Eye, 'Audit Logs & Safe Exports', 'Financial mutations log actor, entity, and timestamp. CSV exports neutralize spreadsheet formula injection.'],
          ].map(([Icon, title, desc]) => (
            <div key={title} className="card p-6">
              <div className="w-10 h-10 rounded-xl bg-navy-50 text-navy flex items-center justify-center mb-4">
                <Icon className="w-5 h-5" />
              </div>
              <h2 className="text-lg font-bold text-navy">{title}</h2>
              <p className="text-sm text-ink-muted mt-2 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function PrivacyPolicyPage() {
  return (
    <div className="py-16 bg-white">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5 text-sm text-ink-muted leading-relaxed">
        <h1 className="text-3xl font-extrabold text-navy">Privacy Policy</h1>
        <p><strong>Effective Date:</strong> December 19, 2026</p>
        <p>Thakura processes business contact information, authentication identifiers, and organization financial records solely to deliver requested financial operations workflows.</p>
        <h2 className="text-lg font-bold text-navy pt-2">1. Data Isolation & Access</h2>
        <p>Each organization’s records are logically isolated using PostgreSQL Row Level Security. Only authorized members of your organization may access permitted records.</p>
        <h2 className="text-lg font-bold text-navy pt-2">2. Document &amp; Inquiry Handling</h2>
        <p>Uploaded bills, receipts, and contact inquiries are stored securely in Supabase PostgreSQL and private cloud storage buckets. Contact inquiries cannot be read publicly.</p>
        <h2 className="text-lg font-bold text-navy pt-2">3. Security & Retention</h2>
        <p>Documents are stored in private cloud storage buckets and accessed via short-lived signed URLs. Organization administrators may export or manage records according to applicable retention requirements.</p>
      </div>
    </div>
  );
}

export function TermsOfServicePage() {
  return (
    <div className="py-16 bg-white">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5 text-sm text-ink-muted leading-relaxed">
        <h1 className="text-3xl font-extrabold text-navy">Terms of Service</h1>
        <p><strong>Effective Date:</strong> December 19, 2026</p>
        <p>By accessing Thakura, you agree to use the platform lawfully for authorized business financial operations.</p>
        <h2 className="text-lg font-bold text-navy pt-2">1. Not Certified Accounting or Financial Advice</h2>
        <p>Thakura dashboards, reports, and AI-generated insights are informational tools only. They do not constitute certified accounting, tax, audit, or legal advice.</p>
        <h2 className="text-lg font-bold text-navy pt-2">2. Payment Tracking</h2>
        <p>Recorded payments represent ledger entries inside your organization workspace. Thakura does not initiate bank transfers or hold customer funds unless a regulated payment provider is explicitly configured and authorized.</p>
        <h2 className="text-lg font-bold text-navy pt-2">3. Account Responsibilities</h2>
        <p>Organization owners and administrators are responsible for managing team access, roles, approval thresholds, and accurate financial inputs.</p>
      </div>
    </div>
  );
}
