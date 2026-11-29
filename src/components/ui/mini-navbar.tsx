import React from "react";
import { ArrowLeft, Crown } from "lucide-react";
import { Logo } from "@/components/Logo";

interface MiniNavbarProps {
  onBack?: () => void;
  onOpenPricing?: () => void;
}

export function Navbar({ onBack, onOpenPricing }: MiniNavbarProps) {
  return (
    <header className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between px-6 py-5 backdrop-blur-md bg-black/20 border-b border-white/5">
      <div className="flex items-center gap-3">
        {onBack && (
          <button
            onClick={onBack}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-violet-500/20 bg-violet-950/30 text-xs text-violet-300 hover:text-white hover:bg-violet-900/50 transition-colors"
          >
            <ArrowLeft className="size-3.5" />
            <span>Back to Showcase</span>
          </button>
        )}
        <Logo variant="full" size={28} />
      </div>

      <div className="hidden md:flex items-center gap-1 bg-white/5 border border-white/10 rounded-full px-3 py-1">
        <span className="text-xs text-zinc-400 px-3 py-1 rounded-full hover:text-white cursor-pointer transition-colors">Generative Studio</span>
        <span className="text-xs text-zinc-400 px-3 py-1 rounded-full hover:text-white cursor-pointer transition-colors">Smart Cache</span>
        <span className="text-xs text-zinc-400 px-3 py-1 rounded-full hover:text-white cursor-pointer transition-colors">Physical Solvers</span>
      </div>

      <div className="flex items-center gap-3">
        {onOpenPricing && (
          <button
            onClick={onOpenPricing}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 text-xs font-medium text-white shadow-[0_0_15px_rgba(139,92,246,0.35)] hover:brightness-110 transition-all"
          >
            <Crown className="size-3.5" />
            <span>Upgrade Pro</span>
          </button>
        )}
      </div>
    </header>
  );
}
