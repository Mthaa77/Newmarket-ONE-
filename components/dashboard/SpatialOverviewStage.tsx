'use client';

import React, { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Box,
  Columns2,
  Layers,
  Map as MapIcon,
  Store,
  Wrench,
} from 'lucide-react';
import {
  can,
  formatSqm,
  getUnitOccupancyMap,
} from '@/lib/domain';
import {
  computeMallUnitVisuals,
  type MallHeatmapLayer,
} from '@/lib/mall-map-utils';
import { useAppStore } from '@/lib/store';
import type { MaintenanceTicket } from '@/lib/types';
import {
  PrimaryButton,
  SecondaryButton,
  SegmentedControl,
  StatusLabel,
} from '@/components/ui/primitives';
import { MallMap } from '@/components/map/MallMap';
import { cn } from '@/lib/utils';

const MallThreeTwin = dynamic(
  () => import('@/components/map/MallThreeTwin').then((mod) => mod.MallThreeTwin),
  {
    ssr: false,
    loading: () => (
      <div className="h-[420px] xl:h-[480px] flex items-center justify-center rounded-[20px] bg-[#0B1523] border border-[#22344A] text-xs text-[#9CB0C6]">
        Initializing 3D Architectural Mall Twin...
      </div>
    ),
  }
);

type SpatialStageMode = 'split' | '3d' | '2d';

interface SpatialOverviewStageProps {
  defaultLayer?: MallHeatmapLayer;
  includeLeasingLayer?: boolean;
  kicker?: string;
  title?: string;
  subtitle?: string;
  icon?: React.ComponentType<{ className?: string }>;
  accentBgClass?: string;
  accentTextClass?: string;
  headerActions?: React.ReactNode;
  asideSlot?: React.ReactNode;
  testId?: string;
}

