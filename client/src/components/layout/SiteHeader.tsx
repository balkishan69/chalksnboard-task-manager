import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTaskModal } from '../../context/TaskModalContext';
import { cn } from '../../lib/cn';
import {
  BoardStackIcon,
  ChalkBoardMark,
  CloseIcon,
  LogoutIcon,
  MenuIcon,
  PlusIcon,
  TickIcon,
} from '../icons/HandDrawnIcons';

export function SiteHeader() {
  const { isAuthenticated, user, logout } = useAuth();
  const { openCreate } = useTaskModal();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    setMobileOpen(false);
    await logout();
    navigate('/login');
  };

  const handleAddTask = () => {
    setMobileOpen(false);
    openCreate();
  };

  const navItems = [
    { label: 'Dashboard', to: '/dashboard', icon: <BoardStackIcon className="h-4 w-4" /> },
    { label: 'My Tasks', to: '/tasks', icon: <TickIcon className="h-4 w-4" /> },
  ];

  return (
    <header className="sticky top-0 z-40 border-b-4 border-[#5A3D24] bg-[#172F2A] text-[#F2F4EF]">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link
          to={isAuthenticated ? '/dashboard' : '/login'}
          onClick={() => setMobileOpen(false)}
          className="flex shrink-0 items-center gap-2 text-[#F2F4EF] transition-opacity hover:opacity-90"
        >
          <ChalkBoardMark className="h-7 w-7 sm:h-8 sm:w-8" />
          <span className="font-heading whitespace-nowrap text-[21px] leading-none text-[#F6D35B] sm:text-[26px]">
            Chalk &amp; Board
          </span>
        </Link>

        {isAuthenticated ? (
          <>
            <nav aria-label="Main navigation" className="hidden items-center gap-2 md:flex">
              {navItems.map((item) => {
                const active =
                  location.pathname === item.to ||
                  (item.to === '/tasks' && location.pathname.startsWith('/tasks/'));
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={cn(
                      'inline-flex items-center gap-2 rounded-md border-2 px-3.5 py-1.5 text-[14px] font-bold transition-colors',
                      active
                        ? 'border-[#F6D35B] bg-[#1F3D36] text-[#F6D35B]'
                        : 'border-transparent text-[#F2F4EF] hover:border-[#F2F4EF]/30 hover:bg-[#1F3D36]'
                    )}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="hidden items-center gap-2.5 md:flex">
              <button
                type="button"
                onClick={handleAddTask}
                className="inline-flex items-center gap-1.5 rounded-md border-2 border-[#1E2A28] bg-[#F6D35B] px-4 py-1.5 text-[14px] font-bold text-[#1E2A28] shadow-[0_3px_0_#1E2A28] transition-transform hover:-translate-y-0.5 active:translate-y-0"
              >
                <PlusIcon className="h-4 w-4" />
                <span>Add task</span>
              </button>

              <button
                type="button"
                onClick={handleLogout}
                title={user ? `Sign out (${user.name})` : 'Logout'}
                className="inline-flex items-center gap-1.5 rounded-md border-2 border-[#F2F4EF]/35 px-3 py-1.5 text-[14px] font-bold text-[#F2F4EF] transition-colors hover:border-[#F08A8A] hover:text-[#F08A8A]"
              >
                <LogoutIcon className="h-4 w-4" />
                <span>Logout</span>
              </button>
            </div>

            <div className="flex shrink-0 items-center gap-2 md:hidden">
              <button
                type="button"
                onClick={handleAddTask}
                className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border-2 border-[#1E2A28] bg-[#F6D35B] px-2.5 py-1.5 text-[13px] font-bold text-[#1E2A28]"
              >
                <PlusIcon className="h-3.5 w-3.5 shrink-0" />
                <span>Add task</span>
              </button>
              <button
                type="button"
                onClick={() => setMobileOpen((p) => !p)}
                aria-expanded={mobileOpen}
                aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border-2 border-[#F2F4EF]/35 text-[#F2F4EF]"
              >
                {mobileOpen ? <CloseIcon /> : <MenuIcon />}
              </button>
            </div>
          </>
        ) : (
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <Link
              to="/login"
              className={cn(
                'whitespace-nowrap rounded-md border-2 px-2.5 py-1.5 text-[13px] font-bold transition-colors sm:px-3 sm:text-[14px]',
                location.pathname === '/login'
                  ? 'border-[#F6D35B] text-[#F6D35B]'
                  : 'border-transparent text-[#F2F4EF] hover:border-[#F2F4EF]/30'
              )}
            >
              Log in
            </Link>
            <Link
              to="/register"
              className="whitespace-nowrap rounded-md border-2 border-[#1E2A28] bg-[#F6D35B] px-3 py-1.5 text-[13px] font-bold text-[#1E2A28] sm:px-3.5 sm:text-[14px]"
            >
              Register
            </Link>
          </div>
        )}
      </div>

      {isAuthenticated && mobileOpen && (
        <div className="border-t-2 border-[#F2F4EF]/20 bg-[#172F2A] px-4 py-3 md:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-2">
            {navItems.map((item) => {
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    'flex items-center gap-2.5 rounded-md border-2 px-3 py-2 text-[15px] font-bold',
                    active
                      ? 'border-[#F6D35B] bg-[#1F3D36] text-[#F6D35B]'
                      : 'border-transparent text-[#F2F4EF]'
                  )}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </Link>
              );
            })}
            <button
              type="button"
              onClick={handleLogout}
              className="mt-1 flex items-center gap-2.5 rounded-md border-2 border-[#F2F4EF]/25 px-3 py-2 text-left text-[15px] font-bold text-[#F08A8A]"
            >
              <LogoutIcon className="h-4 w-4" />
              <span>Logout{user ? ` (${user.name})` : ''}</span>
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
