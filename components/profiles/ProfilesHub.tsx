'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Building2,
  Check,
  FileCheck2,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import { computePropertyKPIs, formatDateTimeZA } from '@/lib/domain';
import { NEWMARKET_PROPERTY_FACTS } from '@/lib/newmarket-dossier';
import { generateNewmarketPdf } from '@/lib/pdf-export';
import {
  getRoleDashboardDescriptor,
  getUserCapabilitiesMatrix,
  partitionUsersByProvenance,
  type AccessLevel,
} from '@/lib/profiles';
import { useAppStore } from '@/lib/store';
import type { DemoUser } from '@/lib/types';
import { cn } from '@/lib/utils';
import { ROLE_META } from '@/components/shell/ProfileSwitcherPopover';
import {
  PrimaryButton,
  SecondaryButton,
  SurfaceCard,
} from '@/components/ui/primitives';

type ProvenanceFilter = 'all' | 'published' | 'sandbox';

function getAccessToneClass(level: AccessLevel): string {
  switch (level) {
    case 'full':
      return 'text-emerald-700 dark:text-emerald-300';
    case 'scoped':
      return 'text-amber-700 dark:text-amber-300';
    case 'read_only':
      return 'text-sky-700 dark:text-sky-300';
    case 'restricted':
    default:
      return 'text-rose-700 dark:text-rose-300';
  }
}

