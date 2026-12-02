import React, { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Menu, Moon, Sun, X, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { getDashboardPathForRoles } from '../types';
import { LifeBridgeLogo } from '../components/LifeBridgeLogo';
import { Button } from '../components/ui';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/awareness', label: 'Awareness' },
  { to: '/organs', label: 'Organs & Tissues' },
  { to: '/how-it-works', label: 'How It Works' },
  { to: '/hospitals', label: 'Hospitals' },
  { to: '/campaigns', label: 'Campaigns' },
  { to: '/news', label: 'News' },
  { to: '/faq', label: 'FAQ' },
  { to: '/contact', label: 'Contact' },
];

export function PublicLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#0F172A]">
      <div className="bg-[#0F766E] text-white text-center text-xs py-1.5 px-4 font-medium">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5" />
          Academic Demonstration System (Synthetic Data Only) — Medical allocation decisions remain with authorized transplant authorities.
        </span>
      </div>

      <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <Link to="/" aria-label="LifeBridge Home">
            <LifeBridgeLogo />
          </Link>

          <nav className="hidden lg:flex items-center gap-5" aria-label="Primary Navigation">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `text-sm font-medium transition ${
                    isActive
                      ? 'text-[#0F766E] dark:text-teal-400 font-semibold'
                      : 'text-slate-600 hover:text-[#0F766E] dark:text-slate-300 dark:hover:text-teal-400'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Toggle color theme"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {user ? (
              <Link to={getDashboardPathForRoles(user.roles)}>
                <Button size="sm">Open Portal</Button>
              </Link>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Link to="/login">
                  <Button variant="outline" size="sm">
                    Login
                  </Button>
                </Link>
                <Link to="/register/donor">
                  <Button size="sm">Pledge Demo</Button>
                </Link>
              </div>
            )}

            <button
              onClick={() => setMobileOpen((v) => !v)}
              className="lg:hidden rounded-xl p-2 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-4 space-y-2">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setMobileOpen(false)}
                className="block rounded-xl px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {link.label}
              </Link>
            ))}
            <div className="pt-2 flex gap-2">
              <Link to="/login" onClick={() => setMobileOpen(false)} className="flex-1">
                <Button variant="outline" className="w-full" size="sm">
                  Login
                </Button>
              </Link>
              <Link to="/register/donor" onClick={() => setMobileOpen(false)} className="flex-1">
                <Button className="w-full" size="sm">
                  Register Donor
                </Button>
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid gap-8 md:grid-cols-4">
          <div className="space-y-3">
            <LifeBridgeLogo />
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Academic Organ Donor Management System built for educational workflow demonstration using synthetic data.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-3">
              Awareness &amp; Info
            </h4>
            <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
              <li><Link to="/about" className="hover:text-[#0F766E]">About LifeBridge</Link></li>
              <li><Link to="/organs" className="hover:text-[#0F766E]">Organ &amp; Tissue Categories</Link></li>
              <li><Link to="/eligibility" className="hover:text-[#0F766E]">Educational Eligibility</Link></li>
              <li><Link to="/how-it-works" className="hover:text-[#0F766E]">How Donation Works</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-3">
              Portals &amp; Registration
            </h4>
            <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
              <li><Link to="/register/donor" className="hover:text-[#0F766E]">Donor Registration (Demo)</Link></li>
              <li><Link to="/register/recipient" className="hover:text-[#0F766E]">Recipient Registration (Demo)</Link></li>
              <li><Link to="/register/hospital" className="hover:text-[#0F766E]">Hospital Registration</Link></li>
              <li><Link to="/login" className="hover:text-[#0F766E]">Portal Login</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-3">
              Governance &amp; Legal
            </h4>
            <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
              <li><Link to="/privacy-policy" className="hover:text-[#0F766E]">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-[#0F766E]">Terms &amp; Conditions</Link></li>
              <li><Link to="/faq" className="hover:text-[#0F766E]">Frequently Asked Questions</Link></li>
              <li><Link to="/contact" className="hover:text-[#0F766E]">Contact Support</Link></li>
            </ul>
          </div>
        </div>
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-8 pt-6 border-t border-slate-100 dark:border-slate-900 flex flex-col sm:flex-row justify-between items-center gap-3 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} LifeBridge Academic Demonstration Project • Synthetic Data Environment</p>
          <p>Organ trading or commercial allocation is strictly prohibited.</p>
        </div>
      </footer>
    </div>
  );
}
