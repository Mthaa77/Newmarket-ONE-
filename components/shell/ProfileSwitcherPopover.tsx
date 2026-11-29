'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  Building2,
  Check,
  ChevronDown,
  HardHat,
  Phone,
  ShieldAlert,
  Sparkles,
  Store,
  UserCheck,
  Wrench,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { partitionUsersByProvenance } from '@/lib/profiles';
import type { DemoUser, RoleId } from '@/lib/types';
import { cn } from '@/lib/utils';

export const ROLE_META: Record<
  RoleId,
  {
    icon: React.ComponentType<{ className?: string }>;
    accentText: string;
    accentBg: string;
    accentBorder: string;
    hex: string;
    group: 'Leadership' | 'Operations & Leasing' | 'Store & Partner';
    workspaceFocus: string;
  }
> = {
  centre_manager: {
    icon: Building2,
    accentText: 'text-[#8C6730] dark:text-[#D2B17C]',
    accentBg: 'bg-[#9E7438]/14 dark:bg-[#D2B17C]/15',
    accentBorder: 'border-[#9E7438]/45 dark:border-[#D2B17C]/45',
    hex: '#D2B17C',
    group: 'Leadership',
    workspaceFocus: 'Full Precinct Command · 66 Bays',
  },
  executive: {
    icon: UserCheck,
    accentText: 'text-[#8C6730] dark:text-[#E4C795]',
    accentBg: 'bg-[#9E7438]/14 dark:bg-[#E4C795]/15',
    accentBorder: 'border-[#9E7438]/45 dark:border-[#E4C795]/45',
    hex: '#E4C795',
    group: 'Leadership',
    workspaceFocus: '77.3 ha Precinct & Portfolio KPIs',
  },
  finance_reviewer: {
    icon: BarChart3,
    accentText: 'text-emerald-700 dark:text-emerald-300',
    accentBg: 'bg-emerald-500/12 dark:bg-emerald-500/15',
    accentBorder: 'border-emerald-600/35 dark:border-emerald-400/35',
    hex: '#10B981',
    group: 'Leadership',
    workspaceFocus: 'Ex-VAT ZAR Turnover & Audit',
  },
  facilities_lead: {
    icon: Wrench,
    accentText: 'text-amber-700 dark:text-amber-300',
    accentBg: 'bg-amber-500/12 dark:bg-amber-500/15',
    accentBorder: 'border-amber-600/35 dark:border-amber-400/35',
    hex: '#F59E0B',
    group: 'Operations & Leasing',
    workspaceFocus: 'SLA Triage & Contractor Dispatch',
  },
  marketing_lead: {
    icon: Sparkles,
    accentText: 'text-pink-700 dark:text-pink-300',
    accentBg: 'bg-pink-500/12 dark:bg-pink-500/15',
    accentBorder: 'border-pink-600/35 dark:border-pink-400/35',
    hex: '#EC4899',
    group: 'Operations & Leasing',
    workspaceFocus: 'Campaigns & Atrium Courts 1–4',
  },
  leasing_officer: {
    icon: Briefcase,
    accentText: 'text-sky-700 dark:text-sky-300',
    accentBg: 'bg-sky-500/12 dark:bg-sky-500/15',
    accentBorder: 'border-sky-600/35 dark:border-sky-400/35',
    hex: '#38BDF8',
    group: 'Operations & Leasing',
    workspaceFocus: 'Moolman Leasing & Compliance',
  },
  security_officer: {
    icon: ShieldAlert,
    accentText: 'text-rose-700 dark:text-rose-300',
    accentBg: 'bg-rose-500/12 dark:bg-rose-500/15',
    accentBorder: 'border-rose-600/35 dark:border-rose-400/35',
    hex: '#F87171',
    group: 'Operations & Leasing',
    workspaceFocus: 'Incidents & Gate Clearances',
  },
  store_manager: {
    icon: Store,
    accentText: 'text-teal-700 dark:text-teal-300',
    accentBg: 'bg-teal-500/12 dark:bg-teal-500/15',
    accentBorder: 'border-teal-600/35 dark:border-teal-400/35',
    hex: '#2E8B6E',
    group: 'Store & Partner',
    workspaceFocus: 'Mugg & Bean (Shop 36 · NM-035)',
  },
  contractor: {
    icon: HardHat,
    accentText: 'text-orange-700 dark:text-orange-300',
    accentBg: 'bg-orange-500/12 dark:bg-orange-500/15',
    accentBorder: 'border-orange-600/35 dark:border-orange-400/35',
    hex: '#FB923C',
    group: 'Store & Partner',
    workspaceFocus: 'Assigned Mechanical Work Orders',
  },
};

interface ProfileSwitcherPopoverProps {
  users: DemoUser[];
  activeUser: DemoUser;
  onSwitchRole: (userId: string) => void;
}