export function ProfilesHub() {
  const router = useRouter();
  const {
    state,
    activeUser,
    activeProperty,
    kpis,
    slaAlerts,
    switchRole,
  } = useAppStore();

  const [filter, setFilter] = useState<ProvenanceFilter>('all');
  const [inspectedUserId, setInspectedUserId] = useState<string | null>(null);
  const [pdfBusy, setPdfBusy] = useState(false);

  const { publishedLeadership, operationalSandbox } = useMemo(
    () => partitionUsersByProvenance(state.users),
    [state.users]
  );

  const inspectedUser = useMemo(() => {
    if (inspectedUserId) {
      return state.users.find((u) => u.id === inspectedUserId) ?? activeUser;
    }
    return activeUser;
  }, [state.users, inspectedUserId, activeUser]);

  const activeMeta = ROLE_META[activeUser.role] ?? ROLE_META.centre_manager;
  const ActiveIcon = activeMeta.icon;
  const activeDescriptor = useMemo(
    () => getRoleDashboardDescriptor(activeUser, kpis, slaAlerts.length),
    [activeUser, kpis, slaAlerts.length]
  );
  const activeCaps = useMemo(() => getUserCapabilitiesMatrix(activeUser), [activeUser]);
  const inspectedCaps = useMemo(() => getUserCapabilitiesMatrix(inspectedUser), [inspectedUser]);

  const handleExportBrief = async () => {
    setPdfBusy(true);
    try {
      const propKpis = computePropertyKPIs(state, activeProperty.id);
      await generateNewmarketPdf({
        title: `${activeUser.name} · ${activeUser.roleLabel}`,
        subtitle: `${activeUser.title} · ${activeProperty.name}`,
        centreName: activeProperty.name,
        metadata: [
          { label: 'Organization', value: activeUser.organization ?? 'Mall at Newmarket' },
          { label: 'Contact Email', value: activeUser.email },
          { label: 'Direct Line', value: activeUser.phone ?? 'Demo Sandbox' },
          { label: 'Mapped Units', value: `${propKpis.occupiedUnits}/${propKpis.totalRentableUnits} occupied` },
        ],
        sections: [
          {
            heading: 'Operational Mandate & Scope',
            body: activeUser.scopeSummary,
          },
          {
            heading: 'Active RBAC & POPIA Boundaries',
            body: activeCaps.map((c) => `${c.domain}: ${c.levelLabel}`).join(' · '),
          },
        ],
        filename: `Newmarket_ONE_Profile_${activeUser.id}.pdf`,
      });
    } finally {
      setPdfBusy(false);
    }
  };

  const renderUserCard = (user: DemoUser) => {
    const meta = ROLE_META[user.role] ?? ROLE_META.centre_manager;
    const Icon = meta.icon;
    const isActive = user.id === activeUser.id;
    const isInspected = user.id === inspectedUser.id;

    return (
      <SurfaceCard
        key={user.id}
        glass
        className={cn(
          'p-5 flex flex-col justify-between gap-4 transition-colors',
          isActive
            ? 'border-[#9E7438]/75 dark:border-[#D2B17C]/75 bg-[#FBF7EF]/92 dark:bg-[#132338]/95'
            : isInspected
            ? 'border-[#9E7438]/40 dark:border-[#D2B17C]/40'
            : undefined
        )}
      >
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span
                className={cn(
                  'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[11px] border',
                  meta.accentBg,
                  meta.accentBorder,
                  meta.accentText
                )}
              >
                <Icon className="h-4.5 w-4.5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <div className={cn('text-[11px] font-semibold truncate', meta.accentText)}>
                  {user.roleLabel}
                </div>
                <h3 className="font-display text-base font-semibold text-[#102033] dark:text-[#F7F0E5] truncate">
                  {user.name}
                </h3>
              </div>
            </div>

            {isActive && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 whitespace-nowrap shrink-0">
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Active</span>
              </span>
            )}
          </div>

          <div className="text-xs font-medium text-[#102033] dark:text-[#E2ECF5]">
            {user.title}
          </div>

          <p className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6] leading-relaxed">
            {user.scopeSummary}
          </p>

          <div className="pt-2.5 border-t border-[#DAE2EB]/75 dark:border-[#22344A] space-y-1 text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6] tabular-nums">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 truncate">
                <Building2 className="h-3.5 w-3.5 text-[#8C6730] dark:text-[#D2B17C] shrink-0" aria-hidden="true" />
                <span className="truncate">{user.organization ?? user.department}</span>
              </span>
              <span className="font-mono text-[10.5px] text-[#64748B] dark:text-[#8DA2BA] shrink-0">
                {user.isPublishedLeader ? 'Published Directory' : 'Operational Sandbox'}
              </span>
            </div>

            {user.phone && (
              <div className="flex items-center gap-1.5 text-[#102033] dark:text-[#F7F0E5]">
                <Phone className="h-3 w-3 text-[#8C6730] dark:text-[#D2B17C] shrink-0" aria-hidden="true" />
                <span>{user.phone}</span>
              </div>
            )}

            <div className="flex items-center gap-1.5 truncate">
              <Mail className="h-3 w-3 text-[#8C6730] dark:text-[#D2B17C] shrink-0" aria-hidden="true" />
              <span className="truncate">{user.email}</span>
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-[#DAE2EB]/75 dark:border-[#22344A] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setInspectedUserId(user.id)}
            className="text-xs font-medium text-[#4A5B6E] dark:text-[#9CB0C6] hover:text-[#102033] dark:hover:text-[#F7F0E5] hover:underline cursor-pointer whitespace-nowrap"
          >
            {isInspected ? 'Inspecting Access' : 'Inspect Permissions'}
          </button>

          {isActive ? (
            <button
              type="button"
              onClick={() => router.push('/')}
              className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#9E7438]/45 dark:border-[#D2B17C]/45 px-3 py-1.5 text-xs font-semibold text-[#8C6730] dark:text-[#D2B17C] hover:bg-[#9E7438]/10 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Open Workspace</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              data-testid={`profiles-switch-${user.id}`}
              onClick={() => switchRole(user.id)}
              className="inline-flex items-center gap-1.5 rounded-[10px] bg-gradient-to-b from-[#172B44] to-[#0E1E32] dark:from-[#E4C795] dark:to-[#C6A065] px-3 py-1.5 text-xs font-semibold text-[#F7F0E5] dark:text-[#09121E] hover:opacity-95 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Switch to Profile</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </SurfaceCard>
    );
  };

  return (
    <div className="space-y-6 min-w-0 max-w-full" data-testid="profiles-hub-page">
      {/* Top Bar / Active Stakeholder Spotlight */}
      <SurfaceCard
        glass
        className="p-6 sm:p-7 bg-gradient-to-br from-white/95 via-[#FBF7EE]/92 to-[#EAF2FC]/92 dark:from-[#0F1E31]/95 dark:via-[#13243A]/92 dark:to-[#0A1422]/95 border-[#D5E0EC] dark:border-[#283E58] space-y-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          <div className="flex items-start gap-4 min-w-0">
            <span
              className={cn(
                'inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border shadow-sm',
                activeMeta.accentBg,
                activeMeta.accentBorder,
                activeMeta.accentText
              )}
            >
              <ActiveIcon className="h-6 w-6" aria-hidden="true" />
            </span>

            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
                <span className={cn('font-semibold', activeMeta.accentText)}>
                  Active Session · {activeUser.roleLabel}
                </span>
                <span aria-hidden="true" className="text-[#94A3B8]">·</span>
                <span className="text-[#8C6730] dark:text-[#D2B17C]">
                  {activeUser.organization ?? activeUser.department}
                </span>
                <span aria-hidden="true" className="text-[#94A3B8]">·</span>
                <span className="text-[#4A5B6E] dark:text-[#9CB0C6]">
                  {activeUser.isPublishedLeader ? 'Published Directory Leader' : 'Operational Sandbox Persona'}
                </span>
              </div>

              <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#102033] dark:text-[#F7F0E5]">
                {activeUser.name}
              </h1>

              <p className="text-xs sm:text-sm text-[#4A5B6E] dark:text-[#B8C7D8] max-w-3xl leading-relaxed">
                {activeUser.title} — {activeUser.scopeSummary}
              </p>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 pt-1 text-xs text-[#4A5B6E] dark:text-[#9CB0C6] tabular-nums">
                {activeUser.phone && (
                  <span className="inline-flex items-center gap-1.5 text-[#102033] dark:text-[#F7F0E5] font-medium">
                    <Phone className="h-3.5 w-3.5 text-[#8C6730] dark:text-[#D2B17C]" aria-hidden="true" />
                    <span>{activeUser.phone}</span>
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-[#8C6730] dark:text-[#D2B17C]" aria-hidden="true" />
                  <span>{activeUser.email}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5 text-[#8C6730] dark:text-[#D2B17C]" aria-hidden="true" />
                  <span>Session Clock: {formatDateTimeZA(state.demoClockIso)}</span>
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <SecondaryButton type="button" onClick={() => void handleExportBrief()} disabled={pdfBusy}>
              <FileCheck2 className="h-4 w-4" aria-hidden="true" />
              <span>{pdfBusy ? 'Exporting PDF…' : 'Export Profile Brief PDF'}</span>
            </SecondaryButton>
            <PrimaryButton type="button" onClick={() => router.push('/')}>
              <span>{activeDescriptor.primaryCtaLabel === 'Log Maintenance Fault' ? 'Open Command Centre' : 'Enter Active Workspace'}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </PrimaryButton>
          </div>
        </div>

        {/* Hairline 4-Metric Scope Summary */}
        <div className="grid grid-cols-2 sm:grid-cols-4 border-t border-[#DAE2EB] dark:border-[#22344A] pt-4 gap-4 text-xs">
          <div>
            <div className="text-[#4A5B6E] dark:text-[#9CB0C6]">Published Mall Leadership</div>
            <div className="font-display text-xl font-semibold tabular-nums text-[#102033] dark:text-[#F7F0E5] mt-0.5">
              {publishedLeadership.length} Leaders
            </div>
          </div>
          <div>
            <div className="text-[#4A5B6E] dark:text-[#9CB0C6]">Operational &amp; Store Roles</div>
            <div className="font-display text-xl font-semibold tabular-nums text-[#102033] dark:text-[#F7F0E5] mt-0.5">
              {operationalSandbox.length} Sandbox Profiles
            </div>
          </div>
          <div>
            <div className="text-[#4A5B6E] dark:text-[#9CB0C6]">Centre Switchboard</div>
            <div className="font-display text-xl font-semibold tabular-nums text-[#8C6730] dark:text-[#D2B17C] mt-0.5">
              {NEWMARKET_PROPERTY_FACTS.receptionPhone}
            </div>
          </div>
          <div>
            <div className="text-[#4A5B6E] dark:text-[#9CB0C6]">Active Centre Scope</div>
            <div className="font-display text-xl font-semibold tabular-nums text-[#102033] dark:text-[#F7F0E5] mt-0.5">
              {activeUser.propertyIds.length} Property{activeUser.propertyIds.length > 1 ? 'ies' : ''}
            </div>
          </div>
        </div>
      </SurfaceCard>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#102033] dark:text-[#F7F0E5]">
            Mall at Newmarket Leadership &amp; Stakeholder Directory
          </h2>
          <p className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6]">
            Switch immediately between verified centre &amp; precinct leaders or isolated operational sandbox roles.
          </p>
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 self-start max-w-full rounded-[11px] border border-[#D5E0EC] dark:border-[#243952] bg-white/85 dark:bg-[#0D1624]/85 p-1">
          {(
            [
              { id: 'all', label: `All (${state.users.length})` },
              { id: 'published', label: `Published Leadership (${publishedLeadership.length})` },
              { id: 'sandbox', label: `Operational Sandbox (${operationalSandbox.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={cn(
                'rounded-[8px] px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap',
                filter === tab.id
                  ? 'bg-[#13263B] text-[#F7F0E5] dark:bg-[#D2B17C] dark:text-[#09121E]'
                  : 'text-[#4A5B6E] dark:text-[#9CB0C6] hover:text-[#102033] dark:hover:text-[#F7F0E5]'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Section 1: Published Mall at Newmarket & Precinct Leadership */}
      {(filter === 'all' || filter === 'published') && (
        <section className="space-y-3.5" aria-label="Published Mall and Precinct Leadership">
          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="inline-flex items-center gap-2 font-semibold text-[#8C6730] dark:text-[#D2B17C]">
              <UserCheck className="h-4 w-4" aria-hidden="true" />
              <span>Published Mall at Newmarket, Moolman Group &amp; Precinct Leadership</span>
            </div>
            <span className="text-[#64748B] dark:text-[#8DA2BA] tabular-nums">
              Dossier v1.1 Verified Directory
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {publishedLeadership.map(renderUserCard)}
          </div>
        </section>
      )}

      {/* Section 2: Operational, Store & Field Sandbox Roles */}
      {(filter === 'all' || filter === 'sandbox') && (
        <section className="space-y-3.5" aria-label="Operational and Store Sandbox Profiles">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
            <div className="inline-flex items-center gap-2 font-semibold text-[#102033] dark:text-[#F7F0E5]">
              <Users className="h-4 w-4 text-[#8C6730] dark:text-[#D2B17C]" aria-hidden="true" />
              <span>Operational, Store &amp; Field Contractor Sandbox Roles</span>
            </div>
            <span className="text-[#64748B] dark:text-[#8DA2BA]">
              Synthetic demo personas demonstrating POPIA &amp; approval isolation
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {operationalSandbox.map(renderUserCard)}
          </div>
        </section>
      )}

      {/* Interactive RBAC & POPIA Governance Matrix */}
      <SurfaceCard glass className="p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#DAE2EB] dark:border-[#22344A]">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#8C6730] dark:text-[#D2B17C]">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>RBAC &amp; POPIA Data Boundary Inspector</span>
            </div>
            <h2 className="font-display text-lg font-semibold text-[#102033] dark:text-[#F7F0E5]">
              Inspecting Permissions: {inspectedUser.name} ({inspectedUser.roleLabel})
            </h2>
            <p className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6]">
              {inspectedUser.title} · Select any stakeholder below or on the directory cards to audit module-level access.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 min-w-0 w-full lg:w-auto">
            <label htmlFor="inspect-user-select" className="text-xs font-medium text-[#4A5B6E] dark:text-[#9CB0C6] shrink-0">
              Compare Profile:
            </label>
            <select
              id="inspect-user-select"
              value={inspectedUser.id}
              onChange={(e) => setInspectedUserId(e.target.value)}
              className="min-w-0 w-full sm:w-auto max-w-full rounded-[10px] border border-[#DAE2EB] dark:border-[#243952] bg-white dark:bg-[#0D1624] px-3 py-1.5 text-xs font-medium text-[#102033] dark:text-[#F7F0E5]"
            >
              {state.users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} — {u.roleLabel}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#DAE2EB] dark:border-[#22344A] text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#8DA2BA]">
                <th className="py-2.5 pr-4">Platform Module</th>
                <th className="py-2.5 px-4">Access Level</th>
                <th className="py-2.5 pl-4">Enforced Scope &amp; Boundary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DAE2EB]/70 dark:divide-[#22344A]">
              {inspectedCaps.map((row) => (
                <tr key={row.id} className="hover:bg-[#F4F6F9]/60 dark:hover:bg-[#132235]/60">
                  <td className="py-3 pr-4 font-semibold text-[#102033] dark:text-[#F7F0E5] whitespace-nowrap">
                    {row.domain}
                  </td>
                  <td className={cn('py-3 px-4 font-semibold whitespace-nowrap', getAccessToneClass(row.level))}>
                    {row.levelLabel}
                  </td>
                  <td className="py-3 pl-4 text-[#4A5B6E] dark:text-[#9CB0C6]">
                    {row.detail}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="pt-3 border-t border-[#DAE2EB]/80 dark:border-[#22344A] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-[#64748B] dark:text-[#8DA2BA]">
          <span>
            Governance note: Official website lists Farhaana Malahlela as General Manager; legacy brochure archives list Jamila Keshwar. Reception: {NEWMARKET_PROPERTY_FACTS.receptionPhone}.
          </span>
          <span className="shrink-0 font-medium text-[#8C6730] dark:text-[#D2B17C]">
            Carter Retail OS · Kabelo Kadiaka &amp; Sihle Makama
          </span>
        </div>
      </SurfaceCard>
    </div>
  );
}
