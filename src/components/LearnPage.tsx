import React from 'react';
import { ArrowLeft, ArrowUpRight, BookOpen } from 'lucide-react';
import { Logo } from './Logo';
import { LEARN_GUIDES, SEO_CATALOG, type LearnGuideMeta } from '../seo/seoConfig';
import guide1Raw from '../../content/learn/what-is-a-3d-model-explainer.md?raw';
import guide2Raw from '../../content/learn/how-to-study-physics-with-3d-simulations.md?raw';
import guide3Raw from '../../content/learn/exploded-view-vs-cross-section-anatomy.md?raw';

const GUIDE_CONTENT: Record<string, string> = {
  'what-is-a-3d-model-explainer': guide1Raw,
  'how-to-study-physics-with-3d-simulations': guide2Raw,
  'exploded-view-vs-cross-section-anatomy': guide3Raw,
};

interface LearnPageProps {
  guide: LearnGuideMeta;
  onNavigate: (path: string) => void;
}

export function LearnPage({ guide, onNavigate }: LearnPageProps) {
  const md = GUIDE_CONTENT[guide.slug] || '';
  const blocks = md
    .split(/\n\n+/)
    .map((b) => b.trim())
    .filter(Boolean);

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigate(path);
  };

  const renderInline = (text: string) => {
    const parts = text.split(/(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*)/g);
    return parts.map((part, idx) => {
      const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
      if (linkMatch) {
        const [, label, href] = linkMatch;
        return (
          <a
            key={idx}
            href={href}
            onClick={(e) => {
              if (href.startsWith('/')) handleLinkClick(e, href);
            }}
            className="text-violet-300 underline underline-offset-4 hover:text-white"
          >
            {label}
          </a>
        );
      }
      const boldMatch = /^\*\*([^*]+)\*\*$/.exec(part);
      if (boldMatch) {
        return (
          <strong key={idx} className="font-semibold text-white">
            {boldMatch[1]}
          </strong>
        );
      }
      return part;
    });
  };

  const related = SEO_CATALOG.filter((m) => guide.relatedModels.includes(m.slug));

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
            <a href="/about" onClick={(e) => handleLinkClick(e, '/about')} className="hover:text-white">
              About
            </a>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 font-mono text-xs text-zinc-400">
          <a href="/" onClick={(e) => handleLinkClick(e, '/')} className="hover:text-white">
            Home
          </a>
          <span>/</span>
          <span className="text-violet-300">Learn</span>
        </nav>

        <article className="space-y-5">
          <div className="flex items-center gap-2 font-mono text-xs text-violet-300">
            <BookOpen className="h-3.5 w-3.5" />
            <span>{guide.readTime}</span>
            <span>·</span>
            <span>Published {guide.published}</span>
          </div>

          {blocks.map((block, i) => {
            if (block.startsWith('# ')) {
              return (
                <h1 key={i} className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
                  {block.slice(2).replace(/\s*\(Draft for Review\)\s*/i, '')}
                </h1>
              );
            }
            if (block.startsWith('## ')) {
              return (
                <h2 key={i} className="pt-4 text-xl font-semibold text-white">
                  {block.slice(3)}
                </h2>
              );
            }
            if (block.startsWith('- ') || block.startsWith('1. ')) {
              const items = block.split('\n').map((l) => l.replace(/^(-|\d+\.)\s+/, ''));
              return (
                <ul key={i} className="list-disc pl-5 space-y-2 text-sm leading-relaxed text-zinc-300">
                  {items.map((item, j) => (
                    <li key={j}>{renderInline(item)}</li>
                  ))}
                </ul>
              );
            }
            return (
              <p key={i} className="text-base leading-relaxed text-zinc-300">
                {renderInline(block)}
              </p>
            );
          })}
        </article>

        {related.length > 0 && (
          <section className="mt-12 border-t border-white/10 pt-8">
            <h2 className="text-lg font-semibold text-white">Try These 3D Models</h2>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {related.map((m) => (
                <a
                  key={m.slug}
                  href={`/model/${m.slug}`}
                  onClick={(e) => handleLinkClick(e, `/model/${m.slug}`)}
                  className="rounded-xl border border-white/10 bg-[#111116] p-3.5 hover:border-violet-400/50"
                >
                  <p className="text-xs font-semibold text-white flex items-center justify-between">
                    <span>{m.title}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-violet-400" />
                  </p>
                  <p className="mt-1 text-[11px] text-zinc-400 line-clamp-2">{m.subtitle}</p>
                </a>
              ))}
            </div>
          </section>
        )}

        <section className="mt-10 border-t border-white/10 pt-6">
          <p className="font-mono text-xs uppercase tracking-wider text-zinc-400">More Guides</p>
          <div className="mt-3 flex flex-wrap gap-3">
            {LEARN_GUIDES.filter((g) => g.slug !== guide.slug).map((g) => (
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
          <a
            href="/library"
            onClick={(e) => handleLinkClick(e, '/library')}
            className="mt-6 inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to 3D Model Library</span>
          </a>
        </section>
      </main>
    </div>
  );
}
