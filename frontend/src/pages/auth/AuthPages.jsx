import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CheckCircle2, MailCheck, Building2 } from 'lucide-react';
import { Button, ConfigurationNotice } from '../../components/ui/index.jsx';
import { isSupabaseConfigured, supabase } from '../../lib/supabase.js';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useToast } from '../../contexts/ToastContext.jsx';
import { CURRENCIES } from '../../lib/constants.js';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const signupSchema = z.object({
  fullName: z.string().min(2, 'Enter your full name'),
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

const forgotSchema = z.object({
  email: z.string().email('Enter a valid email address'),
});

const resetSchema = z.object({
  password: z.string().min(8, 'Password must be at least 8 characters'),
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

const onboardingSchema = z.object({
  name: z.string().min(2, 'Organization name is required'),
  industry: z.string().optional(),
  country: z.string().min(2).max(3).default('US'),
  default_currency: z.string().length(3).default('USD'),
});

function MissingSupabaseBanner() {
  if (isSupabaseConfigured) return null;
  return (
    <div className="mb-5">
      <ConfigurationNotice
        title="Supabase Authentication Not Configured"
        message="Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in frontend/.env (and backend/.env) to enable live registration and sign-in. See docs/SUPABASE_SETUP.md."
        envVars={['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY']}
      />
    </div>
  );
}

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const [authError, setAuthError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values) => {
    setAuthError('');
    if (!supabase) {
      setAuthError('Supabase is not configured yet. Supply credentials in frontend/.env.');
      return;
    }
    const { error } = await supabase.auth.signInWithPassword({
      email: values.email,
      password: values.password,
    });
    if (error) {
      setAuthError(error.message);
      return;
    }
    toast.success('Signed in successfully.');
    const target = location.state?.from?.pathname || '/app';
    navigate(target, { replace: true });
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-navy">Welcome back</h2>
      <p className="text-sm text-ink-muted mt-1">Sign in to your Thakura financial workspace.</p>
      <div className="mt-5"><MissingSupabaseBanner /></div>
      {authError && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{authError}</div>
      )}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="label-base">Email Address</label>
          <input type="email" className="input-base" placeholder="you@company.com" {...register('email')} />
          {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email.message}</p>}
        </div>
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="label-base mb-0">Password</label>
            <Link to="/forgot-password" className="text-xs font-semibold text-brand hover:underline">
              Forgot password?
            </Link>
          </div>
          <input type="password" className="input-base" placeholder="••••••••" {...register('password')} />
          {errors.password && <p className="text-xs text-red-600 mt-1">{errors.password.message}</p>}
        </div>
        <Button type="submit" variant="primary" size="lg" className="w-full" loading={isSubmitting}>
          Sign in
        </Button>
      </form>
      <p className="text-sm text-ink-muted text-center mt-6">
        Don’t have an account?{' '}
        <Link to="/signup" className="font-semibold text-brand hover:underline">Create one</Link>
      </p>
    </div>
  );
}

export function SignupPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [authError, setAuthError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(signupSchema),
  });

  const onSubmit = async (values) => {
    setAuthError('');
    if (!supabase) {
      setAuthError('Supabase is not configured yet. Supply credentials in frontend/.env.');
      return;
    }
    const { data, error } = await supabase.auth.signUp({
      email: values.email,
      password: values.password,
      options: {
        data: { full_name: values.fullName },
        emailRedirectTo: `${window.location.origin}/verify-email`,
      },
    });
    if (error) {
      setAuthError(error.message);
      return;
    }
    if (data?.session) {
      toast.success('Account created. Let’s set up your organization.');
      navigate('/onboarding');
    } else {
      navigate('/verify-email', { state: { email: values.email } });
    }
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-navy">Create your account</h2>
      <p className="text-sm text-ink-muted mt-1">Start managing payables, receivables, and expenses.</p>
      <div className="mt-5"><MissingSupabaseBanner /></div>
      {authError && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{authError}</div>
      )}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="label-base">Full Name</label>
          <input className="input-base" placeholder="Jordan Lee" {...register('fullName')} />
          {errors.fullName && <p className="text-xs text-red-600 mt-1">{errors.fullName.message}</p>}
        </div>
        <div>
          <label className="label-base">Work Email</label>
          <input type="email" className="input-base" placeholder="jordan@company.com" {...register('email')} />
          {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email.message}</p>}
        </div>
        <div>
          <label className="label-base">Password</label>
          <input type="password" className="input-base" placeholder="At least 8 characters" {...register('password')} />
          {errors.password && <p className="text-xs text-red-600 mt-1">{errors.password.message}</p>}
        </div>
        <Button type="submit" variant="primary" size="lg" className="w-full" loading={isSubmitting}>
          Create Account
        </Button>
      </form>
      <p className="text-sm text-ink-muted text-center mt-6">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-brand hover:underline">Log in</Link>
      </p>
    </div>
  );
}

