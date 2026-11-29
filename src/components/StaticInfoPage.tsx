import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { Logo } from './Logo';
import { CONTACT_EMAIL } from '../config/site';
import { LEARN_GUIDES, TOPICS } from '../seo/seoConfig';

interface StaticInfoPageProps {
  page: 'about' | 'privacy' | 'terms';
  onNavigate: (path: string) => void;
}

export function StaticInfoPage({ page, onNavigate }: StaticInfoPageProps) {
  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-[#F5F5F7]">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0A0A0B]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <a href="/" onClick={(e) => handleLinkClick(e, '/')} className="flex items-center">
            <Logo variant="full" size={30} />
          </a>
          <nav aria-label="Primary" className="flex items-center gap-5 text-xs text-zinc-300">
            <a href="/library" onClick={(e) => handleLinkClick(e, '/library')} className="hover:text-white">
              3D Library
            </a>
            <a href="/create" onClick={(e) => handleLinkClick(e, '/create')} className="hover:text-white">
              AI Studio
            </a>
            <a href="/about" onClick={(e) => handleLinkClick(e, '/about')} className="text-white font-medium">
              About
            </a>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6 space-y-6">
        {page === 'about' && (
          <>
            <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
              About Physica360 (Physica 360)
            </h1>
            <p className="text-base leading-relaxed text-zinc-300">
              <strong>Physica360</strong> (also written <strong>Physica 360</strong>) is an interactive 3D model explainer for physics, human anatomy, chemistry, astrophysics, and engineering. Our mission is to replace static two-dimensional textbook diagrams with real-time WebGL2 simulations that anyone can rotate, dissect, and test in a browser.
            </p>
            <p className="text-base leading-relaxed text-zinc-300">
              Whether you are preparing for physics exams, teaching a classroom, or exploring how a turbofan jet engine or human heart works, Physica360 pairs 34+ curated 3D models with live parameter sliders, governing equations, and Gemini-powered custom 3D generation.
            </p>
            <section className="rounded-2xl border border-white/10 bg-[#111116] p-5 space-y-3">
              <h2 className="text-lg font-semibold text-white">Explore Topics &amp; Guides</h2>
              <div className="flex flex-wrap gap-2">
                {TOPICS.map((t) => (
                  <a
                    key={t.slug}
                    href={`/topics/${t.slug}`}
                    onClick={(e) => handleLinkClick(e, `/topics/${t.slug}`)}
                    className="rounded-full border border-white/15 bg-white/[0.04] px-3 py-1.5 text-xs text-zinc-200 hover:border-violet-400/50 hover:text-white"
                  >
                    {t.name}
                  </a>
                ))}
              </div>
              <div className="pt-2 flex flex-wrap gap-3">
                {LEARN_GUIDES.map((g) => (
                  <a
                    key={g.slug}
                    href={`/learn/${g.slug}`}
                    onClick={(e) => handleLinkClick(e, `/learn/${g.slug}`)}
                    className="text-xs text-violet-300 hover:text-white underline underline-offset-4"
                  >
                    {g.title}
                  </a>
                ))}
              </div>
            </section>
            <p className="text-sm text-zinc-400">
              Contact:{' '}
              <a href={`mailto:${CONTACT_EMAIL}`} className="text-violet-300 underline">
                {CONTACT_EMAIL}
              </a>
            </p>
          </>
        )}

        {page === 'privacy' && (
          <>
            <h1 className="text-3xl font-bold tracking-tight text-white">Privacy Policy (Draft)</h1>
            <p className="rounded-xl border border-amber-400/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
              Draft placeholder for owner review before production launch.
            </p>
            <p className="text-sm leading-relaxed text-zinc-300">
              Physica360 uses Firebase Authentication (Google Sign-In / Email) to save your generated 3D simulations and enforce fair AI usage limits. We store only your authentication UID, display name, email, and saved simulation metadata. For privacy inquiries, contact{' '}
              <a href={`mailto:${CONTACT_EMAIL}`} className="text-violet-300 underline">
                {CONTACT_EMAIL}
              </a>
              .
            </p>
          </>
        )}

        {page === 'terms' && (
          <>
            <h1 className="text-3xl font-bold tracking-tight text-white">Terms of Service (Draft)</h1>
            <p className="rounded-xl border border-amber-400/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
              Draft placeholder for owner review before production launch.
            </p>
            <p className="text-sm leading-relaxed text-zinc-300">
              Physica360 provides interactive 3D educational simulations for learning and visualization. AI-generated 3D models are synthesized procedurally for educational exploration. For licensing or support questions, email{' '}
              <a href={`mailto:${CONTACT_EMAIL}`} className="text-violet-300 underline">
                {CONTACT_EMAIL}
              </a>
              .
            </p>
          </>
        )}

        <a
          href="/"
          onClick={(e) => handleLinkClick(e, '/')}
          className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Return to Physica360 Home</span>
        </a>
      </main>
    </div>
  );
}
