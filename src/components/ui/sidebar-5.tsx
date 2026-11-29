"use client";

import React, { useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import {
  AddSquare,
  Box1,
  Crown,
  Setting2,
  ShieldTick,
  Speedometer,
  TaskSquare,
  UserSquare,
} from "iconsax-reactjs";
import Logo from "@/components/ui/sidebar-5-utils/logo";
import { Bell, Search, LogOut, X, Sparkles, FolderHeart, ArrowLeftRight } from "lucide-react";
import type { UserProfile } from "@/services/authService";
import type { SavedModelRecord, SimulationSpec } from "@/types/simulation";

interface Sidebar5Props {
  currentUser: UserProfile | null;
  savedModels?: SavedModelRecord[];
  buildsUsed?: number;
  maxFreeBuilds?: number;
  onOpenPricing?: () => void;
  onLogout?: () => void;
  onSwitchAccount?: () => void;
  onClose?: () => void;
  onSelectSavedModel?: (id: string) => void;
  onLaunchSavedModel?: (spec: SimulationSpec) => void;
  onOpenLibrary?: () => void;
  onOpenGenerator?: () => void;
}

export default function Sidebar5({
  currentUser,
  savedModels = [],
  buildsUsed = 0,
  maxFreeBuilds = 2,
  onOpenPricing,
  onLogout,
  onSwitchAccount,
  onClose,
  onLaunchSavedModel,
  onOpenLibrary,
  onOpenGenerator,
}: Sidebar5Props) {
  const [activeItem, setActiveItem] = useState("dashboard");
  const [searchQuery, setSearchQuery] = useState("");

  const isOwner = Boolean(currentUser?.isOwner);
  const displayName = isOwner ? (currentUser?.name || "Jayshri Patil (Owner)") : (currentUser?.name || "Devid");
  const email = currentUser?.email || "user@physica360.org";
  const avatarUrl = currentUser?.avatar || "";
  const initials = displayName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "US";

  const mainNav = [
    { icon: Speedometer, label: "3D Model Library", id: "library", badge: "34" },
    { icon: TaskSquare, label: "AI 3D Lab", id: "create", badge: "AI" },
    { icon: Box1, label: "Past Projects", id: "saved", badge: String(savedModels.length) },
  ];

  const settingsNav = [
    { icon: UserSquare, label: "Account Profile", id: "profile" },
    { icon: ShieldTick, label: "Switch Google Account", id: "switch" },
  ];

  return (
    <SidebarProvider
      style={{ "--sidebar-width": "19rem" } as React.CSSProperties}
      className="relative h-full w-full overflow-hidden border-l border-violet-500/20 bg-[#090910] text-white shadow-2xl"
    >
      <Sidebar className="h-full border-r border-violet-500/10 bg-[#090910]/95 backdrop-blur-xl">
        <SidebarHeader className="border-b border-violet-500/10 px-5 py-4">
          <div className="flex items-center justify-between">
            <Logo />
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-full text-zinc-400 hover:bg-violet-950/40 hover:text-white"
                onClick={onClose}
              >
                <X className="size-4" />
              </Button>
            </div>
          </div>
          <div className="relative mt-3 w-full">
            <Search className="absolute top-2.5 left-3 h-4 w-4 text-zinc-500" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search simulations..."
              className="h-9 bg-violet-950/20 border-violet-500/20 text-xs pl-9 text-white placeholder:text-zinc-500 rounded-lg shadow-none focus:border-violet-500/50"
            />
          </div>
        </SidebarHeader>

        <SidebarContent className="px-3 py-3">
          <SidebarGroup>
            <SidebarGroupLabel className="px-2 text-[10px] font-semibold tracking-wider text-violet-400/80 uppercase">
              Workspace Navigation
            </SidebarGroupLabel>
            <SidebarGroupContent className="mt-2">
              <SidebarMenu className="gap-1">
                {mainNav.map((item) => (
                  <SidebarMenuItem key={item.id}>
                    <SidebarMenuButton
                      isActive={activeItem === item.id}
                      onClick={() => {
                        setActiveItem(item.id);
                        if (item.id === "create") {
                          onOpenGenerator?.();
                          onClose?.();
                        } else if (item.id === "library") {
                          onOpenLibrary?.();
                          onClose?.();
                        }
                      }}
                      className="group flex h-9 w-full items-center justify-between rounded-lg px-3 transition-all hover:bg-violet-900/25 data-[active=true]:bg-violet-600/30 data-[active=true]:border data-[active=true]:border-violet-500/40 data-[active=true]:text-white"
                    >
                      <div className="flex items-center gap-3">
                        <item.icon
                          className="size-4.5 transition-transform group-hover:scale-110 text-violet-400"
                          variant={activeItem === item.id ? "Bulk" : "Linear"}
                        />
                        <span className="font-medium text-xs">{item.label}</span>
                      </div>
                      {item.badge && (
                        <Badge className="ml-auto h-4 px-1.5 text-[9px] bg-violet-500/20 text-violet-300 border-violet-500/30">
                          {item.badge}
                        </Badge>
                      )}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>

          <SidebarGroup className="mt-4">
            <SidebarGroupLabel className="px-2 text-[10px] font-semibold tracking-wider text-zinc-500 uppercase">
              Account & Settings
            </SidebarGroupLabel>
            <SidebarGroupContent className="mt-1.5">
              <SidebarMenu className="gap-1">
                {settingsNav.map((item) => (
                  <SidebarMenuItem key={item.id}>
                    <SidebarMenuButton
                      isActive={activeItem === item.id}
                      onClick={() => {
                        setActiveItem(item.id);
                        if (item.id === "switch") {
                          onSwitchAccount?.();
                          onClose?.();
                        }
                      }}
                      className="group flex h-9 w-full items-center gap-3 rounded-lg px-3 transition-all hover:bg-violet-900/25 text-zinc-400 hover:text-white cursor-pointer"
                    >
                      <item.icon
                        className="size-4.5 transition-transform group-hover:scale-110 text-zinc-400"
                        variant={activeItem === item.id ? "Bulk" : "Linear"}
                      />
                      <span className="font-medium text-xs">{item.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>

          {/* Past AI Creations Quick List (Gemini / Antigravity style) */}
          {savedModels.length > 0 && (
            <SidebarGroup className="mt-4">
              <SidebarGroupLabel className="px-2 text-[10px] font-semibold tracking-wider text-violet-300/80 uppercase">
                Recent Past Projects
              </SidebarGroupLabel>
              <SidebarGroupContent className="mt-1.5 space-y-1">
                {savedModels
                  .filter(
                    (m) =>
                      !searchQuery.trim() ||
                      m.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                      m.prompt.toLowerCase().includes(searchQuery.toLowerCase())
                  )
                  .slice(0, 5)
                  .map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        onLaunchSavedModel?.(m.spec || m.specData);
                        onClose?.();
                      }}
                      className="flex w-full items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-2 text-left hover:border-violet-500/40 hover:bg-violet-950/30 transition-all cursor-pointer"
                    >
                      <FolderHeart className="size-3.5 shrink-0 text-violet-400" />
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-medium text-white truncate">{m.title}</p>
                        <p className="text-[10px] text-zinc-500 truncate">{m.category}</p>
                      </div>
                    </button>
                  ))}
              </SidebarGroupContent>
            </SidebarGroup>
          )}
        </SidebarContent>

        <div className="px-3 py-2">
          {/* Pro / Owner Status Card */}
          {isOwner ? (
            <div className="rounded-xl border border-amber-500/40 bg-gradient-to-br from-amber-950/40 via-purple-950/30 to-violet-950/50 p-3.5 shadow-lg shadow-amber-950/30">
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Crown className="size-4.5 text-amber-400" variant="Bulk" />
                  <h5 className="text-xs font-semibold text-amber-300">
                    Platform Owner
                  </h5>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 font-bold">
                  ∞ Infinite Credits
                </span>
              </div>
              <p className="text-[11px] text-zinc-300 leading-relaxed">
                Super Admin Access enabled for <span className="text-white font-mono">{email}</span>. Unlimited 3D model synthesis with zero restrictions.
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-violet-500/25 bg-gradient-to-br from-violet-950/60 via-purple-950/30 to-indigo-950/50 p-3.5 shadow-lg shadow-violet-950/40">
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Crown className="size-4.5 text-violet-400" variant="Bulk" />
                  <h5 className="text-xs font-semibold text-white">
                    Free Tier Status
                  </h5>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-violet-500/20 border border-violet-500/30 text-violet-300">
                  {Math.min(buildsUsed, maxFreeBuilds)}/{maxFreeBuilds} used
                </span>
              </div>
              <p className="mb-3 text-[11px] text-zinc-400 leading-relaxed">
                Generate unlimited museum-grade 3D physics specimens with Gemini Pro.
              </p>
              <Button
                variant="default"
                size="sm"
                onClick={() => {
                  onOpenPricing?.();
                  onClose?.();
                }}
                className="w-full gap-2 h-8 text-xs bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-medium shadow-[0_0_15px_rgba(139,92,246,0.35)]"
              >
                <AddSquare className="size-3.5" variant="Bold" />
                Upgrade to Pro ($23.20/mo)
              </Button>
            </div>
          )}
        </div>

        <SidebarFooter className="border-t border-violet-500/10 p-3">
          <div className="flex w-full items-center justify-between gap-3 rounded-lg p-2 transition-colors hover:bg-violet-950/30">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <Avatar className="h-8 w-8 ring-1 ring-violet-500/40">
                {avatarUrl ? (
                  <AvatarImage src={avatarUrl} alt={displayName} />
                ) : null}
                <AvatarFallback className="bg-violet-600/30 text-xs font-bold text-violet-300">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-col overflow-hidden">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-xs font-semibold text-white">
                    {displayName}
                  </span>
                  {isOwner && (
                    <span className="px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 text-[9px] font-bold border border-amber-500/40">
                      OWNER
                    </span>
                  )}
                </div>
                <span className="truncate text-[10px] text-zinc-400">
                  {email}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1">
              {onSwitchAccount && (
                <button
                  onClick={() => {
                    onSwitchAccount();
                    onClose?.();
                  }}
                  title="Switch Google Account (choose any account on this device)"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-medium text-violet-300 hover:text-white hover:bg-violet-500/20 border border-violet-500/20 transition-colors cursor-pointer"
                >
                  <ArrowLeftRight className="size-3" />
                  <span>Switch</span>
                </button>
              )}
              <button
                onClick={() => {
                  onLogout?.();
                  onClose?.();
                }}
                title="Sign Out"
                className="p-1.5 rounded-md text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
              >
                <LogOut className="size-4" />
              </button>
            </div>
          </div>
        </SidebarFooter>
      </Sidebar>
    </SidebarProvider>
  );
}
