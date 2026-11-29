'use client';

import React, { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter, useSearchParams } from 'next/navigation';
import { Box, Calendar, Map as MapIcon, Maximize2, Sparkles, Store, Wrench } from 'lucide-react';
import {
  can,
  formatDateZA,
  formatSqm,
  formatZAR,
  getUnitOccupancyMap,
} from '@/lib/domain';
import {
  computeMallUnitVisuals,
  type MallHeatmapLayer,
} from '@/lib/mall-map-utils';
import { useAppStore } from '@/lib/store';
import type { ExhibitionBooking, MaintenanceTicket } from '@/lib/types';
import {
  DemoBannerNote,
  EmptyState,
  PrimaryButton,
  SecondaryButton,
  SegmentedControl,
  StatusLabel,
  SurfaceCard,
} from '@/components/ui/primitives';
import { FeatureHero } from '@/components/ui/FeatureHero';
import { MallMap } from './MallMap';

const MallThreeTwin = dynamic(
  () => import('./MallThreeTwin').then((mod) => mod.MallThreeTwin),
  {
    ssr: false,
    loading: () => (
      <div className="h-[540px] flex items-center justify-center rounded-[20px] bg-[#09121E] border border-[#22344A] text-sm text-[#9CB0C6]">
        Initializing 3D Architectural Mall Twin...
      </div>
    ),
  }
);

type ViewMode = '2d' | '3d';

