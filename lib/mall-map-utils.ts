import type {
  Campaign,
  MaintenanceTicket,
  MapRect,
  Occupancy,
  Retailer,
  Unit,
} from './types';
import { formatDateZA, isTicketOverdue } from './domain';

export type MallHeatmapLayer = 'occupancy' | 'maintenance' | 'campaigns' | 'leasing';
export type MallWingPresetKey = 'all' | 'north' | 'fashion' | 'atrium' | 'dining' | 'south';

export const MALL_WING_PRESETS: Record<
  MallWingPresetKey,
  { label: string; zoom: number; pan: { x: number; y: number } }
> = {
  all: { label: 'All Wings', zoom: 1, pan: { x: 0, y: 0 } },
  north: { label: 'North Anchors', zoom: 1.48, pan: { x: 0, y: 155 } },
  fashion: { label: 'Fashion Spine', zoom: 1.55, pan: { x: 185, y: 0 } },
  atrium: { label: 'Central Atrium', zoom: 1.65, pan: { x: 0, y: 0 } },
  dining: { label: 'Dining Terrace', zoom: 1.55, pan: { x: -185, y: 0 } },
  south: { label: 'South Services', zoom: 1.48, pan: { x: 0, y: -155 } },
};

export interface MallMapUnitVisual {
  unit: Unit;
  polygonPoints: string;
  shadowPoints: string;
  outlinePoints: string;
  colorHex: string;
  fillHex: string;
  strokeHex: string;
  dashed: boolean;
  heatIntensity: number; // 0 to 1 for subtle heatmap tinting
  label: string;
  retailerName: string;
  category: string;
  statusText: string;
  statusBucket: string;
  ticketCount: number;
}

export interface MallHeatmapLegendItem {
  key: string;
  color: string;
  label: string;
  count: number;
}

export function clampZoom(nextZoom: number): number {
  if (!Number.isFinite(nextZoom)) return 1;
  return Math.max(0.75, Math.min(2.6, Number(nextZoom.toFixed(2))));
}

export function clampPan(
  pan: { x: number; y: number },
  zoom: number
): { x: number; y: number } {
  const safeZoom = clampZoom(zoom);
  const maxX = Math.round(320 * safeZoom);
  const maxY = Math.round(220 * safeZoom);
  return {
    x: Math.max(-maxX, Math.min(maxX, Math.round(pan.x))),
    y: Math.max(-maxY, Math.min(maxY, Math.round(pan.y))),
  };
}

/**
 * Converts a bounding rectangle into an architectural chamfered octagon SVG polygon string
 * so every retail bay renders as a crisp spatial polygon rather than plain flat rectangles.
 */
export function rectToPolygonPoints(
  x: number,
  y: number,
  w: number,
  h: number,
  chamfer = 4
): string {
  const c = Math.max(0, Math.min(chamfer, Math.floor(Math.min(w, h) / 4)));
  if (c === 0) {
    return `${x},${y} ${x + w},${y} ${x + w},${y + h} ${x},${y + h}`;
  }
  const x0 = x;
  const x1 = x + c;
  const x2 = x + w - c;
  const x3 = x + w;
  const y0 = y;
  const y1 = y + c;
  const y2 = y + h - c;
  const y3 = y + h;

  return [
    `${x1},${y0}`,
    `${x2},${y0}`,
    `${x3},${y1}`,
    `${x3},${y2}`,
    `${x2},${y3}`,
    `${x1},${y3}`,
    `${x0},${y2}`,
    `${x0},${y1}`,
  ].join(' ');
}

export function unitRectToPolygonPoints(rect: MapRect, offset = 0, chamfer?: number): string {
  const autoChamfer = chamfer ?? (Math.min(rect.w, rect.h) >= 72 ? 7 : 4);
  return rectToPolygonPoints(
    rect.x - offset,
    rect.y - offset,
    rect.w + offset * 2,
    rect.h + offset * 2,
    autoChamfer
  );
}

