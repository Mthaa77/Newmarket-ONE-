'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  BellRing,
  Briefcase,
  Building2,
  CalendarClock,
  Check,
  Clock,
  Cloud,
  Database,
  ExternalLink,
  HardHat,
  Layers,
  Loader2,
  Lock,
  MapPin,
  Megaphone,
  Moon,
  Phone,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Store,
  Sun,
  UserCheck,
  Wrench,
  X as XIcon,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { formatSqm, formatZAR } from '@/lib/domain';
import {
  NEWMARKET_MANAGEMENT_CONTACTS,
  NEWMARKET_PRECINCT_DESTINATIONS,
  NEWMARKET_PROPERTY_FACTS,
} from '@/lib/newmarket-dossier';
import { useAppStore } from '@/lib/store';
import type { RoleId } from '@/lib/types';
import { cn } from '@/lib/utils';
import { AtriumHeroSvg } from '@/components/dashboard/AtriumHeroSvg';
import { BrandLogoMark, SurfaceCard } from '@/components/ui/primitives';

const MAJOR_ANCHORS = [
  { name: 'Checkers Hyper', shop: 'Shop 11', category: 'Grocery Anchor', note: 'Includes Checkers Medirite pharmacy' },
  { name: 'Builders Warehouse', shop: 'Shop 2', category: 'Hardware & DIY', note: 'Primary home-improvement anchor' },
  { name: "Food Lover's Market", shop: 'Shop 8', category: 'Fresh Grocery', note: 'Fresh produce & speciality foods' },
  { name: 'Dis-Chem', shop: 'Shop 9', category: 'Health & Pharmacy', note: 'Pharmacy, clinic & beauty anchor' },
  { name: 'Virgin Active', shop: 'Shop 1', category: 'Fitness Club', note: 'East wing health & wellness hub' },
  { name: 'Mr Price Home', shop: 'Shop 59', category: 'Home & Décor', note: '2,036 m² flagship (Moolman 2026)' },
  { name: 'Outdoor Warehouse', shop: 'Shop 25', category: 'Outdoor & Camping', note: 'West wing adventure anchor' },
  { name: 'Woolworths', shop: 'Shop 63', category: 'Fashion & Lifestyle', note: 'Curated Edit apparel format' },
] as const;

const ROLE_ICON_MAP: Record<RoleId, React.ComponentType<{ className?: string }>> = {
  centre_manager: Building2,
  store_manager: Store,
  marketing_lead: Sparkles,
  facilities_lead: Wrench,
  contractor: HardHat,
  finance_reviewer: BarChart3,
  leasing_officer: Briefcase,
  security_officer: ShieldAlert,
  executive: UserCheck,
};

type RoleFilterGroup = 'all' | 'management' | 'operations' | 'store_partner';
type PreviewLensId = 'command' | 'sla' | 'store';

const ROLE_GROUP_MAP: Record<RoleId, Exclude<RoleFilterGroup, 'all'>> = {
  centre_manager: 'management',
  executive: 'management',
  finance_reviewer: 'management',
  leasing_officer: 'management',
  facilities_lead: 'operations',
  marketing_lead: 'operations',
  security_officer: 'operations',
  store_manager: 'store_partner',
  contractor: 'store_partner',
};

const WORKFLOW_SHIFTS = [
  {
    domain: 'Maintenance & SLAs',
    before: 'Fault reports buried in WhatsApp threads until a store tenant escalates an overdue repair.',
    after: 'Automated 4h–24h SLA escalation sweeps notify Facilities and Contractors with photo verification.',
  },
  {
    domain: 'Centre Layout & GLA',
    before: 'Static PDF floorplans out of sync with active leases, refurbishments, and vacant inline bays.',
    after: 'Interactive 66-unit 2D/3D precinct twin displaying live occupancy, anchors, and open faults.',
  },
  {
    domain: 'Ex-VAT ZAR Turnover',
    before: 'Manual spreadsheet rollups that blur R0 filings with unsubmitted returns and expose store figures.',
    after: 'Audit-logged monthly ZAR returns separating missing filings from R0 and scoped strictly to Finance.',
  },
  {
    domain: 'Notices & Atrium Courts',
    before: 'Unverified bulk emails and calendar clashes across promotional courts and dining concourses.',
    after: 'Read-receipt store bulletins paired with overlap-checked court reservation rates in ZAR.',
  },
] as const;

