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
  Clock,
  Cloud,
  Database,
  ExternalLink,
  HardHat,
  Layers,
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
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { formatSqm, formatZAR } from '@/lib/domain';
import {
  NEWMARKET_MANAGEMENT_CONTACTS,
  NEWMARKET_PRECINCT_DESTINATIONS,
  NEWMARKET_PROPERTY_FACTS,
} from '@/lib/newmarket-dossier';
import { useAppStore } from '@/lib/store';
import type { RoleId } from '@/lib/types';
import { cn } from '@/lib/utils';
import { BrandLogoMark, SurfaceCard } from '@/components/ui/primitives';
import { LandingHeroStage } from './LandingHeroStage';
import { SignInModal } from './SignInModal';

type AnchorCategoryFilter = 'all' | 'grocery_health' | 'home_outdoor' | 'fashion_fitness';

interface FlagshipAnchor {
  name: string;
  shop: string;
  category: string;
  filterGroup: Exclude<AnchorCategoryFilter, 'all'>;
  note: string;
}

const MAJOR_ANCHORS: FlagshipAnchor[] = [
  {
    name: 'Checkers Hyper',
    shop: 'Shop 11',
    category: 'Grocery Anchor',
    filterGroup: 'grocery_health',
    note: 'Full-line hypermarket with co-located Checkers Medirite pharmacy',
  },
  {
    name: 'Builders Warehouse',
    shop: 'Shop 2',
    category: 'Hardware & DIY',
    filterGroup: 'home_outdoor',
    note: 'Primary regional home-improvement and trade yard anchor',
  },
  {
    name: "Food Lover's Market",
    shop: 'Shop 8',
    category: 'Fresh Grocery',
    filterGroup: 'grocery_health',
    note: 'Fresh produce theatre, bakery, and speciality food hall',
  },
  {
    name: 'Dis-Chem',
    shop: 'Shop 9',
    category: 'Health & Pharmacy',
    filterGroup: 'grocery_health',
    note: 'Dispensary, wellness clinic, and beauty department anchor',
  },
  {
    name: 'Virgin Active',
    shop: 'Shop 1',
    category: 'Fitness Club',
    filterGroup: 'fashion_fitness',
    note: 'East wing health, aquatic, and athletic training flagship',
  },
  {
    name: 'Mr Price Home',
    shop: 'Shop 59',
    category: 'Home & Décor',
    filterGroup: 'home_outdoor',
    note: '2,036 m² homeware flagship (Moolman 2026 tenant relocation)',
  },
  {
    name: 'Outdoor Warehouse',
    shop: 'Shop 25',
    category: 'Outdoor & Camping',
    filterGroup: 'home_outdoor',
    note: 'West wing adventure, camping, and expedition equipment',
  },
  {
    name: 'Woolworths',
    shop: 'Shop 63',
    category: 'Fashion & Lifestyle',
    filterGroup: 'fashion_fitness',
    note: 'Curated Edit apparel, beauty, and lifestyle format',
  },
];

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

type RoleFilterGroup = 'all' | 'published_leadership' | 'operations_sandbox';

