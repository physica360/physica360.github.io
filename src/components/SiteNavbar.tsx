import React from 'react';
import { ArrowUpRight, Sparkles, User as UserIcon } from 'lucide-react';
import { Logo } from './Logo';
import type { UserProfile } from '../services/authService';

interface SiteNavbarProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  currentUser?: UserProfile | null;
  onOpenAuth?: () => void;
  onOpenProfile?: () => void;
}

const NAV_LINKS = [
  { label: 'Build Lab', href: '/build-lab' },
  { label: 'Library', href: '/library' },
  { label: 'Learn', href: '/learn' },
  { label: 'For Institutes', href: '/for-institutes' },
  { label: 'Docs', href: '/docs' },
  { label: 'Pricing', href: '/pricing' },
  { label: 'AI Studio', href: '/create' },
];

export function SiteNavbar({
  currentPath,
  onNavigate,
  currentUser,
  onOpenAuth,
  onOpenProfile,
}: SiteNavbarProps) {
  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(href);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0A0A0B]/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
        <a
          href="/"
          onClick={(e) => handleLink(e, '/')}
          className="flex shrink-0 items-center"
          aria-label="Physica360 Home"
        >
          <Logo variant="full" size={30} />
        </a>

        <nav
          aria-label="Main navigation"
          className="hidden lg:flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] px-2 py-1"
        >
          {NAV_LINKS.map((item) => {
            const active =
              currentPath === item.href ||
              (item.href !== '/' && currentPath.startsWith(`${item.href}/`));
            return (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => handleLink(e, item.href)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-violet-600/90 text-white shadow-sm shadow-violet-500/30'
                    : 'text-zinc-300 hover:bg-white/[0.06] hover:text-white'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5">
          {currentUser && currentUser.provider === 'google' ? (
            <button
              type="button"
              onClick={onOpenProfile}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-white/10 transition-colors cursor-pointer"
            >
              {currentUser.avatar ? (
                <img
                  src={currentUser.avatar}
                  alt={currentUser.name}
                  className="h-5 w-5 rounded-full object-cover"
                />
              ) : (
                <UserIcon className="h-3.5 w-3.5 text-violet-300" />
              )}
              <span className="hidden sm:inline max-w-[110px] truncate">{currentUser.name}</span>
            </button>
          ) : (
            onOpenAuth && (
              <button
                type="button"
                onClick={onOpenAuth}
                className="rounded-full border border-white/15 bg-white/[0.05] px-3.5 py-1.5 text-xs font-medium text-zinc-200 hover:bg-white/10 transition-colors cursor-pointer"
              >
                Sign In
              </button>
            )
          )}

          <a
            href="/studio"
            onClick={(e) => handleLink(e, '/studio')}
            className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-lg shadow-violet-600/25 hover:from-violet-500 hover:to-indigo-500 transition-all"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Open Lab</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      {/* Compact mobile nav strip */}
      <div className="flex lg:hidden items-center gap-1.5 overflow-x-auto border-t border-white/5 px-4 py-2 no-scrollbar">
        {NAV_LINKS.map((item) => {
          const active =
            currentPath === item.href ||
            (item.href !== '/' && currentPath.startsWith(`${item.href}/`));
          return (
            <a
              key={item.href}
              href={item.href}
              onClick={(e) => handleLink(e, item.href)}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                active
                  ? 'bg-violet-600 text-white'
                  : 'bg-white/[0.04] text-zinc-300 hover:text-white'
              }`}
            >
              {item.label}
            </a>
          );
        })}
      </div>
    </header>
  );
}
