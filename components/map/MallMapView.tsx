'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Box,
  Calendar,
  Compass,
  Layers,
  Map as MapIcon,
  Maximize2,
  RotateCcw,
  Search,
  Sparkles,
  Store,
  Wrench,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  can,
  DEMO_TODAY,
  formatDateZA,
  formatSqm,
  formatZAR,
  getUnitOccupancyMap,
  isTicketOverdue,
} from '@/lib/domain';
import { useAppStore } from '@/lib/store';
import type { ExhibitionBooking, MaintenanceTicket } from '@/lib/types';
import type { MallUnitVisual } from './MallThreeTwin';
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

type MapLayer = 'occupancy' | 'maintenance' | 'leasing' | 'campaigns';
type ViewMode = '2d' | '3d';
type WingPresetKey = 'all' | 'north' | 'fashion' | 'atrium' | 'dining' | 'south';

const WING_PRESETS: Record<
  WingPresetKey,
  { label: string; zoom: number; pan: { x: number; y: number } }
> = {
  all: { label: 'All Wings', zoom: 1, pan: { x: 0, y: 0 } },
  north: { label: 'North Anchors', zoom: 1.48, pan: { x: 0, y: 155 } },
  fashion: { label: 'Fashion Spine', zoom: 1.55, pan: { x: 185, y: 0 } },
  atrium: { label: 'Central Atrium', zoom: 1.65, pan: { x: 0, y: 0 } },
  dining: { label: 'Dining Terrace', zoom: 1.55, pan: { x: -185, y: 0 } },
  south: { label: 'South Services', zoom: 1.48, pan: { x: 0, y: -155 } },
};

const STRUCTURAL_COLUMNS: Array<[number, number]> = [
  [280, 145],
  [410, 145],
  [560, 145],
  [710, 145],
  [840, 145],
  [280, 574],
  [410, 574],
  [560, 574],
  [710, 574],
  [840, 574],
  [330, 278],
  [445, 278],
  [675, 278],
  [790, 278],
  [330, 442],
  [445, 442],
  [675, 442],
  [790, 442],
];