export function MallMapView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialUnitCode = searchParams.get('unit') ?? '';
  const initialLayerParam = searchParams.get('layer');

  const { state, activeUser, activeProperty, kpis } = useAppStore();

  const propUnits = useMemo(
    () => state.units.filter((u) => u.propertyId === activeProperty.id),
    [state.units, activeProperty.id]
  );

  const initialUnit = useMemo(() => {
    if (initialUnitCode) {
      return (
        propUnits.find((u) => u.unitCode.toLowerCase() === initialUnitCode.toLowerCase()) ??
        propUnits[0] ??
        null
      );
    }
    if (activeUser.role === 'store_manager' && activeUser.occupancyId) {
      const occ = state.occupancies.find((o) => o.id === activeUser.occupancyId);
      if (occ) {
        return propUnits.find((u) => u.id === occ.unitId) ?? propUnits[0] ?? null;
      }
    }
    return propUnits.find((u) => u.unitCode === 'AT-04') ?? propUnits[0] ?? null;
  }, [initialUnitCode, propUnits, activeUser, state.occupancies]);

  const initialLayer: MallHeatmapLayer =
    initialLayerParam === 'maintenance' ||
    initialLayerParam === 'campaigns' ||
    initialLayerParam === 'leasing'
      ? initialLayerParam
      : 'occupancy';

  const [viewMode, setViewMode] = useState<ViewMode>('3d');
  const [layer, setLayer] = useState<MallHeatmapLayer>(initialLayer);
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(initialUnit?.id ?? null);
  const [selectedExId, setSelectedExId] = useState<string | null>(null);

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

  const propExhibitions = useMemo(
    () => state.exhibitionSpaces.filter((s) => s.propertyId === activeProperty.id),
    [state.exhibitionSpaces, activeProperty.id]
  );

  const activeBookingsBySpace = useMemo(() => {
    const map = new Map<string, ExhibitionBooking[]>();
    for (const b of state.exhibitionBookings) {
      if (b.propertyId !== activeProperty.id) continue;
      if (b.status === 'cancelled' || b.status === 'rejected') continue;
      const list = map.get(b.spaceId) ?? [];
      list.push(b);
      map.set(b.spaceId, list);
    }
    return map;
  }, [state.exhibitionBookings, activeProperty.id]);

  const { visuals: unitVisuals, legend: legendItems } = useMemo(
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

  const selectedVisual = useMemo(
    () => unitVisuals.find((v) => v.unit.id === selectedUnitId) ?? unitVisuals[0] ?? null,
    [unitVisuals, selectedUnitId]
  );

  const selectedExhibition = useMemo(
    () => (selectedExId ? propExhibitions.find((e) => e.id === selectedExId) ?? null : null),
    [selectedExId, propExhibitions]
  );

  const selectedOcc = selectedVisual ? occByUnit.get(selectedVisual.unit.id) : undefined;
  const selectedTickets = selectedVisual ? openTicketsByUnit.get(selectedVisual.unit.id) ?? [] : [];
  const selectedCerts = selectedOcc
    ? state.complianceCerts.filter((c) => c.occupancyId === selectedOcc.id)
    : [];

  const canSeeFullLeasing = can(activeUser, 'view:leasing') || can(activeUser, 'view:tenants_all');

  if (propUnits.length === 0) {
    return (
      <EmptyState
        title="No floor plan units registered"
        description="Switch back to Mall at Newmarket or reset the demo dataset."
      />
    );
  }

  return (
    <div className="space-y-5">
      <FeatureHero
        kicker={`${activeProperty.name} · Conceptual Spatial Twin`}
        title="Interactive Mall Map & 3D Twin"
        description={`Inspect all ${propUnits.length} conceptual retail unit polygons, clickable atrium exhibition courts, live maintenance hotspots, leasing expiry horizons, and seasonal campaign participation across 2D SVG and 3D views.`}
        illustration="map"
        onboardingTrack="operations_bookings"
        highlights={[
          { label: 'Mapped Units', numericValue: propUnits.length },
          { label: 'Occupied', numericValue: kpis.occupiedUnits },
          { label: 'Exhibition Courts', numericValue: propExhibitions.length },
        ]}
        actions={
          <SegmentedControl<ViewMode>
            ariaLabel="Map view mode"
            value={viewMode}
            onChange={setViewMode}
            options={[
              { value: '2d', label: '2D Schematic SVG', icon: MapIcon },
              { value: '3d', label: '3D Architectural Twin', icon: Box },
            ]}
          />
        }
      />

      <DemoBannerNote text="Conceptual schematic layout only — illustrative operational zoning for leadership demonstration, not an architectural floor plan, municipal drawing, or live GIS CAD survey." />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Reusable 2D SVG MallMap OR 3D Architectural Twin */}
        <div className="xl:col-span-8 space-y-3">
          {viewMode === '3d' ? (
            <>
              <SurfaceCard className="p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-medium text-[#4A5B6E] dark:text-[#9CB0C6]">
                  3D Heatmap Overlay
                </span>
                <SegmentedControl<MallHeatmapLayer>
                  ariaLabel="3D map heatmap layer"
                  value={layer}
                  onChange={setLayer}
                  options={[
                    { value: 'occupancy', label: 'Occupancy' },
                    { value: 'maintenance', label: 'Maintenance' },
                    { value: 'campaigns', label: 'Campaigns' },
                    { value: 'leasing', label: 'Leasing' },
                  ]}
                />
              </SurfaceCard>
              <MallThreeTwin
                unitVisuals={unitVisuals}
                propertyId={activeProperty.id}
                layer={layer}
                selectedUnitId={selectedUnitId}
                onSelectUnit={(uid) => {
                  setSelectedExId(null);
                  setSelectedUnitId(uid);
                }}
              />
              <SurfaceCard className="px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-4">
                  {legendItems.map((item) => (
                    <div
                      key={item.key}
                      className="flex items-center gap-2 text-xs text-[#102033] dark:text-[#F7F0E5]"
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
                <div className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6] tabular-nums">
                  {kpis.occupiedUnits}/{kpis.totalRentableUnits} units occupied ({kpis.unitOccupancyPct ?? 0}%)
                </div>
              </SurfaceCard>
            </>
          ) : (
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
              includeLeasingLayer
              selectedUnitId={selectedUnitId}
              onSelectUnit={(uid) => {
                setSelectedExId(null);
                setSelectedUnitId(uid);
              }}
              selectedExhibitionId={selectedExId}
              onSelectExhibition={(exId) => setSelectedExId(exId)}
            />
          )}
        </div>

        {/* Right: Selected Exhibition Court OR Selected Unit Inspection Panel */}
        <div className="xl:col-span-4 space-y-4">
          {selectedExhibition ? (
            <SurfaceCard className="p-5 space-y-5">
              <div className="flex items-start justify-between gap-3 border-b border-[#DAE2EB] dark:border-[#22344A] pb-4">
                <div>
                  <div className="flex items-center gap-2 text-xs font-mono text-[#8C6730] dark:text-[#D2B17C]">
                    <span>{selectedExhibition.code}</span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedExhibition.zone}</span>
                  </div>
                  <h2 className="font-display text-xl font-semibold text-[#102033] dark:text-[#F7F0E5] mt-1">
                    {selectedExhibition.name}
                  </h2>
                  <p className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6] mt-0.5">
                    Exhibition Court · {selectedExhibition.dimensionsM}
                  </p>
                </div>
                <StatusLabel tone="gold" label="Bookable Court" />
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-[12px] bg-[#F4F6F9] dark:bg-[#162538] p-3">
                  <div className="text-[#4A5B6E] dark:text-[#9CB0C6]">Footprint</div>
                  <div className="font-semibold font-mono tabular-nums text-[#102033] dark:text-[#F7F0E5] mt-0.5">
                    {formatSqm(selectedExhibition.areaSqm)}
                  </div>
                </div>
                <div className="rounded-[12px] bg-[#F4F6F9] dark:bg-[#162538] p-3">
                  <div className="text-[#4A5B6E] dark:text-[#9CB0C6]">Indicative Rate</div>
                  <div className="font-semibold font-mono tabular-nums text-[#102033] dark:text-[#F7F0E5] mt-0.5">
                    {formatZAR(selectedExhibition.indicativeDailyRateCents)} / day
                  </div>
                </div>
                <div className="rounded-[12px] bg-[#F4F6F9] dark:bg-[#162538] p-3 col-span-2">
                  <div className="text-[#4A5B6E] dark:text-[#9CB0C6]">Power &amp; Services</div>
                  <div className="font-semibold text-[#102033] dark:text-[#F7F0E5] mt-0.5">
                    {selectedExhibition.powerSupply}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-medium text-[#4A5B6E] dark:text-[#9CB0C6]">
                  Scheduled Activations ({activeBookingsBySpace.get(selectedExhibition.id)?.length ?? 0})
                </div>
                {(activeBookingsBySpace.get(selectedExhibition.id) ?? []).slice(0, 3).map((b) => (
                  <div
                    key={b.id}
                    className="rounded-[12px] border border-[#DAE2EB] dark:border-[#22344A] p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#102033] dark:text-[#F7F0E5] truncate">
                        {b.activationTitle}
                      </span>
                      <StatusLabel
                        tone={b.status === 'confirmed' || b.status === 'approved' ? 'emerald' : 'amber'}
                        label={b.status.replace('_', ' ')}
                      />
                    </div>
                    <div className="text-[#4A5B6E] dark:text-[#9CB0C6] mt-1 tabular-nums">
                      {b.applicantCompany} · {formatDateZA(b.startDate)} – {formatDateZA(b.endDate)}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-col gap-2 pt-1">
                <PrimaryButton
                  type="button"
                  onClick={() => router.push('/exhibitions')}
                  className="w-full"
                >
                  <Calendar className="h-4 w-4" aria-hidden="true" />
                  <span>Manage in Exhibitions Calendar</span>
                </PrimaryButton>
                <SecondaryButton
                  type="button"
                  onClick={() => setSelectedExId(null)}
                  className="w-full"
                >
                  <span>Back to Unit Inspector</span>
                </SecondaryButton>
              </div>
            </SurfaceCard>
          ) : (
            selectedVisual && (
              <SurfaceCard className="p-5 space-y-5">
                <div className="flex items-start justify-between gap-3 border-b border-[#DAE2EB] dark:border-[#22344A] pb-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs font-mono text-[#8C6730] dark:text-[#D2B17C]">
                      <span className="whitespace-nowrap shrink-0">{selectedVisual.unit.unitCode}</span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{selectedVisual.unit.zone}</span>
                    </div>
                    <h2 className="font-display text-xl font-semibold text-[#102033] dark:text-[#F7F0E5] mt-1">
                      {selectedVisual.retailerName}
                    </h2>
                    <p className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6] mt-0.5">
                      {selectedVisual.category} · {formatSqm(selectedVisual.unit.areaSqm)}
                    </p>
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

                {/* Metadata Grid */}
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-[12px] bg-[#F4F6F9] dark:bg-[#162538] p-3">
                    <div className="text-[#4A5B6E] dark:text-[#9CB0C6]">Unit Type</div>
                    <div className="font-semibold text-[#102033] dark:text-[#F7F0E5] mt-0.5 capitalize">
                      {selectedVisual.unit.unitType.replace('_', ' ')}
                    </div>
                  </div>
                  <div className="rounded-[12px] bg-[#F4F6F9] dark:bg-[#162538] p-3">
                    <div className="text-[#4A5B6E] dark:text-[#9CB0C6]">Rentable GLA</div>
                    <div className="font-semibold font-mono tabular-nums text-[#102033] dark:text-[#F7F0E5] mt-0.5">
                      {formatSqm(selectedVisual.unit.areaSqm)}
                    </div>
                  </div>
                  <div className="rounded-[12px] bg-[#F4F6F9] dark:bg-[#162538] p-3">
                    <div className="text-[#4A5B6E] dark:text-[#9CB0C6]">Open Maintenance</div>
                    <div className="font-semibold font-mono tabular-nums text-[#102033] dark:text-[#F7F0E5] mt-0.5">
                      {selectedTickets.length} {selectedTickets.length === 1 ? 'ticket' : 'tickets'}
                    </div>
                  </div>
                  <div className="rounded-[12px] bg-[#F4F6F9] dark:bg-[#162538] p-3">
                    <div className="text-[#4A5B6E] dark:text-[#9CB0C6]">Compliance Certs</div>
                    <div className="font-semibold font-mono tabular-nums text-[#102033] dark:text-[#F7F0E5] mt-0.5">
                      {selectedCerts.length} on file
                    </div>
                  </div>
                </div>

                {/* Scoped Leasing Details */}
                {selectedOcc && canSeeFullLeasing && (
                  <div className="rounded-[14px] border border-[#DAE2EB] dark:border-[#22344A] p-3.5 space-y-1.5 text-xs">
                    <div className="font-medium text-[#102033] dark:text-[#F7F0E5]">
                      Occupancy Reference ({selectedOcc.leaseRefId})
                    </div>
                    <div className="text-[#4A5B6E] dark:text-[#9CB0C6] tabular-nums">
                      Term: {formatDateZA(selectedOcc.activeFrom)} — {formatDateZA(selectedOcc.activeTo)}
                    </div>
                    <div className="text-[#4A5B6E] dark:text-[#9CB0C6]">
                      Primary Contact: {selectedOcc.contacts[0]?.name ?? 'Store Team'}
                    </div>
                  </div>
                )}

                {/* Open Tickets Preview */}
                {selectedTickets.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-xs font-medium text-[#4A5B6E] dark:text-[#9CB0C6]">
                      Active Work Orders
                    </div>
                    {selectedTickets.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => router.push(`/maintenance?ticket=${t.id}`)}
                        className="w-full text-left rounded-[12px] border border-[#DAE2EB] dark:border-[#22344A] p-3 hover:border-[#D2B17C]/60 cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-mono text-[#8C6730] dark:text-[#D2B17C]">
                            {t.ticketNumber}
                          </span>
                          <StatusLabel tone="amber" label={t.status.replace('_', ' ')} />
                        </div>
                        <div className="text-xs font-medium text-[#102033] dark:text-[#F7F0E5] mt-1 truncate">
                          {t.title}
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {/* Shortcuts */}
                <div className="flex flex-col gap-2 pt-2">
                  {can(activeUser, 'view:tenants_all') && (
                    <PrimaryButton
                      type="button"
                      onClick={() => router.push(`/tenants?unit=${selectedVisual.unit.unitCode}`)}
                      className="w-full"
                    >
                      <Store className="h-4 w-4" aria-hidden="true" />
                      <span>Open Unit in Tenants Directory</span>
                    </PrimaryButton>
                  )}
                  {can(activeUser, 'create:ticket') && (
                    <SecondaryButton
                      type="button"
                      onClick={() => router.push(`/maintenance?unitId=${selectedVisual.unit.id}`)}
                      className="w-full"
                    >
                      <Wrench className="h-4 w-4" aria-hidden="true" />
                      <span>Log Fault for {selectedVisual.unit.unitCode}</span>
                    </SecondaryButton>
                  )}
                  <SecondaryButton
                    type="button"
                    onClick={() => setViewMode(viewMode === '2d' ? '3d' : '2d')}
                    className="w-full"
                  >
                    <Maximize2 className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {viewMode === '2d'
                        ? 'Inspect in 3D Architectural Twin'
                        : 'Return to 2D Schematic'}
                    </span>
                  </SecondaryButton>
                </div>
              </SurfaceCard>
            )
          )}

          {/* Quick Exhibition Courts Directory */}
          <SurfaceCard className="p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#102033] dark:text-[#F7F0E5]">
                <Sparkles className="h-3.5 w-3.5 text-[#D2B17C]" aria-hidden="true" />
                <span>Exhibition Courts ({propExhibitions.length})</span>
              </div>
              <button
                type="button"
                onClick={() => router.push('/exhibitions')}
                className="text-xs font-medium text-[#8C6730] dark:text-[#D2B17C] hover:underline cursor-pointer"
              >
                Schedule →
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {propExhibitions.map((sp) => {
                const count = activeBookingsBySpace.get(sp.id)?.length ?? 0;
                const active = selectedExId === sp.id;
                return (
                  <button
                    key={sp.id}
                    type="button"
                    onClick={() => {
                      setViewMode('2d');
                      setSelectedExId(sp.id);
                    }}
                    className={`rounded-[11px] border p-2.5 text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-[#D2B17C] bg-[#9E7438]/12 dark:bg-[#D2B17C]/14'
                        : 'border-[#DAE2EB] dark:border-[#22344A] hover:border-[#D2B17C]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-mono text-[#8C6730] dark:text-[#D2B17C]">
                      <span>{sp.code}</span>
                      <span className="tabular-nums text-[#4A5B6E] dark:text-[#9CB0C6]">
                        {count} booked
                      </span>
                    </div>
                    <div className="text-xs font-medium text-[#102033] dark:text-[#F7F0E5] truncate mt-0.5">
                      {sp.name}
                    </div>
                  </button>
                );
              })}
            </div>
          </SurfaceCard>
        </div>
      </div>
    </div>
  );
}
