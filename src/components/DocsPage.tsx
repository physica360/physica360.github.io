import React from 'react';
import {
  ArrowRight,
  BookOpen,
  Code2,
  Compass,
  Layers,
  MousePointerClick,
  Scissors,
  Sparkles,
} from 'lucide-react';
import { SiteNavbar } from './SiteNavbar';
import type { UserProfile } from '../services/authService';

interface DocsPageProps {
  onNavigate: (path: string) => void;
  currentUser?: UserProfile | null;
  onOpenAuth?: () => void;
  onOpenProfile?: () => void;
}

const DOC_SECTIONS = [
  {
    icon: Compass,
    title: '1. Navigating the 3D Viewport',
    items: [
      'Left-drag (or 1-finger drag) to orbit 360° around any apparatus or anatomical specimen.',
      'Scroll wheel (or pinch) to zoom into fine mechanisms, nozzles, valves, or synaptic regions.',
      'Right-drag (or 2-finger drag) to pan the camera focus off-center.',
      'Use the Left Library Sidebar inside /studio to jump directly between all 34+ models without leaving the viewport.',
    ],
  },
  {
    icon: Scissors,
    title: '2. Dissect, Exploded View & Cross-Section',
    items: [
      'Open the Inspector drawer to adjust the Exploded View slider and separate nested assemblies.',
      'Enable Cross-Section clipping planes (X / Y / Z) to slice open opaque casings, organs, and fusion chambers.',
      'Toggle Visibility Layers (labels, force vectors, motion trails, floor grid) to focus attention during lectures.',
    ],
  },
  {
    icon: MousePointerClick,
    title: '3. Teaching with Guided Tours & Active Recall Quizzes',
    items: [
      'Click Tour to step sequentially through numbered anatomical or mechanical hotspots with automatic camera framing.',
      'Click Quiz Me in class or during revision to hide labels and challenge students to identify highlighted structures.',
      'Use live parameter sliders (e.g., gravity, RPM, voltage, refractive index) to demonstrate cause-and-effect in real time.',
    ],
  },
  {
    icon: Sparkles,
    title: '4. Prompting the AI 3D Studio (/create)',
    items: [
      'Describe named physical components rather than abstract slogans (e.g., "Cutaway steam locomotive cylinder with piston, connecting rod, flywheel, and boiler").',
      'Specify motion if desired (e.g., "rotating rotor blades", "oscillating pendulum", "pulsing blood flow").',
      'Saved custom simulations remain accessible in your account sidebar for future classes.',
    ],
  },
  {
    icon: Code2,
    title: '5. Exporting 3D GLB & Three.js Code',
    items: [
      'Export any inspected scene as a standard binary .glb file for Blender, Keynote/PowerPoint 3D, or WebXR.',
      'Pro users can copy or export clean Three.js builder code for custom web courseware and developer projects.',
    ],
  },
];

export function DocsPage({
  onNavigate,
  currentUser,
  onOpenAuth,
  onOpenProfile,
}: DocsPageProps) {
  const handleNav = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-[#F5F5F7]">
      <SiteNavbar
        currentPath="/docs"
        onNavigate={onNavigate}
        currentUser={currentUser}
        onOpenAuth={onOpenAuth}
        onOpenProfile={onOpenProfile}
      />

      <main className="mx-auto max-w-5xl px-6 py-14 sm:px-10">
        <div className="border-b border-white/10 pb-10">
          <span className="inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.16em] text-cyan-200">
            <BookOpen className="h-3.5 w-3.5" />
            Documentation & Teaching Handbook
          </span>
          <h1 className="mt-4 font-['Outfit'] text-4xl font-bold tracking-tight text-white sm:text-5xl">
            How to Teach, Study & Build with Physica360
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-zinc-400">
            Everything faculty, students, and developers need to run interactive 3D physics and
            anatomy sessions smoothly.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href="/library"
              onClick={(e) => handleNav(e, '/library')}
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#0A0A0B] hover:bg-violet-100"
            >
              Browse 3D Library <ArrowRight className="h-3.5 w-3.5" />
            </a>
            <a
              href="/learn"
              onClick={(e) => handleNav(e, '/learn')}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-4 py-2 text-xs font-medium text-white hover:bg-white/10"
            >
              <Layers className="h-3.5 w-3.5 text-violet-300" />
              Read Study Guides
            </a>
          </div>
        </div>

        <div className="mt-10 space-y-6">
          {DOC_SECTIONS.map((sec) => {
            const Icon = sec.icon;
            return (
              <section
                key={sec.title}
                className="rounded-2xl border border-white/10 bg-[#101015] p-7"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h2 className="font-['Outfit'] text-xl font-semibold text-white">
                    {sec.title}
                  </h2>
                </div>
                <ul className="mt-4 space-y-2.5 pl-1 text-sm leading-relaxed text-zinc-300">
                  {sec.items.map((pt) => (
                    <li key={pt} className="flex items-start gap-2.5">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-400" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      </main>
    </div>
  );
}