export function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(forgotSchema),
  });

  const onSubmit = async (values) => {
    setErr('');
    if (!supabase) {
      setErr('Supabase is not configured yet.');
      return;
    }
    const { error } = await supabase.auth.resetPasswordForEmail(values.email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) setErr(error.message);
    else setSent(true);
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-navy">Reset your password</h2>
      <p className="text-sm text-ink-muted mt-1">We’ll email you a secure password recovery link.</p>
      <div className="mt-5"><MissingSupabaseBanner /></div>
      {sent ? (
        <div className="rounded-xl bg-brand-soft p-5 text-center">
          <CheckCircle2 className="w-10 h-10 text-brand mx-auto mb-2" />
          <p className="text-sm font-semibold text-navy">Check your email</p>
          <p className="text-xs text-ink-muted mt-1">If an account exists for that email, a reset link has been sent.</p>
          <Link to="/login" className="inline-block mt-4 text-sm font-semibold text-brand hover:underline">Back to login</Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {err && <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{err}</div>}
          <div>
            <label className="label-base">Email Address</label>
            <input type="email" className="input-base" placeholder="you@company.com" {...register('email')} />
            {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email.message}</p>}
          </div>
          <Button type="submit" variant="primary" size="lg" className="w-full" loading={isSubmitting}>
            Send Reset Link
          </Button>
          <p className="text-center text-sm text-ink-muted">
            <Link to="/login" className="font-semibold text-brand hover:underline">Return to login</Link>
          </p>
        </form>
      )}
    </div>
  );
}

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [err, setErr] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(resetSchema),
  });

  const onSubmit = async (values) => {
    setErr('');
    if (!supabase) {
      setErr('Supabase is not configured yet.');
      return;
    }
    const { error } = await supabase.auth.updateUser({ password: values.password });
    if (error) {
      setErr(error.message);
      return;
    }
    toast.success('Password updated. You can now access your workspace.');
    navigate('/app');
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-navy">Choose a new password</h2>
      <p className="text-sm text-ink-muted mt-1">Enter a strong password with at least 8 characters.</p>
      <div className="mt-5"><MissingSupabaseBanner /></div>
      {err && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{err}</div>}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="label-base">New Password</label>
          <input type="password" className="input-base" {...register('password')} />
          {errors.password && <p className="text-xs text-red-600 mt-1">{errors.password.message}</p>}
        </div>
        <div>
          <label className="label-base">Confirm Password</label>
          <input type="password" className="input-base" {...register('confirmPassword')} />
          {errors.confirmPassword && <p className="text-xs text-red-600 mt-1">{errors.confirmPassword.message}</p>}
        </div>
        <Button type="submit" variant="primary" size="lg" className="w-full" loading={isSubmitting}>
          Update Password
        </Button>
      </form>
    </div>
  );
}

export function VerifyEmailPage() {
  const location = useLocation();
  const email = location.state?.email || 'your email address';
  return (
    <div className="text-center py-4">
      <div className="w-14 h-14 rounded-2xl bg-brand-soft text-brand flex items-center justify-center mx-auto mb-4">
        <MailCheck className="w-7 h-7" />
      </div>
      <h2 className="text-2xl font-bold text-navy">Verify your email</h2>
      <p className="text-sm text-ink-muted mt-2 leading-relaxed">
        We’ve sent a verification link to <strong>{email}</strong>. Confirm your email address to activate your account and create your organization workspace.
      </p>
      <Link to="/login" className="inline-block mt-6">
        <Button variant="primary">Continue to Login</Button>
      </Link>
    </div>
  );
}

export function OnboardingPage() {
  const { api, refreshAccount, selectOrganization } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [err, setErr] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(onboardingSchema),
    defaultValues: { country: 'US', default_currency: 'USD' },
  });

  const onSubmit = async (values) => {
    setErr('');
    try {
      const res = await api('/organizations', { method: 'POST', body: values });
      await refreshAccount();
      if (res.organization?.id) selectOrganization(res.organization.id);
      toast.success('Organization workspace created.');
      navigate('/app');
    } catch (error) {
      setErr(error.message);
    }
  };

  return (
    <div>
      <div className="w-11 h-11 rounded-xl bg-brand-soft text-brand flex items-center justify-center mb-4">
        <Building2 className="w-6 h-6" />
      </div>
      <h2 className="text-2xl font-bold text-navy">Set up your organization</h2>
      <p className="text-sm text-ink-muted mt-1">
        Every business runs inside an isolated tenant with its own books, roles, vendors, and invoices.
      </p>
      {err && <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{err}</div>}
      <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4">
        <div>
          <label className="label-base">Organization Name</label>
          <input className="input-base" placeholder="Northstar Digital LLC" {...register('name')} />
          {errors.name && <p className="text-xs text-red-600 mt-1">{errors.name.message}</p>}
        </div>
        <div>
          <label className="label-base">Industry (Optional)</label>
          <input className="input-base" placeholder="Software, Consulting, Retail..." {...register('industry')} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label-base">Country Code</label>
            <input className="input-base uppercase" maxLength={3} placeholder="US" {...register('country')} />
          </div>
          <div>
            <label className="label-base">Default Currency</label>
            <select className="input-base" {...register('default_currency')}>
              {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>
        <Button type="submit" variant="primary" size="lg" className="w-full" loading={isSubmitting}>
          Create Workspace
        </Button>
      </form>
    </div>
  );
}
