import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_SIMULATION, PRESET_SHOWCASE } from './data/presets';
import { LandingView } from './components/LandingView';
import { TopicPage } from './components/TopicPage';
import { LearnPage } from './components/LearnPage';
import { StaticInfoPage } from './components/StaticInfoPage';
import { NotFoundPage } from './components/NotFoundPage';
import { PhysicaLoader } from './components/PhysicaLoader';
import { Toast, type ToastMessage } from './components/Toast';
import { PricingPage } from './components/PricingPage';
import { ForInstitutesPage } from './components/ForInstitutesPage';
import { DocsPage } from './components/DocsPage';
import { LearnIndexPage } from './components/LearnIndexPage';
import { BuildLabPage } from './components/BuildLabPage';
import { WorkingModelDetailPage } from './components/WorkingModelDetailPage';
import { getWorkingModelBySlug } from './data/workingModels';
import type { WorkingModelProject } from './types/workingModels';
import { AuthModal } from './components/AuthModal';
import { AuthProvider, useAuth, MAX_FREE_BUILDS } from './contexts/AuthContext';
import { authFetch } from './services/authService';
import { apiFetch, onSlowApiWakeup } from './services/apiClient';
import { SITE_URL, toSlug } from './config/site';
import { LEARN_GUIDES, getTopicBySlug, resolveRouteSeo } from './seo/seoConfig';
import { useSeo } from './hooks/useSeo';
import { HeroWave } from './components/ui/ai-input-hero';
import Sidebar5 from './components/ui/sidebar-5';
import { CreatorSidebar } from './components/CreatorSidebar';
import { AdminPanel, type OfferBanner } from './components/AdminPanel';
import GooeyNav from './components/ui/GooeyNav';
import type { ViewportHandle } from './components/ViewportCanvas';
import type {
  CameraPresetId,
  SimulationSpec,
  TelemetrySnapshot,
} from './types/simulation';
import { ArrowLeft, Crown, PanelLeft, Sparkles, Wand2, X } from 'lucide-react';

const StudioSandbox = lazy(() =>
  import('./components/StudioSandbox').then((m) => ({ default: m.StudioSandbox }))
);
const LibraryView = lazy(() =>
  import('./components/LibraryView').then((m) => ({ default: m.LibraryView }))
);
const ModelPage = lazy(() =>
  import('./components/ModelPage').then((m) => ({ default: m.ModelPage }))
);
const ViewportCanvas = lazy(() =>
  import('./components/ViewportCanvas').then((m) => ({ default: m.ViewportCanvas }))
);

type ViewMode =
  | 'landing'
  | 'library'
  | 'generator'
  | 'sandbox'
  | 'model'
  | 'topic'
  | 'learn'
  | 'learn-index'
  | 'build-lab'
  | 'working-model'
  | 'pricing'
  | 'for-institutes'
  | 'docs'
  | 'about'
  | 'support'
  | 'privacy'
  | 'terms'
  | 'notfound';

// Pages that need a signed-in Google account. Marketing and study pages stay
// public so Google can crawl them.
const AUTH_GATED_VIEWS: ViewMode[] = ['library', 'generator', 'sandbox', 'model'];

