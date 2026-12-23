import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogOut, Menu, X } from 'lucide-react';
import { BrandMark } from '../ui/BrandMark';
import { useAuth } from '../../context/AuthContext';
import { cn } from '../../lib/cn';

export function SiteHeader() {
  const { isAuthenticated, user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isLanding = location.pathname === '/';

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  const navLinks: Array<{ label: string; href: string } | { label: string; to: string }> = isLanding
    ? [
        { label: 'Worlds', href: '#worlds' },
        { label: 'Turntable', href: '#turntable' },
        { label: 'Workflow', href: '#workflow' },
      ]
    : [
        { label: 'Showcase', to: '/' },
        { label: 'Dashboard', to: '/dashboard' },
      ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#D9D6CE] bg-white">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-4 sm:px-8">
        <Link
          to="/"
          className="flex items-center gap-3 text-[#111110] transition-opacity hover:opacity-80"
          onClick={() => setMobileOpen(false)}
        >
          <BrandMark size={30} discColor="#9A2818" ringColor="#E0B65E" inkColor="#FAFAF7" />
          <span className="font-display text-[22px] font-bold tracking-[0.04em] uppercase">
            ChalksNBoard
          </span>
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-8 md:flex">
          {navLinks.map((item) =>
            'href' in item ? (
              <a
                key={item.label}
                href={item.href}
                className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#57554F] transition-colors hover:text-[#111110]"
              >
                {item.label}
              </a>
            ) : (
              <Link
                key={item.label}
                to={item.to}
                className={cn(
                  'font-mono text-[12px] uppercase tracking-[0.14em] transition-colors',
                  location.pathname === item.to
                    ? 'text-[#111110] underline underline-offset-8 decoration-[#9A2818]'
                    : 'text-[#57554F] hover:text-[#111110]'
                )}
              >
                {item.label}
              </Link>
            )
          )}
        </nav>

        <div className="hidden items-center gap-4 md:flex">
          {isAuthenticated ? (
            <>
              <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#57554F]">
                {user?.name}
              </span>
              {location.pathname !== '/dashboard' && (
                <Link
                  to="/dashboard"
                  className="border border-[#111110] bg-[#1D2220] px-4 py-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[#FAFAF7] transition-colors hover:bg-[#0B4F3B]"
                >
                  Open Board
                </Link>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-2 border border-[#D9D6CE] px-3.5 py-2 font-mono text-[11px] uppercase tracking-[0.12em] text-[#111110] transition-colors hover:border-[#111110]"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Sign Out
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#111110] transition-colors hover:text-[#9A2818]"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="border border-[#111110] px-4 py-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[#111110] transition-colors hover:bg-[#111110] hover:text-[#FAFAF7]"
              >
                Create Account
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="inline-flex h-10 w-10 items-center justify-center border border-[#D9D6CE] text-[#111110] md:hidden"
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#D9D6CE] bg-white px-4 py-5 md:hidden">
          <div className="flex flex-col gap-4">
            {navLinks.map((item) =>
              'href' in item ? (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#111110]"
                >
                  {item.label}
                </a>
              ) : (
                <Link
                  key={item.label}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#111110]"
                >
                  {item.label}
                </Link>
              )
            )}
            <div className="mt-2 border-t border-[#D9D6CE] pt-4">
              {isAuthenticated ? (
                <div className="flex flex-col gap-3">
                  <Link
                    to="/dashboard"
                    onClick={() => setMobileOpen(false)}
                    className="block border border-[#111110] bg-[#1D2220] px-4 py-2.5 text-center font-mono text-[11px] uppercase tracking-[0.14em] text-[#FAFAF7]"
                  >
                    Open Board
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="border border-[#D9D6CE] px-4 py-2.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[#111110]"
                  >
                    Sign Out ({user?.name})
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="block border border-[#D9D6CE] px-4 py-2.5 text-center font-mono text-[11px] uppercase tracking-[0.14em] text-[#111110]"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="block border border-[#111110] bg-[#1D2220] px-4 py-2.5 text-center font-mono text-[11px] uppercase tracking-[0.14em] text-[#FAFAF7]"
                  >
                    Create Account
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
