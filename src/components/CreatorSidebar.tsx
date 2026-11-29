import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Atom,
  Boxes,
  Clock,
  Crown,
  FolderHeart,
  Layers,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { PRESET_SHOWCASE } from '../data/presets';
import { Logo } from './Logo';
import type { UserProfile } from '../services/authService';
import type { SavedModelRecord, SimulationSpec } from '../types/simulation';

interface CreatorSidebarProps {
  currentUser: UserProfile | null;
  savedModels: SavedModelRecord[];
  buildsUsed: number;
  maxFreeBuilds: number;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  onNewPrompt: (seed?: string) => void;
  onExitHome: () => void;
  onOpenLibrary: () => void;
  onLaunchModel: (spec: SimulationSpec) => void;
  onSwitchAccount: () => void;
  onLogout: () => void;
  onOpenPricing: () => void;
}

export function CreatorSidebar({
  currentUser,
  savedModels,
  buildsUsed,
  maxFreeBuilds,
  isCollapsed,
  onToggleCollapse,
  onNewPrompt,
  onExitHome,
  onOpenLibrary,
  onLaunchModel,
  onSwitchAccount,
  onLogout,
  onOpenPricing,
}: CreatorSidebarProps) {
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<'history' | 'library'>('history');

  const owner = Boolean(currentUser?.isOwner);
  const remaining = Math.max(0, maxFreeBuilds - buildsUsed);

  const filteredSaved = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return savedModels;
    return savedModels.filter(
      (m) =>
        m.title.toLowerCase().includes(q) ||
        m.prompt.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q)
    );
  }, [savedModels, search]);

  const filteredLibrary = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = !q
      ? PRESET_SHOWCASE
      : PRESET_SHOWCASE.filter(
          (p) =>
            p.spec.title.toLowerCase().includes(q) ||
            p.spec.category.toLowerCase().includes(q) ||
            p.spec.subtitle.toLowerCase().includes(q)
        );
    return list.slice(0, 18);
  }, [search]);

  if (isCollapsed) {
    return (
      <aside className="hidden lg:flex w-16 flex-col items-center justify-between border-r border-white/10 bg-[#08080F]/95 py-4 z-30">
        <div className="flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={onToggleCollapse}
            title="Physica360 — Expand AI Workspace Sidebar"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] hover:bg-violet-600/20 cursor-pointer"
          >
            <Logo variant="icon" size={24} />
          </button>
          <button
            type="button"
            onClick={() => onNewPrompt('')}
            title="New 3D Generation"
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-600/25 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onOpenLibrary}
            title="Browse 3D Library (34)"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-sky-300 hover:bg-white/10 cursor-pointer"
          >
            <Boxes className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onExitHome}
            title="Exit AI Lab to Home"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-rose-500/25 bg-rose-500/10 text-rose-300 hover:bg-rose-500/25 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
        </div>

        {currentUser && (
          <button
            type="button"
            onClick={onToggleCollapse}
            title={`${currentUser.name} (${currentUser.email})`}
            className="rounded-full p-0.5 border border-violet-500/40 cursor-pointer"
          >
            <img
              src={currentUser.avatar}
              alt={currentUser.name}
              className="h-8 w-8 rounded-full object-cover"
            />
          </button>
        )}
      </aside>
    );
  }

  return (
    <aside className="flex w-72 shrink-0 flex-col justify-between border-r border-white/10 bg-[#08080F]/95 text-[#F5F5F7] z-30 h-full overflow-hidden">
      {/* Top Workspace Actions */}
      <div className="p-3.5 border-b border-white/10 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Logo variant="icon" size={28} />
            <div>
              <p className="text-xs font-semibold text-white leading-none">Physica360 AI Lab</p>
              <p className="text-[10px] font-mono text-violet-300 mt-0.5">Gemini 4 Workspace</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleCollapse}
            title="Collapse sidebar"
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => onNewPrompt('')}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-md shadow-violet-600/25 hover:from-violet-500 hover:to-indigo-500 transition-all cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>New 3D Generation</span>
        </button>

        {/* Instant Exit & Library Navigation */}
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={onExitHome}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-[11px] font-medium text-zinc-200 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <ArrowLeft className="h-3 w-3 text-rose-400" />
            <span>Exit to Home</span>
          </button>
          <button
            type="button"
            onClick={onOpenLibrary}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-sky-500/25 bg-sky-500/10 px-2.5 py-1.5 text-[11px] font-medium text-sky-200 hover:bg-sky-500/20 cursor-pointer"
          >
            <Layers className="h-3 w-3" />
            <span>Library ({PRESET_SHOWCASE.length})</span>
          </button>
        </div>

        {/* Workspace Search */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter past projects & library..."
            className="w-full rounded-lg border border-white/10 bg-[#050509] py-1.5 pl-8 pr-2.5 text-xs text-white placeholder:text-zinc-500 focus:border-violet-500/50 focus:outline-none"
          />
        </div>

        {/* Gemini/Antigravity Tabs: Past Projects vs Library */}
        <div className="grid grid-cols-2 rounded-lg border border-white/10 bg-[#050509] p-0.5 text-[11px] font-medium">
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 transition-colors cursor-pointer ${
              activeTab === 'history'
                ? 'bg-violet-600/30 text-white'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Clock className="h-3 w-3" />
            <span>Projects ({savedModels.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('library')}
            className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 transition-colors cursor-pointer ${
              activeTab === 'library'
                ? 'bg-violet-600/30 text-white'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Boxes className="h-3 w-3" />
            <span>3D Library</span>
          </button>
        </div>
      </div>

      {/* Scrollable Middle: Past Projects OR Library Explorer */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
        {activeTab === 'history' ? (
          filteredSaved.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/10 bg-white/[0.02] p-4 text-center">
              <FolderHeart className="mx-auto h-6 w-6 text-violet-400/70" />
              <p className="mt-2 text-xs font-medium text-zinc-300">No past AI builds yet</p>
              <p className="mt-1 text-[11px] text-zinc-500">
                Every 3D model you synthesize appears here with one-click reopen & prompt remix.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('library')}
                className="mt-3 inline-flex items-center gap-1 text-[11px] text-violet-300 hover:text-white cursor-pointer"
              >
                <span>Or explore {PRESET_SHOWCASE.length} templates</span>
                <ArrowUpRight className="h-3 w-3" />
              </button>
            </div>
          ) : (
            filteredSaved.map((item) => (
              <div
                key={item.id}
                className="group rounded-xl border border-white/10 bg-white/[0.03] p-2.5 hover:border-violet-500/40 hover:bg-violet-950/20 transition-all"
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onLaunchModel(item.spec || item.specData)}
                    className="text-left flex-1 min-w-0 cursor-pointer"
                  >
                    <p className="text-xs font-semibold text-white truncate group-hover:text-violet-200">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-zinc-400 line-clamp-2">
                      {item.prompt}
                    </p>
                  </button>
                </div>
                <div className="mt-2 flex items-center justify-between text-[10px]">
                  <span className="font-mono text-sky-300">{item.category}</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onNewPrompt(item.prompt)}
                      className="rounded px-1.5 py-0.5 text-violet-300 hover:bg-violet-500/20 cursor-pointer"
                      title="Load prompt back into generator"
                    >
                      Remix
                    </button>
                    <button
                      type="button"
                      onClick={() => onLaunchModel(item.spec || item.specData)}
                      className="inline-flex items-center gap-0.5 rounded bg-white/10 px-1.5 py-0.5 text-white hover:bg-violet-600 cursor-pointer"
                    >
                      <span>Open</span>
                      <ArrowUpRight className="h-2.5 w-2.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )
        ) : (
          <div className="space-y-1">
            {filteredLibrary.map((preset) => (
              <div
                key={preset.spec.id}
                className="flex items-center gap-2 rounded-xl border border-white/5 bg-white/[0.025] p-2 hover:border-violet-500/35 hover:bg-white/[0.05] transition-all"
              >
                <img
                  src={preset.thumbnail}
                  alt={preset.spec.title}
                  className="h-10 w-12 shrink-0 rounded-lg object-cover bg-black border border-white/10"
                />
                <div className="flex-1 min-w-0">
                  <button
                    type="button"
                    onClick={() => onLaunchModel(preset.spec)}
                    className="block w-full text-left text-xs font-medium text-white truncate hover:text-violet-300 cursor-pointer"
                  >
                    {preset.spec.title}
                  </button>
                  <p className="font-mono text-[9px] text-zinc-400 truncate">
                    {preset.spec.category}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onNewPrompt(`Create an upgraded 3D version of ${preset.spec.title}`)
                  }
                  title="Remix in AI Prompt"
                  className="rounded-lg p-1.5 text-violet-300 hover:bg-violet-500/20 cursor-pointer"
                >
                  <Wand2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={onOpenLibrary}
              className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl border border-violet-500/30 bg-violet-500/10 py-2 text-xs font-medium text-violet-200 hover:bg-violet-500/25 cursor-pointer"
            >
              <span>Browse All {PRESET_SHOWCASE.length} Models</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Bottom: Account Plan Card + Google Identity & Switcher */}
      <div className="border-t border-white/10 bg-[#06060B] p-3 space-y-2.5">
        {!owner ? (
          <div className="rounded-xl border border-violet-500/25 bg-violet-950/25 p-2.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-medium text-violet-200">AI Build Credits</span>
              <span className="font-mono text-white">
                {remaining}/{maxFreeBuilds} free
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full bg-gradient-to-r from-violet-500 to-sky-400"
                style={{ width: `${Math.min(100, (buildsUsed / maxFreeBuilds) * 100)}%` }}
              />
            </div>
            <button
              type="button"
              onClick={onOpenPricing}
              className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg bg-amber-500/15 border border-amber-500/30 py-1 text-[11px] font-medium text-amber-300 hover:bg-amber-500/25 cursor-pointer"
            >
              <Crown className="h-3 w-3" />
              <span>Upgrade for Unlimited Builds</span>
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-[11px] font-mono text-amber-200">
            <span className="inline-flex items-center gap-1.5">
              <Crown className="h-3.5 w-3.5 text-amber-400" />
              Platform Owner
            </span>
            <span>∞ Credits</span>
          </div>
        )}

        {currentUser && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] p-2">
            <div className="flex items-center gap-2 min-w-0">
              <img
                src={currentUser.avatar}
                alt={currentUser.name}
                className="h-8 w-8 shrink-0 rounded-full object-cover border border-violet-400/50"
              />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white truncate">{currentUser.name}</p>
                <p className="text-[10px] text-zinc-400 truncate">{currentUser.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={onSwitchAccount}
                title="Switch Google Account"
                className="rounded-lg p-1.5 text-violet-300 hover:bg-violet-500/20 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={onLogout}
                title="Sign Out"
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-rose-500/15 hover:text-rose-400 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
