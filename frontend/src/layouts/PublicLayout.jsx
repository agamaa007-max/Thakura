import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Menu, X, ChevronDown, ArrowRight } from 'lucide-react';
import { BrandLogo } from '../components/ui/BrandLogo.jsx';
import { Button } from '../components/ui/index.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';

export default function PublicLayout() {
  const { user } = useAuth();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [productOpen, setProductOpen] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);
  const dropdownRef = useRef(null);

  useEffect(() => {
    setProductOpen(false);
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onDocClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setProductOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setProductOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      setScrollPct(h > 0 ? Math.min(100, Math.round((window.scrollY / h) * 100)) : 0);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [location.pathname]);

  const productLinks = [
    { to: '/product', label: 'Platform Overview', sub: 'Unified financial operations' },
    { to: '/accounts-payable', label: 'Accounts Payable', sub: 'Bills, uploads & approvals' },
    { to: '/accounts-receivable', label: 'Accounts Receivable', sub: 'Branded PDFs & collections' },
    { to: '/expense-management', label: 'Expense Management', sub: 'Receipts & categories' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-surface">
      <header className="sticky top-0 z-40 border-b border-surface-border bg-white/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[68px] flex items-center justify-between gap-4">
          <Link to="/" className="shrink-0 transition-transform hover:scale-[1.02] active:scale-[0.98]">
            <BrandLogo />
          </Link>

          <nav className="hidden lg:flex items-center gap-1">
            <div ref={dropdownRef} className="relative">
              <button
                type="button"
                aria-expanded={productOpen}
                onClick={() => setProductOpen((v) => !v)}
                className={`inline-flex items-center gap-1 px-3.5 py-2 text-sm font-semibold rounded-xl transition ${
                  productOpen ? 'bg-brand-soft text-brand' : 'text-ink-muted hover:text-navy hover:bg-navy/5'
                }`}
              >
                Product <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${productOpen ? 'rotate-180' : ''}`} />
              </button>
              {productOpen && (
                <div className="absolute left-0 top-full pt-2.5 w-72 z-50 animate-pop-in">
                  <div className="rounded-2xl bg-white border border-surface-border shadow-elevated p-2">
                    {productLinks.map((item) => (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        onClick={() => setProductOpen(false)}
                        className="block rounded-xl px-3.5 py-2.5 hover:bg-brand-soft transition group"
                      >
                        <p className="text-sm font-bold text-navy group-hover:text-brand">{item.label}</p>
                        <p className="text-xs text-ink-subtle mt-0.5">{item.sub}</p>
                      </NavLink>
                    ))}
                  </div>
                </div>
              )}
            </div>
            {[
              ['/pricing', 'Pricing'],
              ['/security', 'Security'],
              ['/about', 'About'],
              ['/contact', 'Contact'],
            ].map(([to, label]) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `px-3.5 py-2 text-sm font-semibold rounded-xl transition ${
                    isActive
                      ? 'bg-brand-soft text-brand'
                      : 'text-ink-muted hover:text-navy hover:bg-navy/5'
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden lg:flex items-center gap-2.5">
            {user ? (
              <Link to="/app">
                <Button variant="primary">Open Dashboard</Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost">Log in</Button>
                </Link>
                <Link to="/signup">
                  <Button variant="primary">
                    Get Started <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                  </Button>
                </Link>
              </>
            )}
          </div>

          <button
            className="lg:hidden p-2 rounded-xl text-navy hover:bg-navy/5 active:scale-95 transition"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Sleek reading/scroll progress bar */}
        <div className="h-[2.5px] w-full bg-transparent overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-brand via-emerald-400 to-gold transition-all duration-150 ease-out"
            style={{ width: `${scrollPct}%` }}
          />
        </div>

        {mobileOpen && (
          <div className="lg:hidden border-t border-surface-border bg-white px-4 py-4 space-y-1 shadow-elevated animate-pop-in">
            {productLinks.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="block rounded-xl px-3.5 py-2.5 text-sm font-semibold text-ink hover:bg-brand-soft hover:text-brand"
              >
                {item.label}
              </Link>
            ))}
            <div className="border-t border-slate-100 my-2 pt-2 space-y-1">
              {[
                ['/pricing', 'Pricing'],
                ['/security', 'Security'],
                ['/about', 'About Us'],
                ['/contact', 'Contact'],
              ].map(([to, label]) => (
                <Link
                  key={to}
                  to={to}
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-xl px-3.5 py-2.5 text-sm font-semibold text-ink hover:bg-surface"
                >
                  {label}
                </Link>
              ))}
            </div>
            <div className="pt-3 flex flex-col gap-2">
              {user ? (
                <Link to="/app" onClick={() => setMobileOpen(false)}>
                  <Button className="w-full">Open Dashboard</Button>
                </Link>
              ) : (
                <>
                  <Link to="/login" onClick={() => setMobileOpen(false)}>
                    <Button variant="secondary" className="w-full">Log in</Button>
                  </Link>
                  <Link to="/signup" onClick={() => setMobileOpen(false)}>
                    <Button className="w-full">Get Started</Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-navy text-slate-300 border-t border-white/10 bg-grid-dark">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div className="col-span-2 md:col-span-1">
              <BrandLogo dark />
              <p className="text-sm text-slate-400 mt-4 leading-relaxed">
                Your Business Finances. One Intelligent Platform. Built for finance leads, SMBs, startups, and accounting firms worldwide.
              </p>
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-300 mb-4">Platform</h4>
              <ul className="space-y-2.5 text-sm">
                <li><Link to="/product" className="hover:text-white transition">Product Overview</Link></li>
                <li><Link to="/accounts-payable" className="hover:text-white transition">Accounts Payable</Link></li>
                <li><Link to="/accounts-receivable" className="hover:text-white transition">Accounts Receivable</Link></li>
                <li><Link to="/expense-management" className="hover:text-white transition">Expense Management</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-300 mb-4">Company</h4>
              <ul className="space-y-2.5 text-sm">
                <li><Link to="/pricing" className="hover:text-white transition">Pricing</Link></li>
                <li><Link to="/about" className="hover:text-white transition">About Us</Link></li>
                <li><Link to="/contact" className="hover:text-white transition">Contact</Link></li>
                <li><Link to="/security" className="hover:text-white transition">Security</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-300 mb-4">Legal &amp; Access</h4>
              <ul className="space-y-2.5 text-sm">
                <li><Link to="/privacy" className="hover:text-white transition">Privacy Policy</Link></li>
                <li><Link to="/terms" className="hover:text-white transition">Terms of Service</Link></li>
                <li><Link to="/login" className="hover:text-white transition">Log in</Link></li>
                <li><Link to="/signup" className="hover:text-white transition">Create Account</Link></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-white/10 mt-12 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
            <p>© {new Date().getFullYear()} Thakura. All rights reserved.</p>
            <p>Financial operations platform. Insights are informational and not certified accounting advice.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