export function ProfileSwitcherPopover({
  users,
  activeUser,
  onSwitchRole,
}: ProfileSwitcherPopoverProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const { publishedLeadership, operationalSandbox } = useMemo(
    () => partitionUsersByProvenance(users),
    [users]
  );

  const activeMeta = ROLE_META[activeUser.role] ?? ROLE_META.centre_manager;
  const ActiveIcon = activeMeta.icon;

  const renderProfileButton = (u: DemoUser) => {
    const meta = ROLE_META[u.role] ?? ROLE_META.centre_manager;
    const Icon = meta.icon;
    const isActive = u.id === activeUser.id;
    return (
      <button
        key={u.id}
        type="button"
        data-testid={`switch-profile-${u.id}`}
        onClick={() => {
          setOpen(false);
          onSwitchRole(u.id);
        }}
        className={cn(
          'group text-left rounded-[13px] border p-3 transition-all cursor-pointer flex items-start gap-2.5',
          isActive
            ? cn(meta.accentBorder, 'bg-[#FBF7EF] dark:bg-[#152438]')
            : 'border-[#D5E0EC]/90 dark:border-[#203248] bg-white/70 dark:bg-[#101C2C]/75 hover:border-[#9E7438]/50 dark:hover:border-[#D2B17C]/50'
        )}
      >
        <span
          className={cn(
            'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px]',
            meta.accentBg,
            meta.accentText
          )}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className={cn('text-[11px] font-semibold truncate', meta.accentText)}>
              {u.roleLabel}
            </span>
            {isActive && (
              <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            )}
          </div>
          <div className="text-xs font-semibold text-[#102033] dark:text-[#F7F0E5] truncate">
            {u.name}
          </div>
          <div className="text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6] truncate mt-0.5 tabular-nums">
            {u.organization ?? u.department}
            {u.phone ? ` · ${u.phone}` : ''}
          </div>
        </div>
      </button>
    );
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        data-testid="profile-switcher-trigger"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`Active profile: ${activeUser.roleLabel} (${activeUser.name}). Switch stakeholder profile`}
        className={cn(
          'flex items-center gap-2 rounded-[11px] border px-2.5 py-1.5 text-left transition-all cursor-pointer max-w-[215px] sm:max-w-[260px]',
          'border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] hover:border-[#9E7438]/60 dark:hover:border-[#D2B17C]/60'
        )}
      >
        <span
          className={cn(
            'inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px]',
            activeMeta.accentBg,
            activeMeta.accentText
          )}
        >
          <ActiveIcon className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1 hidden sm:block">
          <span className="block text-[11px] font-semibold text-[#14283C] dark:text-[#F7F0E5] leading-tight truncate">
            {activeUser.name}
          </span>
          <span className="block text-[10px] text-[#64748B] dark:text-[#8DA2BA] leading-tight truncate">
            {activeUser.roleLabel} · {activeUser.organization ?? 'Mall at Newmarket'}
          </span>
        </span>
        <span className="sm:hidden text-xs font-medium text-[#14283C] dark:text-[#F7F0E5] truncate">
          {activeUser.name.split(' ')[0]}
        </span>
        <ChevronDown
          className={cn(
            'h-3.5 w-3.5 text-[#64748B] dark:text-[#8DA2BA] shrink-0 transition-transform duration-150',
            open && 'rotate-180'
          )}
          aria-hidden="true"
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-label="Switch stakeholder profile"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="fixed sm:absolute right-3 sm:right-0 left-3 sm:left-auto top-16 sm:top-full sm:mt-2 z-50 sm:w-[600px] max-h-[80vh] overflow-y-auto rounded-[20px] border border-[#D5E0EC] dark:border-[#263C56] bg-white/98 dark:bg-[#0D1624]/98 backdrop-blur-2xl shadow-[0_24px_70px_-18px_rgba(0,0,0,0.5)] p-4 space-y-4"
          >
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#D5E0EC]/80 dark:border-[#203248]">
              <div>
                <div className="text-xs font-semibold text-[#102033] dark:text-[#F7F0E5]">
                  Switch Stakeholder Profile ({users.length})
                </div>
                <div className="text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6]">
                  Verified Mall at Newmarket &amp; precinct leadership paired with POPIA-isolated operational portals.
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#8C6730] dark:text-[#D2B17C]">
                  <span>Published Mall &amp; Precinct Leadership ({publishedLeadership.length})</span>
                  <span className="font-mono font-normal normal-case text-[#64748B] dark:text-[#8DA2BA]">
                    Dossier Verified
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {publishedLeadership.map(renderProfileButton)}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#8DA2BA]">
                  <span>Operational, Store &amp; Partner Roles ({operationalSandbox.length})</span>
                  <span className="font-normal normal-case">Role Sandbox</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {operationalSandbox.map(renderProfileButton)}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-[#D5E0EC]/80 dark:border-[#203248] flex items-center justify-between gap-3 text-xs">
              <span className="inline-flex items-center gap-1.5 text-[11px] text-[#64748B] dark:text-[#8DA2BA] tabular-nums">
                <Phone className="h-3 w-3 text-[#8C6730] dark:text-[#D2B17C]" aria-hidden="true" />
                <span>Centre Reception: 011 907 1000</span>
              </span>
              <Link
                href="/profiles"
                onClick={() => setOpen(false)}
                className="inline-flex items-center gap-1 font-semibold text-[#8C6730] dark:text-[#D2B17C] hover:underline whitespace-nowrap"
              >
                <span>Open Profiles &amp; RBAC Directory</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