export function LoginGateway() {
  const {
    state,
    kpis,
    slaAlerts,
    theme,
    toggleTheme,
    authLoading,
    authError,
    signInWithGoogle,
    enterDemoProfile,
  } = useAppStore();

  const prefersReducedMotion = useReducedMotion();
  const [roleSearch, setRoleSearch] = useState('');
  const [roleGroup, setRoleGroup] = useState<RoleFilterGroup>('all');
  const [activeLens, setActiveLens] = useState<PreviewLensId>('command');

  const quickLaunchUsers = useMemo(() => {
    const priorityOrder: RoleId[] = ['centre_manager', 'facilities_lead', 'store_manager'];
    return priorityOrder
      .map((role) => state.users.find((u) => u.role === role))
      .filter((u): u is NonNullable<typeof u> => Boolean(u));
  }, [state.users]);

  const filteredUsers = useMemo(() => {
    const q = roleSearch.trim().toLowerCase();
    return state.users.filter((u) => {
      if (roleGroup !== 'all' && ROLE_GROUP_MAP[u.role] !== roleGroup) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.roleLabel.toLowerCase().includes(q) ||
        u.department.toLowerCase().includes(q) ||
        u.scopeSummary.toLowerCase().includes(q)
      );
    });
  }, [state.users, roleSearch, roleGroup]);

  const launchByRole = (role: RoleId) => {
    const user = state.users.find((u) => u.role === role);
    enterDemoProfile(user?.id);
  };

  const previewLenses = useMemo(() => {
    const topAlert = slaAlerts[0] ?? null;
    const storeUnit = state.units.find((u) => u.unitCode === 'NM-035');
    return {
      command: {
        id: 'command' as const,
        shortTabLabel: '01 · Precinct',
        tabLabel: '01 · Precinct Command',
        imageSrc: '/images/newmarket-atrium-hero.jpg',
        imageAlt: 'Mall at Newmarket sunlit architectural glass atrium concourse',
        eyebrow: `${NEWMARKET_PROPERTY_FACTS.officialName} · ${formatSqm(NEWMARKET_PROPERTY_FACTS.publishedGlaSqm)} GLA`,
        headline: 'Alberton Digital Twin & Centre Operations',
        primaryMetricLabel: 'Unit Occupancy',
        primaryMetricValue: `${kpis.unitOccupancyPct ?? 0}%`,
        secondaryMetricLabel: 'Parking & Mapped Bays',
        secondaryMetricValue: `${NEWMARKET_PROPERTY_FACTS.freeParkingBays.toLocaleString('en-ZA')} Bays · ${kpis.occupiedUnits}/${kpis.totalRentableUnits} Units`,
        summary:
          'Anchored by Checkers Hyper, Builders Warehouse, Food Lover’s Market, Dis-Chem, Virgin Active, and Mr Price Home.',
        ctaLabel: 'Open Centre Manager Demo',
        ctaRole: 'centre_manager' as RoleId,
      },
      sla: {
        id: 'sla' as const,
        shortTabLabel: '02 · SLA Watch',
        tabLabel: '02 · SLA Escalation Watch',
        imageSrc: '/images/newmarket-concourse-dusk.jpg',
        imageAlt: 'Mall at Newmarket evening promenade and technical maintenance corridors',
        eyebrow: 'Automated SLA Monitor · 12h Lead Threshold',
        headline: topAlert
          ? `${topAlert.ticket.ticketNumber} · ${topAlert.ticket.title}`
          : `${kpis.openTicketsCount} Active Work Orders Monitored`,
        primaryMetricLabel: 'Escalated Alerts',
        primaryMetricValue: `${slaAlerts.length} Active`,
        secondaryMetricLabel: topAlert ? 'Nearest Deadline' : 'Overdue Queue',
        secondaryMetricValue: topAlert
          ? `${topAlert.evaluation.countdownLabel} · ${topAlert.ticket.locationLabel}`
          : `${kpis.overdueTicketsCount} Overdue`,
        summary:
          'Continuous sweeps compare ticket due timestamps against role lead hours, routing alerts to Facilities and Contractors before breach.',
        ctaLabel: 'Inspect Facilities & SLA Queue',
        ctaRole: 'facilities_lead' as RoleId,
      },
      store: {
        id: 'store' as const,
        shortTabLabel: '03 · Store Loop',
        tabLabel: '03 · Store NM-035 Portal',
        imageSrc: '/images/newmarket-court-activation.jpg',
        imageAlt: 'Mall at Newmarket promotional exhibition court and dining terrace',
        eyebrow: 'Tenant Mobile Loop · Mugg & Bean (Shop 36 · NM-035)',
        headline: 'Mugg & Bean — Submissions, Notices & Offers',
        primaryMetricLabel: 'Mapped Bay',
        primaryMetricValue: storeUnit ? `${storeUnit.unitCode} · ${formatSqm(storeUnit.areaSqm)}` : 'NM-035',
        secondaryMetricLabel: 'Reporting Integrity',
        secondaryMetricValue: `${kpis.reportingCompletionPct ?? 0}% Approved Ex-VAT`,
        summary:
          'Store Managers at Shop 36 submit fault photos, monthly ex-VAT ZAR sales, compliance certificates, and notice read receipts in seconds.',
        ctaLabel: 'Launch Store Manager Portal',
        ctaRole: 'store_manager' as RoleId,
      },
    };
  }, [kpis, slaAlerts, state.units]);

  const currentLens = previewLenses[activeLens];

  return (
    <div className="min-h-screen flex flex-col bg-transparent text-[#102033] dark:text-[#F7F0E5]">
      {/* Strict 3-Zone Sticky Top Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-[#D5E0EC]/85 dark:border-[#22344A]/85 bg-[#F6F8FC]/88 dark:bg-[#09121E]/88 backdrop-blur-xl">
        <div className="max-w-7xl w-full mx-auto h-16 px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-4">
          {/* Zone 1: Brand Wordmark */}
          <a href="#top" className="flex items-center gap-2.5 shrink-0 whitespace-nowrap">
            <BrandLogoMark className="h-8 w-8 shrink-0" />
            <span className="font-display text-sm sm:text-[15px] font-bold tracking-tight text-[#102033] dark:text-[#F7F0E5]">
              NEWMARKET ONE
            </span>
          </a>

          {/* Zone 2: Section Navigation Links */}
          <nav
            aria-label="Landing sections"
            className="hidden md:flex items-center gap-7 text-xs font-medium text-[#4A5B6E] dark:text-[#9CB0C6]"
          >
            <a
              href="#precinct"
              className="whitespace-nowrap shrink-0 hover:text-[#102033] dark:hover:text-[#F7F0E5] transition-colors"
            >
              Precinct &amp; Anchors
            </a>
            <a
              href="#capabilities"
              className="whitespace-nowrap shrink-0 hover:text-[#102033] dark:hover:text-[#F7F0E5] transition-colors"
            >
              Capabilities
            </a>
            <a
              href="#portals"
              className="whitespace-nowrap shrink-0 hover:text-[#102033] dark:hover:text-[#F7F0E5] transition-colors"
            >
              Role Portals
            </a>
            <a
              href="#cloud"
              className="whitespace-nowrap shrink-0 hover:text-[#102033] dark:hover:text-[#F7F0E5] transition-colors"
            >
              Architecture
            </a>
          </nav>

          {/* Zone 3: Single Primary CTA */}
          <button
            type="button"
            onClick={() => launchByRole('centre_manager')}
            className="inline-flex items-center gap-1.5 rounded-[11px] bg-gradient-to-b from-[#172B44] to-[#0E1E32] dark:from-[#E4C795] dark:to-[#C6A065] px-4 py-2 text-xs font-semibold text-[#F7F0E5] dark:text-[#09121E] shadow-sm hover:-translate-y-0.5 transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Launch Demo</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* SECTION 1: Editorial Hero & Interactive Live Precinct Showcase */}
        <section className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-10 pt-8 pb-10 sm:pt-12 sm:pb-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* Left Proposition & Primary Decision Block */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 space-y-6"
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8C6730] dark:text-[#D2B17C]">
                  Mall at Newmarket · Alberton · Carter Retail OS
                </p>
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
                  className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#D5E0EC] dark:border-[#2A4059] bg-white/85 dark:bg-[#101C2C]/85 px-2.5 py-1.5 text-[11px] font-medium text-[#4A5B6E] dark:text-[#9CB0C6] hover:text-[#102033] dark:hover:text-[#F7F0E5] hover:border-[#9E7438]/60 dark:hover:border-[#D2B17C]/60 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                >
                  {theme === 'dark' ? (
                    <>
                      <Sun className="h-3.5 w-3.5 text-[#D2B17C]" aria-hidden="true" />
                      <span>Light Theme</span>
                    </>
                  ) : (
                    <>
                      <Moon className="h-3.5 w-3.5 text-[#8C6730]" aria-hidden="true" />
                      <span>Dark Theme</span>
                    </>
                  )}
                </button>
              </div>

              <div className="space-y-4">
                <h1 className="font-display text-[clamp(2.3rem,4.1vw,3.65rem)] font-semibold leading-[1.04] tracking-tight text-[#102033] dark:text-[#F7F0E5]">
                  Every Unit, Fault &amp; Rand Aligned in One Precinct OS.
                </h1>
                <p className="text-sm sm:text-base text-[#4A5B6E] dark:text-[#A9BCD0] leading-relaxed max-w-xl">
                  Replace fragmented emails, PDF floorplans, and overdue fault chases at Mall at Newmarket with one role-scoped command platform — proposed by Kabelo Kadiaka &amp; Sihle Makama.
                </p>
              </div>

              {authError && (
                <div
                  role="alert"
                  className="rounded-[14px] border border-rose-500/35 bg-rose-500/10 px-4 py-3 flex items-start gap-2.5 text-xs text-rose-700 dark:text-rose-200"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{authError}</span>
                </div>
              )}

              {/* Primary CTA + Instant Demo Launch */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <button
                  type="button"
                  onClick={() => void signInWithGoogle()}
                  disabled={authLoading}
                  aria-label="Continue with Google"
                  className={cn(
                    'group flex-1 flex items-center justify-between gap-3 rounded-[14px] px-5 py-3.5 text-sm font-semibold transition-all duration-150 cursor-pointer',
                    'bg-gradient-to-b from-[#172B44] to-[#0E1E32] text-[#F7F0E5] hover:from-[#1E3756] hover:to-[#132842]',
                    'dark:from-[#E4C795] dark:to-[#C6A065] dark:text-[#09121E] dark:hover:from-[#EDD5AB] dark:hover:to-[#D2B17C]',
                    'shadow-[0_8px_24px_-6px_rgba(16,32,51,0.35)] dark:shadow-[0_8px_24px_-6px_rgba(210,177,124,0.38)]',
                    'hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-60 disabled:pointer-events-none'
                  )}
                >
                  <span className="flex items-center gap-3">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-white text-[#102033] font-display text-sm font-bold shadow-xs">
                      G
                    </span>
                    <span className="whitespace-nowrap">Continue with Google</span>
                  </span>
                  {authLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
                  ) : (
                    <ArrowRight
                      className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => launchByRole('centre_manager')}
                  className="inline-flex items-center justify-center gap-2 rounded-[14px] border border-[#D5E0EC] dark:border-[#2A4059] bg-white/88 dark:bg-[#101C2C]/88 px-5 py-3.5 text-sm font-semibold text-[#102033] dark:text-[#F7F0E5] hover:border-[#9E7438]/60 dark:hover:border-[#D2B17C]/60 hover:-translate-y-0.5 transition-all cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>Enter Centre Demo</span>
                  <ArrowRight className="h-4 w-4 text-[#8C6730] dark:text-[#D2B17C]" aria-hidden="true" />
                </button>
              </div>

              {/* Instant Priority Persona Row (Single-Elevation, Hairline Top) */}
              <div className="pt-4 border-t border-[#D5E0EC] dark:border-[#22344A] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#4A5B6E] dark:text-[#9CB0C6]">
                    1-Click Persona Preview (No Sign-Up)
                  </span>
                  <a
                    href="#portals"
                    className="text-[11px] font-semibold text-[#8C6730] dark:text-[#D2B17C] hover:underline whitespace-nowrap"
                  >
                    All {state.users.length} Portals →
                  </a>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {quickLaunchUsers.map((user) => {
                    const RoleIcon = ROLE_ICON_MAP[user.role] ?? Megaphone;
                    return (
                      <button
                        key={user.id}
                        type="button"
                        onClick={() => enterDemoProfile(user.id)}
                        aria-label={`Enter demo as ${user.roleLabel} (${user.name})`}
                        className="group text-left rounded-[13px] border border-[#D5E0EC] dark:border-[#24364C] bg-white/85 dark:bg-[#101C2C]/85 px-3 py-2.5 hover:border-[#9E7438]/60 dark:hover:border-[#D2B17C]/60 hover:-translate-y-0.5 transition-all duration-150 cursor-pointer flex items-center gap-2.5"
                      >
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-[8px] bg-[#9E7438]/12 dark:bg-[#D2B17C]/15 text-[#8C6730] dark:text-[#D2B17C] shrink-0">
                          <RoleIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="text-[10px] font-semibold text-[#8C6730] dark:text-[#D2B17C] leading-tight">
                            {user.roleLabel}
                          </div>
                          <div className="text-[11.5px] font-semibold text-[#102033] dark:text-[#F7F0E5] leading-tight mt-0.5">
                            {user.name}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.div>

            {/* Right Interactive Live Precinct Preview Frame */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6"
            >
              <div className="rounded-[24px] border border-[#D5E0EC] dark:border-[#2A4059] bg-white/88 dark:bg-[#101C2C]/88 backdrop-blur-xl shadow-[0_20px_50px_-22px_rgba(16,32,51,0.22)] dark:shadow-[0_22px_54px_-18px_rgba(0,0,0,0.65)] overflow-hidden">
                {/* Interactive Preview Lens Tabs */}
                <div
                  role="tablist"
                  aria-label="Live precinct preview lenses"
                  className="grid grid-cols-3 border-b border-[#D5E0EC] dark:border-[#22344A] bg-[#F1F5FA]/90 dark:bg-[#0B1523]/90 p-1.5 gap-1"
                >
                  {(['command', 'sla', 'store'] as const).map((lensId) => {
                    const lens = previewLenses[lensId];
                    const selected = activeLens === lensId;
                    return (
                      <button
                        key={lensId}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => setActiveLens(lensId)}
                        className={cn(
                          'rounded-[10px] px-2 py-2 text-[11px] font-semibold transition-all cursor-pointer text-center whitespace-nowrap',
                          selected
                            ? 'bg-[#102033] text-[#F7F0E5] dark:bg-[#D2B17C] dark:text-[#09121E] shadow-xs'
                            : 'text-[#4A5B6E] dark:text-[#9CB0C6] hover:text-[#102033] dark:hover:text-[#F7F0E5]'
                        )}
                      >
                        <span className="sm:hidden">{lens.shortTabLabel}</span>
                        <span className="hidden sm:inline">{lens.tabLabel}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Dynamic Architectural Photograph + Overlay */}
                <div className="relative aspect-16/9 w-full overflow-hidden bg-[#0B1523]">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={currentLens.id}
                      initial={prefersReducedMotion ? false : { opacity: 0.35, scale: 1.015 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={prefersReducedMotion ? undefined : { opacity: 0.35 }}
                      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute inset-0"
                    >
                      <Image
                        src={currentLens.imageSrc}
                        alt={currentLens.imageAlt}
                        fill
                        priority
                        sizes="(max-width: 1024px) 100vw, 640px"
                        referrerPolicy="no-referrer"
                        className="object-cover"
                      />
                    </motion.div>
                  </AnimatePresence>
                  <div className="absolute inset-0 bg-gradient-to-t from-[#09121E]/92 via-[#09121E]/32 to-[#09121E]/10" />
                  <AtriumHeroSvg className="absolute inset-0 w-full h-full opacity-25 text-[#F7F0E5] pointer-events-none" />

                  <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6 flex flex-col gap-1.5 text-[#F7F0E5]">
                    <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#E6C792]">
                      {currentLens.eyebrow}
                    </div>
                    <div className="font-display text-lg sm:text-xl font-semibold leading-snug">
                      {currentLens.headline}
                    </div>
                  </div>
                </div>

                {/* Grounded Live Demo Metrics Readout (Hairline Split, No Nested Boxes) */}
                <div className="p-5 sm:p-6 space-y-4">
                  <div className="grid grid-cols-2 gap-4 pb-4 border-b border-[#D5E0EC] dark:border-[#22344A]">
                    <div>
                      <div className="text-[11px] font-medium text-[#4A5B6E] dark:text-[#9CB0C6]">
                        {currentLens.primaryMetricLabel}
                      </div>
                      <div className="font-display text-xl sm:text-2xl font-semibold tabular-nums text-[#8C6730] dark:text-[#D2B17C] mt-0.5">
                        {currentLens.primaryMetricValue}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] font-medium text-[#4A5B6E] dark:text-[#9CB0C6]">
                        {currentLens.secondaryMetricLabel}
                      </div>
                      <div className="font-display text-sm sm:text-base font-semibold tabular-nums text-[#102033] dark:text-[#F7F0E5] mt-1">
                        {currentLens.secondaryMetricValue}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <p className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6] leading-relaxed">
                      {currentLens.summary}
                    </p>
                    <button
                      type="button"
                      onClick={() => launchByRole(currentLens.ctaRole)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8C6730] dark:text-[#D2B17C] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span>{currentLens.ctaLabel}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Grounded 4-Metric Centre Baseline Strip (Real Property Scale + Operational Demo) */}
          <div className="mt-10 pt-6 border-t border-[#D5E0EC] dark:border-[#22344A] grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <div className="text-[11px] font-medium text-[#4A5B6E] dark:text-[#9CB0C6]">
                Published Retail Scale
              </div>
              <div className="font-display text-2xl font-semibold tabular-nums mt-0.5">
                {formatSqm(NEWMARKET_PROPERTY_FACTS.publishedGlaSqm)}
              </div>
              <div className="text-xs text-[#64748B] dark:text-[#8DA2BA] mt-0.5 tabular-nums">
                {NEWMARKET_PROPERTY_FACTS.freeParkingBays.toLocaleString('en-ZA')} free parking bays · Opened {NEWMARKET_PROPERTY_FACTS.openedDate}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-medium text-[#4A5B6E] dark:text-[#9CB0C6]">
                Store Directory &amp; Bays
              </div>
              <div className="font-display text-2xl font-semibold tabular-nums mt-0.5">
                {NEWMARKET_PROPERTY_FACTS.directoryEntriesCount} Stores / {kpis.totalRentableUnits} Bays
              </div>
              <div className="text-xs text-[#64748B] dark:text-[#8DA2BA] mt-0.5 tabular-nums">
                {kpis.occupiedUnits} active · {kpis.vacantUnits} vacant or fit-out ({kpis.unitOccupancyPct ?? 0}%)
              </div>
            </div>
            <div>
              <div className="text-[11px] font-medium text-[#4A5B6E] dark:text-[#9CB0C6]">
                Approved Ex-VAT Turnover (Demo)
              </div>
              <div className="font-display text-2xl font-semibold tabular-nums text-[#8C6730] dark:text-[#D2B17C] mt-0.5">
                {formatZAR(kpis.approvedTurnoverCents)}
              </div>
              <div className="text-xs text-[#64748B] dark:text-[#8DA2BA] mt-0.5 tabular-nums">
                {kpis.reportingCompletionPct ?? 0}% returns verified for period
              </div>
            </div>
            <div>
              <div className="text-[11px] font-medium text-[#4A5B6E] dark:text-[#9CB0C6]">
                Core Trading Hours
              </div>
              <div className="font-display text-2xl font-semibold tabular-nums mt-0.5">
                09:00 – 18:00
              </div>
              <div className="text-xs text-[#64748B] dark:text-[#8DA2BA] mt-0.5 tabular-nums">
                Mon–Fri · Sat 09:00–17:00 · Sun &amp; PH 09:00–15:00
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 1B: Published Centre Profile, Anchor Mix & Precinct Directory */}
        <section
          id="precinct"
          className="border-t border-[#D5E0EC]/85 dark:border-[#22344A]/85 py-14 sm:py-16"
        >
          <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-10 space-y-8">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div className="max-w-2xl space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8C6730] dark:text-[#D2B17C]">
                  Alberton Flagship Dossier · Retrieved 27 Nov 2026
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#102033] dark:text-[#F7F0E5]">
                  Real Mall at Newmarket tenants, centre leadership &amp; precinct scope.
                </h2>
              </div>
              <a
                href={NEWMARKET_PROPERTY_FACTS.websiteUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8C6730] dark:text-[#D2B17C] hover:underline shrink-0"
              >
                <span>Official Mall at Newmarket Directory</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left 7 Cols: Flagship Anchor Line-Up + Wider Precinct Boundary */}
              <div className="lg:col-span-7 space-y-5">
                <SurfaceCard glass className="p-6 space-y-4">
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#D5E0EC]/80 dark:border-[#22344A]">
                    <div>
                      <h3 className="font-display text-base font-semibold text-[#102033] dark:text-[#F7F0E5]">
                        Flagship Anchor &amp; Major Tenant Mix
                      </h3>
                      <p className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6]">
                        All 72 public store listings mapped across 66 physical shop bays inside the enclosed &amp; external wings.
                      </p>
                    </div>
                    <span className="font-mono text-[11px] font-semibold text-[#8C6730] dark:text-[#D2B17C] shrink-0">
                      8 Anchors
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3.5">
                    {MAJOR_ANCHORS.map((anchor) => (
                      <div
                        key={anchor.name}
                        className="flex items-start justify-between gap-3 pb-3 border-b border-[#D5E0EC]/65 dark:border-[#22344A]/80"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[#102033] dark:text-[#F7F0E5]">
                            {anchor.name}
                          </div>
                          <div className="text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6] truncate">
                            {anchor.category} · {anchor.note}
                          </div>
                        </div>
                        <span className="font-mono-tabular text-[11px] font-semibold text-[#8C6730] dark:text-[#D2B17C] shrink-0">
                          {anchor.shop}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Broader Precinct Distinction */}
                  <div className="pt-2 space-y-2">
                    <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#4A5B6E] dark:text-[#9CB0C6]">
                      Wider {NEWMARKET_PROPERTY_FACTS.precinctLandHa} ha Newmarket Park Precinct (Excluded from Mall GLA)
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                      {NEWMARKET_PRECINCT_DESTINATIONS.slice(0, 4).map((dest) => (
                        <div key={dest.name} className="text-[#4A5B6E] dark:text-[#9CB0C6]">
                          <strong className="font-semibold text-[#102033] dark:text-[#F7F0E5]">
                            {dest.name}:
                          </strong>{' '}
                          {dest.role}
                        </div>
                      ))}
                    </div>
                  </div>
                </SurfaceCard>
              </div>

              {/* Right 5 Cols: Centre Profile, Trading Hours & Management Directory */}
              <div className="lg:col-span-5">
                <SurfaceCard glass className="p-6 space-y-5">
                  <div className="space-y-2.5 pb-4 border-b border-[#D5E0EC]/80 dark:border-[#22344A]">
                    <h3 className="font-display text-base font-semibold text-[#102033] dark:text-[#F7F0E5]">
                      Centre Facts &amp; Governance
                    </h3>
                    <div className="flex items-start gap-2 text-xs text-[#4A5B6E] dark:text-[#9CB0C6]">
                      <MapPin className="h-4 w-4 text-[#8C6730] dark:text-[#D2B17C] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>
                        {NEWMARKET_PROPERTY_FACTS.address} ({NEWMARKET_PROPERTY_FACTS.gpsDisplay})
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-[#4A5B6E] dark:text-[#9CB0C6] tabular-nums">
                      <Phone className="h-4 w-4 text-[#8C6730] dark:text-[#D2B17C] shrink-0" aria-hidden="true" />
                      <span>
                        Reception {NEWMARKET_PROPERTY_FACTS.receptionPhone} · Expanded {NEWMARKET_PROPERTY_FACTS.expandedDate}
                      </span>
                    </div>
                    <div className="flex items-start gap-2 text-xs text-[#4A5B6E] dark:text-[#9CB0C6]">
                      <Clock className="h-4 w-4 text-[#8C6730] dark:text-[#D2B17C] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>
                        Mon–Fri 09:00–18:00 · Sat 09:00–17:00 · Sun &amp; PH 09:00–15:00
                      </span>
                    </div>
                    <p className="text-[11px] text-[#64748B] dark:text-[#8DA2BA]">
                      Partners: {NEWMARKET_PROPERTY_FACTS.developmentPartners}
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8C6730] dark:text-[#D2B17C]">
                      Published Management &amp; Leasing Contacts
                    </div>
                    <div className="space-y-2.5">
                      {NEWMARKET_MANAGEMENT_CONTACTS.map((contact) => (
                        <div
                          key={contact.email}
                          className="flex items-center justify-between gap-3 text-xs pb-2.5 border-b border-[#D5E0EC]/65 dark:border-[#22344A]/80 last:border-0 last:pb-0"
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-[#102033] dark:text-[#F7F0E5]">
                              {contact.name}
                            </div>
                            <div className="text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6]">
                              {contact.role}
                            </div>
                          </div>
                          <div className="text-right tabular-nums shrink-0">
                            <div className="font-medium text-[#102033] dark:text-[#F7F0E5]">
                              {contact.phone}
                            </div>
                            <div className="text-[11px] text-[#64748B] dark:text-[#8DA2BA]">
                              {contact.email}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </SurfaceCard>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: Persuasive Operational Transformation (Before vs. With NEWMARKET ONE) */}
        <section
          id="transformation"
          className="border-t border-[#D5E0EC]/85 dark:border-[#22344A]/85 bg-white/50 dark:bg-[#0B1523]/60 py-14 sm:py-16"
        >
          <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-10 space-y-8">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div className="max-w-2xl space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8C6730] dark:text-[#D2B17C]">
                  The Operational Case
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#102033] dark:text-[#F7F0E5]">
                  Why Mall at Newmarket outgrows disconnected spreadsheets and chat threads.
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-[#4A5B6E] dark:text-[#9CB0C6] max-w-md">
                Every workflow below runs live inside this interactive prototype with pre-seeded Alberton records.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {WORKFLOW_SHIFTS.map((item) => (
                <SurfaceCard key={item.domain} glass className="p-6 space-y-4">
                  <div className="font-display text-base font-semibold text-[#102033] dark:text-[#F7F0E5]">
                    {item.domain}
                  </div>
                  <div className="space-y-3 pt-3 border-t border-[#D5E0EC]/80 dark:border-[#22344A]">
                    <div className="flex items-start gap-2.5 text-xs text-[#64748B] dark:text-[#8DA2BA] leading-relaxed">
                      <XIcon className="h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>
                        <strong className="font-semibold text-[#4A5B6E] dark:text-[#9CB0C6]">Legacy:</strong>{' '}
                        {item.before}
                      </span>
                    </div>
                    <div className="flex items-start gap-2.5 text-xs text-[#102033] dark:text-[#F7F0E5] leading-relaxed">
                      <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>
                        <strong className="font-semibold text-[#8C6730] dark:text-[#D2B17C]">NEWMARKET ONE:</strong>{' '}
                        {item.after}
                      </span>
                    </div>
                  </div>
                </SurfaceCard>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 3: Asymmetric Capabilities Bento Showcase */}
        <section
          id="capabilities"
          className="border-t border-[#D5E0EC]/85 dark:border-[#22344A]/85 py-14 sm:py-16"
        >
          <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-10 space-y-8">
            <div className="max-w-2xl space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8C6730] dark:text-[#D2B17C]">
                Operational Architecture
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#102033] dark:text-[#F7F0E5]">
                Four coordinated workspaces engineered for South African retail centres.
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Bento Card 01 (Wide with Dusk Promenade Photo) */}
              <SurfaceCard glass className="lg:col-span-7 overflow-hidden p-0">
                <div className="flex flex-col sm:flex-row h-full">
                  <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between gap-5">
                    <div className="space-y-2.5">
                      <div className="flex items-center gap-2 text-xs font-mono text-[#8C6730] dark:text-[#D2B17C]">
                        <BellRing className="h-4 w-4" aria-hidden="true" />
                        <span>01. Automated Maintenance SLA Engine</span>
                      </div>
                      <h3 className="font-display text-xl font-semibold text-[#102033] dark:text-[#F7F0E5]">
                        Catch approaching work-order deadlines before breaches happen.
                      </h3>
                      <p className="text-xs sm:text-sm text-[#4A5B6E] dark:text-[#9CB0C6] leading-relaxed">
                        Continuous SLA sweeps evaluate open tickets against configurable 4h–24h warning thresholds, firing role-scoped dashboard banners, notification drawer items, and contractor verification queues.
                      </p>
                    </div>
                    <div>
                      <button
                        type="button"
                        onClick={() => launchByRole('facilities_lead')}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8C6730] dark:text-[#D2B17C] hover:underline cursor-pointer"
                      >
                        <span>Open Facilities &amp; SLA Queue ({slaAlerts.length} Active Alerts)</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  <div className="relative sm:w-56 lg:w-64 min-h-[210px] sm:min-h-full bg-[#101C2C] shrink-0">
                    <Image
                      src="/images/newmarket-concourse-dusk.jpg"
                      alt="Evening illuminated Newmarket retail promenade"
                      fill
                      sizes="(max-width: 640px) 100vw, 260px"
                      referrerPolicy="no-referrer"
                      className="object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#09121E]/75 via-transparent to-transparent" />
                  </div>
                </div>
              </SurfaceCard>

              {/* Bento Card 02 */}
              <SurfaceCard glass className="lg:col-span-5 p-6 sm:p-7 flex flex-col justify-between gap-5">
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-mono text-[#8C6730] dark:text-[#D2B17C]">
                    <Layers className="h-4 w-4" aria-hidden="true" />
                    <span>02. 3D Mall Digital Twin</span>
                  </div>
                  <h3 className="font-display text-xl font-semibold text-[#102033] dark:text-[#F7F0E5]">
                    {kpis.totalRentableUnits} units mapped across Checkers Hyper, Builders &amp; Dining wings.
                  </h3>
                  <p className="text-xs sm:text-sm text-[#4A5B6E] dark:text-[#9CB0C6] leading-relaxed">
                    Inspect live occupancy overlays, open maintenance flags, and {kpis.vacantUnits} vacant or fit-out GLA opportunities on an interactive 2D/3D schematic plan.
                  </p>
                </div>
                <div>
                  <button
                    type="button"
                    onClick={() => launchByRole('leasing_officer')}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8C6730] dark:text-[#D2B17C] hover:underline cursor-pointer"
                  >
                    <span>Explore as Leasing Officer</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </SurfaceCard>

              {/* Bento Card 03 */}
              <SurfaceCard glass className="lg:col-span-5 p-6 sm:p-7 flex flex-col justify-between gap-5">
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-mono text-[#8C6730] dark:text-[#D2B17C]">
                    <BarChart3 className="h-4 w-4" aria-hidden="true" />
                    <span>03. ZAR Turnover &amp; Footfall</span>
                  </div>
                  <h3 className="font-display text-xl font-semibold text-[#102033] dark:text-[#F7F0E5]">
                    Confidential ex-VAT returns with strict data integrity.
                  </h3>
                  <p className="text-xs sm:text-sm text-[#4A5B6E] dark:text-[#9CB0C6] leading-relaxed">
                    Missing store returns ({kpis.reportingMissingCount} currently pending) are flagged separately from zero-turnover filings and hidden from non-finance roles automatically.
                  </p>
                </div>
                <div>
                  <button
                    type="button"
                    onClick={() => launchByRole('finance_reviewer')}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8C6730] dark:text-[#D2B17C] hover:underline cursor-pointer"
                  >
                    <span>Review Turnover as Finance</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </SurfaceCard>

              {/* Bento Card 04 (Wide with Court Activation Photo) */}
              <SurfaceCard glass className="lg:col-span-7 overflow-hidden p-0">
                <div className="flex flex-col sm:flex-row h-full">
                  <div className="relative sm:w-56 lg:w-64 min-h-[210px] sm:min-h-full bg-[#101C2C] shrink-0">
                    <Image
                      src="/images/newmarket-court-activation.jpg"
                      alt="Mall at Newmarket promotional exhibition court and dining terrace"
                      fill
                      sizes="(max-width: 640px) 100vw, 260px"
                      referrerPolicy="no-referrer"
                      className="object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#09121E]/75 via-transparent to-transparent" />
                  </div>
                  <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between gap-5">
                    <div className="space-y-2.5">
                      <div className="flex items-center gap-2 text-xs font-mono text-[#8C6730] dark:text-[#D2B17C]">
                        <Store className="h-4 w-4" aria-hidden="true" />
                        <span>04. Store Portal, Notices &amp; Exhibitions</span>
                      </div>
                      <h3 className="font-display text-xl font-semibold text-[#102033] dark:text-[#F7F0E5]">
                        Thumb-friendly store loops &amp; overlap-free Atrium bookings.
                      </h3>
                      <p className="text-xs sm:text-sm text-[#4A5B6E] dark:text-[#9CB0C6] leading-relaxed">
                        Mugg &amp; Bean (Shop 36 · NM-035) managers submit fault photos, campaign offers, compliance documents, and notice read receipts alongside ZAR Courts 1–4 scheduling.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-5">
                      <button
                        type="button"
                        onClick={() => launchByRole('store_manager')}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8C6730] dark:text-[#D2B17C] hover:underline cursor-pointer"
                      >
                        <span>Enter Store Manager (Mugg &amp; Bean)</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => launchByRole('marketing_lead')}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4A5B6E] dark:text-[#9CB0C6] hover:text-[#102033] dark:hover:text-[#F7F0E5] hover:underline cursor-pointer"
                      >
                        <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Marketing &amp; Courts</span>
                      </button>
                    </div>
                  </div>
                </div>
              </SurfaceCard>
            </div>
          </div>
        </section>

        {/* SECTION 4: Interactive 9-Role Portal Explorer */}
        <section
          id="portals"
          className="border-t border-[#D5E0EC]/85 dark:border-[#22344A]/85 bg-white/50 dark:bg-[#0B1523]/60 py-14 sm:py-16"
        >
          <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-10 space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8C6730] dark:text-[#D2B17C]">
                  Role-Based Access Explorer
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#102033] dark:text-[#F7F0E5]">
                  Experience every Mall at Newmarket stakeholder view
                </h2>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <div className="inline-flex rounded-[11px] border border-[#D5E0EC] dark:border-[#2A4059] bg-white/85 dark:bg-[#101C2C]/85 p-1">
                  {(
                    [
                      { id: 'all', label: 'All (9)' },
                      { id: 'management', label: 'Management' },
                      { id: 'operations', label: 'Operations' },
                      { id: 'store_partner', label: 'Store & Partner' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setRoleGroup(tab.id)}
                      className={cn(
                        'rounded-[8px] px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap',
                        roleGroup === tab.id
                          ? 'bg-[#13263B] text-[#F7F0E5] dark:bg-[#D2B17C] dark:text-[#09121E]'
                          : 'text-[#4A5B6E] dark:text-[#9CB0C6] hover:text-[#102033] dark:hover:text-[#F7F0E5]'
                      )}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="relative w-full sm:w-56">
                  <Search
                    className="h-3.5 w-3.5 text-[#64748B] dark:text-[#8DA2BA] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={roleSearch}
                    onChange={(e) => setRoleSearch(e.target.value)}
                    placeholder="Filter personas..."
                    aria-label="Filter demo profiles"
                    className="w-full rounded-[11px] border border-[#D5E0EC] dark:border-[#2A4059] bg-white/88 dark:bg-[#0D1624]/88 pl-8 pr-3 py-2 text-xs text-[#102033] dark:text-[#F7F0E5] placeholder:text-[#64748B]"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredUsers.map((user) => {
                const RoleIcon = ROLE_ICON_MAP[user.role] ?? Megaphone;
                const isFlagship = user.role === 'centre_manager';
                return (
                  <button
                    key={user.id}
                    type="button"
                    onClick={() => enterDemoProfile(user.id)}
                    aria-label={`Enter demo as ${user.roleLabel} (${user.name})`}
                    className={cn(
                      'group text-left rounded-[18px] border p-5 transition-all duration-150 cursor-pointer flex flex-col justify-between gap-4 hover:-translate-y-0.5',
                      isFlagship
                        ? 'border-[#9E7438]/65 dark:border-[#D2B17C]/65 bg-[#FBF7EF]/95 dark:bg-[#152438]/95 shadow-sm'
                        : 'border-[#D5E0EC] dark:border-[#24364C] bg-white/85 dark:bg-[#101C2C]/88 hover:border-[#9E7438]/55 dark:hover:border-[#D2B17C]/55'
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-[11px] bg-[#9E7438]/12 dark:bg-[#D2B17C]/15 text-[#8C6730] dark:text-[#D2B17C]">
                        <RoleIcon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="text-[11px] font-medium text-[#64748B] dark:text-[#8DA2BA]">
                        {user.department}
                      </span>
                    </div>

                    <div className="space-y-1 min-w-0">
                      <div className="text-xs font-semibold text-[#8C6730] dark:text-[#D2B17C]">
                        {user.roleLabel}
                      </div>
                      <div className="font-display text-base font-semibold text-[#102033] dark:text-[#F7F0E5]">
                        {user.name}
                      </div>
                      <p className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6] leading-relaxed">
                        {user.scopeSummary}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[#D5E0EC]/75 dark:border-[#22344A] flex items-center justify-between text-xs font-semibold text-[#102033] dark:text-[#F7F0E5]">
                      <span>Launch Portal</span>
                      <ArrowRight
                        className="h-3.5 w-3.5 text-[#8C6730] dark:text-[#D2B17C] group-hover:translate-x-0.5 transition-transform"
                        aria-hidden="true"
                      />
                    </div>
                  </button>
                );
              })}
            </div>

            {filteredUsers.length === 0 && (
              <div className="rounded-[16px] border border-dashed border-[#D5E0EC] dark:border-[#2A4059] py-10 text-center text-xs text-[#4A5B6E] dark:text-[#9CB0C6]">
                No demo profiles match &ldquo;{roleSearch}&rdquo;.
              </div>
            )}
          </div>
        </section>

        {/* SECTION 5: Executive Proposal, Cloud Readiness & Final Decision Strip */}
        <section
          id="cloud"
          className="border-t border-[#D5E0EC]/85 dark:border-[#22344A]/85 py-14 sm:py-16"
        >
          <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-10 space-y-10">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#102033] dark:text-[#F7F0E5]">
                  <Cloud className="h-4 w-4 text-[#8C6730] dark:text-[#D2B17C]" aria-hidden="true" />
                  <span>Google Sign-In &amp; Firestore Sync</span>
                </div>
                <p className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6] leading-relaxed">
                  Authenticate via Google SSO to persist workspace preferences and operational records to Firestore (<span className="font-mono">europe-west2</span>).
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#102033] dark:text-[#F7F0E5]">
                  <Database className="h-4 w-4 text-[#8C6730] dark:text-[#D2B17C]" aria-hidden="true" />
                  <span>AWS Cape Town Adapter Blueprint</span>
                </div>
                <p className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6] leading-relaxed">
                  Cleanly isolated service adapters architected for future migration to <span className="font-mono">af-south-1</span> Cognito, Aurora PostgreSQL, and S3 object storage.
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#102033] dark:text-[#F7F0E5]">
                  <ShieldCheck className="h-4 w-4 text-[#8C6730] dark:text-[#D2B17C]" aria-hidden="true" />
                  <span>POPIA-Aligned Role &amp; PII Boundaries</span>
                </div>
                <p className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6] leading-relaxed">
                  Synthetic demonstration data only. Store Managers, Contractors, and Centre executives remain strictly isolated to permitted modules and records.
                </p>
              </div>
            </div>

            {/* Closing Executive Proposal Banner */}
            <SurfaceCard glass className="p-6 sm:p-8">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="space-y-1.5 max-w-2xl">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8C6730] dark:text-[#D2B17C]">
                    Carter Retail OS · Proposal by Kabelo Kadiaka &amp; Sihle Makama
                  </p>
                  <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#102033] dark:text-[#F7F0E5]">
                    Ready to walk through Mall at Newmarket operations live?
                  </h2>
                  <p className="text-xs sm:text-sm text-[#4A5B6E] dark:text-[#9CB0C6]">
                    Sign in with Google for synced cloud operations or step directly into the Centre Manager Command Centre.
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => void signInWithGoogle()}
                    disabled={authLoading}
                    className="inline-flex items-center justify-center gap-2 rounded-[12px] border border-[#D5E0EC] dark:border-[#2A4059] bg-white/90 dark:bg-[#101C2C]/90 px-4 py-2.5 text-xs font-semibold text-[#102033] dark:text-[#F7F0E5] hover:border-[#9E7438]/60 dark:hover:border-[#D2B17C]/60 cursor-pointer whitespace-nowrap"
                  >
                    <span>Continue with Google</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => launchByRole('centre_manager')}
                    className="inline-flex items-center justify-center gap-2 rounded-[12px] bg-gradient-to-b from-[#172B44] to-[#0E1E32] dark:from-[#E4C795] dark:to-[#C6A065] px-5 py-2.5 text-xs font-semibold text-[#F7F0E5] dark:text-[#09121E] shadow-sm hover:-translate-y-0.5 transition-all cursor-pointer whitespace-nowrap"
                  >
                    <span>Launch Centre Manager</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </SurfaceCard>
          </div>
        </section>
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#D5E0EC]/80 dark:border-[#22344A]/80 py-6 px-4 sm:px-6 lg:px-10">
        <div className="max-w-7xl w-full mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-[#64748B] dark:text-[#7E92AA]">
          <div className="flex items-center gap-2">
            <Lock className="h-3.5 w-3.5 text-[#8C6730] dark:text-[#D2B17C]" aria-hidden="true" />
            <span>NEWMARKET ONE · Public Store Directory + Synthetic Operational Demo (26 Nov 2026 SAST)</span>
          </div>
          <span>Proposed by Kabelo Kadiaka &amp; Sihle Makama · Carter Retail OS</span>
        </div>
      </footer>
    </div>
  );
}
