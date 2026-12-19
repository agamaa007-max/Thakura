import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Info } from 'lucide-react';
import { Button } from '../../components/ui/index.jsx';
import { PRICING_PLANS } from '../../lib/constants.js';

export default function PricingPage() {
  const [annual, setAnnual] = useState(false);

  return (
    <div className="py-16 lg:py-20 bg-surface">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto">
          <h1 className="text-4xl font-extrabold text-navy tracking-tight">Pricing designed to scale with your business</h1>
          <p className="mt-4 text-ink-muted">Transparent subscription tiers for freelancers, startups, growing finance teams, and accounting firms.</p>
          <div className="mt-7 inline-flex items-center rounded-xl bg-white border border-slate-200 p-1">
            <button
              onClick={() => setAnnual(false)}
              className={`px-4 py-2 text-sm font-semibold rounded-lg transition ${!annual ? 'bg-navy text-white' : 'text-ink-muted hover:text-navy'}`}
            >
              Monthly
            </button>
            <button
              onClick={() => setAnnual(true)}
              className={`px-4 py-2 text-sm font-semibold rounded-lg transition ${annual ? 'bg-navy text-white' : 'text-ink-muted hover:text-navy'}`}
            >
              Annual <span className="text-emerald-400 text-xs ml-1">Save 20%</span>
            </button>
          </div>
        </div>

        <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {PRICING_PLANS.map((plan) => {
            const price = annual ? Math.round(plan.priceMonthly * 0.8) : plan.priceMonthly;
            return (
              <div
                key={plan.key}
                className={`card-interactive p-7 flex flex-col ${plan.popular ? 'border-2 border-brand ring-4 ring-brand/10' : ''}`}
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold text-navy">{plan.name}</h2>
                  {plan.popular && (
                    <span className="rounded-full bg-gold-soft px-2.5 py-0.5 text-xs font-bold text-gold">
                      Most Popular
                    </span>
                  )}
                </div>
                <p className="text-xs text-ink-muted mt-1.5">{plan.tagline}</p>
                <div className="mt-6">
                  <span className="text-4xl font-extrabold text-navy tabular-nums">${price}</span>
                  <span className="text-sm text-ink-muted ml-1">/ month</span>
                  {annual && plan.priceMonthly > 0 && (
                    <p className="text-xs text-brand font-medium mt-1">Billed annually</p>
                  )}
                </div>
                <ul className="mt-6 space-y-3 text-sm text-ink flex-1">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-brand shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <Link to="/signup" className="mt-7">
                  <Button variant={plan.popular ? 'primary' : 'secondary'} className="w-full">
                    Get Started
                  </Button>
                </Link>
              </div>
            );
          })}
        </div>

        <div className="mt-10 rounded-xl bg-white border border-slate-200 p-5 flex items-start gap-3 max-w-3xl mx-auto">
          <Info className="w-5 h-5 text-navy shrink-0 mt-0.5" />
          <p className="text-sm text-ink-muted">
            Subscription checkout is intentionally inactive until a real payment provider (such as Stripe) is configured with verified webhook signatures. New organizations start on the <strong>Free</strong> plan without charging any card.
          </p>
        </div>
      </div>
    </div>
  );
}
