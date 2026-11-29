'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Compass, Layers, RotateCcw, Search, ZoomIn, ZoomOut } from 'lucide-react';
import { formatSqm, getUnitOccupancyMap } from '@/lib/domain';
import {
  clampPan,
  clampZoom,
  computeMallUnitVisuals,
  MALL_WING_PRESETS,
  rectToPolygonPoints,
  type MallHeatmapLayer,
  type MallMapUnitVisual,
  type MallWingPresetKey,
} from '@/lib/mall-map-utils';
import type {
  Campaign,
  ExhibitionBooking,
  ExhibitionSpace,
  MaintenanceTicket,
  Occupancy,
  Retailer,
  Unit,
} from '@/lib/types';
import { cn } from '@/lib/utils';
import { SegmentedControl, SurfaceCard } from '@/components/ui/primitives';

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

export interface MallMapProps {
  propertyId: string;
  propertyName: string;
  units: Unit[];
  occupancies: Occupancy[];
  retailers: Retailer[];
  tickets: MaintenanceTicket[];
  campaigns: Campaign[];
  exhibitionSpaces?: ExhibitionSpace[];
  exhibitionBookings?: ExhibitionBooking[];
  clockIso: string;

  /** Controlled or uncontrolled heatmap layer ('occupancy' | 'maintenance' | 'campaigns' | 'leasing') */
  layer?: MallHeatmapLayer;
  defaultLayer?: MallHeatmapLayer;
  onLayerChange?: (layer: MallHeatmapLayer) => void;
  includeLeasingLayer?: boolean;

  /** Selection & Hover Callbacks */
  selectedUnitId?: string | null;
  onSelectUnit?: (unitId: string, visual: MallMapUnitVisual) => void;
  selectedExhibitionId?: string | null;
  onSelectExhibition?: (exhibitionId: string) => void;
  onHoverUnit?: (visual: MallMapUnitVisual | null) => void;

  /** Layout & Feature Flags */
  compact?: boolean;
  showControlsToolbar?: boolean;
  showLayerSelector?: boolean;
  showWingPresets?: boolean;
  showSearch?: boolean;
  showLegend?: boolean;
  className?: string;
}

