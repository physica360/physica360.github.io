import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Eye, Sparkles, Wand2 } from 'lucide-react';
import { Logo } from './Logo';
import { SEO_CATALOG, getTopicSlugForCategory } from '../seo/seoConfig';
import type { SimulationSpec } from '../types/simulation';
import { ViewportCanvas } from './ViewportCanvas';

interface ModelPageProps {
  spec: SimulationSpec;
  slug?: string;
  keyEquation?: string;
  domainNote?: string;
  gradeLevel?: string;
  onNavigate: (path: string) => void;
  onBackToLibrary: () => void;
  onLaunchStudio: (spec: SimulationSpec, params?: Record<string, number>) => void;
  onOpenGenerator: (seed?: string) => void;
}

export function ModelPage({
  spec,
  slug,
  keyEquation,
  domainNote,
  gradeLevel,
  onNavigate,
  onBackToLibrary,
  onLaunchStudio,
  onOpenGenerator,
}: ModelPageProps) {
  const [params, setParams] = useState<Record<string, number>>(() => ({ ...spec.initialParams }));
  const topicSlug = getTopicSlugForCategory(spec.category);

  const currentIdx = SEO_CATALOG.findIndex((m) => m.slug === slug || m.id === spec.id);
  const prevModel = currentIdx > 0 ? SEO_CATALOG[currentIdx - 1] : null;
  const nextModel =
    currentIdx >= 0 && currentIdx < SEO_CATALOG.length - 1 ? SEO_CATALOG[currentIdx + 1] : null;

  const relatedModels = SEO_CATALOG.filter(
    (m) => m.slug !== slug && m.id !== spec.id && getTopicSlugForCategory(m.category) === topicSlug
  ).slice(0, 4);

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-[#F5F5F7]">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0A0A0B]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <a
            href="/library"
            onClick={(e) => {
              e.preventDefault();
              onBackToLibrary();
            }}
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-white/10 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>All 3D Models</span>
          </a>

          <a href="/" onClick={(e) => handleLinkClick(e, '/')} className="flex items-center">
            <Logo variant="full" size={28} />
          </a>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenGenerator(`Create a custom 3D ${spec.title} with cutaway view`)}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-violet-400/35 bg-violet-600/20 px-3.5 py-1.5 text-xs font-medium text-violet-200 hover:bg-violet-600/35 transition-colors cursor-pointer"
            >
              <Wand2 className="h-3.5 w-3.5" />
              <span>Create Similar</span>
            </button>
            <button
              type="button"
              onClick={() => onLaunchStudio(spec, params)}
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-[#06060C] hover:bg-violet-100 transition-colors cursor-pointer"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Open Full Studio</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Breadcrumbs */}
        <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-2 font-mono text-xs text-zinc-400">
          <a href="/" onClick={(e) => handleLinkClick(e, '/')} className="hover:text-white">
            Home
          </a>
          <span>/</span>
          <a
            href={`/topics/${topicSlug}`}
            onClick={(e) => handleLinkClick(e, `/topics/${topicSlug}`)}
            className="hover:text-white"
          >
            {spec.category}
          </a>
          <span>/</span>
          <span className="text-violet-300">{spec.title}</span>
        </nav>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Interactive 3D Preview */}
          <div className="lg:col-span-7">
            <div className="relative h-[420px] sm:h-[520px] overflow-hidden rounded-3xl border border-white/15 bg-[#090910] shadow-2xl">
              <ViewportCanvas
                spec={spec}
                params={params}
                isPlaying={true}
                timeScale={1}
                showVectors={true}
                showTrails={true}
                showGrid={spec.theme?.showGrid ?? true}
                autoRotate={true}
                className="h-full w-full"
              />
              <button
                type="button"
                onClick={() => onLaunchStudio(spec, params)}
                className="absolute bottom-4 right-4 inline-flex items-center gap-2 rounded-full bg-white/95 px-4 py-2 text-xs font-semibold text-[#06060C] shadow-xl hover:bg-violet-100 transition-colors cursor-pointer"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Launch Dissect &amp; Full Controls</span>
              </button>
            </div>

            {spec.controls && spec.controls.length > 0 && (
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 rounded-2xl border border-white/10 bg-[#0A0A12] p-4">
                {spec.controls.slice(0, 4).map((ctrl) => (
                  <div key={ctrl.key}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="text-zinc-200">{ctrl.label}</span>
                      <span className="font-mono text-[11px] text-sky-300">
                        {(params[ctrl.key] ?? ctrl.defaultValue).toFixed(ctrl.step < 1 ? 1 : 0)} {ctrl.unit}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={ctrl.min}
                      max={ctrl.max}
                      step={ctrl.step}
                      value={params[ctrl.key] ?? ctrl.defaultValue}
                      onChange={(e) =>
                        setParams((prev) => ({ ...prev, [ctrl.key]: parseFloat(e.target.value) }))
                      }
                      className="kinetix-slider"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Crawlable Educational Details & Key Concepts */}
          <article className="lg:col-span-5 space-y-5">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={`/topics/${topicSlug}`}
                  onClick={(e) => handleLinkClick(e, `/topics/${topicSlug}`)}
                  className="rounded-full border border-violet-400/30 bg-violet-500/15 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-violet-200 hover:bg-violet-500/25"
                >
                  {spec.category}
                </a>
                {gradeLevel && (
                  <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 font-mono text-[10px] text-zinc-300">
                    {gradeLevel}
                  </span>
                )}
              </div>
              <h1 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                {spec.title} 3D Simulation
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[#A5A6C2]">{spec.subtitle}</p>
            </div>

            {keyEquation && (
              <div className="rounded-2xl border border-sky-400/20 bg-sky-500/5 p-4">
                <p className="font-mono text-[10px] uppercase tracking-wider text-sky-300">
                  Primary Equation / Principle
                </p>
                <p className="mt-1 font-mono text-sm font-semibold text-white">{keyEquation}</p>
                {domainNote && <p className="mt-1 text-xs text-zinc-400">{domainNote}</p>}
              </div>
            )}

            <section className="rounded-2xl border border-white/10 bg-[#0B0B14] p-5 space-y-3">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
                <BookOpen className="h-4 w-4 text-violet-400" />
                <span>What You Are Seeing &amp; What It Teaches</span>
              </h2>
              <p className="text-sm leading-relaxed text-zinc-300">{spec.explanation}</p>
              <p className="text-xs leading-relaxed text-zinc-400">
                <strong>How to interact:</strong> Drag to orbit 360°, scroll to zoom, adjust the live parameter sliders below the viewport, or click <em>Open Full Studio</em> for layer dissection, guided camera tours, and quiz mode.
              </p>
              {spec.funFact && (
                <p className="rounded-xl border border-amber-400/20 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-200">
                  <strong className="font-semibold">Did you know?</strong> {spec.funFact}
                </p>
              )}
            </section>

            {spec.equations && spec.equations.length > 0 && (
              <section className="rounded-2xl border border-white/10 bg-[#0B0B14] p-5 space-y-3">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
                  <Sparkles className="h-4 w-4 text-sky-400" />
                  <span>Key Concepts &amp; Equations</span>
                </h2>
                {spec.equations.map((eq) => (
                  <div key={eq.label} className="rounded-xl border border-white/10 bg-black/40 p-3">
                    <p className="text-xs font-semibold text-white">{eq.label}</p>
                    <p className="mt-0.5 font-mono text-xs text-sky-300">{eq.formula}</p>
                    <p className="mt-1 text-[11px] text-zinc-400">{eq.description}</p>
                  </div>
                ))}
              </section>
            )}
          </article>
        </div>

        {/* Related Models + Previous/Next Navigation */}
        {relatedModels.length > 0 && (
          <section className="mt-12 border-t border-white/10 pt-8">
            <h2 className="text-lg font-semibold text-white">Related {spec.category} 3D Models</h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {relatedModels.map((m) => (
                <a
                  key={m.slug}
                  href={`/model/${m.slug}`}
                  onClick={(e) => handleLinkClick(e, `/model/${m.slug}`)}
                  className="rounded-2xl border border-white/10 bg-[#111116] p-4 hover:border-violet-400/50 transition-colors"
                >
                  <p className="text-sm font-semibold text-white">{m.title}</p>
                  <p className="mt-1 text-xs text-zinc-400 line-clamp-2">{m.subtitle}</p>
                </a>
              ))}
            </div>
          </section>
        )}

        {(prevModel || nextModel) && (
          <nav aria-label="Model pagination" className="mt-8 flex items-center justify-between border-t border-white/10 pt-6 text-xs">
            {prevModel ? (
              <a
                href={`/model/${prevModel.slug}`}
                onClick={(e) => handleLinkClick(e, `/model/${prevModel.slug}`)}
                className="inline-flex items-center gap-2 text-zinc-300 hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Previous: {prevModel.title}</span>
              </a>
            ) : (
              <span />
            )}
            {nextModel && (
              <a
                href={`/model/${nextModel.slug}`}
                onClick={(e) => handleLinkClick(e, `/model/${nextModel.slug}`)}
                className="inline-flex items-center gap-2 text-zinc-300 hover:text-white"
              >
                <span>Next: {nextModel.title}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </a>
            )}
          </nav>
        )}
      </main>
    </div>
  );
}