const WORKFLOW_SHIFTS = [
  {
    index: '01',
    domain: 'Maintenance & SLAs',
    before:
      'Fault reports buried in WhatsApp threads until a store tenant escalates an overdue repair.',
    after:
      'Automated 4h–24h SLA escalation sweeps notify Facilities and Contractors with photo verification.',
  },
  {
    index: '02',
    domain: 'Centre Layout & GLA',
    before:
      'Static PDF floorplans out of sync with active leases, refurbishments, and vacant inline bays.',
    after:
      'Interactive 66-unit 2D and 3D precinct twin displaying live occupancy, anchors, and open faults.',
  },
  {
    index: '03',
    domain: 'Ex-VAT ZAR Turnover',
    before:
      'Manual spreadsheet rollups that blur R0 filings with unsubmitted returns and expose store figures.',
    after:
      'Audit-logged monthly ZAR returns separating missing filings from R0 and scoped strictly to Finance.',
  },
  {
    index: '04',
    domain: 'Notices & Atrium Courts',
    before:
      'Unverified bulk emails and calendar clashes across promotional courts and dining concourses.',
    after:
      'Read-receipt store bulletins paired with overlap-checked court reservation rates in ZAR.',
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
  const [anchorFilter, setAnchorFilter] = useState<AnchorCategoryFilter>('all');
  const [signInOpen, setSignInOpen] = useState(false);

  const quickLaunchUsers = useMemo(() => {
    const priorityIds = ['user-centre-mgr', 'user-leasing', 'user-store-mgr'];
    return priorityIds
      .map((id) => state.users.find((u) => u.id === id))
      .filter((u): u is NonNullable<typeof u> => Boolean(u));
  }, [state.users]);

  const filteredAnchors = useMemo(() => {
    if (anchorFilter === 'all') return MAJOR_ANCHORS;
    return MAJOR_ANCHORS.filter((a) => a.filterGroup === anchorFilter);
  }, [anchorFilter]);

  const filteredUsers = useMemo(() => {
    const q = roleSearch.trim().toLowerCase();
    return state.users.filter((u) => {
      if (roleGroup === 'published_leadership' && !u.isPublishedLeader) return false;
      if (roleGroup === 'operations_sandbox' && u.isPublishedLeader) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.roleLabel.toLowerCase().includes(q) ||
        (u.organization ?? '').toLowerCase().includes(q) ||
        u.department.toLowerCase().includes(q) ||
        u.scopeSummary.toLowerCase().includes(q)
      );
    });
  }, [state.users, roleSearch, roleGroup]);

  const launchByRole = (role: RoleId) => {
    const user = state.users.find((u) => u.role === role);
    enterDemoProfile(user?.id);
  };

  return (
    <div className="min-h-screen flex flex-col bg-transparent text-[#102033] dark:text-[#F7F0E5]">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-[#D5E0EC]/85 dark:border-[#1E3046]/90 bg-[#F6F8FC]/88 dark:bg-[#070E18]/88 backdrop-blur-xl">
        <div className="max-w-7xl w-full mx-auto h-16 px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a href="#top" className="flex items-center gap-2.5 shrink-0 whitespace-nowrap">
            <BrandLogoMark className="h-8 w-8 shrink-0" />
            <span className="font-display text-sm sm:text-[15px] font-bold tracking-tight text-[#102033] dark:text-[#F7F0E5]">
              NEWMARKET ONE
            </span>
          </a>

          {/* Zone 2: 4 Concise Single-Line Nav Links */}
          <nav
            aria-label="Landing sections"
            className="hidden md:flex items-center gap-7 text-xs font-medium text-[#4A5B6E] dark:text-[#9CB0C6]"
          >
            <a
              href="#precinct"
              className="whitespace-nowrap shrink-0 hover:text-[#102033] dark:hover:text-[#F7F0E5] transition-colors"
            >
              Precinct
            </a>
            <a
              href="#transformation"
              className="whitespace-nowrap shrink-0 hover:text-[#102033] dark:hover:text-[#F7F0E5] transition-colors"
            >
              Operational Case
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
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <button
            type="button"
            onClick={() => setSignInOpen(true)}
            className="inline-flex items-center gap-2 rounded-[11px] bg-gradient-to-b from-[#172B44] to-[#0E1E32] dark:from-[#E4C795] dark:to-[#C6A065] px-4 py-2 text-xs font-semibold text-[#F7F0E5] dark:text-[#09121E] shadow-sm hover:-translate-y-0.5 transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Sign In</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* SECTION 1: Atmospheric Architectural Hero & Interactive Precinct Stage */}
        <section className="relative overflow-hidden">
          {/* Subtle Architectural Blueprint Grid + Warm Champagne Spotlight */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.22] dark:opacity-[0.14]"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(158,116,56,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(158,116,56,0.16) 1px, transparent 1px)',
              backgroundSize: '64px 64px',
              maskImage: 'radial-gradient(ellipse 80% 70% at 50% 25%, black 30%, transparent 100%)',
              WebkitMaskImage:
                'radial-gradient(ellipse 80% 70% at 50% 25%, black 30%, transparent 100%)',
            }}
          />

          <div className="relative max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-10 pt-10 pb-12 sm:pt-14 sm:pb-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
              {/* Left Column: Editorial Proposition */}
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className="lg:col-span-6 flex flex-col justify-between gap-7"
              >
                <div className="space-y-6">
                  {/* Quiet Unboxed Metadata Lead-in */}
                  <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#8C6730] dark:text-[#D2B17C]">
                    <span>Mall at Newmarket</span>
                    <span aria-hidden="true">·</span>
                    <span>Alberton, Gauteng</span>
                    <span aria-hidden="true">·</span>
                    <span>Carter Retail OS</span>
                  </div>

                  <div className="space-y-4">
                    <h1 className="font-display text-[clamp(2.45rem,4.3vw,3.9rem)] font-semibold leading-[1.03] tracking-tight text-[#102033] dark:text-[#F7F0E5]">
                      Every Unit, Fault &amp; Rand Aligned in{' '}
                      <span className="text-[#8C6730] dark:text-[#E4C795]">
                        One Precinct OS.
                      </span>
                    </h1>
                    <p className="text-sm sm:text-base text-[#4A5B6E] dark:text-[#A9BCD0] leading-relaxed max-w-xl">
                      Unify 66 retail bays, automated maintenance SLAs, Atrium exhibitions, and ex-VAT ZAR turnover returns at Mall at Newmarket — proposed by Kabelo Kadiaka &amp; Sihle Makama.
                    </p>
                  </div>

                  {authError && (
                    <div
                      role="alert"
                      className="rounded-[12px] border border-rose-500/35 bg-rose-500/10 px-4 py-3 flex items-start gap-2.5 text-xs text-rose-700 dark:text-rose-200"
                    >
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{authError}</span>
                    </div>
                  )}

                  {/* Focused Decision Block: Primary CTA + Secondary Action */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => launchByRole('centre_manager')}
                      className={cn(
                        'group inline-flex items-center justify-center gap-2.5 rounded-[14px] px-6 py-3.5 text-sm font-semibold transition-all duration-150 cursor-pointer whitespace-nowrap',
                        'bg-gradient-to-b from-[#172B44] to-[#0E1E32] text-[#F7F0E5] hover:from-[#1E3756] hover:to-[#132842]',
                        'dark:from-[#E4C795] dark:to-[#C6A065] dark:text-[#09121E] dark:hover:from-[#EDD5AB] dark:hover:to-[#D2B17C]',
                        'shadow-[0_10px_28px_-8px_rgba(16,32,51,0.35)] dark:shadow-[0_10px_28px_-8px_rgba(210,177,124,0.42)]',
                        'hover:-translate-y-0.5 active:translate-y-0'
                      )}
                    >
                      <span>Enter Centre Command</span>
                      <ArrowRight
                        className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => setSignInOpen(true)}
                      className="inline-flex items-center justify-center gap-2.5 rounded-[14px] border border-[#D5E0EC] dark:border-[#243952] bg-white/88 dark:bg-[#0D1624]/88 px-5 py-3.5 text-sm font-semibold text-[#102033] dark:text-[#F7F0E5] hover:border-[#9E7438]/60 dark:hover:border-[#D2B17C]/60 hover:-translate-y-0.5 transition-all cursor-pointer whitespace-nowrap"
                    >
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-[#102033] dark:bg-white text-white dark:text-[#102033] font-display text-[11px] font-bold">
                        G
                      </span>
                      <span>Google SSO &amp; Personas</span>
                    </button>
                  </div>
                </div>

                {/* Hairline Direct Role Strip (Zero Nested Card Clutter) */}
                <div className="pt-5 border-t border-[#D5E0EC] dark:border-[#1E3046] space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-[#4A5B6E] dark:text-[#9CB0C6]">
                    <span>Direct Stakeholder Preview</span>
                    <a
                      href="#portals"
                      className="font-semibold text-[#8C6730] dark:text-[#D2B17C] hover:underline whitespace-nowrap"
                    >
                      Explore all {state.users.length} portals →
                    </a>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#D5E0EC] dark:divide-[#1E3046] rounded-[14px] border border-[#D5E0EC] dark:border-[#1E3046] bg-white/70 dark:bg-[#0D1624]/70 backdrop-blur-md">
                    {quickLaunchUsers.map((user) => {
                      const RoleIcon = ROLE_ICON_MAP[user.role] ?? Megaphone;
                      return (
                        <button
                          key={user.id}
                          type="button"
                          onClick={() => enterDemoProfile(user.id)}
                          aria-label={`Enter demo as ${user.roleLabel} (${user.name})`}
                          className="group text-left px-3.5 py-3 hover:bg-[#EDF2F8]/80 dark:hover:bg-[#152438]/80 transition-colors cursor-pointer flex items-center gap-2.5 first:rounded-t-[13px] sm:first:rounded-l-[13px] sm:first:rounded-tr-none last:rounded-b-[13px] sm:last:rounded-r-[13px] sm:last:rounded-bl-none"
                        >
                          <RoleIcon
                            className="h-4 w-4 text-[#8C6730] dark:text-[#D2B17C] shrink-0"
                            aria-hidden="true"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="text-[10.5px] font-medium text-[#4A5B6E] dark:text-[#9CB0C6] truncate">
                              {user.roleLabel}
                            </div>
                            <div className="text-xs font-semibold text-[#102033] dark:text-[#F7F0E5] truncate">
                              {user.name}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </motion.div>

              {/* Right Column: Interactive Live Precinct & Schematic Stage */}
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
                className="lg:col-span-6"
              >
                <LandingHeroStage
                  kpis={kpis}
                  slaAlerts={slaAlerts}
                  units={state.units}
                  onLaunchRole={launchByRole}
                />
              </motion.div>
            </div>

            {/* Grounded 4-Metric Hairline Strip */}
            <div className="mt-12 pt-7 border-t border-[#D5E0EC] dark:border-[#1E3046] grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
              <div>
                <div className="text-xs font-medium text-[#4A5B6E] dark:text-[#9CB0C6]">
                  Published Retail Scale
                </div>
                <div className="font-display text-2xl sm:text-[26px] font-semibold tabular-nums mt-1">
                  {formatSqm(NEWMARKET_PROPERTY_FACTS.publishedGlaSqm)}
                </div>
                <div className="text-xs text-[#64748B] dark:text-[#8DA2BA] mt-1 tabular-nums">
                  {NEWMARKET_PROPERTY_FACTS.freeParkingBays.toLocaleString('en-ZA')} free parking bays · Opened {NEWMARKET_PROPERTY_FACTS.openedDate}
                </div>
              </div>

              <div>
                <div className="text-xs font-medium text-[#4A5B6E] dark:text-[#9CB0C6]">
                  Store Directory &amp; Bays
                </div>
                <div className="font-display text-2xl sm:text-[26px] font-semibold tabular-nums mt-1">
                  {NEWMARKET_PROPERTY_FACTS.directoryEntriesCount} Stores / {kpis.totalRentableUnits} Bays
                </div>
                <div className="text-xs text-[#64748B] dark:text-[#8DA2BA] mt-1 tabular-nums">
                  {kpis.occupiedUnits} active · {kpis.vacantUnits} vacant or fit-out ({kpis.unitOccupancyPct ?? 0}%)
                </div>
              </div>

              <div>
                <div className="text-xs font-medium text-[#4A5B6E] dark:text-[#9CB0C6]">
                  Approved Ex-VAT Turnover (Demo)
                </div>
                <div className="font-display text-2xl sm:text-[26px] font-semibold tabular-nums text-[#8C6730] dark:text-[#D2B17C] mt-1">
                  {formatZAR(kpis.approvedTurnoverCents)}
                </div>
                <div className="text-xs text-[#64748B] dark:text-[#8DA2BA] mt-1 tabular-nums">
                  {kpis.reportingCompletionPct ?? 0}% returns verified for period
                </div>
              </div>

              <div>
                <div className="text-xs font-medium text-[#4A5B6E] dark:text-[#9CB0C6]">
                  Core Trading Hours
                </div>
                <div className="font-display text-2xl sm:text-[26px] font-semibold tabular-nums mt-1">
                  09:00 – 18:00
                </div>
                <div className="text-xs text-[#64748B] dark:text-[#8DA2BA] mt-1 tabular-nums">
                  Mon–Fri · Sat 09:00–17:00 · Sun &amp; PH 09:00–15:00
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: Published Centre Profile, Anchor Mix & Precinct Directory */}
        <section
          id="precinct"
          className="border-t border-[#D5E0EC]/85 dark:border-[#1E3046] py-16 sm:py-20"
        >
          <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-10 space-y-10">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div className="max-w-2xl space-y-2">
                <p className="text-xs font-medium text-[#8C6730] dark:text-[#D2B17C]">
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
              {/* Left 7 Cols: Filterable Anchor Showcase (Zero Truncation) */}
              <SurfaceCard glass className="lg:col-span-7 p-6 sm:p-7 space-y-6">
                <div className="flex flex-col gap-3.5 pb-4 border-b border-[#D5E0EC]/80 dark:border-[#1E3046]">
                  <div>
                    <h3 className="font-display text-base font-semibold text-[#102033] dark:text-[#F7F0E5]">
                      Flagship Anchor &amp; Major Tenant Mix
                    </h3>
                    <p className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6] mt-0.5">
                      72 public store listings mapped across 66 physical bays inside enclosed and external wings.
                    </p>
                  </div>

                  {/* Interactive Category Filter */}
                  <div className="inline-flex self-start flex-wrap rounded-[10px] border border-[#D5E0EC] dark:border-[#243952] bg-[#F6F8FC] dark:bg-[#09121E] p-1 gap-1">
                    {(
                      [
                        { id: 'all', label: 'All (8)' },
                        { id: 'grocery_health', label: 'Grocery & Health' },
                        { id: 'home_outdoor', label: 'Home & DIY' },
                        { id: 'fashion_fitness', label: 'Fashion & Club' },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setAnchorFilter(tab.id)}
                        className={cn(
                          'rounded-[7px] px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap',
                          anchorFilter === tab.id
                            ? 'bg-[#102033] text-[#F7F0E5] dark:bg-[#D2B17C] dark:text-[#09121E]'
                            : 'text-[#4A5B6E] dark:text-[#9CB0C6] hover:text-[#102033] dark:hover:text-[#F7F0E5]'
                        )}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
                  {filteredAnchors.map((anchor, index) => (
                    <div
                      key={anchor.name}
                      className={cn(
                        'pb-3.5 border-b border-[#D5E0EC]/65 dark:border-[#1E3046] space-y-1',
                        filteredAnchors.length % 2 === 1 && index === 0 && 'sm:col-span-2'
                      )}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-sm font-semibold text-[#102033] dark:text-[#F7F0E5]">
                          {anchor.name}
                        </span>
                        <span className="font-mono-tabular text-[11px] font-semibold text-[#8C6730] dark:text-[#D2B17C] shrink-0">
                          {anchor.shop}
                        </span>
                      </div>
                      <div className="text-[11px] font-medium text-[#8C6730] dark:text-[#D2B17C]">
                        {anchor.category}
                      </div>
                      <p className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6] leading-relaxed">
                        {anchor.note}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Broader Precinct Distinction */}
                <div className="pt-2 space-y-2.5">
                  <div className="text-xs font-semibold text-[#102033] dark:text-[#F7F0E5]">
                    Wider {NEWMARKET_PROPERTY_FACTS.precinctLandHa} ha Newmarket Park Precinct (Excluded from Mall GLA)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    {NEWMARKET_PRECINCT_DESTINATIONS.slice(0, 4).map((dest) => (
                      <div key={dest.name} className="text-[#4A5B6E] dark:text-[#9CB0C6] leading-relaxed">
                        <strong className="font-semibold text-[#102033] dark:text-[#F7F0E5]">
                          {dest.name}:
                        </strong>{' '}
                        {dest.role}
                      </div>
                    ))}
                  </div>
                </div>
              </SurfaceCard>

              {/* Right 5 Cols: Centre Profile, Trading Hours & Management Directory */}
              <SurfaceCard glass className="lg:col-span-5 p-6 sm:p-7 space-y-6">
                <div className="space-y-3 pb-5 border-b border-[#D5E0EC]/80 dark:border-[#1E3046]">
                  <h3 className="font-display text-base font-semibold text-[#102033] dark:text-[#F7F0E5]">
                    Centre Facts &amp; Governance
                  </h3>
                  <div className="flex items-start gap-2.5 text-xs text-[#4A5B6E] dark:text-[#9CB0C6] leading-relaxed">
                    <MapPin className="h-4 w-4 text-[#8C6730] dark:text-[#D2B17C] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>
                      {NEWMARKET_PROPERTY_FACTS.address} ({NEWMARKET_PROPERTY_FACTS.gpsDisplay})
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 text-xs text-[#4A5B6E] dark:text-[#9CB0C6] tabular-nums">
                    <Phone className="h-4 w-4 text-[#8C6730] dark:text-[#D2B17C] shrink-0" aria-hidden="true" />
                    <span>
                      Reception {NEWMARKET_PROPERTY_FACTS.receptionPhone} · Expanded {NEWMARKET_PROPERTY_FACTS.expandedDate}
                    </span>
                  </div>
                  <div className="flex items-start gap-2.5 text-xs text-[#4A5B6E] dark:text-[#9CB0C6]">
                    <Clock className="h-4 w-4 text-[#8C6730] dark:text-[#D2B17C] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>
                      Mon–Fri 09:00–18:00 · Sat 09:00–17:00 · Sun &amp; PH 09:00–15:00
                    </span>
                  </div>
                  <p className="text-[11px] text-[#64748B] dark:text-[#8DA2BA] leading-relaxed">
                    Partners: {NEWMARKET_PROPERTY_FACTS.developmentPartners}
                  </p>
                </div>

                <div className="space-y-3.5">
                  <div className="text-xs font-semibold text-[#8C6730] dark:text-[#D2B17C]">
                    Published Management &amp; Leasing Contacts
                  </div>
                  <div className="divide-y divide-[#D5E0EC]/65 dark:divide-[#1E3046]">
                    {NEWMARKET_MANAGEMENT_CONTACTS.slice(0, 5).map((contact) => (
                      <div
                        key={`${contact.role}-${contact.email}`}
                        className="flex items-center justify-between gap-3 text-xs py-2.5 first:pt-0 last:pb-0"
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
        </section>

        {/* SECTION 3: Editorial Comparison Ledger (Whitespace & Hairlines over Cloned Cards) */}
        <section
          id="transformation"
          className="border-t border-[#D5E0EC]/85 dark:border-[#1E3046] bg-white/45 dark:bg-[#0B1320]/65 py-16 sm:py-20"
        >
          <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-10 space-y-10">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div className="max-w-2xl space-y-2">
                <p className="text-xs font-medium text-[#8C6730] dark:text-[#D2B17C]">
                  The Operational Case
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#102033] dark:text-[#F7F0E5]">
                  Why Mall at Newmarket outgrows disconnected spreadsheets and chat threads.
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-[#4A5B6E] dark:text-[#9CB0C6] max-w-md">
                Every workflow below runs live inside this prototype with pre-seeded Alberton records.
              </p>
            </div>

            <div className="rounded-[20px] border border-[#D5E0EC] dark:border-[#1E3046] bg-white/80 dark:bg-[#0D1624]/85 overflow-hidden divide-y divide-[#D5E0EC] dark:divide-[#1E3046]">
              {/* Column Header Row */}
              <div className="hidden md:grid md:grid-cols-12 gap-6 px-6 py-3.5 bg-[#F6F8FC] dark:bg-[#08101C] text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#8DA2BA]">
                <div className="col-span-3">Operational Domain</div>
                <div className="col-span-4">Legacy Fragmented Approach</div>
                <div className="col-span-5 text-[#8C6730] dark:text-[#D2B17C]">
                  With NEWMARKET ONE
                </div>
              </div>

              {WORKFLOW_SHIFTS.map((item) => (
                <div
                  key={item.domain}
                  className="grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-6 px-6 py-5 items-start"
                >
                  <div className="md:col-span-3 flex items-baseline gap-2.5">
                    <span className="font-mono text-xs text-[#8C6730] dark:text-[#D2B17C]">
                      {item.index}.
                    </span>
                    <span className="font-display text-base font-semibold text-[#102033] dark:text-[#F7F0E5]">
                      {item.domain}
                    </span>
                  </div>

                  <div className="md:col-span-4 text-xs text-[#64748B] dark:text-[#8DA2BA] leading-relaxed">
                    <span className="md:hidden font-semibold text-[#4A5B6E] dark:text-[#9CB0C6] block mb-0.5">
                      Legacy:
                    </span>
                    {item.before}
                  </div>

                  <div className="md:col-span-5 text-xs sm:text-[13px] text-[#102033] dark:text-[#F7F0E5] leading-relaxed font-medium">
                    <span className="md:hidden font-semibold text-[#8C6730] dark:text-[#D2B17C] block mb-0.5">
                      NEWMARKET ONE:
                    </span>
                    {item.after}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 4: Asymmetric Capabilities Bento Showcase */}
        <section
          id="capabilities"
          className="border-t border-[#D5E0EC]/85 dark:border-[#1E3046] py-16 sm:py-20"
        >
          <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-10 space-y-10">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-medium text-[#8C6730] dark:text-[#D2B17C]">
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
                      <div className="flex items-center gap-2 text-xs font-medium text-[#8C6730] dark:text-[#D2B17C]">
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
                  <div className="relative sm:w-60 lg:w-64 min-h-[220px] sm:min-h-full bg-[#0B1320] shrink-0">
                    <Image
                      src="/images/newmarket-concourse-dusk.jpg"
                      alt="Evening illuminated Newmarket retail promenade"
                      fill
                      sizes="(max-width: 640px) 100vw, 260px"
                      referrerPolicy="no-referrer"
                      className="object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#09121E]/70 via-transparent to-transparent" />
                  </div>
                </div>
              </SurfaceCard>

              {/* Bento Card 02 */}
              <SurfaceCard glass className="lg:col-span-5 p-6 sm:p-7 flex flex-col justify-between gap-5">
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-medium text-[#8C6730] dark:text-[#D2B17C]">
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
                  <div className="flex items-center gap-2 text-xs font-medium text-[#8C6730] dark:text-[#D2B17C]">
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
                  <div className="relative sm:w-60 lg:w-64 min-h-[220px] sm:min-h-full bg-[#0B1320] shrink-0">
                    <Image
                      src="/images/newmarket-court-activation.jpg"
                      alt="Mall at Newmarket promotional exhibition court and dining terrace"
                      fill
                      sizes="(max-width: 640px) 100vw, 260px"
                      referrerPolicy="no-referrer"
                      className="object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#09121E]/70 via-transparent to-transparent" />
                  </div>
                  <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between gap-5">
                    <div className="space-y-2.5">
                      <div className="flex items-center gap-2 text-xs font-medium text-[#8C6730] dark:text-[#D2B17C]">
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

        {/* SECTION 5: Interactive 9-Role Portal Explorer */}
        <section
          id="portals"
          className="border-t border-[#D5E0EC]/85 dark:border-[#1E3046] bg-white/45 dark:bg-[#0B1320]/65 py-16 sm:py-20"
        >
          <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-10 space-y-8">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-[#8C6730] dark:text-[#D2B17C]">
                  Role-Based Access Explorer
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#102033] dark:text-[#F7F0E5]">
                  Experience every Mall at Newmarket stakeholder view
                </h2>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <div className="inline-flex rounded-[11px] border border-[#D5E0EC] dark:border-[#243952] bg-white/85 dark:bg-[#0D1624]/85 p-1">
                  {(
                    [
                      { id: 'all', label: `All (${state.users.length})` },
                      {
                        id: 'published_leadership',
                        label: `Published Leadership (${state.users.filter((u) => u.isPublishedLeader).length})`,
                      },
                      {
                        id: 'operations_sandbox',
                        label: `Operations & Store (${state.users.filter((u) => !u.isPublishedLeader).length})`,
                      },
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
                    className="w-full rounded-[11px] border border-[#D5E0EC] dark:border-[#243952] bg-white/88 dark:bg-[#0D1624]/88 pl-8 pr-3 py-2 text-xs text-[#102033] dark:text-[#F7F0E5] placeholder:text-[#64748B]"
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
                        ? 'border-[#9E7438]/65 dark:border-[#D2B17C]/65 bg-[#FBF7EF]/95 dark:bg-[#132236]/95 shadow-sm'
                        : 'border-[#D5E0EC] dark:border-[#1E3046] bg-white/85 dark:bg-[#0D1624]/88 hover:border-[#9E7438]/55 dark:hover:border-[#D2B17C]/55'
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-[11px] bg-[#9E7438]/12 dark:bg-[#D2B17C]/15 text-[#8C6730] dark:text-[#D2B17C]">
                        <RoleIcon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="text-[11px] font-medium text-[#64748B] dark:text-[#8DA2BA] text-right">
                        {user.organization ?? user.department}
                      </span>
                    </div>

                    <div className="space-y-1 min-w-0">
                      <div className="text-xs font-semibold text-[#8C6730] dark:text-[#D2B17C]">
                        {user.roleLabel}
                      </div>
                      <div className="font-display text-base font-semibold text-[#102033] dark:text-[#F7F0E5]">
                        {user.name}
                      </div>
                      {user.phone && (
                        <div className="text-[11px] font-mono tabular-nums text-[#64748B] dark:text-[#8DA2BA]">
                          {user.phone} · {user.email}
                        </div>
                      )}
                      <p className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6] leading-relaxed">
                        {user.scopeSummary}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[#D5E0EC]/75 dark:border-[#1E3046] flex items-center justify-between text-xs font-semibold text-[#102033] dark:text-[#F7F0E5]">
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
              <div className="rounded-[16px] border border-dashed border-[#D5E0EC] dark:border-[#243952] py-10 text-center text-xs text-[#4A5B6E] dark:text-[#9CB0C6]">
                No demo profiles match &ldquo;{roleSearch}&rdquo;.
              </div>
            )}
          </div>
        </section>

        {/* SECTION 6: Executive Proposal, Cloud Readiness & Final Decision Strip */}
        <section
          id="cloud"
          className="border-t border-[#D5E0EC]/85 dark:border-[#1E3046] py-16 sm:py-20"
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
                  <span>AWS Cape Town &amp; Cloudflare Blueprint</span>
                </div>
                <p className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6] leading-relaxed">
                  Cleanly isolated service adapters architected for <span className="font-mono">af-south-1</span> S3 document storage, Aurora PostgreSQL, and Cloudflare edge protection.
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
                  <p className="text-xs font-medium text-[#8C6730] dark:text-[#D2B17C]">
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
                    className="inline-flex items-center justify-center gap-2 rounded-[12px] border border-[#D5E0EC] dark:border-[#243952] bg-white/90 dark:bg-[#0D1624]/90 px-4 py-2.5 text-xs font-semibold text-[#102033] dark:text-[#F7F0E5] hover:border-[#9E7438]/60 dark:hover:border-[#D2B17C]/60 cursor-pointer whitespace-nowrap"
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

      {/* Quiet Editorial Footer with Accessible Theme Switch */}
      <footer className="border-t border-[#D5E0EC]/80 dark:border-[#1E3046] py-6 px-4 sm:px-6 lg:px-10">
        <div className="max-w-7xl w-full mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-[#64748B] dark:text-[#7E92AA]">
          <div className="flex items-center gap-2">
            <Lock className="h-3.5 w-3.5 text-[#8C6730] dark:text-[#D2B17C]" aria-hidden="true" />
            <span>NEWMARKET ONE · Public Store Directory + Synthetic Operational Demo (26 Nov 2026 SAST)</span>
          </div>

          <div className="flex items-center gap-4">
            <span>Proposed by Kabelo Kadiaka &amp; Sihle Makama · Carter Retail OS</span>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#D5E0EC] dark:border-[#243952] bg-white/80 dark:bg-[#0D1624]/80 px-2.5 py-1 text-[11px] font-medium text-[#102033] dark:text-[#F7F0E5] hover:border-[#9E7438]/60 dark:hover:border-[#D2B17C]/60 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="h-3 w-3 text-[#D2B17C]" aria-hidden="true" />
                  <span>Light Mode</span>
                </>
              ) : (
                <>
                  <Moon className="h-3 w-3 text-[#8C6730]" aria-hidden="true" />
                  <span>Dark Mode</span>
                </>
              )}
            </button>
          </div>
        </div>
      </footer>

      <SignInModal
        open={signInOpen}
        onClose={() => setSignInOpen(false)}
        users={state.users}
        authLoading={authLoading}
        authError={authError}
        theme={theme}
        onToggleTheme={toggleTheme}
        onGoogleSignIn={signInWithGoogle}
        onSelectDemoUser={(userId) => enterDemoProfile(userId)}
      />
    </div>
  );
}