export function MallMapView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialUnitCode = searchParams.get('unit') ?? '';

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

  const [viewMode, setViewMode] = useState<ViewMode>('3d');
  const [layer, setLayer] = useState<MapLayer>('occupancy');
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(initialUnit?.id ?? null);
  const [selectedExId, setSelectedExId] = useState<string | null>(null);
  const [hoveredUnitId, setHoveredUnitId] = useState<string | null>(null);
  const [hoveredExId, setHoveredExId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeWing, setActiveWing] = useState<WingPresetKey>('all');

  // 2D Pan & Zoom
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const canvasWrapRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
    moved: false,
  });

  // Non-passive wheel zoom on 2D map viewport
  useEffect(() => {
    const el = canvasWrapRef.current;
    if (!el || viewMode !== '2d') return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.14 : -0.14;
      setZoom((prev) => Math.max(0.85, Math.min(2.4, Number((prev + delta).toFixed(2)))));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [viewMode]);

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

  const campaignResponseByOcc = useMemo(() => {
    const map = new Map<string, string>();
    if (!activeCampaign) return map;
    for (const inv of activeCampaign.invitations) {
      map.set(inv.occupancyId, inv.response);
    }
    return map;
  }, [activeCampaign]);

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

  const unitVisuals: (MallUnitVisual & {
    fillHex: string;
    strokeHex: string;
    dashed?: boolean;
    retailerName: string;
    category: string;
    statusText: string;
    ticketCount: number;
  })[] = useMemo(() => {
    const todayMs = new Date(`${DEMO_TODAY}T12:00:00Z`).getTime();

    return propUnits.map((unit) => {
      const occ = occByUnit.get(unit.id);
      const ret = occ ? retailersById.get(occ.retailerId) : null;
      const unitTickets = openTicketsByUnit.get(unit.id) ?? [];

      let fillHex = '#1B2D44';
      let strokeHex = '#385273';
      let colorHex = '#233B57';
      let dashed = false;
      let statusText = occ ? 'Occupied' : 'Vacant';

      if (layer === 'occupancy') {
        if (unit.status === 'under_fitout') {
          fillHex = '#78350F';
          strokeHex = '#F59E0B';
          colorHex = '#B45309';
          statusText = 'Under Fit-out';
        } else if (!occ) {
          fillHex = '#1E293B';
          strokeHex = '#64748B';
          colorHex = '#475569';
          dashed = true;
          statusText = 'Vacant';
        } else if (unit.unitType === 'anchor') {
          fillHex = '#263952';
          strokeHex = '#D2B17C';
          colorHex = '#D2B17C';
          statusText = 'Anchor Occupied';
        } else {
          fillHex = '#163547';
          strokeHex = '#2E8B6E';
          colorHex = '#2E8B6E';
          statusText = 'Trading';
        }
      } else if (layer === 'maintenance') {
        const hasUrgentOrOverdue = unitTickets.some(
          (t) => t.priority === 'urgent' || isTicketOverdue(t, state.demoClockIso)
        );
        if (hasUrgentOrOverdue) {
          fillHex = '#7F1D1D';
          strokeHex = '#F87171';
          colorHex = '#DC2626';
          statusText = 'Urgent / Overdue SLA';
        } else if (unitTickets.length > 0) {
          fillHex = '#78350F';
          strokeHex = '#FBBF24';
          colorHex = '#D97706';
          statusText = `${unitTickets.length} Open Ticket`;
        } else {
          fillHex = '#16283D';
          strokeHex = '#334E6E';
          colorHex = '#274261';
          statusText = 'No Open Faults';
        }
      } else if (layer === 'leasing') {
        if (!occ) {
          fillHex = '#7F1D1D';
          strokeHex = '#FB7185';
          colorHex = '#E11D48';
          dashed = true;
          statusText = 'Vacant Opportunity';
        } else {
          const endMs = new Date(`${occ.activeTo}T12:00:00Z`).getTime();
          const daysLeft = Math.round((endMs - todayMs) / (1000 * 3600 * 24));
          if (daysLeft <= 180) {
            fillHex = '#78350F';
            strokeHex = '#F59E0B';
            colorHex = '#D97706';
            statusText = `Expires in ${Math.max(0, daysLeft)}d`;
          } else {
            fillHex = '#064E3B';
            strokeHex = '#34D399';
            colorHex = '#10B981';
            statusText = `Lease Stable (${formatDateZA(occ.activeTo)})`;
          }
        }
      } else if (layer === 'campaigns') {
        const resp = occ ? campaignResponseByOcc.get(occ.id) : undefined;
        if (resp === 'submitted') {
          fillHex = '#064E3B';
          strokeHex = '#34D399';
          colorHex = '#10B981';
          statusText = 'Offer Submitted';
        } else if (resp === 'accepted') {
          fillHex = '#1E3A8A';
          strokeHex = '#60A5FA';
          colorHex = '#3B82F6';
          statusText = 'Invite Accepted';
        } else if (resp === 'invited') {
          fillHex = '#78350F';
          strokeHex = '#FBBF24';
          colorHex = '#D97706';
          statusText = 'Awaiting Store Response';
        } else {
          fillHex = '#162538';
          strokeHex = '#334155';
          colorHex = '#23364D';
          statusText = 'Not in Active Campaign';
        }
      }

      return {
        unit,
        colorHex,
        fillHex,
        strokeHex,
        dashed,
        label: ret?.displayName ?? 'Vacant Unit',
        retailerName: ret?.displayName ?? 'Vacant',
        category: ret?.category ?? 'Unassigned',
        statusText,
        ticketCount: unitTickets.length,
      };
    });
  }, [
    propUnits,
    occByUnit,
    retailersById,
    openTicketsByUnit,
    layer,
    state.demoClockIso,
    campaignResponseByOcc,
  ]);

  const matchingUnitIds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return null;
    const set = new Set<string>();
    for (const v of unitVisuals) {
      if (
        v.unit.unitCode.toLowerCase().includes(q) ||
        v.retailerName.toLowerCase().includes(q) ||
        v.unit.zone.toLowerCase().includes(q)
      ) {
        set.add(v.unit.id);
      }
    }
    return set;
  }, [searchQuery, unitVisuals]);

  const selectedVisual = useMemo(
    () => unitVisuals.find((v) => v.unit.id === selectedUnitId) ?? unitVisuals[0] ?? null,
    [unitVisuals, selectedUnitId]
  );

  const selectedExhibition = useMemo(
    () => (selectedExId ? propExhibitions.find((e) => e.id === selectedExId) ?? null : null),
    [selectedExId, propExhibitions]
  );

  const hoveredVisual = useMemo(
    () => (hoveredUnitId ? unitVisuals.find((v) => v.unit.id === hoveredUnitId) ?? null : null),
    [hoveredUnitId, unitVisuals]
  );

  const hoveredExhibition = useMemo(
    () => (hoveredExId ? propExhibitions.find((e) => e.id === hoveredExId) ?? null : null),
    [hoveredExId, propExhibitions]
  );

  const legendItems = useMemo(() => {
    if (layer === 'occupancy') {
      return [
        { color: '#D2B17C', label: 'Anchor Unit' },
        { color: '#2E8B6E', label: 'Trading Line / Dining' },
        { color: '#F59E0B', label: 'Under Fit-out' },
        { color: '#64748B', label: 'Vacant Unit' },
      ];
    }
    if (layer === 'maintenance') {
      return [
        { color: '#F87171', label: 'Urgent / Overdue SLA' },
        { color: '#FBBF24', label: 'Open Maintenance Ticket' },
        { color: '#334E6E', label: 'No Open Faults' },
      ];
    }
    if (layer === 'leasing') {
      return [
        { color: '#34D399', label: 'Lease Active (>180d)' },
        { color: '#F59E0B', label: 'Expiring <= 180 Days' },
        { color: '#FB7185', label: 'Vacant Space' },
      ];
    }
    return [
      { color: '#34D399', label: 'Offer Submitted' },
      { color: '#60A5FA', label: 'Invite Accepted' },
      { color: '#FBBF24', label: 'Invited / Pending' },
      { color: '#475569', label: 'Not Invited' },
    ];
  }, [layer]);

  const selectedOcc = selectedVisual ? occByUnit.get(selectedVisual.unit.id) : undefined;
  const selectedTickets = selectedVisual ? openTicketsByUnit.get(selectedVisual.unit.id) ?? [] : [];
  const selectedCerts = selectedOcc
    ? state.complianceCerts.filter((c) => c.occupancyId === selectedOcc.id)
    : [];

  const canSeeFullLeasing = can(activeUser, 'view:leasing') || can(activeUser, 'view:tenants_all');

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (matchingUnitIds && matchingUnitIds.size > 0) {
      const firstId = Array.from(matchingUnitIds)[0];
      setSelectedExId(null);
      setSelectedUnitId(firstId);
    }
  };

  const applyWingPreset = (key: WingPresetKey) => {
    const cfg = WING_PRESETS[key];
    setActiveWing(key);
    setZoom(cfg.zoom);
    setPan(cfg.pan);
  };

  const resetCamera = () => {
    applyWingPreset('all');
  };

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
        description={`Inspect all ${propUnits.length} conceptual retail units, clickable atrium exhibition courts, live maintenance hotspots, leasing expiry horizons, and seasonal campaign participation across 2D and 3D views.`}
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

      {/* Controls Toolbar */}
      <SurfaceCard className="p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Layer Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4A5B6E] dark:text-[#9CB0C6]">
              <Layers className="h-3.5 w-3.5 text-[#9E7438] dark:text-[#D2B17C]" aria-hidden="true" />
              <span>Layer</span>
            </span>
            <SegmentedControl<MapLayer>
              ariaLabel="Map overlay layers"
              value={layer}
              onChange={setLayer}
              options={[
                { value: 'occupancy', label: 'Occupancy' },
                { value: 'maintenance', label: 'Maintenance' },
                { value: 'leasing', label: 'Leasing' },
                { value: 'campaigns', label: 'Campaigns' },
              ]}
            />
          </div>

          {/* Search & 2D Zoom */}
          <div className="flex flex-wrap items-center gap-2">
            <form onSubmit={handleSearchSubmit} className="relative flex-1 sm:w-64">
              <Search
                className="h-3.5 w-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Locate unit code or store..."
                aria-label="Search map units"
                className="w-full rounded-[11px] border border-[#DAE2EB] dark:border-[#2A4059] bg-[#F5F7FA] dark:bg-[#142234] pl-8 pr-3 py-2 text-xs text-[#102033] dark:text-[#F7F0E5]"
              />
            </form>

            {viewMode === '2d' && (
              <div className="flex items-center gap-1 rounded-[11px] border border-[#DAE2EB] dark:border-[#2A4059] bg-[#F5F7FA]/60 dark:bg-[#0D1725] p-0.5">
                <button
                  type="button"
                  onClick={() =>
                    setZoom((z) => Math.max(0.85, Number((z - 0.2).toFixed(2))))
                  }
                  aria-label="Zoom out map"
                  className="p-1.5 rounded-[8px] text-[#4A5B6E] dark:text-[#9CB0C6] hover:bg-white dark:hover:bg-[#1E2F44] cursor-pointer"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <span className="px-1.5 text-[11px] font-mono tabular-nums text-[#4A5B6E] dark:text-[#9CB0C6]">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setZoom((z) => Math.min(2.4, Number((z + 0.2).toFixed(2))))
                  }
                  aria-label="Zoom in map"
                  className="p-1.5 rounded-[8px] text-[#4A5B6E] dark:text-[#9CB0C6] hover:bg-white dark:hover:bg-[#1E2F44] cursor-pointer"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={resetCamera}
                  aria-label="Reset map zoom and pan"
                  className="p-1.5 rounded-[8px] text-[#4A5B6E] dark:text-[#9CB0C6] hover:bg-white dark:hover:bg-[#1E2F44] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* 2D Wing Focus Presets */}
        {viewMode === '2d' && (
          <div className="flex flex-wrap items-center gap-1.5 pt-2.5 border-t border-[#DAE2EB]/70 dark:border-[#22344A]">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#4A5B6E] dark:text-[#9CB0C6] mr-1">
              <Compass className="h-3.5 w-3.5 text-[#9E7438] dark:text-[#D2B17C]" aria-hidden="true" />
              <span>Wing Focus</span>
            </span>
            {(Object.keys(WING_PRESETS) as WingPresetKey[]).map((key) => {
              const active = activeWing === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => applyWingPreset(key)}
                  className={`rounded-[9px] px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#102033] text-[#F7F0E5] dark:bg-[#D2B17C] dark:text-[#09121E]'
                      : 'bg-[#EAEFF5]/70 dark:bg-[#162538] text-[#4A5B6E] dark:text-[#9CB0C6] hover:text-[#102033] dark:hover:text-[#F7F0E5]'
                  }`}
                >
                  {WING_PRESETS[key].label}
                </button>
              );
            })}
          </div>
        )}
      </SurfaceCard>

      {/* Main Spatial Canvas + Details Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: 2D or 3D Canvas */}
        <div className="xl:col-span-8 space-y-3">
          {viewMode === '3d' ? (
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
          ) : (
            <SurfaceCard className="p-3 sm:p-4 overflow-hidden bg-[#09121E] dark:bg-[#09121E] border-[#22344A]">
              <div
                ref={canvasWrapRef}
                className="relative w-full overflow-hidden rounded-[14px] bg-[#08101B] border border-[#1E3148] select-none touch-none"
                onPointerDown={(e) => {
                  setIsDragging(true);
                  dragRef.current = {
                    active: true,
                    startX: e.clientX,
                    startY: e.clientY,
                    origX: pan.x,
                    origY: pan.y,
                    moved: false,
                  };
                }}
                onPointerMove={(e) => {
                  if (!dragRef.current.active) return;
                  const dx = e.clientX - dragRef.current.startX;
                  const dy = e.clientY - dragRef.current.startY;
                  if (Math.hypot(dx, dy) > 4) dragRef.current.moved = true;
                  const maxX = Math.round(280 * zoom);
                  const maxY = Math.round(190 * zoom);
                  setPan({
                    x: Math.max(-maxX, Math.min(maxX, dragRef.current.origX + dx)),
                    y: Math.max(-maxY, Math.min(maxY, dragRef.current.origY + dy)),
                  });
                }}
                onPointerUp={() => {
                  dragRef.current.active = false;
                  setIsDragging(false);
                }}
                onPointerLeave={() => {
                  dragRef.current.active = false;
                  setIsDragging(false);
                  setHoveredUnitId(null);
                  setHoveredExId(null);
                }}
              >
                <svg
                  viewBox="0 0 1120 720"
                  role="img"
                  aria-label={`Conceptual floor plan schematic for ${activeProperty.name} with ${propUnits.length} units`}
                  className="w-full h-auto block cursor-grab active:cursor-grabbing"
                  style={{
                    transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                    transformOrigin: 'center center',
                    transition: isDragging ? 'none' : 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                >
                  <defs>
                    <pattern id="concourseGrid" width="32" height="32" patternUnits="userSpaceOnUse">
                      <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#18293D" strokeWidth="0.6" />
                    </pattern>
                    <pattern id="parkingStripes" width="18" height="10" patternUnits="userSpaceOnUse">
                      <line x1="0" y1="0" x2="0" y2="10" stroke="#22364E" strokeWidth="1" />
                    </pattern>
                    <radialGradient id="atriumGlow" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="#D2B17C" stopOpacity="0.22" />
                      <stop offset="65%" stopColor="#D2B17C" stopOpacity="0.06" />
                      <stop offset="100%" stopColor="#09121E" stopOpacity="0" />
                    </radialGradient>
                  </defs>

                  {/* Exterior Site Apron & Alberton Ring Road Context */}
                  <rect x="0" y="0" width="1120" height="720" fill="#070E18" />
                  <rect x="290" y="2" width="540" height="10" fill="url(#parkingStripes)" opacity="0.65" />
                  <rect x="290" y="708" width="540" height="10" fill="url(#parkingStripes)" opacity="0.65" />
                  <text
                    x="150"
                    y="10"
                    textAnchor="middle"
                    fill="#5C748F"
                    fontSize="7"
                    fontWeight="600"
                    letterSpacing="1.4"
                  >
                    ALBERTON RING ROAD · NORTH ACCESS
                  </text>
                  <text
                    x="968"
                    y="714"
                    textAnchor="middle"
                    fill="#5C748F"
                    fontSize="7"
                    fontWeight="600"
                    letterSpacing="1.4"
                  >
                    CONCEPTUAL SCHEMATIC · 1:500
                  </text>

                  {/* Outer Mall Building Shell */}
                  <rect
                    x="24"
                    y="20"
                    width="1072"
                    height="680"
                    rx="22"
                    fill="#0E1A2A"
                    stroke="#2B405A"
                    strokeWidth="2"
                  />
                  <rect x="34" y="30" width="1052" height="660" rx="18" fill="url(#concourseGrid)" />

                  {/* Main Concourse Walkways */}
                  <rect
                    x="272"
                    y="149"
                    width="576"
                    height="36"
                    rx="8"
                    fill="#122235"
                    stroke="#243952"
                    strokeWidth="1"
                  />
                  <rect
                    x="272"
                    y="534"
                    width="576"
                    height="36"
                    rx="8"
                    fill="#122235"
                    stroke="#243952"
                    strokeWidth="1"
                  />
                  <rect
                    x="272"
                    y="274"
                    width="576"
                    height="168"
                    rx="12"
                    fill="#122235"
                    stroke="#243952"
                    strokeWidth="1"
                  />

                  {/* Architectural Structural Column Grid Dots */}
                  {STRUCTURAL_COLUMNS.map(([cx, cy], i) => (
                    <circle
                      key={`col-${i}`}
                      cx={cx}
                      cy={cy}
                      r="2.2"
                      fill="#314964"
                      opacity="0.75"
                    />
                  ))}

                  {/* Central Atrium Skylight Lantern & Octagonal Floor Inlay */}
                  <circle cx="560" cy="360" r="152" fill="url(#atriumGlow)" />
                  <ellipse
                    cx="560"
                    cy="360"
                    rx="128"
                    ry="82"
                    fill="none"
                    stroke="#D2B17C"
                    strokeOpacity="0.34"
                    strokeDasharray="5 5"
                    strokeWidth="1.2"
                  />
                  <line
                    x1="440"
                    y1="360"
                    x2="680"
                    y2="360"
                    stroke="#D2B17C"
                    strokeOpacity="0.16"
                    strokeWidth="1"
                  />
                  <line
                    x1="560"
                    y1="280"
                    x2="560"
                    y2="440"
                    stroke="#D2B17C"
                    strokeOpacity="0.16"
                    strokeWidth="1"
                  />
                  <text
                    x="560"
                    y="420"
                    textAnchor="middle"
                    fill="#D2B17C"
                    fontSize="9"
                    fontWeight="600"
                    letterSpacing="1.8"
                  >
                    CENTRAL ATRIUM SKYLIGHT
                  </text>

                  {/* Wing Architectural Labels */}
                  <text
                    x="645"
                    y="171"
                    textAnchor="middle"
                    fill="#7D94AE"
                    fontSize="9"
                    fontWeight="600"
                    letterSpacing="1.4"
                  >
                    NORTH FASHION PROMENADE
                  </text>
                  <text
                    x="560"
                    y="556"
                    textAnchor="middle"
                    fill="#7D94AE"
                    fontSize="9"
                    fontWeight="600"
                    letterSpacing="1.4"
                  >
                    SOUTH SERVICES &amp; BANKING CONCOURSE
                  </text>

                  {/* 4 Entrances with Vestibule Markers */}
                  <g>
                    <rect
                      x="500"
                      y="13"
                      width="120"
                      height="19"
                      rx="5"
                      fill="#182A3F"
                      stroke="#D2B17C"
                      strokeWidth="1.2"
                    />
                    <text x="560" y="25.5" textAnchor="middle" fill="#F7F0E5" fontSize="8.5" fontWeight="600">
                      NORTH ENTRANCE ▼
                    </text>

                    <rect
                      x="500"
                      y="688"
                      width="120"
                      height="19"
                      rx="5"
                      fill="#182A3F"
                      stroke="#D2B17C"
                      strokeWidth="1.2"
                    />
                    <text x="560" y="700.5" textAnchor="middle" fill="#F7F0E5" fontSize="8.5" fontWeight="600">
                      ▲ SOUTH ENTRANCE
                    </text>

                    <rect
                      x="11"
                      y="314"
                      width="24"
                      height="92"
                      rx="5"
                      fill="#182A3F"
                      stroke="#D2B17C"
                      strokeWidth="1.2"
                    />
                    <text
                      x="23"
                      y="360"
                      textAnchor="middle"
                      fill="#F7F0E5"
                      fontSize="8"
                      fontWeight="600"
                      transform="rotate(-90 23 360)"
                    >
                      WEST ENTRY
                    </text>

                    <rect
                      x="1085"
                      y="314"
                      width="24"
                      height="92"
                      rx="5"
                      fill="#182A3F"
                      stroke="#D2B17C"
                      strokeWidth="1.2"
                    />
                    <text
                      x="1097"
                      y="360"
                      textAnchor="middle"
                      fill="#F7F0E5"
                      fontSize="8"
                      fontWeight="600"
                      transform="rotate(90 1097 360)"
                    >
                      DINING ENTRY
                    </text>
                  </g>

                  {/* Compass Rose (Top-Right inside perimeter) */}
                  <g transform="translate(1058, 52)" opacity="0.82">
                    <circle cx="0" cy="0" r="14" fill="#101E30" stroke="#2C425D" strokeWidth="1" />
                    <path d="M 0 -10 L 3.5 2 L 0 -1 L -3.5 2 Z" fill="#D2B17C" />
                    <text x="0" y="10.5" textAnchor="middle" fill="#9CB0C6" fontSize="7" fontWeight="700">
                      N
                    </text>
                  </g>

                  {/* Clickable Exhibition Courts Overlay */}
                  {propExhibitions.map((sp) => {
                    const isExSelected = selectedExId === sp.id;
                    const bookingsCount = activeBookingsBySpace.get(sp.id)?.length ?? 0;
                    return (
                      <g
                        key={sp.id}
                        role="button"
                        tabIndex={0}
                        aria-label={`Exhibition court ${sp.code}, ${sp.name}, ${bookingsCount} active bookings`}
                        onClick={() => {
                          if (!dragRef.current.moved) setSelectedExId(sp.id);
                        }}
                        onMouseEnter={() => setHoveredExId(sp.id)}
                        onMouseLeave={() => setHoveredExId(null)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedExId(sp.id);
                          }
                        }}
                        className="cursor-pointer focus:outline-none"
                      >
                        <rect
                          x={sp.mapRect.x}
                          y={sp.mapRect.y}
                          width={sp.mapRect.w}
                          height={sp.mapRect.h}
                          rx="6"
                          fill="#D2B17C"
                          fillOpacity={isExSelected ? '0.28' : '0.14'}
                          stroke={isExSelected ? '#F7F0E5' : '#D2B17C'}
                          strokeDasharray={isExSelected ? undefined : '3 2'}
                          strokeWidth={isExSelected ? 2 : 1.1}
                        />
                        <text
                          x={sp.mapRect.x + sp.mapRect.w / 2}
                          y={sp.mapRect.y + sp.mapRect.h / 2 + 2.5}
                          textAnchor="middle"
                          fill="#F7F0E5"
                          fontSize="7.5"
                          fontWeight="700"
                          fontFamily="monospace"
                        >
                          {sp.code}
                        </text>
                      </g>
                    );
                  })}

                  {/* 66 Selectable Units with Isometric-like Base Depth Shadow */}
                  {unitVisuals.map((v) => {
                    const { unit, fillHex, strokeHex, dashed, retailerName, ticketCount } = v;
                    const isSelected = !selectedExId && selectedVisual?.unit.id === unit.id;
                    const dimmed = matchingUnitIds !== null && !matchingUnitIds.has(unit.id);
                    const { x, y, w, h } = unit.mapRect;
                    const showName = w >= 80 && h >= 44;

                    return (
                      <g
                        key={unit.id}
                        role="button"
                        tabIndex={0}
                        aria-label={`Unit ${unit.unitCode}, ${retailerName}, ${v.statusText}, ${unit.areaSqm} square metres`}
                        onClick={() => {
                          if (!dragRef.current.moved) {
                            setSelectedExId(null);
                            setSelectedUnitId(unit.id);
                          }
                        }}
                        onMouseEnter={() => setHoveredUnitId(unit.id)}
                        onMouseLeave={() => setHoveredUnitId(null)}
                        onFocus={() => setHoveredUnitId(unit.id)}
                        onBlur={() => setHoveredUnitId(null)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedExId(null);
                            setSelectedUnitId(unit.id);
                          }
                        }}
                        className="cursor-pointer focus:outline-none"
                        style={{ opacity: dimmed ? 0.22 : 1 }}
                      >
                        <rect
                          x={x + 3}
                          y={y + 4}
                          width={w}
                          height={h}
                          rx="6"
                          fill="#050B13"
                          fillOpacity="0.72"
                        />
                        <rect
                          x={x}
                          y={y}
                          width={w}
                          height={h}
                          rx="6"
                          fill={fillHex}
                          stroke={isSelected ? '#F7F0E5' : strokeHex}
                          strokeWidth={isSelected ? 2.5 : 1.15}
                          strokeDasharray={dashed ? '4 3' : undefined}
                        />
                        {isSelected && (
                          <rect
                            x={x - 3}
                            y={y - 3}
                            width={w + 6}
                            height={h + 6}
                            rx="8"
                            fill="none"
                            stroke="#D2B17C"
                            strokeWidth="1.5"
                          />
                        )}
                        <text
                          x={x + w / 2}
                          y={showName ? y + h / 2 - 4 : y + h / 2 + 3.5}
                          textAnchor="middle"
                          fill="#F7F0E5"
                          fontSize={w < 54 ? '8.5' : '10'}
                          fontWeight="700"
                          fontFamily="monospace"
                        >
                          {unit.unitCode}
                        </text>
                        {showName && (
                          <text
                            x={x + w / 2}
                            y={y + h / 2 + 11}
                            textAnchor="middle"
                            fill="#D2B17C"
                            fontSize="8.5"
                            fontWeight="500"
                          >
                            {retailerName.length > 16
                              ? `${retailerName.slice(0, 14)}…`
                              : retailerName}
                          </text>
                        )}
                        {ticketCount > 0 && layer === 'maintenance' && (
                          <g transform={`translate(${x + w - 9}, ${y + 9})`}>
                            <circle cx="0" cy="0" r="6.5" fill="#09121E" stroke="#F87171" strokeWidth="1" />
                            <text
                              x="0"
                              y="2.5"
                              textAnchor="middle"
                              fill="#F7F0E5"
                              fontSize="7"
                              fontWeight="700"
                              fontFamily="monospace"
                            >
                              {ticketCount}
                            </text>
                          </g>
                        )}
                      </g>
                    );
                  })}
                </svg>

                {/* Live Hover Readout Strip inside 2D Viewport */}
                <div
                  className="pointer-events-none absolute bottom-2.5 left-2.5 right-2.5 sm:right-auto sm:max-w-[440px] rounded-[10px] border border-[#243952] px-3 py-1.5 text-[11px] text-[#F7F0E5] flex items-center justify-between gap-3"
                  style={{ backgroundColor: 'rgba(9, 18, 30, 0.90)' }}
                >
                  {hoveredExhibition ? (
                    <>
                      <span className="font-mono font-semibold text-[#D2B17C] shrink-0">
                        {hoveredExhibition.code}
                      </span>
                      <span className="truncate font-medium">{hoveredExhibition.name}</span>
                      <span className="text-[#9CB0C6] tabular-nums shrink-0">
                        {formatSqm(hoveredExhibition.areaSqm)}
                      </span>
                    </>
                  ) : hoveredVisual ? (
                    <>
                      <span className="font-mono font-semibold text-[#D2B17C] shrink-0">
                        {hoveredVisual.unit.unitCode}
                      </span>
                      <span className="truncate font-medium">{hoveredVisual.retailerName}</span>
                      <span className="text-[#9CB0C6] tabular-nums shrink-0">
                        {formatSqm(hoveredVisual.unit.areaSqm)} · {hoveredVisual.statusText}
                      </span>
                    </>
                  ) : (
                    <span className="text-[#9CB0C6]">
                      Scroll to zoom · Drag to pan · Click any unit or exhibition court (EX-01..04)
                    </span>
                  )}
                </div>
              </div>
            </SurfaceCard>
          )}

          {/* Semantic Legend */}
          <SurfaceCard className="px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4">
              {legendItems.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center gap-2 text-xs text-[#102033] dark:text-[#F7F0E5]"
                >
                  <span
                    className="h-3 w-3 rounded-[4px] shrink-0 border border-white/20"
                    style={{ backgroundColor: item.color }}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </div>
              ))}
            </div>
            <div className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6] tabular-nums">
              {kpis.occupiedUnits}/{kpis.totalRentableUnits} units occupied ({kpis.unitOccupancyPct ?? 0}%)
            </div>
          </SurfaceCard>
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
