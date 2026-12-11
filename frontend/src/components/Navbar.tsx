import React, { useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { Droplets, Menu, X, Smartphone } from 'lucide-react';
import { usePreferences, UserRole } from '../lib/preferences';

const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'College admin',
  staff: 'Facility staff',
  visitor: 'Student / visitor',
};

export const Navbar: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { role, setRole } = usePreferences();

  const links = [
    { to: '/', label: 'Today' },
    { to: '/buildings', label: 'Buildings' },
    { to: '/problems', label: 'Problems and fixes' },
    { to: '/savings', label: 'Savings and impact' },
    { to: '/learn', label: 'Learn' },
  ];

  const fieldUrl =
    typeof window !== 'undefined' && window.location.port === '5173'
      ? 'http://localhost:5174/field/'
      : '/field/';

  return (
    <header className="sticky top-0 z-50 bg-surface border-b border-hairline">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-16 gap-4">
          <Link to="/" className="flex items-center gap-2.5 flex-shrink-0">
            <div className="w-8 h-8 rounded-lg bg-primary text-white flex items-center justify-center">
              <Droplets className="w-4 h-4" strokeWidth={1.5} />
            </div>
            <span className="font-semibold text-base text-ink">AquaBaseline</span>
          </Link>

          <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-1">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) =>
                  `px-3 py-2 rounded-lg text-sm font-medium transition ${
                    isActive
                      ? 'bg-primary text-white'
                      : 'text-ink-muted hover:text-ink hover:bg-sky-50'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden sm:flex items-center gap-2">
            <select
              aria-label="Choose your role"
              value={role || ''}
              onChange={(e) => setRole((e.target.value || null) as UserRole | null)}
              className="text-sm bg-sky-50 border border-hairline rounded-lg px-2.5 py-1.5 text-ink focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="">Role: All views</option>
              <option value="admin">{ROLE_LABELS.admin}</option>
              <option value="staff">{ROLE_LABELS.staff}</option>
              <option value="visitor">{ROLE_LABELS.visitor}</option>
            </select>

            <a
              href={fieldUrl}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-hairline text-sm font-medium text-ink hover:border-primary transition"
            >
              <Smartphone className="w-4 h-4 text-primary" strokeWidth={1.5} />
              <span>Worker app</span>
            </a>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="lg:hidden p-2 rounded-lg text-ink hover:bg-sky-50 focus:outline-none focus:ring-2 focus:ring-primary"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="w-5 h-5" strokeWidth={1.5} /> : <Menu className="w-5 h-5" strokeWidth={1.5} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden bg-surface border-b border-hairline px-4 pt-2 pb-4 space-y-1">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `block px-3 py-2.5 rounded-lg text-sm font-medium ${
                  isActive ? 'bg-primary text-white' : 'text-ink hover:bg-sky-50'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
          <div className="pt-2 border-t border-hairline flex items-center justify-between gap-2">
            <select
              aria-label="Choose your role"
              value={role || ''}
              onChange={(e) => setRole((e.target.value || null) as UserRole | null)}
              className="text-sm bg-sky-50 border border-hairline rounded-lg px-2.5 py-1.5 text-ink flex-1"
            >
              <option value="">Role: All views</option>
              <option value="admin">{ROLE_LABELS.admin}</option>
              <option value="staff">{ROLE_LABELS.staff}</option>
              <option value="visitor">{ROLE_LABELS.visitor}</option>
            </select>
            <a
              href={fieldUrl}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-hairline text-sm font-medium text-ink"
            >
              <Smartphone className="w-4 h-4 text-primary" strokeWidth={1.5} />
              <span>Worker app</span>
            </a>
          </div>
        </div>
      )}
    </header>
  );
};
