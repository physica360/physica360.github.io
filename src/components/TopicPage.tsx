import React from 'react';
import { ArrowLeft, ArrowUpRight, Boxes } from 'lucide-react';
import { Logo } from './Logo';
import { SEO_CATALOG, TOPICS, getTopicSlugForCategory, type TopicMeta } from '../seo/seoConfig';
import type { SimulationSpec } from '../types/simulation';

interface TopicPageProps {
  topic: TopicMeta;
  adminModels: SimulationSpec[];
  onNavigate: (path: string) => void;
}

export function TopicPage({ topic, adminModels, onNavigate }: TopicPageProps) {
  const models = [
    ...adminModels
      .filter((m) => getTopicSlugForCategory(m.category) === topic.slug)
      .map((m) => ({
        slug: (m as SimulationSpec & { slug?: string }).slug || m.id,
        title: m.title,
        subtitle: m.subtitle,
        ogImagePath: m.thumbnail && !m.thumbnail.startsWith('data:') ? m.thumbnail : '/og-default.jpg',
        keyEquation: m.equations?.[0]?.formula || '',
      })),
    ...SEO_CATALOG.filter((m) => getTopicSlugForCategory(m.category) === topic.slug),
  ];

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-[#F5F5F7]">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0A0A0B]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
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
            <a href="/about" onClick={(e) => handleLinkClick(e, '/about')} className="hidden sm:inline hover:text-white">
              About
            </a>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 font-mono text-xs text-zinc-400">
          <a href="/" onClick={(e) => handleLinkClick(e, '/')} className="hover:text-white">
            Home
          </a>
          <span>/</span>
          <a href="/library" onClick={(e) => handleLinkClick(e, '/library')} className="hover:text-white">
            Library
          </a>
          <span>/</span>
          <span className="text-violet-300">{topic.name}</span>
        </nav>

        <section className="max-w-3xl">
          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-5xl">
            {topic.name} 3D Models &amp; Simulations
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[#A5A6C2]">{topic.intro}</p>
        </section>

        <section className="mt-10">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-xl font-semibold text-white">
              {models.length} Interactive {topic.name} Exhibits
            </h2>
            <a
              href="/library"
              onClick={(e) => handleLinkClick(e, '/library')}
              className="inline-flex items-center gap-1.5 text-xs text-violet-300 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>All Topics</span>
            </a>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {models.map((m) => (
              <a
                key={m.slug}
                href={`/model/${m.slug}`}
                onClick={(e) => handleLinkClick(e, `/model/${m.slug}`)}
                className="group overflow-hidden rounded-2xl border border-white/10 bg-[#111116] transition-all hover:border-violet-400/50"
              >
                <div className="aspect-[16/9] w-full overflow-hidden bg-black">
                  <img
                    src={m.ogImagePath}
                    alt={`${m.title} 3D model explainer preview`}
                    width={640}
                    height={360}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-semibold text-white group-hover:text-violet-300">
                      {m.title}
                    </h3>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-zinc-500 group-hover:text-violet-300" />
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#A5A6C2] line-clamp-2">
                    {m.subtitle}
                  </p>
                  {m.keyEquation && (
                    <p className="mt-2 font-mono text-[11px] text-sky-300 truncate">{m.keyEquation}</p>
                  )}
                </div>
              </a>
            ))}
          </div>
        </section>

        <section className="mt-14 border-t border-white/10 pt-8">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-white">
            <Boxes className="h-4 w-4 text-violet-400" />
            <span>Explore Related Topics</span>
          </h2>
          <div className="mt-4 flex flex-wrap gap-2.5">
            {TOPICS.filter((t) => t.slug !== topic.slug).map((t) => (
              <a
                key={t.slug}
                href={`/topics/${t.slug}`}
                onClick={(e) => handleLinkClick(e, `/topics/${t.slug}`)}
                className="rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 text-xs text-zinc-200 hover:border-violet-400/50 hover:text-white"
              >
                {t.name}
              </a>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
