'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BarChart3,
  Bell,
  Building2,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Compass,
  FileText,
  FolderOpen,
  LayoutDashboard,
  LogOut,
  Map as MapIcon,
  Megaphone,
  Menu,
  Moon,
  Search,
  Settings,
  ShieldAlert,
  Sparkles,
  Store,
  Sun,
  UploadCloud,
  UserCheck,
  Wrench,
  X,
} from 'lucide-react';
import { Toaster } from 'sonner';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { can } from '@/lib/domain';
import { useAppStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import { LoginGateway } from '@/components/auth/LoginGateway';
import { BrandLogoMark, Drawer, StatusLabel } from '@/components/ui/primitives';
import { GuidedTour } from './GuidedTour';
import { InteractiveOnboarding } from './InteractiveOnboarding';
import { CommandPalette } from './CommandPalette';
import { PersonaTransitionOverlay } from './PersonaTransitionOverlay';

interface NavItem {
  href: string;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  visible: boolean;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    state,
    hydrated,
    authReady,
    authMode,
    googleAccount,
    signOutWorkspace,
    theme,
    toggleTheme,
    activeUser,
    activeProperty,
    switchRole,
    switchProperty,
    visibleNotifications,
    unreadNotificationsCount,
    markNotificationRead,
    markAllNotificationsRead,
    setGuidedStep,
    openOnboarding,
    completedMissions,
  } = useAppStore();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const onShortcut = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onShortcut);
    return () => window.removeEventListener('keydown', onShortcut);
  }, []);

  useEffect(() => {
    const maybeRecoverChunk = (reason: unknown) => {
      const msg =
        reason instanceof Error
          ? `${reason.name} ${reason.message}`
          : typeof reason === 'string'
          ? reason
          : '';
      if (!/ChunkLoadError|Loading chunk .* failed/i.test(msg)) return;
      const key = 'newmarket_one_chunk_reload_at';
      const last = Number(window.sessionStorage.getItem(key) || '0');
      if (Date.now() - last > 15_000) {
        window.sessionStorage.setItem(key, String(Date.now()));
        window.location.reload();
      }
    };
    const onError = (e: ErrorEvent) => maybeRecoverChunk(e.error ?? e.message);
    const onRejection = (e: PromiseRejectionEvent) => maybeRecoverChunk(e.reason);
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onRejection);
    return () => {
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRejection);
    };
  }, []);

  const isStoreMgr = activeUser.role === 'store_manager';
  const isContractor = activeUser.role === 'contractor';

  const navItems: NavItem[] = useMemo(() => {
    const items: NavItem[] = [
      {
        href: '/',
        label: isStoreMgr ? 'Store Home' : isContractor ? 'Assigned Jobs' : 'Command Centre',
        shortLabel: 'Home',
        icon: LayoutDashboard,
        visible: true,
      },
      {
        href: '/tenants',
        label: 'Tenants & Units',
        shortLabel: 'Tenants',
        icon: Store,
        visible: can(activeUser, 'view:tenants_all'),
      },
      {
        href: '/map',
        label: 'Mall Map & 3D',
        shortLabel: 'Map',
        icon: MapIcon,
        visible: can(activeUser, 'view:map'),
      },
      {
        href: '/maintenance',
        label: isContractor ? 'Work Orders' : 'Maintenance',
        shortLabel: 'Repairs',
        icon: Wrench,
        visible: true,
      },
      {
        href: '/campaigns',
        label: 'Marketing Studio',
        shortLabel: 'Campaigns',
        icon: Sparkles,
        visible: !isContractor && activeUser.role !== 'security_officer',
      },
      {
        href: '/notices',
        label: 'Communications',
        shortLabel: 'Notices',
        icon: Megaphone,
        visible: !isContractor,
      },
      {
        href: '/exhibitions',
        label: 'Exhibitions',
        shortLabel: 'Courts',
        icon: CalendarClock,
        visible: can(activeUser, 'manage:exhibitions') || activeUser.role === 'executive',
      },
      {
        href: '/reporting',
        label: isStoreMgr ? 'Turnover Return' : 'Retail Intelligence',
        shortLabel: 'Turnover',
        icon: BarChart3,
        visible:
          can(activeUser, 'view:confidential_turnover') ||
          can(activeUser, 'submit:turnover'),
      },
      {
        href: '/leasing',
        label: 'Leasing & Compliance',
        shortLabel: 'Leasing',
        icon: FileText,
        visible: can(activeUser, 'view:leasing') || can(activeUser, 'manage:compliance') || isStoreMgr,
      },
      {
        href: '/security',
        label: 'Security & Access',
        shortLabel: 'Security',
        icon: ShieldAlert,
        visible: can(activeUser, 'view:security'),
      },
      {
        href: '/documents',
        label: 'Documents',
        shortLabel: 'Docs',
        icon: FolderOpen,
        visible: true,
      },
      {
        href: '/settings',
        label: 'Settings & Portfolio',
        shortLabel: 'Settings',
        icon: Settings,
        visible: true,
      },
    ];
    return items.filter((item) => item.visible);
  }, [activeUser, isStoreMgr, isContractor]);

  // Scoped cross-module global search
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    const results: Array<{ id: string; title: string; meta: string; href: string }> = [];

    const unitMap = new Map(state.units.map((u) => [u.id, u]));
    const retMap = new Map(state.retailers.map((r) => [r.id, r]));

    // Search units/tenants within role scope
    const visibleOccs = state.occupancies.filter((o) => {
      if (o.propertyId !== activeProperty.id || o.tradingStatus === 'ended') return false;
      if (isStoreMgr) return o.id === activeUser.occupancyId;
      return can(activeUser, 'view:tenants_all') || can(activeUser, 'view:map');
    });

    for (const occ of visibleOccs) {
      const unit = unitMap.get(occ.unitId);
      const ret = retMap.get(occ.retailerId);
      if (!unit || !ret) continue;
      if (
        ret.displayName.toLowerCase().includes(q) ||
        unit.unitCode.toLowerCase().includes(q) ||
        ret.category.toLowerCase().includes(q)
      ) {
        results.push({
          id: `srch-occ-${occ.id}`,
          title: `${ret.displayName} (${unit.unitCode})`,
          meta: `Tenant · ${unit.zone} · ${unit.areaSqm} m²`,
          href: isStoreMgr ? '/map' : `/tenants?unit=${unit.unitCode}`,
        });
      }
      if (results.length >= 6) break;
    }

    // Search scoped maintenance tickets
    const visibleTickets = state.tickets.filter((t) => {
      if (t.propertyId !== activeProperty.id) return false;
      if (isStoreMgr) return t.occupancyId === activeUser.occupancyId;
      if (isContractor) return t.assignedContractorId === activeUser.contractorId;
      return true;
    });

    for (const tkt of visibleTickets) {
      if (
        tkt.ticketNumber.toLowerCase().includes(q) ||
        tkt.title.toLowerCase().includes(q) ||
        tkt.locationLabel.toLowerCase().includes(q)
      ) {
        results.push({
          id: `srch-tkt-${tkt.id}`,
          title: `${tkt.ticketNumber} · ${tkt.title}`,
          meta: `Maintenance · ${tkt.status.replace('_', ' ')}`,
          href: `/maintenance?ticket=${tkt.id}`,
        });
      }
      if (results.length >= 10) break;
    }

    // Search campaigns
    if (!isContractor) {
      for (const cmp of state.campaigns.filter((c) => c.propertyId === activeProperty.id)) {
        if (cmp.name.toLowerCase().includes(q) || cmp.seasonTag.toLowerCase().includes(q)) {
          results.push({
            id: `srch-cmp-${cmp.id}`,
            title: cmp.name,
            meta: `Campaign · ${cmp.status}`,
            href: '/campaigns',
          });
        }
      }
    }

    return results.slice(0, 8);
  }, [searchQuery, state, activeProperty, activeUser, isStoreMgr, isContractor]);

  const currentNav = navItems.find((n) => n.href === pathname) ?? navItems[0];

  const mobileBottomItems = useMemo(() => {
    if (isStoreMgr) {
      return navItems.filter((n) => ['/', '/maintenance', '/notices', '/reporting'].includes(n.href)).slice(0, 4);
    }
    if (isContractor) {
      return navItems.filter((n) => ['/', '/maintenance', '/documents', '/settings'].includes(n.href)).slice(0, 4);
    }
    return navItems.filter((n) => ['/', '/tenants', '/map', '/maintenance'].includes(n.href)).slice(0, 4);
  }, [navItems, isStoreMgr, isContractor]);

  if (!hydrated || !authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#09121E] text-[#F7F0E5]">
        <div className="flex flex-col items-center gap-3">
          <BrandLogoMark className="h-10 w-10" />
          <div className="text-xs font-medium tracking-wider uppercase text-[#D2B17C]">
            Initializing NEWMARKET ONE
          </div>
        </div>
      </div>
    );
  }

  if (authMode === 'unauthenticated') {
    return (
      <>
        <LoginGateway />
        <Toaster richColors theme={theme} position="bottom-right" />
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-transparent text-[#102033] dark:text-[#F7F0E5]">
      {/* Desktop Sidebar */}
      <aside
        aria-label="Primary workspace navigation"
        className={cn(
          'hidden lg:flex flex-col shrink-0 border-r border-[#D5E0EC]/90 dark:border-[#22344A] bg-white/80 dark:bg-[#0D1624]/85 backdrop-blur-xl transition-[width] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]',
          collapsed ? 'w-[78px]' : 'w-[254px]'
        )}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-[#D5E0EC]/90 dark:border-[#22344A]">
          <Link href="/" className="flex items-center gap-2.5 min-w-0 group">
            <BrandLogoMark className="transition-transform duration-200 group-hover:scale-105" />
            {!collapsed && (
              <div className="min-w-0">
                <div className="font-display text-sm font-bold tracking-tight text-[#14283C] dark:text-[#F7F0E5] whitespace-nowrap">
                  NEWMARKET ONE
                </div>
                <div className="text-[11px] text-[#8C6730] dark:text-[#D2B17C] whitespace-nowrap">
                  Carter Retail OS
                </div>
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="rounded-lg p-1.5 text-[#475569] dark:text-[#9FB0C4] hover:bg-[#EDF2F8] dark:hover:bg-[#19283D] transition-colors cursor-pointer"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.label : undefined}
                className={cn(
                  'relative flex items-center gap-3 rounded-[12px] px-3 py-2.5 text-sm font-medium transition-colors duration-150 whitespace-nowrap',
                  active
                    ? 'text-[#F7F0E5] dark:text-[#D2B17C]'
                    : 'text-[#475569] dark:text-[#9FB0C4] hover:bg-[#EDF2F8]/80 dark:hover:bg-[#17263A]/80 hover:text-[#14283C] dark:hover:text-[#F7F0E5]'
                )}
              >
                {active && (
                  <motion.span
                    layoutId="sidebarActiveNav"
                    transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                    className="absolute inset-0 rounded-[12px] bg-gradient-to-r from-[#13263B] to-[#1D3653] dark:from-[#1A2B3F] dark:to-[#1F344D] border border-transparent dark:border-[#D2B17C]/35 shadow-sm"
                    aria-hidden="true"
                  />
                )}
                <Icon className="relative z-10 h-4 w-4 shrink-0" aria-hidden="true" />
                {!collapsed && <span className="relative z-10 truncate">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#D5E0EC]/90 dark:border-[#24364C] space-y-2">
          {!collapsed && (
            <div className="rounded-[14px] bg-gradient-to-br from-[#FBF8F3] via-white to-[#EDF3FB] dark:from-[#142234] dark:via-[#111D2D] dark:to-[#18293E] border border-[#DCE4EC] dark:border-[#24364C] p-3 shadow-xs">
              <div className="text-[11px] font-medium text-[#8C6730] dark:text-[#D2B17C]">
                Concept Demonstration
              </div>
              <p className="text-[11px] text-[#475569] dark:text-[#9FB0C6] mt-0.5 leading-snug">
                Fictional ZAR &amp; tenant fixtures · 26 Nov 2026 SAST. Proposed by Kabelo Kadiaka &amp; Sihle Makama.
              </p>
              <div className="mt-2.5 flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={() => openOnboarding('welcome')}
                  className="inline-flex items-center justify-between gap-1.5 rounded-[9px] bg-[#102033]/6 dark:bg-[#D2B17C]/12 px-2.5 py-1.5 text-xs font-medium text-[#14283C] dark:text-[#D2B17C] hover:bg-[#102033]/12 dark:hover:bg-[#D2B17C]/20 transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <UploadCloud className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Upload Onboarding</span>
                  </span>
                  <span className="font-mono text-[10px] tabular-nums opacity-80">
                    {completedMissions.length}/5
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setGuidedStep(0)}
                  className="inline-flex items-center gap-1.5 px-1 text-xs font-medium text-[#475569] dark:text-[#9FB0C6] hover:text-[#14283C] dark:hover:text-[#D2B17C] hover:underline cursor-pointer"
                >
                  <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Start Leadership Tour</span>
                </button>
              </div>
            </div>
          )}
          <div
            className={cn(
              'rounded-[12px] border border-[#DCE4EC] dark:border-[#24364C] bg-white/60 dark:bg-[#111E2F]/70 p-2.5 flex items-center justify-between gap-2',
              collapsed && 'justify-center px-1.5'
            )}
          >
            {!collapsed && (
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#14283C] dark:text-[#F7F0E5] truncate">
                  {authMode === 'google' && (
                    <Cloud className="h-3 w-3 shrink-0 text-emerald-600 dark:text-emerald-300" aria-hidden="true" />
                  )}
                  <span className="truncate">
                    {authMode === 'google' && googleAccount
                      ? googleAccount.displayName
                      : `${activeUser.name.split(' ')[0]} (Demo)`}
                  </span>
                </div>
                <div className="text-[10px] text-[#64748B] dark:text-[#8DA2BA] truncate">
                  {authMode === 'google' && googleAccount
                    ? googleAccount.email
                    : activeUser.roleLabel}
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={() => void signOutWorkspace()}
              title="Sign out / Switch account"
              aria-label="Sign out or switch account"
              className="rounded-lg p-1.5 text-[#475569] dark:text-[#9FB0C4] hover:bg-[#EDF2F8] dark:hover:bg-[#19283D] hover:text-[#14283C] dark:hover:text-[#D2B17C] transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Sticky Utility Header */}
        <header className="sticky top-0 z-30 h-16 px-3 sm:px-4 lg:px-6 border-b border-[#D5E0EC]/90 dark:border-[#22344A] bg-white/80 dark:bg-[#0D1624]/82 backdrop-blur-xl flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 min-w-0 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden rounded-lg p-1.5 sm:p-2 text-[#14283C] dark:text-[#F7F0E5] hover:bg-[#EDF2F7] dark:hover:bg-[#19283D] cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>

            <Link href="/" aria-label="NEWMARKET ONE Home" className="flex items-center gap-2 lg:hidden shrink-0">
              <BrandLogoMark className="h-7 w-7 shrink-0" />
              <span className="hidden sm:inline font-display text-sm font-bold whitespace-nowrap">NEWMARKET ONE</span>
            </Link>

            <div className="hidden lg:flex items-center gap-2 text-xs text-[#475569] dark:text-[#9FB0C4] min-w-0">
              <Building2 className="h-4 w-4 text-[#8C6730] dark:text-[#D2B17C] shrink-0" aria-hidden="true" />
              <label htmlFor="property-selector" className="sr-only">
                Active Property
              </label>
              <select
                id="property-selector"
                value={activeProperty.id}
                onChange={(e) => switchProperty(e.target.value)}
                disabled={activeUser.propertyIds.length <= 1}
                className="bg-transparent font-medium text-[#14283C] dark:text-[#F7F0E5] focus:outline-none cursor-pointer disabled:cursor-default pr-1"
              >
                {state.properties
                  .filter((p) => activeUser.propertyIds.includes(p.id))
                  .map((p) => (
                    <option key={p.id} value={p.id} className="bg-white dark:bg-[#121E2D]">
                      {p.name}
                    </option>
                  ))}
              </select>
              <span aria-hidden="true">/</span>
              <span className="font-medium text-[#14283C] dark:text-[#F7F0E5] truncate">
                {currentNav?.label}
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-[#8C6730] dark:text-[#D2B17C] font-medium whitespace-nowrap">
                DEMO · 26 Nov 2026
              </span>
            </div>
          </div>

          {/* Right Utility Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 shrink">
            {/* Global Search + Command Palette Trigger */}
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="Open quick command search"
              className="md:hidden rounded-[11px] border border-[#DAE2EB] dark:border-[#2A4059] bg-[#F4F6F9] dark:bg-[#142234] p-2 text-[#102033] dark:text-[#F7F0E5] hover:bg-[#EAEFF5] dark:hover:bg-[#1B2B40] cursor-pointer"
            >
              <Search className="h-4 w-4" />
            </button>

            <div className="relative hidden md:block w-60 xl:w-80">
              <Search
                className="h-4 w-4 text-[#4A5B6E] dark:text-[#9CB0C6] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                placeholder="Search units, tickets, campaigns..."
                aria-label="Search across modules"
                className="w-full rounded-[11px] border border-[#DAE2EB] dark:border-[#2A4059] bg-[#F4F6F9] dark:bg-[#132033] pl-9 pr-14 py-1.5 text-xs text-[#102033] dark:text-[#F7F0E5] placeholder:text-[#64748B] dark:placeholder:text-[#7E92AA]"
              />
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                title="Open Command Palette (Ctrl/Cmd + K)"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-[7px] border border-[#DAE2EB] dark:border-[#2A4059] bg-white dark:bg-[#101C2C] px-1.5 py-0.5 text-[10px] font-mono text-[#4A5B6E] dark:text-[#9CB0C6] hover:text-[#102033] dark:hover:text-[#D2B17C] cursor-pointer"
              >
                ⌘K
              </button>
              {searchFocused && searchQuery.trim().length >= 2 && (
                <div className="absolute right-0 mt-1.5 w-80 rounded-[16px] border border-[#DAE2EB] dark:border-[#2A4059] bg-white dark:bg-[#101C2C] shadow-xl p-2 z-50">
                  {searchResults.length === 0 ? (
                    <div className="px-3 py-4 text-xs text-center text-[#4A5B6E] dark:text-[#9CB0C6]">
                      No permitted records match &ldquo;{searchQuery}&rdquo;.
                    </div>
                  ) : (
                    <ul className="space-y-1">
                      {searchResults.map((res) => (
                        <li key={res.id}>
                          <button
                            type="button"
                            onMouseDown={() => {
                              router.push(res.href);
                              setSearchQuery('');
                            }}
                            className="w-full text-left rounded-[10px] px-3 py-2 hover:bg-[#EAEFF5] dark:hover:bg-[#1B2B40] cursor-pointer"
                          >
                            <div className="text-xs font-medium text-[#102033] dark:text-[#F7F0E5] truncate">
                              {res.title}
                            </div>
                            <div className="text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6] truncate">
                              {res.meta}
                            </div>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            {/* Simulated Role Switcher */}
            <div className="flex items-center gap-1.5 rounded-[11px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-2 sm:px-2.5 py-1.5 min-w-0">
              <UserCheck className="h-3.5 w-3.5 text-[#8C6730] dark:text-[#D2B17C] shrink-0" aria-hidden="true" />
              <label htmlFor="role-switcher" className="sr-only">
                Simulated Demo Role
              </label>
              <select
                id="role-switcher"
                value={activeUser.id}
                onChange={(e) => switchRole(e.target.value)}
                className="bg-transparent text-xs font-medium text-[#14283C] dark:text-[#F7F0E5] focus:outline-none cursor-pointer max-w-[148px] sm:max-w-none truncate"
              >
                {state.users.map((u) => (
                  <option key={u.id} value={u.id} className="bg-white dark:bg-[#121E2D]">
                    {u.roleLabel} · {u.name.split(' ')[0]}
                  </option>
                ))}
              </select>
            </div>

            {/* Notifications Drawer Trigger */}
            <button
              type="button"
              onClick={() => setNotifOpen(true)}
              aria-label={`Open notifications (${unreadNotificationsCount} unread)`}
              className="relative rounded-[11px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] p-2 text-[#14283C] dark:text-[#F7F0E5] hover:bg-[#EDF2F7] dark:hover:bg-[#1B2B40] cursor-pointer"
            >
              <Bell className="h-4 w-4" />
              {unreadNotificationsCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#B53636] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                  {unreadNotificationsCount}
                </span>
              )}
            </button>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              className="rounded-[11px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] p-2 text-[#14283C] dark:text-[#F7F0E5] hover:bg-[#EDF2F7] dark:hover:bg-[#1B2B40] cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Sign Out / Account Gateway */}
            <button
              type="button"
              onClick={() => void signOutWorkspace()}
              aria-label={authMode === 'google' ? 'Sign out of Google account' : 'Switch account or sign in'}
              title={authMode === 'google' ? `Signed in as ${googleAccount?.email ?? 'Google User'} — Click to sign out` : 'Return to Sign-In Gateway'}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-[11px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-2.5 py-2 text-xs font-medium text-[#14283C] dark:text-[#F7F0E5] hover:bg-[#EDF2F7] dark:hover:bg-[#1B2B40] cursor-pointer shrink-0"
            >
              <LogOut className="h-3.5 w-3.5 text-[#8C6730] dark:text-[#D2B17C]" aria-hidden="true" />
              <span className="hidden xl:inline">
                {authMode === 'google' ? 'Sign Out' : 'Account'}
              </span>
            </button>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-10 max-w-[1440px] w-full mx-auto">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={pathname}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile quick navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-16 border-t border-[#D5E0EC] dark:border-[#24364C] bg-white/88 dark:bg-[#0F1A2B]/90 backdrop-blur-xl grid grid-cols-4"
      >
        {mobileBottomItems.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'relative flex flex-col items-center justify-center gap-1 text-[11px] font-medium min-h-[44px] transition-colors',
                active
                  ? 'text-[#8C6730] dark:text-[#D2B17C]'
                  : 'text-[#475569] dark:text-[#9FB0C4]'
              )}
            >
              {active && (
                <motion.span
                  layoutId="mobileBottomNavActive"
                  transition={{ type: 'spring', stiffness: 420, damping: 35 }}
                  className="absolute top-0 inset-x-4 h-0.5 rounded-full bg-gradient-to-r from-[#9E7438] to-[#D2B17C]"
                  aria-hidden="true"
                />
              )}
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span className="truncate max-w-[76px]">{item.shortLabel}</span>
            </Link>
          );
        })}
      </nav>

      {/* Mobile Drawer Navigation */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="lg:hidden fixed inset-0 z-50 flex bg-[#070E18]/70 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation menu"
          >
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="w-72 max-w-[85vw] h-full bg-white/95 dark:bg-[#0F1A2B]/95 backdrop-blur-xl border-r border-[#DCE4EC] dark:border-[#24364C] flex flex-col"
            >
              <div className="h-16 px-4 flex items-center justify-between border-b border-[#DCE4EC] dark:border-[#24364C]">
                <div className="flex items-center gap-2">
                  <BrandLogoMark className="h-7 w-7" />
                  <span className="font-display text-sm font-bold">NEWMARKET ONE</span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-2 rounded-lg text-[#475569] dark:text-[#9FB0C4]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-3 space-y-1">
                {navItems.map((item) => {
                  const active = pathname === item.href;
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={cn(
                        'flex items-center gap-3 rounded-[12px] px-3 py-2.5 text-sm font-medium transition-colors',
                        active
                          ? 'bg-[#14283C] text-[#F7F0E5] dark:bg-[#1A2B3F] dark:text-[#D2B17C]'
                          : 'text-[#475569] dark:text-[#9FB0C4]'
                      )}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
              <div className="p-3 border-t border-[#DCE4EC] dark:border-[#24364C]">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    void signOutWorkspace();
                  }}
                  className="w-full flex items-center justify-between rounded-[12px] border border-[#DCE4EC] dark:border-[#24364C] px-3 py-2.5 text-xs font-medium text-[#14283C] dark:text-[#F7F0E5] hover:bg-[#EDF2F8] dark:hover:bg-[#19283D] cursor-pointer"
                >
                  <span>{authMode === 'google' ? 'Sign Out' : 'Switch Account / Login'}</span>
                  <LogOut className="h-4 w-4 text-[#8C6730] dark:text-[#D2B17C]" aria-hidden="true" />
                </button>
              </div>
            </motion.div>
            <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Actionable Notifications Drawer */}
      <Drawer
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        title="Actionable Notifications"
        subtitle={`Simulated in-app inbox for ${activeUser.roleLabel} (${activeUser.name})`}
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-[#475569] dark:text-[#9FB0C4]">
            <span>{unreadNotificationsCount} unread items</span>
            {unreadNotificationsCount > 0 && (
              <button
                type="button"
                onClick={markAllNotificationsRead}
                className="font-medium text-[#8C6730] dark:text-[#D2B17C] hover:underline cursor-pointer"
              >
                Mark all read
              </button>
            )}
          </div>

          {visibleNotifications.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#475569] dark:text-[#9FB0C4]">
              No pending notifications for this role scope.
            </div>
          ) : (
            <div className="space-y-3">
              {visibleNotifications.map((n) => (
                <div
                  key={n.id}
                  className={cn(
                    'rounded-[14px] border p-4 transition-colors',
                    n.read
                      ? 'border-[#DCE4EC] dark:border-[#24364C] bg-[#F5F7FA]/60 dark:bg-[#142234]/60 opacity-80'
                      : 'border-[#AD8551]/45 dark:border-[#D2B17C]/45 bg-white dark:bg-[#17263A]'
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <StatusLabel
                      tone={n.severity === 'urgent' ? 'coral' : n.severity === 'warning' ? 'amber' : 'blue'}
                      label={n.severity === 'urgent' ? 'Urgent' : n.severity === 'warning' ? 'Action' : 'Update'}
                    />
                    {!n.read && (
                      <button
                        type="button"
                        onClick={() => markNotificationRead(n.id)}
                        className="text-[11px] font-medium text-[#475569] dark:text-[#9FB0C4] hover:underline cursor-pointer"
                      >
                        Dismiss
                      </button>
                    )}
                  </div>
                  <h3 className="text-sm font-semibold text-[#14283C] dark:text-[#F7F0E5] mt-2">
                    {n.title}
                  </h3>
                  <p className="text-xs text-[#475569] dark:text-[#9FB0C4] mt-1">
                    {n.description}
                  </p>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="text-[11px] text-[#64748B] dark:text-[#7E92AA] tabular-nums">
                      Simulated delivery · SAST
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        markNotificationRead(n.id);
                        setNotifOpen(false);
                        router.push(n.linkHref);
                      }}
                      className="text-xs font-medium text-[#8C6730] dark:text-[#D2B17C] hover:underline cursor-pointer"
                    >
                      Open Workspace →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Drawer>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        navLinks={navItems.map((n) => ({ href: n.href, label: n.label, icon: n.icon }))}
      />
      <GuidedTour />
      <InteractiveOnboarding />
      <PersonaTransitionOverlay />
      <Toaster richColors theme={theme} position="bottom-right" />
    </div>
  );
}