export function SpatialOverviewStage({
  defaultLayer = 'occupancy',
  includeLeasingLayer = true,
  kicker = 'Live Precinct Spatial Twin · 66 Mapped Bays',
  title = '3D Architectural Twin & Interactive Floorplan',
  subtitle = 'Orbit the 3D precinct model or inspect all 66 SVG floorplan polygons side-by-side with synchronized occupancy, maintenance, and campaign heatmaps.',
  icon: HeaderIcon = Box,
  accentBgClass = 'bg-[#9E7438]/14 dark:bg-[#D2B17C]/15',
  accentTextClass = 'text-[#8C6730] dark:text-[#D2B17C]',
  headerActions,
  asideSlot,
  testId = 'spatial-overview-stage',
}: SpatialOverviewStageProps) {
  const router = useRouter();
  const { state, activeUser, activeProperty, kpis } = useAppStore();

  const [stageMode, setStageMode] = useState<SpatialStageMode>('split');
  const [layer, setLayer] = useState<MallHeatmapLayer>(defaultLayer);

  const propUnits = useMemo(
    () => state.units.filter((u) => u.propertyId === activeProperty.id),
    [state.units, activeProperty.id]
  );

  const occByUnit = useMemo(
    () => getUnitOccupancyMap(state.occupancies, activeProperty.id),
    [state.occupancies, activeProperty.id]
  );

  const retailersById = useMemo(
    () => new Map(state.retailers.map((r) => [r.id, r])),
    [state.retailers]
  );

  const openTicketsByUnit = useMemo(() => {
    const map = new Map<string, MaintenanceTicket[]>();
    for (const t of state.tickets) {
      if (t.propertyId !== activeProperty.id || !t.unitId) continue;
      if (t.status === 'resolved' || t.status === 'cancelled') continue;
      const list = map.get(t.unitId) ?? [];
      list.push(t);
      map.set(t.unitId, list);
    }
    return map;
  }, [state.tickets, activeProperty.id]);

  const activeCampaign = useMemo(
    () =>
      state.campaigns.find(
        (c) =>
          c.propertyId === activeProperty.id &&
          (c.status === 'open' || c.status === 'review' || c.status === 'published')
      ) ?? null,
    [state.campaigns, activeProperty.id]
  );

  const { visuals: unitVisuals, legend } = useMemo(
    () =>
      computeMallUnitVisuals({
        units: propUnits,
        occByUnit,
        retailersById,
        openTicketsByUnit,
        activeCampaign,
        layer,
        clockIso: state.demoClockIso,
      }),
    [propUnits, occByUnit, retailersById, openTicketsByUnit, activeCampaign, layer, state.demoClockIso]
  );

  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(() => {
    const defaultUnit =
      propUnits.find((u) => u.unitCode === 'NM-035') ??
      propUnits.find((u) => u.unitCode === 'AT-04') ??
      propUnits[0];
    return defaultUnit?.id ?? null;
  });

  const selectedVisual = useMemo(
    () => unitVisuals.find((v) => v.unit.id === selectedUnitId) ?? unitVisuals[0] ?? null,
    [unitVisuals, selectedUnitId]
  );

  const selectedOcc = selectedVisual ? occByUnit.get(selectedVisual.unit.id) : undefined;
  const selectedTickets = selectedVisual ? openTicketsByUnit.get(selectedVisual.unit.id) ?? [] : [];
  const selectedCertsCount = selectedOcc
    ? state.complianceCerts.filter((c) => c.occupancyId === selectedOcc.id).length
    : 0;

  const layerOptions: Array<{ value: MallHeatmapLayer; label: string }> = [
    { value: 'occupancy', label: 'Occupancy' },
    { value: 'maintenance', label: 'Maintenance' },
    { value: 'campaigns', label: 'Campaigns' },
    ...(includeLeasingLayer ? [{ value: 'leasing' as const, label: 'Leasing' }] : []),
  ];

  const threeDVisuals = useMemo(
    () =>
      unitVisuals.map((v) => ({
        unit: v.unit,
        colorHex: v.colorHex,
        label: v.retailerName,
        statusText: v.statusText,
      })),
    [unitVisuals]
  );

  return (
    <section
      className="space-y-4"
      data-testid={testId}
    >
      {/* Unified Stage Header */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4 pb-3 border-b border-[#DAE2EB] dark:border-[#22344A]">
        <div className="flex items-start gap-3 min-w-0">
          <span
            className={cn(
              'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#DAE2EB] dark:border-[#22344A]',
              accentBgClass,
              accentTextClass
            )}
          >
            <HeaderIcon className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className={cn('text-xs font-semibold', accentTextClass)}>{kicker}</div>
            <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#102033] dark:text-[#F7F0E5] mt-0.5">
              {title}
            </h2>
            <p className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6] max-w-2xl mt-0.5 leading-relaxed">
              {subtitle}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {headerActions}
          <SecondaryButton
            type="button"
            onClick={() =>
              router.push(
                selectedVisual
                  ? `/map?unit=${selectedVisual.unit.unitCode}&layer=${layer}`
                  : `/map?layer=${layer}`
              )
            }
          >
            <span>Open Full Map</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </SecondaryButton>
        </div>
      </div>

      {/* Mode & Synchronized Heatmap Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <SegmentedControl<SpatialStageMode>
            ariaLabel="Overview spatial stage layout"
            value={stageMode}
            onChange={setStageMode}
            options={[
              { value: 'split', label: '3D + Floorplan', icon: Columns2 },
              { value: '3d', label: '3D Twin', icon: Box },
              { value: '2d', label: '2D Floorplan', icon: MapIcon },
            ]}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4A5B6E] dark:text-[#9CB0C6]">
            <Layers className="h-3.5 w-3.5 text-[#9E7438] dark:text-[#D2B17C]" aria-hidden="true" />
            <span>Heatmap</span>
          </span>
          <SegmentedControl<MallHeatmapLayer>
            ariaLabel="Synchronized spatial heatmap layer"
            value={layer}
            onChange={setLayer}
            options={layerOptions}
          />
        </div>
      </div>

      {/* Main Spatial Canvas Area */}
      {stageMode === 'split' ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Left: Interactive 3D Architectural Twin */}
          <div className="xl:col-span-7 min-w-0 space-y-2.5" data-testid="overview-3d-panel">
            <MallThreeTwin
              unitVisuals={threeDVisuals}
              propertyId={activeProperty.id}
              layer={layer}
              selectedUnitId={selectedVisual?.unit.id ?? null}
              onSelectUnit={(uid) => setSelectedUnitId(uid)}
              compact
            />
          </div>

          {/* Right: Interactive 2D SVG Floorplan + Synchronized Unit Inspector (or Role Aside) */}
          <div className="xl:col-span-5 min-w-0 space-y-3" data-testid="overview-floorplan-panel">
            <MallMap
              propertyId={activeProperty.id}
              propertyName={activeProperty.name}
              units={state.units}
              occupancies={state.occupancies}
              retailers={state.retailers}
              tickets={state.tickets}
              campaigns={state.campaigns}
              exhibitionSpaces={state.exhibitionSpaces}
              exhibitionBookings={state.exhibitionBookings}
              clockIso={state.demoClockIso}
              layer={layer}
              onLayerChange={setLayer}
              includeLeasingLayer={includeLeasingLayer}
              selectedUnitId={selectedVisual?.unit.id ?? null}
              onSelectUnit={(uid) => setSelectedUnitId(uid)}
              compact
              showControlsToolbar={false}
              showWingPresets={false}
              showSearch={false}
              showLegend={false}
            />

            {/* Synchronized Unit Inspector Strip */}
            {selectedVisual && (
              <div
                className="rounded-[16px] border border-[#DAE2EB] dark:border-[#22344A] bg-[#F7F9FC]/90 dark:bg-[#0D1725]/90 p-4 space-y-3"
                data-testid="overview-unit-inspector"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono text-[#8C6730] dark:text-[#D2B17C]">
                      <span>{selectedVisual.unit.unitCode}</span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{selectedVisual.unit.zone}</span>
                    </div>
                    <div className="font-display text-base font-semibold text-[#102033] dark:text-[#F7F0E5] truncate mt-0.5">
                      {selectedVisual.retailerName}
                    </div>
                    <div className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6] tabular-nums">
                      {selectedVisual.category} · {formatSqm(selectedVisual.unit.areaSqm)}
                    </div>
                  </div>
                  <StatusLabel
                    tone={
                      selectedVisual.unit.status === 'under_fitout'
                        ? 'amber'
                        : selectedOcc
                        ? 'emerald'
                        : 'coral'
                    }
                    label={selectedVisual.statusText}
                  />
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-[#DAE2EB] dark:border-[#22344A] text-xs tabular-nums">
                  <div>
                    <div className="text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6]">Open Tickets</div>
                    <div className="font-mono font-semibold text-[#102033] dark:text-[#F7F0E5]">
                      {selectedTickets.length}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6]">Compliance</div>
                    <div className="font-mono font-semibold text-[#102033] dark:text-[#F7F0E5]">
                      {selectedCertsCount} cert{selectedCertsCount === 1 ? '' : 's'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6]">Occupancy</div>
                    <div className="font-mono font-semibold text-[#102033] dark:text-[#F7F0E5]">
                      {kpis.occupiedUnits}/{kpis.totalRentableUnits}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {can(activeUser, 'view:tenants_all') && (
                    <PrimaryButton
                      type="button"
                      onClick={() => router.push(`/tenants?unit=${selectedVisual.unit.unitCode}`)}
                      className="text-xs py-1.5 min-h-[36px]"
                    >
                      <Store className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>View Store</span>
                    </PrimaryButton>
                  )}
                  {can(activeUser, 'create:ticket') && (
                    <SecondaryButton
                      type="button"
                      onClick={() => router.push(`/maintenance?unitId=${selectedVisual.unit.id}`)}
                      className="text-xs py-1.5 min-h-[36px]"
                    >
                      <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Log Fault</span>
                    </SecondaryButton>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : stageMode === '3d' ? (
        <div data-testid="overview-3d-panel">
          <MallThreeTwin
            unitVisuals={threeDVisuals}
            propertyId={activeProperty.id}
            layer={layer}
            selectedUnitId={selectedVisual?.unit.id ?? null}
            onSelectUnit={(uid) => setSelectedUnitId(uid)}
          />
        </div>
      ) : (
        <div data-testid="overview-floorplan-panel">
          <MallMap
            propertyId={activeProperty.id}
            propertyName={activeProperty.name}
            units={state.units}
            occupancies={state.occupancies}
            retailers={state.retailers}
            tickets={state.tickets}
            campaigns={state.campaigns}
            exhibitionSpaces={state.exhibitionSpaces}
            exhibitionBookings={state.exhibitionBookings}
            clockIso={state.demoClockIso}
            layer={layer}
            onLayerChange={setLayer}
            includeLeasingLayer={includeLeasingLayer}
            showLayerSelector={false}
            selectedUnitId={selectedVisual?.unit.id ?? null}
            onSelectUnit={(uid) => setSelectedUnitId(uid)}
          />
        </div>
      )}

      {/* Optional Role-Specific Operational Strip (Contractors, Atrium Courts, Vacancies) */}
      {asideSlot && (
        <div className="pt-4 border-t border-[#DAE2EB] dark:border-[#22344A]">{asideSlot}</div>
      )}

      {/* Shared Synchronized Heatmap Legend Footer */}
      {stageMode !== '2d' && (
        <div className="pt-3 border-t border-[#DAE2EB] dark:border-[#22344A] flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            {legend.map((item) => (
              <div
                key={item.key}
                className="flex items-center gap-2 text-[#102033] dark:text-[#F7F0E5]"
              >
                <span
                  className="h-3 w-3 rounded-[4px] shrink-0 border border-white/20"
                  style={{ backgroundColor: item.color }}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
                <span className="font-mono tabular-nums text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6]">
                  ({item.count})
                </span>
              </div>
            ))}
          </div>
          <span className="text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6] tabular-nums">
            {kpis.occupiedUnits}/{kpis.totalRentableUnits} units leased · Synchronized 3D + 2D telemetry
          </span>
        </div>
      )}
    </section>
  );
}
