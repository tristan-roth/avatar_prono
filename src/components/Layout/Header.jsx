import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

const NAV = [
  { to: '/',            label: 'Matchs',      icon: '⚽' },
  { to: '/pronostics',  label: 'Pronostics',  icon: '✏️' },
  { to: '/classement',  label: 'Classement',  icon: '🏆' },
];

export function Header() {
  const { profile, signOut } = useAuth();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-navy-800 border-b border-navy-600 shadow-lg">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 font-extrabold text-lg text-white">
          <span className="text-2xl">🌍</span>
          <span className="hidden sm:block">
            Avatar<span className="text-gold-500">Prono</span>
          </span>
          <span className="text-xs text-gray-400 font-normal hidden sm:block">WC 2026</span>
        </Link>

        {/* Navigation desktop */}
        <nav className="hidden md:flex items-center gap-1">
          {NAV.map(({ to, label, icon }) => (
            <Link
              key={to}
              to={to}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                location.pathname === to
                  ? 'bg-gold-500 text-navy-900'
                  : 'text-gray-300 hover:bg-navy-700 hover:text-white'
              }`}
            >
              <span>{icon}</span>
              {label}
            </Link>
          ))}
        </nav>

        {/* Profil + déconnexion */}
        <div className="flex items-center gap-3">
          <span className="hidden sm:block text-sm text-gray-400">
            {profile?.display_name || profile?.email?.split('@')[0]}
          </span>
          <button
            onClick={signOut}
            className="text-xs text-gray-400 hover:text-white border border-navy-600 hover:border-gray-400 px-3 py-1.5 rounded-lg transition-colors"
          >
            Déconnexion
          </button>
          {/* Hamburger mobile */}
          <button
            className="md:hidden text-gray-400 hover:text-white p-1"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Menu"
          >
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              {menuOpen
                ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              }
            </svg>
          </button>
        </div>
      </div>

      {/* Menu mobile déroulant */}
      {menuOpen && (
        <nav className="md:hidden bg-navy-700 border-t border-navy-600 px-4 py-2">
          {NAV.map(({ to, label, icon }) => (
            <Link
              key={to}
              to={to}
              onClick={() => setMenuOpen(false)}
              className={`flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium mb-1 transition-colors ${
                location.pathname === to
                  ? 'bg-gold-500 text-navy-900'
                  : 'text-gray-300 hover:bg-navy-600 hover:text-white'
              }`}
            >
              <span>{icon}</span>
              {label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
