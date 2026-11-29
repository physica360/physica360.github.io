import React from 'react';
import { Logo } from './Logo';
import { TOPICS } from '../seo/seoConfig';

interface NotFoundPageProps {
  onNavigate: (path: string) => void;
}

export function NotFoundPage({ onNavigate }: NotFoundPageProps) {
  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#0A0A0B] px-6 py-16 text-center text-[#F5F5F7]">
      <Logo variant="full" size={38} />
      <h1 className="mt-6 text-3xl font-bold tracking-tight text-white sm:text-4xl">
        404 — Page Not Found
      </h1>
      <p className="mt-3 max-w-md text-sm text-[#A5A6C2]">
        We could not find that 3D simulation or page. Explore our interactive 3D library or jump straight to a science topic below.
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <a
          href="/library"
          onClick={(e) => handleLinkClick(e, '/library')}
          className="rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-black hover:bg-violet-100"
        >
          Browse 3D Library
        </a>
        <a
          href="/"
          onClick={(e) => handleLinkClick(e, '/')}
          className="rounded-full border border-white/15 bg-white/5 px-5 py-2.5 text-xs font-medium text-white hover:bg-white/10"
        >
          Go to Home
        </a>
      </div>

      <div className="mt-8 flex max-w-xl flex-wrap items-center justify-center gap-2">
        {TOPICS.map((t) => (
          <a
            key={t.slug}
            href={`/topics/${t.slug}`}
            onClick={(e) => handleLinkClick(e, `/topics/${t.slug}`)}
            className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-zinc-300 hover:border-violet-400/50 hover:text-white"
          >
            {t.name}
          </a>
        ))}
      </div>
    </div>
  );
}