export function computeMallUnitVisuals(params: {
  units: Unit[];
  occByUnit: Map<string, Occupancy>;
  retailersById: Map<string, Retailer>;
  openTicketsByUnit: Map<string, MaintenanceTicket[]>;
  activeCampaign: Campaign | null;
  layer: MallHeatmapLayer;
  clockIso: string;
  demoToday?: string;
}): {
  visuals: MallMapUnitVisual[];
  legend: MallHeatmapLegendItem[];
} {
  const {
    units,
    occByUnit,
    retailersById,
    openTicketsByUnit,
    activeCampaign,
    layer,
    clockIso,
    demoToday = '2026-11-26',
  } = params;

  const campaignResponseByOcc = new Map<string, string>();
  if (activeCampaign) {
    for (const inv of activeCampaign.invitations) {
      campaignResponseByOcc.set(inv.occupancyId, inv.response);
    }
  }

  const todayMs = new Date(`${demoToday}T12:00:00Z`).getTime();
  const bucketCounts = new Map<string, number>();
  const bump = (key: string) => {
    bucketCounts.set(key, (bucketCounts.get(key) ?? 0) + 1);
  };

  const visuals: MallMapUnitVisual[] = units.map((unit) => {
    const occ = occByUnit.get(unit.id);
    const ret = occ ? retailersById.get(occ.retailerId) : null;
    const unitTickets = openTicketsByUnit.get(unit.id) ?? [];

    let fillHex = '#1B2D44';
    let strokeHex = '#385273';
    let colorHex = '#233B57';
    let dashed = false;
    let heatIntensity = 0.2;
    let statusText = occ ? 'Occupied' : 'Vacant';
    let statusBucket = 'trading';

    if (layer === 'occupancy') {
      if (unit.status === 'under_fitout') {
        fillHex = '#78350F';
        strokeHex = '#F59E0B';
        colorHex = '#B45309';
        heatIntensity = 0.72;
        statusText = 'Under Fit-out';
        statusBucket = 'fitout';
      } else if (!occ) {
        fillHex = '#1E293B';
        strokeHex = '#64748B';
        colorHex = '#475569';
        dashed = true;
        heatIntensity = 0.15;
        statusText = 'Vacant';
        statusBucket = 'vacant';
      } else if (unit.unitType === 'anchor') {
        fillHex = '#3A2E19';
        strokeHex = '#D2B17C';
        colorHex = '#D2B17C';
        heatIntensity = 0.95;
        statusText = 'Anchor Occupied';
        statusBucket = 'anchor';
      } else {
        fillHex = '#123836';
        strokeHex = '#2E8B6E';
        colorHex = '#2E8B6E';
        heatIntensity = 0.65;
        statusText = 'Trading';
        statusBucket = 'trading';
      }
    } else if (layer === 'maintenance') {
      const hasUrgentOrOverdue = unitTickets.some(
        (t) => t.priority === 'urgent' || isTicketOverdue(t, clockIso)
      );
      if (hasUrgentOrOverdue) {
        fillHex = '#7F1D1D';
        strokeHex = '#F87171';
        colorHex = '#DC2626';
        heatIntensity = 1.0;
        statusText = 'Urgent / Overdue SLA';
        statusBucket = 'urgent';
      } else if (unitTickets.length > 0) {
        fillHex = '#78350F';
        strokeHex = '#FBBF24';
        colorHex = '#D97706';
        heatIntensity = 0.68;
        statusText = `${unitTickets.length} Open Ticket${unitTickets.length > 1 ? 's' : ''}`;
        statusBucket = 'open';
      } else {
        fillHex = '#13263A';
        strokeHex = '#2E4A68';
        colorHex = '#274261';
        heatIntensity = 0.12;
        statusText = 'No Open Faults';
        statusBucket = 'clear';
      }
    } else if (layer === 'leasing') {
      if (!occ) {
        fillHex = '#7F1D1D';
        strokeHex = '#FB7185';
        colorHex = '#E11D48';
        dashed = true;
        heatIntensity = 0.92;
        statusText = 'Vacant Opportunity';
        statusBucket = 'vacant';
      } else {
        const endMs = new Date(`${occ.activeTo}T12:00:00Z`).getTime();
        const daysLeft = Math.round((endMs - todayMs) / (1000 * 3600 * 24));
        if (daysLeft <= 180) {
          fillHex = '#78350F';
          strokeHex = '#F59E0B';
          colorHex = '#D97706';
          heatIntensity = 0.75;
          statusText = `Expires in ${Math.max(0, daysLeft)}d`;
          statusBucket = 'expiring';
        } else {
          fillHex = '#064E3B';
          strokeHex = '#34D399';
          colorHex = '#10B981';
          heatIntensity = 0.45;
          statusText = `Lease Stable (${formatDateZA(occ.activeTo)})`;
          statusBucket = 'stable';
        }
      }
    } else if (layer === 'campaigns') {
      const resp = occ ? campaignResponseByOcc.get(occ.id) : undefined;
      if (resp === 'submitted') {
        fillHex = '#064E3B';
        strokeHex = '#34D399';
        colorHex = '#10B981';
        heatIntensity = 0.95;
        statusText = 'Offer Submitted';
        statusBucket = 'submitted';
      } else if (resp === 'accepted') {
        fillHex = '#1E3A8A';
        strokeHex = '#60A5FA';
        colorHex = '#3B82F6';
        heatIntensity = 0.7;
        statusText = 'Invite Accepted';
        statusBucket = 'accepted';
      } else if (resp === 'invited') {
        fillHex = '#78350F';
        strokeHex = '#FBBF24';
        colorHex = '#D97706';
        heatIntensity = 0.48;
        statusText = 'Awaiting Store Response';
        statusBucket = 'invited';
      } else {
        fillHex = '#142234';
        strokeHex = '#2B3E54';
        colorHex = '#23364D';
        heatIntensity = 0.1;
        statusText = 'Not in Active Campaign';
        statusBucket = 'none';
      }
    }

    bump(statusBucket);

    const polygonPoints = unitRectToPolygonPoints(unit.mapRect, 0);
    const shadowPoints = rectToPolygonPoints(
      unit.mapRect.x + 3,
      unit.mapRect.y + 4,
      unit.mapRect.w,
      unit.mapRect.h,
      Math.min(unit.mapRect.w, unit.mapRect.h) >= 72 ? 7 : 4
    );
    const outlinePoints = unitRectToPolygonPoints(unit.mapRect, 3);

    return {
      unit,
      polygonPoints,
      shadowPoints,
      outlinePoints,
      colorHex,
      fillHex,
      strokeHex,
      dashed,
      heatIntensity,
      label: ret?.displayName ?? 'Vacant Unit',
      retailerName: ret?.displayName ?? 'Vacant',
      category: ret?.category ?? 'Unassigned',
      statusText,
      statusBucket,
      ticketCount: unitTickets.length,
    };
  });

  let legend: MallHeatmapLegendItem[] = [];
  if (layer === 'occupancy') {
    legend = [
      { key: 'anchor', color: '#D2B17C', label: 'Anchor Unit', count: bucketCounts.get('anchor') ?? 0 },
      { key: 'trading', color: '#2E8B6E', label: 'Trading Line / Dining', count: bucketCounts.get('trading') ?? 0 },
      { key: 'fitout', color: '#F59E0B', label: 'Under Fit-out', count: bucketCounts.get('fitout') ?? 0 },
      { key: 'vacant', color: '#64748B', label: 'Vacant Unit', count: bucketCounts.get('vacant') ?? 0 },
    ];
  } else if (layer === 'maintenance') {
    legend = [
      { key: 'urgent', color: '#F87171', label: 'Urgent / Overdue SLA', count: bucketCounts.get('urgent') ?? 0 },
      { key: 'open', color: '#FBBF24', label: 'Open Maintenance Ticket', count: bucketCounts.get('open') ?? 0 },
      { key: 'clear', color: '#2E4A68', label: 'No Open Faults', count: bucketCounts.get('clear') ?? 0 },
    ];
  } else if (layer === 'leasing') {
    legend = [
      { key: 'stable', color: '#34D399', label: 'Lease Active (>180d)', count: bucketCounts.get('stable') ?? 0 },
      { key: 'expiring', color: '#F59E0B', label: 'Expiring ≤ 180 Days', count: bucketCounts.get('expiring') ?? 0 },
      { key: 'vacant', color: '#FB7185', label: 'Vacant Space', count: bucketCounts.get('vacant') ?? 0 },
    ];
  } else {
    legend = [
      { key: 'submitted', color: '#34D399', label: 'Offer Submitted', count: bucketCounts.get('submitted') ?? 0 },
      { key: 'accepted', color: '#60A5FA', label: 'Invite Accepted', count: bucketCounts.get('accepted') ?? 0 },
      { key: 'invited', color: '#FBBF24', label: 'Invited / Pending', count: bucketCounts.get('invited') ?? 0 },
      { key: 'none', color: '#475569', label: 'Not Invited', count: bucketCounts.get('none') ?? 0 },
    ];
  }

  return { visuals, legend };
}
