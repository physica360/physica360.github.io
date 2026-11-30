import React from 'react';
import { ArrowRight, BookOpen, Compass, GraduationCap } from 'lucide-react';
import { SiteNavbar } from './SiteNavbar';
import { LEARN_GUIDES, SEO_CATALOG, TOPICS } from '../seo/seoConfig';
import type { UserProfile } from '../services/authService';

interface LearnIndexPageProps {
  onNavigate: (path: string) => void;
  currentUser?: UserProfile | null;
  onOpenAuth?: () => void;
  onOpenProfile?: () => void;
}

export function LearnIndexPage({
  onNavigate,
  currentUser,
  onOpenAuth,
  onOpenProfile,
}: LearnIndexPageProps) {
  const handleNav = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-[#F5F5F7]">
      <SiteNavbar
        currentPath="/learn"
        onNavigate={onNavigate}
        currentUser={currentUser}
        onOpenAuth={onOpenAuth}
        onOpenProfile={onOpenProfile}
      />

      <main className="mx-auto max-w-6xl px-6 py-14 sm:px-10">
        <div className="border-b border-white/10 pb-10">
          <span className="inline-flex items-center gap-2 rounded-full border border-violet-500/35 bg-violet-500/10 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.16em] text-violet-200">
            <GraduationCap className="h-3.5 w-3.5" />
            Physica360 Learning Center
          </span>
          <h1 className="mt-4 font-['Outfit'] text-4xl font-bold tracking-tight text-white sm:text-5xl">
            Study Guides & Interactive 3D Curriculum Tracks
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-zinc-400">
            Visual guides for mastering physics, human anatomy, and engineering concepts with
            interactive 3D simulations—built for JEE, NEET, AP, and university learners.
          </p>
        </div>

        {/* Study Guides */}
        <section className="mt-12">
          <h2 className="font-['Outfit'] text-2xl font-bold text-white">Featured Study Guides</h2>
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            {LEARN_GUIDES.map((g) => (
              <a
                key={g.slug}
                href={`/learn/${g.slug}`}
                onClick={(e) => handleNav(e, `/learn/${g.slug}`)}
                className="group flex flex-col justify-between rounded-2xl border border-white/10 bg-[#101015] p-6 hover:border-violet-500/50 transition-all"
              >
                <div>
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-violet-300">
                    <BookOpen className="h-3.5 w-3.5" />
                    Study Guide
                  </span>
                  <h3 className="mt-3 font-['Outfit'] text-lg font-semibold text-white group-hover:text-violet-200">
                    {g.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-400">{g.description}</p>
                </div>
                <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-violet-300 group-hover:text-white">
                  Read Guide <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </a>
            ))}
          </div>
        </section>

        {/* Curriculum Topic Tracks */}
        <section className="mt-16">
          <h2 className="font-['Outfit'] text-2xl font-bold text-white">Explore by Subject Track</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {TOPICS.map((t) => (
              <a
                key={t.slug}
                href={`/topics/${t.slug}`}
                onClick={(e) => handleNav(e, `/topics/${t.slug}`)}
                className="group rounded-2xl border border-white/10 bg-[#0E0E14] p-6 hover:border-cyan-500/45 transition-all"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-cyan-300">
                    Topic Track
                  </span>
                  <Compass className="h-4 w-4 text-zinc-500 group-hover:text-cyan-300" />
                </div>
                <h3 className="mt-2 font-['Outfit'] text-lg font-semibold text-white">{t.name}</h3>
                <p className="mt-2 text-xs leading-relaxed text-zinc-400 line-clamp-3">
                  {t.description}
                </p>
              </a>
            ))}
          </div>
        </section>

        {/* Quick Exam Prep Models */}
        <section className="mt-16">
          <div className="flex items-center justify-between">
            <h2 className="font-['Outfit'] text-2xl font-bold text-white">
              Popular Exam-Prep 3D Models
            </h2>
            <a
              href="/library"
              onClick={(e) => handleNav(e, '/library')}
              className="text-xs font-semibold text-violet-300 hover:text-white"
            >
              View all {SEO_CATALOG.length} models →
            </a>
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {SEO_CATALOG.slice(0, 8).map((m) => (
              <a
                key={m.slug}
                href={`/model/${m.slug}`}
                onClick={(e) => handleNav(e, `/model/${m.slug}`)}
                className="rounded-xl border border-white/10 bg-[#101015] p-4 hover:border-violet-500/45 transition-all"
              >
                <span className="font-mono text-[10px] uppercase tracking-wider text-violet-300">
                  {m.category}
                </span>
                <h3 className="mt-1 text-sm font-semibold text-white">{m.title}</h3>
                <p className="mt-1 text-xs text-zinc-400 line-clamp-2">{m.subtitle}</p>
              </a>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
