'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Cloud,
  Compass,
  Download,
  Leaf,
  LogOut,
  Moon,
  RotateCcw,
  Server,
  Sparkles,
  Sun,
  UserCheck,
} from 'lucide-react';
import { SERVICE_INTEGRATION_BLUEPRINT } from '@/lib/adapters';
import { computePropertyKPIs, formatSqm, formatZAR } from '@/lib/domain';
import { useAppStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import { ROLE_META } from '@/components/shell/ProfileSwitcherPopover';
import { FeatureHero } from '@/components/ui/FeatureHero';
import {
  DangerButton,
  DemoBannerNote,
  Modal,
  PrimaryButton,
  SecondaryButton,
  StatusLabel,
  SurfaceCard,
} from '@/components/ui/primitives';

export function SettingsPortfolio() {
  const {
    state,
    authMode,
    authLoading,
    googleAccount,
    cloudOperations,
    cloudSyncStatus,
    signInWithGoogle,
    signOutWorkspace,
    resolveCloudOperation,
    theme,
    setTheme,
    activeUser,
    activeProperty,
    switchRole,
    switchProperty,
    setGuidedStep,
    resetDemoData,
    exportDemoJson,
  } = useAppStore();

  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const portfolioComparisons = useMemo(() => {
    return state.properties.map((prop) => ({
      property: prop,
      kpis: computePropertyKPIs(state, prop.id),
    }));
  }, [state]);

  const handleExportJson = () => {
    const json = exportDemoJson();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'newmarket-one-demo-state-v1.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <FeatureHero
        kicker="Carter Retail OS · Configuration & Multi-Property Governance"
        title="Settings, Portfolio & Architecture"
        description="Switch simulated user roles, compare portfolio centres, toggle dark/light appearance, export or reset local demo state, and inspect the AWS Cape Town integration blueprint."
        illustration="settings"
        onboardingTrack="welcome"
        highlights={[
          { label: 'Demo Personas', numericValue: state.users.length },
          { label: 'Portfolio Centres', numericValue: state.properties.length },
          { label: 'Cloud Region', value: 'af-south-1' },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <SecondaryButton type="button" onClick={() => setGuidedStep(0)}>
              <Compass className="h-4 w-4" aria-hidden="true" />
              <span>Launch Leadership Tour</span>
            </SecondaryButton>
            <SecondaryButton type="button" onClick={handleExportJson}>
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Export Demo JSON</span>
            </SecondaryButton>
            <DangerButton type="button" onClick={() => setResetConfirmOpen(true)}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Reset Demo State</span>
            </DangerButton>
          </div>
        }
      />

      <DemoBannerNote text="Simulated role switching is for demonstration only — real authentication, authorization, and POPIA tenant isolation will be enforced server-side via Amazon Cognito & AWS Cape Town APIs." />

      {/* Account Session & Firebase Cloud Sync */}
      <SurfaceCard className="p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Cloud className="h-4 w-4 text-[#8C6730] dark:text-[#D2B17C]" aria-hidden="true" />
            <div>
              <h2 className="text-base font-semibold text-[#14283C] dark:text-[#F7F0E5]">
                Authentication &amp; Firebase Cloud Sync
              </h2>
              <p className="text-xs text-[#475569] dark:text-[#9FB0C4]">
                {authMode === 'google' && googleAccount
                  ? `Signed in via Google as ${googleAccount.displayName} (${googleAccount.email})`
                  : 'Currently running in Ready Demo Profile Sandbox (local browser persistence)'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {authMode === 'google' ? (
              <>
                <StatusLabel
                  tone={cloudSyncStatus === 'connected' ? 'emerald' : cloudSyncStatus === 'error' ? 'coral' : 'amber'}
                  label={
                    cloudSyncStatus === 'connected'
                      ? 'Firestore Synced'
                      : cloudSyncStatus === 'error'
                      ? 'Sync Attention'
                      : 'Syncing'
                  }
                />
                <SecondaryButton type="button" onClick={() => void signOutWorkspace()} disabled={authLoading}>
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>Sign Out</span>
                </SecondaryButton>
              </>
            ) : (
              <>
                <PrimaryButton type="button" onClick={() => void signInWithGoogle()} disabled={authLoading}>
                  <span>Continue with Google</span>
                </PrimaryButton>
                <SecondaryButton type="button" onClick={() => void signOutWorkspace()}>
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>Login Gateway</span>
                </SecondaryButton>
              </>
            )}
          </div>
        </div>

        {authMode === 'google' && (
          <div className="border-t border-[#DCE4EC] dark:border-[#24364C] pt-4 space-y-2">
            <div className="text-xs font-medium text-[#475569] dark:text-[#9FB0C4]">
              Recent Cloud-Synced Workspace Operations ({cloudOperations.length})
            </div>
            {cloudOperations.length === 0 ? (
              <div className="rounded-[12px] border border-dashed border-[#DCE4EC] dark:border-[#24364C] px-4 py-4 text-xs text-[#64748B] dark:text-[#8DA2BA]">
                Submit a maintenance ticket, tenant onboarding, exhibition hold, or document upload to record your first Firestore operation.
              </div>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {cloudOperations.slice(0, 6).map((op) => (
                  <div
                    key={op.id}
                    className="rounded-[12px] border border-[#DCE4EC] dark:border-[#24364C] bg-[#F5F7FA]/70 dark:bg-[#142234]/70 px-3.5 py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#14283C] dark:text-[#F7F0E5] truncate">
                        {op.title}
                      </div>
                      <div className="text-[11px] text-[#475569] dark:text-[#9FB0C4] truncate">
                        {op.module} · {op.summary}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <StatusLabel
                        tone={op.status === 'resolved' ? 'emerald' : op.status === 'archived' ? 'slate' : 'gold'}
                        label={op.status}
                      />
                      {op.status === 'active' && (
                        <button
                          type="button"
                          onClick={() => void resolveCloudOperation(op.id, 'resolved')}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#DCE4EC] dark:border-[#2C4058] px-2 py-1 text-[11px] font-medium text-[#14283C] dark:text-[#D2B17C] hover:bg-white dark:hover:bg-[#1B2B40] cursor-pointer"
                        >
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          <span>Resolve</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </SurfaceCard>

      {/* Role Switcher Grid */}
      <SurfaceCard className="p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <UserCheck className="h-4 w-4 text-[#8C6730] dark:text-[#D2B17C]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-[#14283C] dark:text-[#F7F0E5]">
              Stakeholder Profiles &amp; Mall Leadership ({state.users.length})
            </h2>
          </div>
          <Link
            href="/profiles"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#8C6730] dark:text-[#D2B17C] hover:underline whitespace-nowrap"
          >
            <span>Open Profiles &amp; RBAC Matrix</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {state.users.map((u) => {
            const isActive = u.id === activeUser.id;
            const roleMeta = ROLE_META[u.role] ?? ROLE_META.centre_manager;
            const RoleIcon = roleMeta.icon;
            return (
              <button
                key={u.id}
                type="button"
                data-testid={`settings-switch-profile-${u.id}`}
                onClick={() => switchRole(u.id)}
                className={cn(
                  'text-left rounded-[14px] border p-4 transition-all cursor-pointer flex items-start gap-3',
                  isActive
                    ? cn('bg-[#FBF8F3] dark:bg-[#17263A]', roleMeta.accentBorder)
                    : 'border-[#DCE4EC] dark:border-[#24364C] hover:border-[#D2B17C]/55 bg-white/40 dark:bg-[#111E30]/40'
                )}
              >
                <span
                  className={cn(
                    'flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border mt-0.5',
                    roleMeta.accentBg,
                    roleMeta.accentBorder,
                    roleMeta.accentText
                  )}
                >
                  <RoleIcon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className={cn('text-[11px] font-semibold', roleMeta.accentText)}>
                      {u.roleLabel}
                    </span>
                    {isActive && <StatusLabel tone="emerald" label="Active" />}
                  </div>
                  <div className="text-sm font-semibold text-[#14283C] dark:text-[#F7F0E5] mt-0.5 truncate">
                    {u.name}
                  </div>
                  <div className="text-[11px] font-medium text-[#64748B] dark:text-[#8CA1B8] mt-0.5 tabular-nums truncate">
                    {u.organization ?? roleMeta.group}{u.phone ? ` · ${u.phone}` : ''}
                  </div>
                  <div className="text-xs text-[#475569] dark:text-[#9FB0C4] mt-1 leading-snug">
                    {u.scopeSummary}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </SurfaceCard>

      {/* Appearance & Portfolio Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <SurfaceCard className="lg:col-span-4 p-5 space-y-4">
          <h2 className="text-base font-semibold text-[#14283C] dark:text-[#F7F0E5]">
            Visual Preferences
          </h2>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`flex items-center justify-center gap-2 rounded-[12px] border px-3 py-3 text-xs font-medium cursor-pointer ${
                theme === 'dark'
                  ? 'border-[#D2B17C] bg-[#14283C] text-[#F7F0E5]'
                  : 'border-[#DCE4EC] dark:border-[#2C4058] text-[#475569] dark:text-[#9FB0C4]'
              }`}
            >
              <Moon className="h-4 w-4" aria-hidden="true" />
              <span>Dark Executive</span>
            </button>
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`flex items-center justify-center gap-2 rounded-[12px] border px-3 py-3 text-xs font-medium cursor-pointer ${
                theme === 'light'
                  ? 'border-[#8C6730] bg-[#FBF8F3] text-[#14283C]'
                  : 'border-[#DCE4EC] dark:border-[#2C4058] text-[#475569] dark:text-[#9FB0C4]'
              }`}
            >
              <Sun className="h-4 w-4" aria-hidden="true" />
              <span>High-Contrast Light</span>
            </button>
          </div>
          <div className="text-xs text-[#475569] dark:text-[#9FB0C4] leading-relaxed">
            Proposed product by <strong className="text-[#14283C] dark:text-[#F7F0E5]">Kabelo Kadiaka &amp; Sihle Makama</strong> (Carter Retail OS). Locale locked to <span className="font-mono">en-ZA</span> · <span className="font-mono">Africa/Johannesburg</span> · <span className="font-mono">ZAR (R)</span>.
          </div>
        </SurfaceCard>

        <SurfaceCard className="lg:col-span-8 p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-[#8C6730] dark:text-[#D2B17C]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-[#14283C] dark:text-[#F7F0E5]">
              Multi-Property Portfolio Comparison (Demo)
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {portfolioComparisons.map(({ property, kpis }) => {
              const isCurrent = property.id === activeProperty.id;
              const allowed = activeUser.propertyIds.includes(property.id);
              return (
                <div
                  key={property.id}
                  className={`rounded-[14px] border p-4 space-y-3 ${
                    isCurrent
                      ? 'border-[#8C6730] dark:border-[#D2B17C]'
                      : 'border-[#DCE4EC] dark:border-[#24364C]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-semibold text-[#14283C] dark:text-[#F7F0E5]">
                        {property.name}
                      </div>
                      <div className="text-xs text-[#475569] dark:text-[#9FB0C4]">
                        {property.suburb} · {formatSqm(kpis.totalRentableSqm)}
                      </div>
                    </div>
                    {isCurrent && <StatusLabel tone="gold" label="Selected" />}
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <div className="text-[#64748B] dark:text-[#7E92AA]">Unit Occupancy</div>
                      <div className="font-mono font-semibold tabular-nums">
                        {kpis.occupiedUnits}/{kpis.totalRentableUnits} ({kpis.unitOccupancyPct ?? 0}%)
                      </div>
                    </div>
                    <div>
                      <div className="text-[#64748B] dark:text-[#7E92AA]">Open Repairs</div>
                      <div className="font-mono font-semibold tabular-nums">
                        {kpis.openTicketsCount} ({kpis.overdueTicketsCount} overdue)
                      </div>
                    </div>
                    <div>
                      <div className="text-[#64748B] dark:text-[#7E92AA]">Area Occupancy</div>
                      <div className="font-mono font-semibold tabular-nums">
                        {kpis.areaOccupancyPct ?? 0}%
                      </div>
                    </div>
                    <div>
                      <div className="text-[#64748B] dark:text-[#7E92AA]">Reporting</div>
                      <div className="font-mono font-semibold tabular-nums">
                        {kpis.reportingCompletionPct ?? 0}%
                      </div>
                    </div>
                  </div>
                  {allowed && !isCurrent && (
                    <SecondaryButton
                      type="button"
                      onClick={() => switchProperty(property.id)}
                      className="w-full text-xs py-1.5 min-h-[34px]"
                    >
                      Switch Active Centre
                    </SecondaryButton>
                  )}
                </div>
              );
            })}
          </div>
        </SurfaceCard>
      </div>

      {/* Future Concept: Sustainability & AI Insights (Scripted Sample Only) */}
      <SurfaceCard className="p-5 space-y-3 border-[#AD8551]/35 dark:border-[#D2B17C]/35">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Leaf className="h-4 w-4 text-emerald-600 dark:text-emerald-300" aria-hidden="true" />
            <h2 className="text-base font-semibold text-[#14283C] dark:text-[#F7F0E5]">
              Future Concept: Sustainability &amp; AI Operations Insights
            </h2>
          </div>
          <StatusLabel tone="gold" label="Scripted Concept Only · Not Active AI" />
        </div>
        <p className="text-xs text-[#475569] dark:text-[#9FB0C4] leading-relaxed">
          Future roadmap module illustrating how AWS Cape Town telemetry could surface energy &amp; maintenance recommendations. No live AI inference, BMS sensor feeds, or LLM calls run in this frontend prototype.
        </p>
        <div className="rounded-[14px] bg-[#F5F7FA] dark:bg-[#162436] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#8C6730] dark:text-[#D2B17C]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Scripted Example Insight · North Anchor Wing HVAC</span>
            </div>
            <p className="text-xs text-[#14283C] dark:text-[#F7F0E5]">
              Scheduling chiller evening setback 30 minutes earlier on Mon–Thu after line-shop close (18:00) is an illustrative target for ~7% peak-tariff demand reduction (sample figure only).
            </p>
          </div>
          <div className="text-right shrink-0">
            <div className="text-[11px] text-[#64748B] dark:text-[#7E92AA]">Illustrative Target</div>
            <div className="text-sm font-mono font-semibold text-emerald-700 dark:text-emerald-300">
              {formatZAR(4200000)} / mo est.
            </div>
          </div>
        </div>
      </SurfaceCard>

      {/* AWS Cape Town & Cloudflare Service Adapter Blueprint */}
      <SurfaceCard className="overflow-hidden">
        <div className="px-5 py-4 border-b border-[#DCE4EC] dark:border-[#24364C] flex items-center gap-2">
          <Server className="h-4 w-4 text-[#8C6730] dark:text-[#D2B17C]" aria-hidden="true" />
          <h2 className="text-base font-semibold text-[#14283C] dark:text-[#F7F0E5]">
            Production Architecture &amp; Service Adapters (AWS Cape Town af-south-1 + Cloudflare)
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#DCE4EC] dark:border-[#24364C] text-[#475569] dark:text-[#9FB0C4] uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Layer</th>
                <th className="py-3 px-4">Target Cloud Provider</th>
                <th className="py-3 px-4">Adapter Contract</th>
                <th className="py-3 px-4">Prototype Mode</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE4EC] dark:divide-[#24364C]">
              {SERVICE_INTEGRATION_BLUEPRINT.map((row) => (
                <tr key={row.layer}>
                  <td className="py-3 px-4 font-semibold text-[#14283C] dark:text-[#F7F0E5]">{row.layer}</td>
                  <td className="py-3 px-4 text-[#475569] dark:text-[#9FB0C4]">{row.provider}</td>
                  <td className="py-3 px-4 font-mono text-[#8C6730] dark:text-[#D2B17C]">{row.endpointContract}</td>
                  <td className="py-3 px-4 text-[#475569] dark:text-[#9FB0C4]">{row.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SurfaceCard>

      {/* Reset Demo Confirmation Modal */}
      <Modal
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        title="Reset Prototype Dataset?"
        subtitle="Restores all 66 Newmarket units, maintenance tickets, campaigns, notices, and turnover returns to the clean 26 Nov 2026 baseline."
      >
        <div className="space-y-4">
          <p className="text-sm text-[#475569] dark:text-[#9FB0C4]">
            Any stores, work orders, exhibition holds, or turnover submissions created during this browser session will be cleared from local storage.
          </p>
          <div className="flex justify-end gap-2">
            <SecondaryButton type="button" onClick={() => setResetConfirmOpen(false)}>
              Cancel
            </SecondaryButton>
            <DangerButton
              type="button"
              onClick={() => {
                resetDemoData();
                setResetConfirmOpen(false);
              }}
            >
              Confirm Demo Reset
            </DangerButton>
          </div>
        </div>
      </Modal>
    </div>
  );
}