export function MallMap({
  propertyId,
  propertyName,
  units,
  occupancies,
  retailers,
  tickets,
  campaigns,
  exhibitionSpaces = [],
  exhibitionBookings = [],
  clockIso,
  layer: controlledLayer,
  defaultLayer = 'occupancy',
  onLayerChange,
  includeLeasingLayer = false,
  selectedUnitId,
  onSelectUnit,
  selectedExhibitionId,
  onSelectExhibition,
  onHoverUnit,
  compact = false,
  showControlsToolbar = true,
  showLayerSelector = true,
  showWingPresets = true,
  showSearch = true,
  showLegend = true,
  className,
}: MallMapProps) {
  const [internalLayer, setInternalLayer] = useState<MallHeatmapLayer>(defaultLayer);
  const activeLayer = controlledLayer ?? internalLayer;

  const setLayer = (next: MallHeatmapLayer) => {
    if (controlledLayer === undefined) {
      setInternalLayer(next);
    }
    onLayerChange?.(next);
  };

  const [internalSelectedUnitId, setInternalSelectedUnitId] = useState<string | null>(
    units[0]?.id ?? null
  );
  const effectiveSelectedUnitId =
    selectedUnitId !== undefined ? selectedUnitId : internalSelectedUnitId;

  const [hoveredUnitId, setHoveredUnitId] = useState<string | null>(null);
  const [hoveredExId, setHoveredExId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeWing, setActiveWing] = useState<MallWingPresetKey>('all');

  // Zoom & Pan Camera State
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const viewportRef = useRef<HTMLDivElement | null>(null);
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

  // Non-passive mouse wheel zoom
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.14 : -0.14;
      setZoom((prev) => {
        const next = clampZoom(prev + delta);
        setPan((currentPan) => clampPan(currentPan, next));
        return next;
      });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const propUnits = useMemo(
    () => units.filter((u) => u.propertyId === propertyId),
    [units, propertyId]
  );

  const occByUnit = useMemo(
    () => getUnitOccupancyMap(occupancies, propertyId),
    [occupancies, propertyId]
  );

  const retailersById = useMemo(
    () => new Map(retailers.map((r) => [r.id, r])),
    [retailers]
  );

  const openTicketsByUnit = useMemo(() => {
    const map = new Map<string, MaintenanceTicket[]>();
    for (const t of tickets) {
      if (t.propertyId !== propertyId || !t.unitId) continue;
      if (t.status === 'resolved' || t.status === 'cancelled') continue;
      const list = map.get(t.unitId) ?? [];
      list.push(t);
      map.set(t.unitId, list);
    }
    return map;
  }, [tickets, propertyId]);

  const activeCampaign = useMemo(
    () =>
      campaigns.find(
        (c) =>
          c.propertyId === propertyId &&
          (c.status === 'open' || c.status === 'review' || c.status === 'published')
      ) ?? null,
    [campaigns, propertyId]
  );

  const propExhibitions = useMemo(
    () => exhibitionSpaces.filter((s) => s.propertyId === propertyId),
    [exhibitionSpaces, propertyId]
  );

  const activeBookingsBySpace = useMemo(() => {
    const map = new Map<string, ExhibitionBooking[]>();
    for (const b of exhibitionBookings) {
      if (b.propertyId !== propertyId) continue;
      if (b.status === 'cancelled' || b.status === 'rejected') continue;
      const list = map.get(b.spaceId) ?? [];
      list.push(b);
      map.set(b.spaceId, list);
    }
    return map;
  }, [exhibitionBookings, propertyId]);

  const { visuals: unitVisuals, legend: legendItems } = useMemo(
    () =>
      computeMallUnitVisuals({
        units: propUnits,
        occByUnit,
        retailersById,
        openTicketsByUnit,
        activeCampaign,
        layer: activeLayer,
        clockIso,
      }),
    [propUnits, occByUnit, retailersById, openTicketsByUnit, activeCampaign, activeLayer, clockIso]
  );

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

  const hoveredVisual = useMemo(
    () => (hoveredUnitId ? unitVisuals.find((v) => v.unit.id === hoveredUnitId) ?? null : null),
    [hoveredUnitId, unitVisuals]
  );

  const hoveredExhibition = useMemo(
    () => (hoveredExId ? propExhibitions.find((e) => e.id === hoveredExId) ?? null : null),
    [hoveredExId, propExhibitions]
  );

  const applyWingPreset = (key: MallWingPresetKey) => {
    const cfg = MALL_WING_PRESETS[key];
    setActiveWing(key);
    setZoom(cfg.zoom);
    setPan(cfg.pan);
  };

  const resetCamera = () => {
    setActiveWing('all');
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setSearchQuery('');
    setHoveredUnitId(null);
    setHoveredExId(null);
  };

  const adjustZoom = (delta: number) => {
    setZoom((prev) => {
      const next = clampZoom(prev + delta);
      setPan((curr) => clampPan(curr, next));
      return next;
    });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (matchingUnitIds && matchingUnitIds.size > 0) {
      const firstId = Array.from(matchingUnitIds)[0];
      const match = unitVisuals.find((v) => v.unit.id === firstId);
      if (match) {
        setInternalSelectedUnitId(match.unit.id);
        onSelectUnit?.(match.unit.id, match);
      }
    }
  };

  const layerOptions: Array<{ value: MallHeatmapLayer; label: string }> = [
    { value: 'occupancy', label: 'Occupancy' },
    { value: 'maintenance', label: 'Maintenance' },
    { value: 'campaigns', label: 'Campaigns' },
    ...(includeLeasingLayer ? [{ value: 'leasing' as const, label: 'Leasing' }] : []),
  ];

  const occupiedCount = unitVisuals.filter(
    (v) => occByUnit.has(v.unit.id) && v.unit.rentable
  ).length;
  const isModifiedView = zoom !== 1 || pan.x !== 0 || pan.y !== 0 || activeWing !== 'all';

  return (
    <div className={cn('space-y-3', className)} data-testid="mall-map-root">
      {showControlsToolbar && (
        <SurfaceCard className="p-3.5 sm:p-4 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            {/* Heatmap Layer Selector */}
            {showLayerSelector ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4A5B6E] dark:text-[#9CB0C6]">
                  <Layers className="h-3.5 w-3.5 text-[#9E7438] dark:text-[#D2B17C]" aria-hidden="true" />
                  <span>Heatmap</span>
                </span>
                <SegmentedControl<MallHeatmapLayer>
                  ariaLabel="Mall map heatmap layer"
                  value={activeLayer}
                  onChange={setLayer}
                  options={layerOptions}
                />
              </div>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4A5B6E] dark:text-[#9CB0C6]">
                <Compass className="h-3.5 w-3.5 text-[#9E7438] dark:text-[#D2B17C]" aria-hidden="true" />
                <span>Interactive 2D SVG Blueprint · {propUnits.length} Units</span>
              </span>
            )}

            {/* Search + Zoom / Pan / Reset Controls */}
            <div className="flex flex-wrap items-center gap-2">
              {showSearch && (
                <form onSubmit={handleSearchSubmit} className="relative min-w-[190px] flex-1 sm:flex-initial sm:w-52">
                  <Search
                    className="h-3.5 w-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Locate unit or store..."
                    aria-label="Search map units"
                    className="w-full rounded-[11px] border border-[#DAE2EB] dark:border-[#2A4059] bg-[#F5F7FA] dark:bg-[#142234] pl-8 pr-3 py-1.5 text-xs text-[#102033] dark:text-[#F7F0E5]"
                  />
                </form>
              )}

              <div className="flex items-center gap-1 rounded-[11px] border border-[#DAE2EB] dark:border-[#2A4059] bg-[#F5F7FA]/75 dark:bg-[#0D1725] p-0.5">
                <button
                  type="button"
                  onClick={() => adjustZoom(-0.2)}
                  aria-label="Zoom out map"
                  className="p-1.5 rounded-[8px] text-[#4A5B6E] dark:text-[#9CB0C6] hover:bg-white dark:hover:bg-[#1E2F44] cursor-pointer"
                >
                  <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <span
                  data-testid="mall-map-zoom-label"
                  className="px-1.5 text-[11px] font-mono tabular-nums text-[#102033] dark:text-[#F7F0E5]"
                >
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => adjustZoom(0.2)}
                  aria-label="Zoom in map"
                  className="p-1.5 rounded-[8px] text-[#4A5B6E] dark:text-[#9CB0C6] hover:bg-white dark:hover:bg-[#1E2F44] cursor-pointer"
                >
                  <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  data-testid="mall-map-reset"
                  onClick={resetCamera}
                  aria-label="Reset map zoom and pan"
                  className={cn(
                    'inline-flex items-center gap-1 px-2 py-1 rounded-[8px] text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap',
                    isModifiedView
                      ? 'bg-[#102033] text-[#F7F0E5] dark:bg-[#D2B17C] dark:text-[#09121E]'
                      : 'text-[#4A5B6E] dark:text-[#9CB0C6] hover:bg-white dark:hover:bg-[#1E2F44]'
                  )}
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              </div>
            </div>
          </div>

          {showWingPresets && (
            <div className="flex flex-wrap items-center gap-1.5 pt-2.5 border-t border-[#DAE2EB]/70 dark:border-[#22344A]">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#4A5B6E] dark:text-[#9CB0C6] mr-1">
                <Compass className="h-3.5 w-3.5 text-[#9E7438] dark:text-[#D2B17C]" aria-hidden="true" />
                <span>Wing Focus</span>
              </span>
              {(Object.keys(MALL_WING_PRESETS) as MallWingPresetKey[]).map((key) => {
                const active = activeWing === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => applyWingPreset(key)}
                    className={cn(
                      'rounded-[9px] px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap',
                      active
                        ? 'bg-[#102033] text-[#F7F0E5] dark:bg-[#D2B17C] dark:text-[#09121E]'
                        : 'bg-[#EAEFF5]/70 dark:bg-[#162538] text-[#4A5B6E] dark:text-[#9CB0C6] hover:text-[#102033] dark:hover:text-[#F7F0E5]'
                    )}
                  >
                    {MALL_WING_PRESETS[key].label}
                  </button>
                );
              })}
            </div>
          )}
        </SurfaceCard>
      )}

      {/* Interactive SVG Canvas */}
      <SurfaceCard className="p-2.5 sm:p-3.5 overflow-hidden bg-[#09121E] dark:bg-[#09121E] border-[#22344A]">
        <div
          ref={viewportRef}
          className={cn(
            'relative w-full overflow-hidden rounded-[14px] bg-[#08101B] border border-[#1E3148] select-none touch-none',
            compact ? 'max-h-[400px]' : ''
          )}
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
            setPan(clampPan({ x: dragRef.current.origX + dx, y: dragRef.current.origY + dy }, zoom));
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
            onHoverUnit?.(null);
          }}
        >
          {/* Floating Corner Telemetry Label + Compact Zoom Controls */}
          <div className="pointer-events-none absolute top-2.5 left-2.5 right-2.5 z-10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 rounded-[9px] border border-[#243952] bg-[#09121E]/90 px-2.5 py-1 text-[11px] font-mono text-[#E6C995]">
              <span>{propUnits.length} POLYGONS</span>
              <span aria-hidden="true" className="text-[#475569]">·</span>
              <span className="uppercase text-[#9CB0C6]">{activeLayer}</span>
            </div>

            {compact && !showControlsToolbar && (
              <div className="pointer-events-auto flex items-center gap-0.5 rounded-[9px] border border-[#243952] bg-[#09121E]/92 p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => adjustZoom(-0.2)}
                  aria-label="Zoom out floorplan"
                  className="p-1 rounded-[7px] text-[#9CB0C6] hover:bg-[#1E2F44] hover:text-[#F7F0E5] cursor-pointer"
                >
                  <ZoomOut className="h-3 w-3" aria-hidden="true" />
                </button>
                <span className="px-1 font-mono tabular-nums text-[#E6C995]">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => adjustZoom(0.2)}
                  aria-label="Zoom in floorplan"
                  className="p-1 rounded-[7px] text-[#9CB0C6] hover:bg-[#1E2F44] hover:text-[#F7F0E5] cursor-pointer"
                >
                  <ZoomIn className="h-3 w-3" aria-hidden="true" />
                </button>
                {isModifiedView && (
                  <button
                    type="button"
                    onClick={resetCamera}
                    aria-label="Reset floorplan view"
                    className="p-1 rounded-[7px] text-[#D2B17C] hover:bg-[#1E2F44] cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  </button>
                )}
              </div>
            )}
          </div>

          <svg
            viewBox="0 0 1120 720"
            role="img"
            aria-label={`Interactive SVG precinct map for ${propertyName} showing ${propUnits.length} unit polygons under ${activeLayer} heatmap`}
            className={cn(
              'w-full h-auto block cursor-grab active:cursor-grabbing',
              compact && 'max-h-[385px]'
            )}
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              transformOrigin: 'center center',
              transition: isDragging ? 'none' : 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            <defs>
              <pattern id="mallConcourseGrid" width="32" height="32" patternUnits="userSpaceOnUse">
                <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#18293D" strokeWidth="0.6" />
              </pattern>
              <pattern id="mallParkingStripes" width="18" height="10" patternUnits="userSpaceOnUse">
                <line x1="0" y1="0" x2="0" y2="10" stroke="#22364E" strokeWidth="1" />
              </pattern>
              <radialGradient id="mallAtriumGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#D2B17C" stopOpacity="0.24" />
                <stop offset="65%" stopColor="#D2B17C" stopOpacity="0.06" />
                <stop offset="100%" stopColor="#09121E" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Exterior Site Apron */}
            <rect x="0" y="0" width="1120" height="720" fill="#070E18" />
            <rect x="290" y="2" width="540" height="10" fill="url(#mallParkingStripes)" opacity="0.65" />
            <rect x="290" y="708" width="540" height="10" fill="url(#mallParkingStripes)" opacity="0.65" />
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
              SVG PRECINCT POLYGON MAP · 1:500
            </text>

            {/* Outer Mall Building Shell */}
            <polygon
              points={rectToPolygonPoints(24, 20, 1072, 680, 18)}
              fill="#0E1A2A"
              stroke="#2B405A"
              strokeWidth="2"
            />
            <rect x="34" y="30" width="1052" height="660" rx="18" fill="url(#mallConcourseGrid)" />

            {/* Concourse Walkways */}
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

            {/* Structural Column Grid Dots */}
            {STRUCTURAL_COLUMNS.map(([cx, cy], i) => (
              <circle key={`col-${i}`} cx={cx} cy={cy} r="2.2" fill="#314964" opacity="0.75" />
            ))}

            {/* Central Atrium Skylight */}
            <circle cx="560" cy="360" r="152" fill="url(#mallAtriumGlow)" />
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
            <line x1="440" y1="360" x2="680" y2="360" stroke="#D2B17C" strokeOpacity="0.16" strokeWidth="1" />
            <line x1="560" y1="280" x2="560" y2="440" stroke="#D2B17C" strokeOpacity="0.16" strokeWidth="1" />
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

            {/* Wing Labels */}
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

            {/* Entrances */}
            <g>
              <rect x="500" y="13" width="120" height="19" rx="5" fill="#182A3F" stroke="#D2B17C" strokeWidth="1.2" />
              <text x="560" y="25.5" textAnchor="middle" fill="#F7F0E5" fontSize="8.5" fontWeight="600">
                NORTH ENTRANCE ▼
              </text>

              <rect x="500" y="688" width="120" height="19" rx="5" fill="#182A3F" stroke="#D2B17C" strokeWidth="1.2" />
              <text x="560" y="700.5" textAnchor="middle" fill="#F7F0E5" fontSize="8.5" fontWeight="600">
                ▲ SOUTH ENTRANCE
              </text>

              <rect x="11" y="314" width="24" height="92" rx="5" fill="#182A3F" stroke="#D2B17C" strokeWidth="1.2" />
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

              <rect x="1085" y="314" width="24" height="92" rx="5" fill="#182A3F" stroke="#D2B17C" strokeWidth="1.2" />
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

            {/* Compass Rose */}
            <g transform="translate(1058, 52)" opacity="0.82">
              <circle cx="0" cy="0" r="14" fill="#101E30" stroke="#2C425D" strokeWidth="1" />
              <path d="M 0 -10 L 3.5 2 L 0 -1 L -3.5 2 Z" fill="#D2B17C" />
              <text x="0" y="10.5" textAnchor="middle" fill="#9CB0C6" fontSize="7" fontWeight="700">
                N
              </text>
            </g>

            {/* Clickable Exhibition Court Polygons */}
            {propExhibitions.map((sp) => {
              const isExSelected = selectedExhibitionId === sp.id;
              const isExHovered = hoveredExId === sp.id;
              const bookingsCount = activeBookingsBySpace.get(sp.id)?.length ?? 0;
              const exPoints = rectToPolygonPoints(
                sp.mapRect.x,
                sp.mapRect.y,
                sp.mapRect.w,
                sp.mapRect.h,
                5
              );
              return (
                <g
                  key={sp.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`Exhibition court ${sp.code}, ${sp.name}, ${bookingsCount} active bookings`}
                  onClick={() => {
                    if (!dragRef.current.moved) onSelectExhibition?.(sp.id);
                  }}
                  onMouseEnter={() => setHoveredExId(sp.id)}
                  onMouseLeave={() => setHoveredExId(null)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectExhibition?.(sp.id);
                    }
                  }}
                  className="cursor-pointer focus:outline-none"
                >
                  <polygon
                    points={exPoints}
                    fill="#D2B17C"
                    fillOpacity={isExSelected ? '0.32' : isExHovered ? '0.24' : '0.14'}
                    stroke={isExSelected || isExHovered ? '#F7F0E5' : '#D2B17C'}
                    strokeDasharray={isExSelected ? undefined : '3 2'}
                    strokeWidth={isExSelected ? 2 : 1.15}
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

            {/* 66 Interactive SVG Unit Polygons */}
            {unitVisuals.map((v) => {
              const {
                unit,
                polygonPoints,
                shadowPoints,
                outlinePoints,
                fillHex,
                strokeHex,
                dashed,
                retailerName,
                ticketCount,
              } = v;
              const isSelected = !selectedExhibitionId && effectiveSelectedUnitId === unit.id;
              const isHovered = hoveredUnitId === unit.id;
              const dimmed = matchingUnitIds !== null && !matchingUnitIds.has(unit.id);
              const { x, y, w, h } = unit.mapRect;
              const showName = w >= 80 && h >= 44;

              return (
                <g
                  key={unit.id}
                  role="button"
                  tabIndex={0}
                  data-unit-code={unit.unitCode}
                  aria-label={`Unit ${unit.unitCode}, ${retailerName}, ${v.statusText}, ${unit.areaSqm} square metres`}
                  onClick={() => {
                    if (!dragRef.current.moved) {
                      setInternalSelectedUnitId(unit.id);
                      onSelectUnit?.(unit.id, v);
                    }
                  }}
                  onMouseEnter={() => {
                    setHoveredUnitId(unit.id);
                    onHoverUnit?.(v);
                  }}
                  onMouseLeave={() => {
                    setHoveredUnitId(null);
                    onHoverUnit?.(null);
                  }}
                  onFocus={() => {
                    setHoveredUnitId(unit.id);
                    onHoverUnit?.(v);
                  }}
                  onBlur={() => {
                    setHoveredUnitId(null);
                    onHoverUnit?.(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setInternalSelectedUnitId(unit.id);
                      onSelectUnit?.(unit.id, v);
                    }
                  }}
                  className="cursor-pointer focus:outline-none"
                  style={{ opacity: dimmed ? 0.22 : 1 }}
                >
                  {/* Chamfered Elevation Shadow Polygon */}
                  <polygon points={shadowPoints} fill="#050B13" fillOpacity="0.72" />

                  {/* Main Chamfered Unit Polygon */}
                  <polygon
                    data-testid="mall-unit-polygon"
                    data-unit-code={unit.unitCode}
                    points={polygonPoints}
                    fill={fillHex}
                    fillOpacity={isHovered ? 1 : 0.92}
                    stroke={isSelected || isHovered ? '#F7F0E5' : strokeHex}
                    strokeWidth={isSelected ? 2.4 : isHovered ? 2 : 1.15}
                    strokeDasharray={dashed ? '4 3' : undefined}
                  />

                  {/* Selection Halo Polygon */}
                  {(isSelected || isHovered) && (
                    <polygon
                      points={outlinePoints}
                      fill="none"
                      stroke="#D2B17C"
                      strokeOpacity={isSelected ? 1 : 0.65}
                      strokeWidth={isSelected ? 1.5 : 1}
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
                    className="pointer-events-none"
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
                      className="pointer-events-none"
                    >
                      {retailerName.length > 16 ? `${retailerName.slice(0, 14)}…` : retailerName}
                    </text>
                  )}

                  {ticketCount > 0 && activeLayer === 'maintenance' && (
                    <g transform={`translate(${x + w - 9}, ${y + 9})`} className="pointer-events-none">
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

          {/* Live Hover Readout HUD */}
          <div
            data-testid="mall-map-hover-readout"
            className="pointer-events-none absolute bottom-2.5 left-2.5 right-2.5 sm:right-auto sm:max-w-[480px] rounded-[10px] border border-[#243952] px-3 py-1.5 text-[11px] text-[#F7F0E5] flex items-center justify-between gap-3"
            style={{ backgroundColor: 'rgba(9, 18, 30, 0.92)' }}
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
              <span className="text-[#9CB0C6] truncate">
                {compact
                  ? `Click any of ${propUnits.length} bays · Scroll zoom · Drag pan`
                  : `Hover or click any of the ${propUnits.length} unit polygons · Scroll to zoom · Drag to pan`}
              </span>
            )}
          </div>
        </div>
      </SurfaceCard>

      {/* Dynamic Heatmap Legend with Live Unit Counts */}
      {showLegend && (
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
            {occupiedCount}/{propUnits.length} bays leased
          </div>
        </SurfaceCard>
      )}
    </div>
  );
}