function resolveRouteFromLocation(): { mode: ViewMode; slug: string; path: string } {
  if (typeof window === 'undefined') return { mode: 'landing', slug: '', path: '/' };
  const hash = window.location.hash.toLowerCase();
  if (hash === '#create' || hash === '#generator' || hash === '#synthesize') {
    window.history.replaceState(null, '', '/create');
    return { mode: 'generator', slug: '', path: '/create' };
  }
  if (hash === '#library' || hash === '#models') {
    window.history.replaceState(null, '', '/library');
    return { mode: 'library', slug: '', path: '/library' };
  }
  if (hash === '#sandbox' || hash === '#studio') {
    window.history.replaceState(null, '', '/studio');
    return { mode: 'sandbox', slug: '', path: '/studio' };
  }
  if (hash === '#home' || hash === '#landing') {
    window.history.replaceState(null, '', '/');
    return { mode: 'landing', slug: '', path: '/' };
  }

  const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  if (pathname === '/') return { mode: 'landing', slug: '', path: '/' };
  if (pathname === '/create' || pathname === '/generator' || pathname === '/pro') return { mode: 'generator', slug: '', path: '/create' };
  if (pathname === '/library' || pathname === '/models') return { mode: 'library', slug: '', path: '/library' };
  if (pathname === '/studio' || pathname === '/sandbox') return { mode: 'sandbox', slug: '', path: '/studio' };
  if (pathname === '/pricing') return { mode: 'pricing', slug: '', path: '/pricing' };
  if (pathname === '/for-institutes' || pathname === '/education') return { mode: 'for-institutes', slug: '', path: '/for-institutes' };
  if (pathname === '/docs' || pathname === '/guides') return { mode: 'docs', slug: '', path: '/docs' };
  if (pathname === '/learn') return { mode: 'learn-index', slug: '', path: '/learn' };
  if (pathname === '/build-lab' || pathname === '/working-models') return { mode: 'build-lab', slug: '', path: '/build-lab' };
  if (pathname.startsWith('/build-lab/')) {
    const slug = decodeURIComponent(pathname.slice('/build-lab/'.length));
    return { mode: 'working-model', slug, path: pathname };
  }
  if (pathname === '/about' || pathname === '/vision') return { mode: 'about', slug: '', path: '/about' };
  if (pathname === '/support') return { mode: 'support', slug: '', path: '/support' };
  if (pathname === '/privacy') return { mode: 'privacy', slug: '', path: '/privacy' };
  if (pathname === '/terms') return { mode: 'terms', slug: '', path: '/terms' };
  if (pathname.startsWith('/model/')) {
    const slug = decodeURIComponent(pathname.slice('/model/'.length));
    return { mode: 'model', slug, path: pathname };
  }
  if (pathname.startsWith('/topics/')) {
    const slug = decodeURIComponent(pathname.slice('/topics/'.length));
    return { mode: 'topic', slug, path: pathname };
  }
  if (pathname.startsWith('/learn/')) {
    const slug = decodeURIComponent(pathname.slice('/learn/'.length));
    return { mode: 'learn', slug, path: pathname };
  }
  return { mode: 'notfound', slug: '', path: pathname };
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

function AppContent() {
  const initialRoute = resolveRouteFromLocation();
  const [viewMode, setViewMode] = useState<ViewMode>(initialRoute.mode);
  const [activeModelSlug, setActiveModelSlug] = useState<string>(initialRoute.slug);
  const [currentPath, setCurrentPath] = useState<string>(initialRoute.path);
  const [generatorSeedPrompt, setGeneratorSeedPrompt] = useState('');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileCreatorMenu, setMobileCreatorMenu] = useState(false);
  const pendingGeneratorSeedRef = useRef<string | null>(null);

  const navigateToPath = useCallback((rawPath: string) => {
    const clean = rawPath.split('?')[0].replace(/\/+$/, '') || '/';
    if (typeof window !== 'undefined') {
      if (window.location.pathname !== clean || window.location.hash) {
        window.history.pushState(null, '', clean);
      }
      const next = resolveRouteFromLocation();
      setViewMode(next.mode);
      setActiveModelSlug(next.slug);
      setCurrentPath(clean);
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    }
  }, []);

  const navigateTo = useCallback(
    (mode: ViewMode, slug?: string) => {
      if (mode === 'generator') navigateToPath('/create');
      else if (mode === 'library') navigateToPath('/library');
      else if (mode === 'sandbox') navigateToPath('/studio');
      else if (mode === 'pricing') navigateToPath('/pricing');
      else if (mode === 'for-institutes') navigateToPath('/for-institutes');
      else if (mode === 'docs') navigateToPath('/docs');
      else if (mode === 'learn-index') navigateToPath('/learn');
      else if (mode === 'build-lab') navigateToPath('/build-lab');
      else if (mode === 'working-model' && slug) navigateToPath(`/build-lab/${encodeURIComponent(slug)}`);
      else if (mode === 'model' && slug) navigateToPath(`/model/${encodeURIComponent(slug)}`);
      else if (mode === 'topic' && slug) navigateToPath(`/topics/${encodeURIComponent(slug)}`);
      else if (mode === 'learn' && slug) navigateToPath(`/learn/${encodeURIComponent(slug)}`);
      else if (mode === 'about') navigateToPath('/about');
      else if (mode === 'support') navigateToPath('/support');
      else if (mode === 'privacy') navigateToPath('/privacy');
      else if (mode === 'terms') navigateToPath('/terms');
      else navigateToPath('/');
    },
    [navigateToPath]
  );

  useEffect(() => {
    function syncFromUrl() {
      const next = resolveRouteFromLocation();
      setViewMode(next.mode);
      setActiveModelSlug(next.slug);
      setCurrentPath(next.path);
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
    window.addEventListener('popstate', syncFromUrl);
    window.addEventListener('hashchange', syncFromUrl);
    return () => {
      window.removeEventListener('popstate', syncFromUrl);
      window.removeEventListener('hashchange', syncFromUrl);
    };
  }, []);

  const [activeSpec, setActiveSpec] = useState<SimulationSpec>(DEFAULT_SIMULATION);
  const [params, setParams] = useState<Record<string, number>>(
    DEFAULT_SIMULATION.initialParams
  );
  const [isPlaying, setIsPlaying] = useState(true);
  const [timeScale, setTimeScale] = useState(1.0);
  const [showVectors, setShowVectors] = useState(true);
  const [showTrails, setShowTrails] = useState(true);
  const [showGrid, setShowGrid] = useState(DEFAULT_SIMULATION.theme.showGrid);
  const [autoRotate, setAutoRotate] = useState(false);
  const [hudCollapsed, setHudCollapsed] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [telemetry, setTelemetry] = useState<TelemetrySnapshot | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [showProfileSidebar, setShowProfileSidebar] = useState(false);

  // Theme Management (Dark Obsidian Void vs Clean Laboratory Light)
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem('kinetix_theme');
    return saved === 'light' ? 'light' : 'dark';
  });

  // Unified Authentication & Owner Credits from AuthContext
  const {
    userProfile: currentUser,
    savedModels,
    isOwner,
    buildsUsed,
    maxFreeBuilds,
    logout,
    switchGoogleAccount,
    recordCompletedBuild,
    refreshProfileFromServer,
  } = useAuth();
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  // Server siteModels are NEVER hydrated with executable generatedCode from localStorage
  const [adminModels, setAdminModels] = useState<SimulationSpec[]>([]);
  const [adminWorkingModels, setAdminWorkingModels] = useState<WorkingModelProject[]>([]);
  const [offers, setOffers] = useState<OfferBanner[]>(() => {
    try {
      const raw = localStorage.getItem('kinetix_admin_offers');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const refreshAdminCatalog = useCallback(async () => {
    try {
      const [mRes, oRes, wRes] = await Promise.all([
        apiFetch('/api/admin/models'),
        apiFetch('/api/admin/offers'),
        apiFetch('/api/admin/working-models'),
      ]);
      if (mRes.ok) {
        const d = await mRes.json();
        if (Array.isArray(d?.models)) setAdminModels(d.models);
      }
      if (wRes.ok) {
        const d = await wRes.json();
        if (Array.isArray(d?.workingModels)) setAdminWorkingModels(d.workingModels);
      }
      if (oRes.ok) {
        const d = await oRes.json();
        if (Array.isArray(d?.offers)) {
          setOffers(d.offers);
          try {
            localStorage.setItem('kinetix_admin_offers', JSON.stringify(d.offers));
          } catch {}
        }
      }
    } catch {
      // ignore transient network errors
    }
  }, []);

  useEffect(() => {
    void refreshAdminCatalog();
  }, [refreshAdminCatalog]);

  useEffect(() => {
    return onSlowApiWakeup((msg) => {
      setToast({ id: Date.now(), tone: 'info', text: msg });
    });
  }, []);

  useEffect(() => {
    if (currentUser) {
      setShowAuthModal(false);
    }
  }, [currentUser]);

  const viewportRef = useRef<ViewportHandle | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    localStorage.setItem('kinetix_theme', theme);
    if (theme === 'light') {
      document.documentElement.classList.add('light');
      document.documentElement.setAttribute('data-theme', 'light');
    } else {
      document.documentElement.classList.remove('light');
      document.documentElement.setAttribute('data-theme', 'dark');
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const pushToast = useCallback((tone: ToastMessage['tone'], text: string) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), tone, text });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 5200);
  }, []);

  const handleSwitchGoogleAccount = useCallback(async () => {
    try {
      const profile = await switchGoogleAccount();
      pushToast(
        'success',
        profile.isOwner
          ? `Signed in as Platform Owner ${profile.name} (Infinite Credits)`
          : `Switched Google account to ${profile.name}`
      );
    } catch (err) {
      setShowAuthModal(true);
      pushToast(
        'info',
        err instanceof Error ? err.message : 'Select any Google account to continue.'
      );
    }
  }, [switchGoogleAccount, pushToast]);

  // Creator AI Lab opens ONLY after real Google account sign-in
  const openGeneratorPage = useCallback(
    (seedPrompt?: string) => {
      if (!currentUser || currentUser.provider !== 'google') {
        pendingGeneratorSeedRef.current = seedPrompt ?? '';
        setShowAuthModal(true);
        pushToast('info', 'Please sign in with your Google account to unlock the Creator AI Lab.');
        return;
      }
      setGeneratorSeedPrompt(seedPrompt || '');
      navigateTo('generator');
    },
    [currentUser, navigateTo, pushToast]
  );

  useEffect(() => {
    if (currentUser?.provider === 'google' && pendingGeneratorSeedRef.current !== null) {
      const queuedSeed = pendingGeneratorSeedRef.current;
      pendingGeneratorSeedRef.current = null;
      setGeneratorSeedPrompt(queuedSeed);
      setShowAuthModal(false);
      navigateTo('generator');
    }
  }, [currentUser, navigateTo]);

  const applySimulationSpec = useCallback(
    (nextSpec: SimulationSpec, overrideParams?: Record<string, number>) => {
      setActiveSpec(nextSpec);
      setParams({ ...nextSpec.initialParams, ...(overrideParams || {}) });
      setShowGrid(nextSpec.theme.showGrid);
      setIsPlaying(true);
      setTimeScale(1.0);
    },
    []
  );

  const handleLaunchSandbox = useCallback(
    (spec?: SimulationSpec, overrideParams?: Record<string, number>) => {
      if (spec) {
        applySimulationSpec(spec, overrideParams);
      }
      setHudCollapsed(false);
      navigateTo('sandbox');
    },
    [applySimulationSpec, navigateTo]
  );

  const handleGeneratePrompt = useCallback(
    async (prompt: string) => {
      // Owner account has infinite credits and unlimited generations
      if (!isOwner && buildsUsed >= maxFreeBuilds) {
        pushToast(
          'error',
          'Free trial limit reached (2/2 models synthesized). Please select a subscription plan to continue creating 3D models.'
        );
        navigateTo('pricing');
        return;
      }

      setIsGenerating(true);
      try {
        const res = await authFetch('/api/simulate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt }),
        });

        const payload = (await res.json().catch(() => ({}))) as {
          spec?: SimulationSpec;
          error?: string;
          message?: string;
          cached?: boolean;
        };

        if (!res.ok || !payload.spec) {
          if (res.status === 401) {
            setShowAuthModal(true);
          } else if (res.status === 402) {
            navigateTo('pricing');
          }
          const friendlyMsg =
            payload.message ||
            payload.error ||
            `Simulation request failed (${res.status}${res.statusText ? ` ${res.statusText}` : ''}).`;
          pushToast(payload.error === 'quality' ? 'info' : 'error', friendlyMsg);
          return;
        }

        applySimulationSpec(payload.spec);
        setHudCollapsed(false);
        navigateTo('sandbox');

        const nextCount = await recordCompletedBuild(prompt, payload.spec, Boolean(payload.cached));
        void refreshProfileFromServer();

        if (payload.cached) {
          pushToast('success', `Synthesized from smart cache (0 credits used): "${payload.spec.title}"`);
        } else if (isOwner) {
          pushToast('success', `Synthesized (Owner Infinite Access · ∞ Credits): "${payload.spec.title}"`);
        } else {
          pushToast('success', `Built 3D model (${nextCount}/${maxFreeBuilds} free models used): "${payload.spec.title}"`);
          if (nextCount >= maxFreeBuilds) {
            setTimeout(() => {
              pushToast('info', 'You have utilized all 2 free model generations. Upgrade to unlock unlimited builds.');
              navigateTo('pricing');
            }, 3000);
          }
        }
      } catch (err: unknown) {
        const detail =
          err instanceof Error && err.message
            ? err.message
            : 'Unable to reach the simulation server.';
        pushToast('error', `Network error: ${detail}`);
      } finally {
        setIsGenerating(false);
      }
    },
    [applySimulationSpec, buildsUsed, isOwner, maxFreeBuilds, navigateTo, pushToast, recordCompletedBuild, refreshProfileFromServer]
  );

  const handleParamChange = useCallback((key: string, value: number) => {
    setParams((prev) => ({ ...prev, [key]: value }));
  }, []);

  const handleReset = useCallback(() => {
    setParams({ ...activeSpec.initialParams });
    viewportRef.current?.reset();
    pushToast('info', 'Simulation reset to initial conditions.');
  }, [activeSpec, pushToast]);

  // Global keyboard shortcuts when inside Fullscreen Studio Sandbox
  useEffect(() => {
    if (viewMode !== 'sandbox') return;

    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((prev) => !prev);
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleReset();
      } else if (e.key === 's' || e.key === 'S') {
        e.preventDefault();
        setTimeScale((prev) => (prev < 0.5 ? 1.0 : 0.25));
      } else if (e.key === 'h' || e.key === 'H') {
        e.preventDefault();
        setHudCollapsed((prev) => !prev);
      } else if (e.key === 'Escape') {
        navigateTo('landing');
      } else if (['1', '2', '3', '4'].includes(e.key)) {
        const map: Record<string, CameraPresetId> = {
          '1': 'perspective',
          '2': 'top',
          '3': 'side',
          '4': 'closeup',
        };
        viewportRef.current?.setCameraPreset(map[e.key]);
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [viewMode, handleReset, navigateTo]);

  // Initial 2.5-second architectural loading screen before displaying the hero section
  const thumbPresetId =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('thumb')
      : null;

  const [siteLoading, setSiteLoading] = useState(() => !thumbPresetId);
  const [bootProgress, setBootProgress] = useState(14);

  useEffect(() => {
    if (!siteLoading) return;
    const t1 = window.setTimeout(() => setBootProgress(48), 450);
    const t2 = window.setTimeout(() => setBootProgress(82), 1350);
    const t3 = window.setTimeout(() => setBootProgress(100), 2150);
    const t4 = window.setTimeout(() => setSiteLoading(false), 2550);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
    };
  }, [siteLoading]);

  const resolvedModelPage = useMemo(() => {
    if (viewMode !== 'model' || !activeModelSlug) return null;
    const presetMatch = PRESET_SHOWCASE.find(
      (p) => toSlug(p.spec.title) === activeModelSlug || p.spec.id === activeModelSlug
    );
    if (presetMatch) {
      return {
        spec: presetMatch.spec,
        slug: toSlug(presetMatch.spec.title),
        keyEquation: presetMatch.keyEquation,
        domainNote: presetMatch.domainNote,
        gradeLevel: presetMatch.gradeLevel,
        ogImage: `/og/models/${toSlug(presetMatch.spec.title)}.jpg`,
      };
    }
    const adminMatch = adminModels.find(
      (m) => (m as SimulationSpec & { slug?: string }).slug === activeModelSlug || toSlug(m.title) === activeModelSlug || m.id === activeModelSlug
    );
    if (adminMatch) {
      return {
        spec: adminMatch,
        slug: (adminMatch as SimulationSpec & { slug?: string }).slug || toSlug(adminMatch.title),
        keyEquation: adminMatch.equations?.[0]?.formula,
        domainNote: adminMatch.category,
        gradeLevel: 'Interactive 3D Exhibit',
        ogImage: adminMatch.thumbnail && !adminMatch.thumbnail.startsWith('data:') ? adminMatch.thumbnail : '/og-default.jpg',
      };
    }
    return null;
  }, [viewMode, activeModelSlug, adminModels]);

  const seoConfig = useMemo(
    () =>
      resolveRouteSeo(
        currentPath,
        SITE_URL,
        resolvedModelPage
          ? {
              title: resolvedModelPage.spec.title,
              subtitle: resolvedModelPage.spec.subtitle,
              category: resolvedModelPage.spec.category,
              explanation: resolvedModelPage.spec.explanation,
              ogImagePath: resolvedModelPage.ogImage,
              slug: resolvedModelPage.slug,
            }
          : undefined
      ),
    [currentPath, resolvedModelPage]
  );

  useSeo(seoConfig);

  if (thumbPresetId) {
    const targetPreset =
      PRESET_SHOWCASE.find((p) => p.spec.id === thumbPresetId) || PRESET_SHOWCASE[0];
    return (
      <div className="h-screen w-screen overflow-hidden bg-[#06060C]">
        <Suspense fallback={<PhysicaLoader subtitle="Loading 3D viewport..." />}>
          <ViewportCanvas
            spec={targetPreset.spec}
            params={targetPreset.spec.initialParams}
            isPlaying={true}
            timeScale={1}
            showVectors={false}
            showTrails={true}
            showGrid={false}
            autoRotate={false}
            performanceMode={false}
            className="h-full w-full"
          />
        </Suspense>
      </div>
    );
  }

  if (siteLoading) {
    return (
      <PhysicaLoader
        progress={bootProgress}
        subtitle={
          bootProgress < 48
            ? 'Loading 34 interactive 3D models...'
            : bootProgress < 85
              ? 'Warming WebGL2 physics & shaders...'
              : 'Entering Physica360 Studio...'
        }
        onSkip={() => setSiteLoading(false)}
      />
    );
  }

  const requiresAuth = AUTH_GATED_VIEWS.includes(viewMode) && !currentUser;

  return (
    <>
      <Toast toast={toast} onDismiss={() => setToast(null)} />
      {requiresAuth ? (
        <div key="auth-gate" className="min-h-screen flex items-center justify-center px-6 bg-[#0B0B0D] text-white">
          <div className="max-w-md w-full text-center rounded-3xl border border-white/10 bg-white/[0.04] p-10">
            <div className="text-[11px] tracking-[0.3em] uppercase text-violet-300 mb-4">Physica360</div>
            <h1 className="text-2xl font-semibold mb-3">Sign in to open the 3D lab</h1>
            <p className="text-sm text-white/60 mb-7 leading-relaxed">
              The 3D library, every model and the AI studio are free. You just need a Google account so your saved
              simulations and progress follow you across devices.
            </p>
            <button
              onClick={() => setShowAuthModal(true)}
              className="w-full rounded-full bg-white text-black font-semibold py-3 hover:bg-white/90 transition"
            >
              Continue with Google
            </button>
            <button
              onClick={() => navigateTo('landing')}
              className="mt-5 text-sm text-white/45 hover:text-white/80 transition"
            >
              Back to home
            </button>
          </div>
        </div>
      ) : viewMode === 'landing' ? (
        <div key="landing">
          <LandingView
              activeSpec={activeSpec}
              isGenerating={isGenerating}
              onLaunchSandbox={handleLaunchSandbox}
              onGeneratePrompt={handleGeneratePrompt}
              onOpenPricing={() => navigateTo('pricing')}
              theme={theme}
              onToggleTheme={toggleTheme}
              currentUser={currentUser}
              onOpenAuth={() => setShowAuthModal(true)}
              onOpenGenerator={openGeneratorPage}
              onOpenLibrary={() => navigateTo('library')}
              onOpenProfile={() => setShowProfileSidebar(true)}
              onSwitchAccount={() => void handleSwitchGoogleAccount()}
              onLogout={() => {
                void logout();
                pushToast('info', 'You have been signed out.');
              }}
              savedCount={savedModels.length}
              buildsUsed={buildsUsed}
              maxFreeBuilds={MAX_FREE_BUILDS}
              offers={offers}
              adminModels={adminModels}
              onOpenAdmin={() => setShowAdminPanel(true)}
              onNavigate={navigateToPath}
            />
        </div>
      ) : viewMode === 'library' ? (
        <Suspense fallback={<PhysicaLoader subtitle="Loading 3D Model Library..." />}>
          <div key="library">
            <LibraryView
                onBackHome={() => navigateTo('landing')}
                onNavigate={navigateToPath}
                onOpenGenerator={openGeneratorPage}
                onLaunchSandbox={handleLaunchSandbox}
                onOpenPricing={() => navigateTo('pricing')}
                onOpenAuth={() => setShowAuthModal(true)}
                onOpenProfile={() => setShowProfileSidebar(true)}
                onSwitchAccount={() => void handleSwitchGoogleAccount()}
                onLogout={() => {
                  void logout();
                  pushToast('info', 'You have been signed out.');
                }}
                currentUser={currentUser}
                savedModels={savedModels}
                adminModels={adminModels}
                onOpenAdmin={() => setShowAdminPanel(true)}
                buildsUsed={buildsUsed}
                maxFreeBuilds={MAX_FREE_BUILDS}
              />
          </div>
        </Suspense>
      ) : viewMode === 'pricing' ? (
        <PricingPage
          onNavigate={navigateToPath}
          currentUser={currentUser}
          onOpenAuth={() => setShowAuthModal(true)}
          onOpenProfile={() => setShowProfileSidebar(true)}
          onSelectPlan={(planName) => pushToast('info', `Selected ${planName}.`)}
        />
      ) : viewMode === 'for-institutes' ? (
        <ForInstitutesPage
          onNavigate={navigateToPath}
          currentUser={currentUser}
          onOpenAuth={() => setShowAuthModal(true)}
          onOpenProfile={() => setShowProfileSidebar(true)}
        />
      ) : viewMode === 'docs' ? (
        <DocsPage
          onNavigate={navigateToPath}
          currentUser={currentUser}
          onOpenAuth={() => setShowAuthModal(true)}
          onOpenProfile={() => setShowProfileSidebar(true)}
        />
      ) : viewMode === 'learn-index' ? (
        <LearnIndexPage
          onNavigate={navigateToPath}
          currentUser={currentUser}
          onOpenAuth={() => setShowAuthModal(true)}
          onOpenProfile={() => setShowProfileSidebar(true)}
        />
      ) : viewMode === 'build-lab' ? (
        <BuildLabPage
          onNavigate={navigateToPath}
          extraModels={adminWorkingModels}
          currentUser={currentUser}
          onOpenAuth={() => setShowAuthModal(true)}
          onOpenProfile={() => setShowProfileSidebar(true)}
        />
      ) : viewMode === 'working-model' ? (
        (() => {
          const project =
            getWorkingModelBySlug(activeModelSlug) ||
            adminWorkingModels.find((m) => m.slug === activeModelSlug);
          return project ? (
            <WorkingModelDetailPage
              project={project}
              onNavigate={navigateToPath}
              currentUser={currentUser}
              onOpenAuth={() => setShowAuthModal(true)}
              onOpenProfile={() => setShowProfileSidebar(true)}
            />
          ) : (
            <NotFoundPage onNavigate={navigateToPath} />
          );
        })()
      ) : viewMode === 'topic' ? (
        (() => {
          const topic = getTopicBySlug(activeModelSlug);
          return topic ? (
            <TopicPage topic={topic} adminModels={adminModels} onNavigate={navigateToPath} />
          ) : (
            <NotFoundPage onNavigate={navigateToPath} />
          );
        })()
      ) : viewMode === 'learn' ? (
        (() => {
          const guide = LEARN_GUIDES.find((g) => g.slug === activeModelSlug);
          return guide ? (
            <LearnPage guide={guide} onNavigate={navigateToPath} />
          ) : (
            <NotFoundPage onNavigate={navigateToPath} />
          );
        })()
      ) : viewMode === 'about' || viewMode === 'support' || viewMode === 'privacy' || viewMode === 'terms' ? (
        <StaticInfoPage
          mode={viewMode}
          onNavigate={navigateToPath}
          currentUser={currentUser}
          onOpenAuth={() => setShowAuthModal(true)}
          onOpenProfile={() => setShowProfileSidebar(true)}
        />
      ) : viewMode === 'notfound' ? (
        <NotFoundPage onNavigate={navigateToPath} />
      ) : viewMode === 'model' ? (
        <Suspense fallback={<PhysicaLoader subtitle="Loading 3D Model Explainer..." />}>
          <div key={`model-${activeModelSlug}`}>
            {resolvedModelPage ? (
              <ModelPage
                spec={resolvedModelPage.spec}
                slug={resolvedModelPage.slug}
                keyEquation={resolvedModelPage.keyEquation}
                domainNote={resolvedModelPage.domainNote}
                gradeLevel={resolvedModelPage.gradeLevel}
                onNavigate={navigateToPath}
                onBackToLibrary={() => navigateTo('library')}
                onLaunchStudio={handleLaunchSandbox}
                onOpenGenerator={openGeneratorPage}
              />
            ) : (
              <NotFoundPage onNavigate={navigateToPath} />
            )}
          </div>
        </Suspense>
      ) : viewMode === 'generator' ? (
        <div
          key="generator"
          className="relative flex h-screen w-screen overflow-hidden bg-[#06060C] text-white"
        >
            {/* Google Sign-In Gate if visitor hasn't signed in with Google yet */}
            {!currentUser || currentUser.provider !== 'google' ? (
              <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
                <div className="max-w-md rounded-3xl border border-violet-500/30 bg-[#0B0B14] p-8 shadow-2xl">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 shadow-lg shadow-violet-600/30">
                    <Sparkles className="h-6 w-6 text-white" />
                  </div>
                  <h2 className="mt-4 text-2xl font-semibold text-white">
                    Google Sign-In Required for AI Lab
                  </h2>
                  <p className="mt-2 text-sm text-zinc-400">
                    To keep the studio light and save your custom 3D creations across devices, the
                    Creator AI Lab unlocks after signing in with your Google account.
                  </p>
                  <div className="mt-6 flex flex-col gap-3">
                    <button
                      type="button"
                      onClick={() => setShowAuthModal(true)}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-[#06060C] hover:bg-violet-100 transition-colors cursor-pointer"
                    >
                      <span>Sign In with Google Account</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo('landing')}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/15 bg-white/5 px-5 py-2.5 text-xs font-medium text-zinc-300 hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      <span>Back to Home Page</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <>
                {/* Desktop Gemini / Antigravity AI Workspace Sidebar */}
                <div className="hidden lg:flex h-full">
                  <CreatorSidebar
                    currentUser={currentUser}
                    savedModels={savedModels}
                    buildsUsed={buildsUsed}
                    maxFreeBuilds={MAX_FREE_BUILDS}
                    isCollapsed={sidebarCollapsed}
                    onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
                    onNewPrompt={(seed) => setGeneratorSeedPrompt(seed ?? '')}
                    onExitHome={() => navigateTo('landing')}
                    onOpenLibrary={() => navigateTo('library')}
                    onLaunchModel={(spec) => handleLaunchSandbox(spec)}
                    onSwitchAccount={() => void handleSwitchGoogleAccount()}
                    onLogout={() => {
                      void logout();
                      navigateTo('landing');
                      pushToast('info', 'Signed out and exited AI Lab.');
                    }}
                    onOpenPricing={() => navigateTo('pricing')}
                  />
                </div>

                {/* Mobile Slide-Over AI Sidebar */}
                {mobileCreatorMenu && (
                  <div className="fixed inset-0 z-50 flex lg:hidden bg-black/70 backdrop-blur-sm">
                    <div className="relative h-full shadow-2xl">
                      <CreatorSidebar
                        currentUser={currentUser}
                        savedModels={savedModels}
                        buildsUsed={buildsUsed}
                        maxFreeBuilds={MAX_FREE_BUILDS}
                        isCollapsed={false}
                        onToggleCollapse={() => setMobileCreatorMenu(false)}
                        onNewPrompt={(seed) => {
                          setGeneratorSeedPrompt(seed ?? '');
                          setMobileCreatorMenu(false);
                        }}
                        onExitHome={() => {
                          setMobileCreatorMenu(false);
                          navigateTo('landing');
                        }}
                        onOpenLibrary={() => {
                          setMobileCreatorMenu(false);
                          navigateTo('library');
                        }}
                        onLaunchModel={(spec) => {
                          setMobileCreatorMenu(false);
                          handleLaunchSandbox(spec);
                        }}
                        onSwitchAccount={() => {
                          setMobileCreatorMenu(false);
                          void handleSwitchGoogleAccount();
                        }}
                        onLogout={() => {
                          setMobileCreatorMenu(false);
                          void logout();
                          navigateTo('landing');
                        }}
                        onOpenPricing={() => {
                          setMobileCreatorMenu(false);
                          navigateTo('pricing');
                        }}
                      />
                    </div>
                    <div className="flex-1" onClick={() => setMobileCreatorMenu(false)} />
                  </div>
                )}

                {/* Main Right Creator Workspace */}
                <div className="flex flex-1 flex-col min-w-0 h-full overflow-y-auto">
                  {/* Top Bar with Centered GooeyNav + Effortless Exit */}
                  <header className="sticky top-0 z-30 h-16 shrink-0 border-b border-white/10 bg-[#06060C]/90 backdrop-blur-md px-4 sm:px-6 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                    <div className="flex items-center justify-self-start gap-2.5">
                      <button
                        type="button"
                        onClick={() => setMobileCreatorMenu(true)}
                        className="lg:hidden rounded-lg border border-white/15 bg-white/5 p-2 text-zinc-200 hover:bg-white/10 cursor-pointer"
                        aria-label="Open AI Sidebar"
                      >
                        <PanelLeft className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => navigateTo('landing')}
                        className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-500/25 hover:text-white transition-all cursor-pointer"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        <span>Exit AI Lab</span>
                      </button>
                    </div>

                    <div className="hidden md:flex justify-self-center">
                      <GooeyNav
                        activeIndex={2}
                        size="sm"
                        theme="dark"
                        color="#7c3aed"
                        activeTextColor="#ffffff"
                        items={[
                          { label: 'Home' },
                          { label: `3D Library (${PRESET_SHOWCASE.length})` },
                          { label: 'AI Lab' },
                          { label: 'Pricing' },
                        ]}
                        onChange={(idx) => {
                          if (idx === 0) navigateTo('landing');
                          else if (idx === 1) navigateTo('library');
                          else if (idx === 3) navigateTo('pricing');
                        }}
                      />
                    </div>

                    <div className="flex items-center justify-self-end gap-3">
                      {isOwner ? (
                        <div className="inline-flex items-center gap-1.5 text-xs px-3 py-1 rounded-full border border-amber-500/40 bg-amber-500/10 text-amber-300 font-mono">
                          <Crown className="size-3.5 text-amber-400 fill-amber-400" />
                          <span>Owner · ∞ Credits</span>
                        </div>
                      ) : (
                        <button
                          onClick={() => navigateTo('pricing')}
                          className="text-xs px-3 py-1 rounded-full border border-violet-500/25 bg-violet-950/30 text-violet-300 hover:text-white hover:border-violet-500/50 transition-all cursor-pointer"
                        >
                          <span className="font-mono">
                            {Math.min(buildsUsed, MAX_FREE_BUILDS)}/{MAX_FREE_BUILDS} Free
                          </span>
                        </button>
                      )}

                      <button
                        onClick={() => setShowProfileSidebar(true)}
                        className="inline-flex items-center gap-2 p-1 pr-3 rounded-full border border-violet-500/30 bg-violet-950/40 hover:bg-violet-900/50 transition-all cursor-pointer"
                      >
                        <img
                          src={currentUser.avatar}
                          alt={currentUser.name}
                          className="size-7 rounded-full object-cover ring-1 ring-violet-400"
                        />
                        <span className="text-xs font-medium text-white max-w-[120px] truncate hidden sm:inline">
                          {currentUser.name}
                        </span>
                      </button>
                    </div>
                  </header>

                  {/* Lightweight Prompt Studio */}
                  <div className="flex-1">
                    <HeroWave
                      title="Synthesize 3D Worlds with Gemini AI."
                      subtitle="Museum-grade organic anatomy, celestial bodies, and precision physics machines generated in real time."
                      placeholder="Describe any 3D model (e.g. cutaway turbofan jet engine, human lungs, quantum orbital)..."
                      buttonText="Synthesize 3D"
                      isGenerating={isGenerating}
                      onPromptSubmit={handleGeneratePrompt}
                      onBack={() => navigateTo('landing')}
                      onOpenPricing={() => navigateTo('pricing')}
                      buildsUsed={buildsUsed}
                      maxFreeBuilds={MAX_FREE_BUILDS}
                      isOwner={isOwner}
                      hideNavbar={true}
                      initialPrompt={generatorSeedPrompt}
                    />
                  </div>
                </div>
              </>
            )}
        </div>
      ) : (
        <div key="sandbox">
          <Suspense fallback={<PhysicaLoader subtitle="Loading 3D Simulation Studio..." />}>
            <StudioSandbox
              spec={activeSpec}
              params={params}
              isPlaying={isPlaying}
              timeScale={timeScale}
              showVectors={showVectors}
              showTrails={showTrails}
              showGrid={showGrid}
              autoRotate={autoRotate}
              hudCollapsed={hudCollapsed}
              isGenerating={isGenerating}
              telemetry={telemetry}
              viewportRef={viewportRef}
              onExitSandbox={() => navigateTo('library')}
              onParamChange={handleParamChange}
              onTogglePlay={() => setIsPlaying((p) => !p)}
              onReset={handleReset}
              onTimeScaleChange={setTimeScale}
              onToggleVectors={() => setShowVectors((v) => !v)}
              onToggleTrails={() => setShowTrails((t) => !t)}
              onToggleGrid={() => setShowGrid((g) => !g)}
              onToggleAutoRotate={() => setAutoRotate((a) => !a)}
              onToggleHudCollapsed={() => setHudCollapsed((c) => !c)}
              onSelectPreset={applySimulationSpec}
              onGeneratePrompt={handleGeneratePrompt}
              onTelemetry={setTelemetry}
              onOpenAuth={() => setShowAuthModal(true)}
              onOpenPricing={() => navigateTo('pricing')}
              onOpenGenerator={() => openGeneratorPage()}
              adminModels={adminModels}
            />
          </Suspense>
        </div>
      )}

      {isGenerating && (
        <PhysicaLoader
          fullScreen
          title="Synthesizing 3D Model"
          subtitle="Researching anatomy, physics & procedural geometry..."
        />
      )}

      {/* Omnipresent Corner Encouragement Pill across Home & Library pages */}
      {(viewMode === 'landing' || viewMode === 'library') && (
        <button
          type="button"
          onClick={() => openGeneratorPage()}
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-2xl shadow-violet-600/40 border border-violet-400/40 hover:scale-105 hover:from-violet-500 hover:to-indigo-500 transition-all cursor-pointer"
        >
          <Wand2 className="h-3.5 w-3.5" />
          <span>Create Your Own 3D Model</span>
        </button>
      )}

      {/* Authentication Modal (Supports free Google Account choosing on laptop & phone) */}
      <AuthModal
        isOpen={showAuthModal}
        isCompulsory={false}
        onClose={() => setShowAuthModal(false)}
        currentUser={currentUser}
        onUserChange={(u) => {
          if (u) {
            setShowAuthModal(false);
            pushToast('success', `Welcome back, ${u.name}!`);
          }
        }}
      />

      {/* User Profile Slide-Out Drawer (Sidebar5) */}
      {showProfileSidebar && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div
            className="fixed inset-0"
            onClick={() => setShowProfileSidebar(false)}
            aria-label="Close sidebar backdrop"
          />
          <div className="relative w-full max-w-sm h-full shadow-2xl z-10 animate-in slide-in-from-right duration-300">
            <Sidebar5
              currentUser={currentUser}
              savedModels={savedModels}
              buildsUsed={buildsUsed}
              maxFreeBuilds={MAX_FREE_BUILDS}
              onOpenPricing={() => {
                setShowProfileSidebar(false);
                navigateTo('pricing');
              }}
              onOpenLibrary={() => {
                setShowProfileSidebar(false);
                navigateTo('library');
              }}
              onLaunchSavedModel={(spec) => {
                setShowProfileSidebar(false);
                handleLaunchSandbox(spec);
              }}
              onSwitchAccount={() => void handleSwitchGoogleAccount()}
              onLogout={() => {
                void logout();
                setShowProfileSidebar(false);
                pushToast('info', 'You have been signed out.');
              }}
              onClose={() => setShowProfileSidebar(false)}
              onOpenGenerator={() => {
                setShowProfileSidebar(false);
                openGeneratorPage();
              }}
            />
          </div>
        </div>
      )}

      {/* Owner Admin Studio Modal */}
      {isOwner && currentUser && (
        <AdminPanel
          isOpen={showAdminPanel}
          onClose={() => setShowAdminPanel(false)}
          ownerEmail={currentUser.email}
          adminModels={adminModels}
          offers={offers}
          onPublishModel={async (model) => {
            const res = await authFetch('/api/admin/models', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ model }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Failed to save model');
            await refreshAdminCatalog();
            pushToast('success', `Published "${model.title}" to live 3D Library!`);
          }}
          onDeleteModel={async (id) => {
            const res = await authFetch(`/api/admin/models/${encodeURIComponent(id)}`, {
              method: 'DELETE',
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
              pushToast('error', data.error || 'Failed to delete model');
              throw new Error(data.error || 'Failed to delete model');
            }
            await refreshAdminCatalog();
            pushToast('info', 'Removed custom 3D model from Library.');
          }}
          onLaunchModel={(model) => handleLaunchSandbox(model)}
          adminWorkingModels={adminWorkingModels}
          onAnalyzeWorkingModel={async (payload) => {
            const res = await authFetch('/api/admin/working-models/analyze', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'AI analysis failed');
            return data.analysis || {};
          }}
          onPublishWorkingModel={async (workingModel) => {
            const res = await authFetch('/api/admin/working-models', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ workingModel }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Failed to publish to Build Lab');
            await refreshAdminCatalog();
            pushToast('success', `Published "${workingModel.title}" to Build Lab!`);
          }}
          onDeleteWorkingModel={async (id) => {
            const res = await authFetch(`/api/admin/working-models/${encodeURIComponent(id)}`, {
              method: 'DELETE',
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.error || 'Failed to delete Build Lab model');
            await refreshAdminCatalog();
            pushToast('info', 'Removed custom Build Lab model.');
          }}
          onOpenWorkingModel={(slug) => {
            setShowAdminPanel(false);
            navigateToPath(`/build-lab/${slug}`);
          }}
          onSaveOffer={async (offer) => {
            const res = await authFetch('/api/admin/offers', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ offer }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
              pushToast('error', data.error || 'Failed to save offer');
              throw new Error(data.error || 'Failed to save offer');
            }
            await refreshAdminCatalog();
            pushToast('success', `Updated homepage offer "${offer.title}"!`);
          }}
          onDeleteOffer={async (id) => {
            const res = await authFetch(`/api/admin/offers/${encodeURIComponent(id)}`, {
              method: 'DELETE',
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
              pushToast('error', data.error || 'Failed to delete offer');
              throw new Error(data.error || 'Failed to delete offer');
            }
            await refreshAdminCatalog();
            pushToast('info', 'Removed homepage offer banner.');
          }}
        />
      )}
    </>
  );
}
