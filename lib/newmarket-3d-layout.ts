import type { Unit } from './types';

export interface BlueprintSlot {
  slotId: string;
  mapNumber: string;
  brandBadge?: string;
  subtitle?: string;
  /** World center X (meters-like architectural units) */
  x: number;
  /** World center Z */
  z: number;
  /** Width along local X before rotation */
  w: number;
  /** Depth along local Z before rotation */
  d: number;
  /** Rotation around Y axis in radians (positive = CCW from top-down +Z/+X) */
  rotY: number;
  /** Optional custom polygon points [x, z] in local space around (0,0) */
  polygon?: Array<[number, number]>;
  /** Exact color from the Mall at Newmarket reference illustration */
  refColor: string;
  /** Base architectural extrusion height */
  baseHeight: number;
  /** True for anchor volumes or standalone pad buildings */
  isAnchor?: boolean;
  isOutbuilding?: boolean;
  isKiosk?: boolean;
  /** Optional custom roof plaque text */
  showRoofLabel?: boolean;
}

export interface RoadSegment {
  id: string;
  points: Array<[number, number]>;
  width: number;
  label?: string;
  labelPos?: [number, number];
  labelRot?: number;
  hasArrows?: boolean;
}

export interface EntranceMarkerSpec {
  code: 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H';
  label: string;
  x: number;
  z: number;
}

export interface ContextPadSpec {
  id: string;
  title: string;
  subtitle?: string;
  x: number;
  z: number;
  w: number;
  d: number;
  rotY: number;
  style: 'solid' | 'dashed' | 'apron' | 'hospital';
  fillColor: string;
  borderColor?: string;
  textColor?: string;
}

export interface ParkingStallTransform {
  x: number;
  z: number;
  rotY: number;
  len: number;
}

export interface MappedUnit3D<T extends { unit: Unit }> {
  visual: T;
  slot: BlueprintSlot;
}

export const ENTRANCE_MARKERS: EntranceMarkerSpec[] = [
  { code: 'A', label: 'Main entrance via Voortrekker Road', x: 20.6, z: -3.2 },
  { code: 'B', label: 'Entrance via Heidelberg Road', x: -30.5, z: -4.2 },
  { code: 'C', label: 'Entrance via Ascot Road', x: -19.2, z: -10.8 },
  { code: 'D', label: 'Entrance via Ring Road East', x: 29.8, z: -2.6 },
  { code: 'E', label: 'Entrance via Ring Road West', x: 7.4, z: -16.8 },
  { code: 'F', label: 'Nupay', x: 31.2, z: 3.4 },
  { code: 'G', label: 'Road to Netcare Clinton Hospital', x: -7.2, z: -15.0 },
  { code: 'H', label: 'Alberton Hospital Development', x: 10.4, z: -14.8 },
];

export const ROAD_SEGMENTS: RoadSegment[] = [
  {
    id: 'heidelberg-rd',
    points: [
      [-37.0, -9.6],
      [-21.8, -11.4],
      [-19.2, -11.8],
      [-7.2, -15.0],
      [7.4, -16.8],
      [17.5, -18.2],
    ],
    width: 1.05,
    label: 'Heidelberg Rd',
    labelPos: [-30.5, -11.4],
    labelRot: 0.11,
  },
  {
    id: 'voortrekker-west',
    points: [
      [-20.8, -18.5],
      [-19.6, -12.0],
      [-17.8, -4.5],
      [-21.2, 2.5],
      [-22.2, 7.6],
      [-19.2, 11.8],
      [-12.6, 15.8],
    ],
    width: 1.02,
    label: 'Voortrekker Rd',
    labelPos: [-21.4, -15.4],
    labelRot: -1.42,
    hasArrows: true,
  },
  {
    id: 'branch-heidelberg',
    points: [
      [-37.0, -4.2],
      [-30.5, -4.2],
      [-22.2, -4.4],
      [-18.0, -4.6],
    ],
    width: 0.92,
    hasArrows: true,
  },
  {
    id: 'ring-rd-east',
    points: [
      [5.5, -16.5],
      [14.0, -10.6],
      [20.6, -5.6],
      [29.8, -2.6],
      [37.2, -0.4],
    ],
    width: 0.96,
    label: 'Ring Rd East',
    labelPos: [17.2, -9.6],
    labelRot: -0.52,
    hasArrows: true,
  },
  {
    id: 'south-crescent-drive',
    points: [
      [-12.6, 15.8],
      [-6.8, 12.6],
      [1.8, 8.6],
      [10.2, 4.4],
      [16.2, 0.2],
      [20.6, -3.2],
    ],
    width: 1.0,
    hasArrows: true,
  },
  {
    id: 'east-pad-loop-inner',
    points: [
      [20.6, -3.2],
      [18.8, 0.5],
      [17.6, 6.2],
      [18.4, 12.8],
      [17.8, 18.2],
    ],
    width: 0.85,
    hasArrows: true,
  },
  {
    id: 'east-pad-loop-outer',
    points: [
      [23.2, -4.2],
      [26.2, 0.4],
      [27.2, 6.8],
      [26.4, 13.4],
      [24.6, 18.2],
    ],
    width: 0.85,
    hasArrows: true,
  },
];

export const CONTEXT_PADS: ContextPadSpec[] = [
  {
    id: 'pad-makro',
    title: 'makro',
    x: -31.8,
    z: 2.2,
    w: 5.8,
    d: 3.4,
    rotY: 0,
    style: 'solid',
    fillColor: '#F3F6FA',
    borderColor: '#CBD5E1',
    textColor: '#0F2540',
  },
  {
    id: 'pad-pegasus',
    title: 'PEGASUS',
    x: -23.6,
    z: 1.4,
    w: 4.8,
    d: 5.0,
    rotY: 0,
    style: 'dashed',
    fillColor: '#F8FAFC',
    borderColor: '#94A3B8',
    textColor: '#475569',
  },
  {
    id: 'pad-car-wash',
    title: 'CAR\nWASH',
    x: -20.5,
    z: 14.4,
    w: 4.6,
    d: 2.8,
    rotY: 0,
    style: 'apron',
    fillColor: '#EEF2F6',
    borderColor: '#94A3B8',
    textColor: '#334155',
  },
  {
    id: 'pad-nupay',
    title: 'NUPAY',
    subtitle: 'A DIVISION OF ALTRON',
    x: 31.2,
    z: 5.2,
    w: 5.8,
    d: 6.4,
    rotY: 0,
    style: 'solid',
    fillColor: '#D6D9DD',
    borderColor: '#94A3B8',
    textColor: '#FFFFFF',
  },
  {
    id: 'pad-hospital',
    title: 'NEWMARKET NEW UNION\nNETCARE HOSPITAL',
    subtitle: '(New development coming soon)',
    x: 26.8,
    z: -11.4,
    w: 14.8,
    d: 9.2,
    rotY: -0.18,
    style: 'hospital',
    fillColor: '#F8FAFC',
    borderColor: '#64748B',
    textColor: '#1E293B',
  },
];

/**
 * Exact angled Mall at Newmarket 66-slot architectural footprint matching the reference layout.
 * Primary spine angle is +23.5 deg CCW (~0.41 rad) for the West/Central wings
 * and -23.5 deg CW (~-0.41 rad) for Builders Warehouse & Virgin Active.
 */
const A_POS = 0.41; // +23.5 deg CCW in XZ (right goes up-right / north-east)
const A_NEG = -0.41; // -23.5 deg CW in XZ (right goes down-right / south-east)

export const NEWMARKET_BLUEPRINT_SLOTS: BlueprintSlot[] = [
  // === 4 PRIMARY ANCHOR SLOTS (assigned to NM-A01..NM-A04) ===
  {
    slotId: 'slot-checkers-11',
    mapNumber: '11',
    brandBadge: 'Checkers Hyper',
    x: -10.8,
    z: -6.8,
    w: 8.8,
    d: 5.6,
    rotY: A_POS,
    polygon: [
      [-4.4, -2.5],
      [4.4, -2.5],
      [4.4, 2.5],
      [0.6, 2.5],
      [0.4, 1.9],
      [-2.8, 1.9],
      [-3.1, 2.5],
      [-4.4, 2.5],
    ],
    refColor: '#76B88A',
    baseHeight: 2.35,
    isAnchor: true,
    showRoofLabel: true,
  },
  {
    slotId: 'slot-builders-02',
    mapNumber: '02',
    brandBadge: 'Builders Warehouse',
    x: 10.6,
    z: -8.6,
    w: 11.4,
    d: 5.5,
    rotY: A_NEG,
    polygon: [
      [-5.7, -2.75],
      [5.7, -2.75],
      [5.7, 2.75],
      [2.6, 2.75],
      [2.1, 2.15],
      [-5.7, 2.15],
    ],
    refColor: '#117076',
    baseHeight: 2.55,
    isAnchor: true,
    showRoofLabel: true,
  },
  {
    slotId: 'slot-outdoor-25',
    mapNumber: '25',
    brandBadge: 'Outdoor Warehouse',
    x: -15.6,
    z: 3.1,
    w: 3.1,
    d: 1.95,
    rotY: A_POS,
    refColor: '#C81E32',
    baseHeight: 1.85,
    isAnchor: true,
    showRoofLabel: true,
  },
  {
    slotId: 'slot-mrphome-59',
    mapNumber: '59',
    brandBadge: 'Mr Price Home',
    x: 14.4,
    z: 10.4,
    w: 4.5,
    d: 2.75,
    rotY: -0.36,
    refColor: '#DC1E28',
    baseHeight: 1.95,
    isAnchor: true,
    isOutbuilding: true,
    showRoofLabel: true,
  },

  // === SECONDARY ANCHORS & MAJOR PAD STORES ===
  {
    slotId: 'slot-foodlovers-08',
    mapNumber: '08',
    brandBadge: "Food Lover's",
    x: -1.6,
    z: -8.8,
    w: 4.4,
    d: 3.8,
    rotY: A_POS,
    refColor: '#7CC49E',
    baseHeight: 2.15,
    showRoofLabel: true,
  },
  {
    slotId: 'slot-dischem-09',
    mapNumber: '09',
    brandBadge: 'Dis-Chem',
    x: -5.4,
    z: -7.5,
    w: 2.45,
    d: 4.15,
    rotY: A_POS,
    refColor: '#EB6358',
    baseHeight: 2.05,
    showRoofLabel: true,
  },
  {
    slotId: 'slot-virgin-01',
    mapNumber: '01',
    brandBadge: 'Virgin Active',
    x: 16.9,
    z: -5.6,
    w: 3.4,
    d: 3.3,
    rotY: A_NEG,
    refColor: '#EB6358',
    baseHeight: 2.15,
    showRoofLabel: true,
  },

  // === BAYWASH CAR WASH & NORTH-WEST CORNER ===
  {
    slotId: 'slot-baywash',
    mapNumber: 'BW',
    brandBadge: 'Baywash',
    x: -15.4,
    z: -2.2,
    w: 2.7,
    d: 1.7,
    rotY: A_POS,
    refColor: '#68B430',
    baseHeight: 1.15,
    showRoofLabel: true,
  },

  // === UPPER NORTH-EAST & FOOD LOVER'S FLANK (03, 04, 05-07) ===
  {
    slotId: 'slot-04',
    mapNumber: '04',
    x: 1.8,
    z: -7.7,
    w: 1.45,
    d: 2.35,
    rotY: A_NEG,
    refColor: '#8B225E',
    baseHeight: 1.55,
  },
  {
    slotId: 'slot-03',
    mapNumber: '03',
    x: 3.2,
    z: -6.4,
    w: 1.85,
    d: 1.7,
    rotY: A_NEG,
    refColor: '#65B32E',
    baseHeight: 1.5,
  },
  {
    slotId: 'slot-05-07',
    mapNumber: '05-07',
    x: -0.3,
    z: -6.6,
    w: 2.2,
    d: 0.9,
    rotY: A_POS,
    refColor: '#6CA2D8',
    baseHeight: 1.4,
  },

  // === UPPER DIAGONAL PROMENADE LINE SHOPS (21 down to 12B) ===
  { slotId: 'slot-21', mapNumber: '21', brandBadge: 'Checkers Liquor', x: -13.1, z: -0.7, w: 2.2, d: 1.05, rotY: A_POS, refColor: '#8B9420', baseHeight: 1.45 },
  { slotId: 'slot-20', mapNumber: '20', x: -11.4, z: -0.1, w: 1.05, d: 1.1, rotY: A_POS, refColor: '#52265D', baseHeight: 1.4 },
  { slotId: 'slot-20a', mapNumber: '20A', x: -12.3, z: 0.4, w: 0.9, d: 0.85, rotY: A_POS, refColor: '#8B225E', baseHeight: 1.35 },
  { slotId: 'slot-22', mapNumber: '22', x: -12.1, z: 1.25, w: 0.85, d: 0.75, rotY: A_POS, refColor: '#0E7490', baseHeight: 1.35 },
  { slotId: 'slot-19', mapNumber: '19', x: -9.8, z: -1.4, w: 2.05, d: 1.3, rotY: A_POS, refColor: '#9E132B', baseHeight: 1.55 },
  { slotId: 'slot-16-18', mapNumber: '16-18', x: -7.7, z: -2.4, w: 2.05, d: 1.25, rotY: A_POS, refColor: '#699E28', baseHeight: 1.55 },
  { slotId: 'slot-15', mapNumber: '15', x: -5.9, z: -3.2, w: 1.5, d: 1.15, rotY: A_POS, refColor: '#2A8C43', baseHeight: 1.5 },
  { slotId: 'slot-14', mapNumber: '14', x: -5.0, z: -3.9, w: 0.85, d: 1.0, rotY: A_POS, refColor: '#B82136', baseHeight: 1.45 },
  { slotId: 'slot-13', mapNumber: '13', x: -4.2, z: -4.2, w: 0.85, d: 0.95, rotY: A_POS, refColor: '#218C4A', baseHeight: 1.45 },
  { slotId: 'slot-12', mapNumber: '12', x: -4.4, z: -4.9, w: 0.8, d: 0.75, rotY: A_POS, refColor: '#9E132B', baseHeight: 1.4 },
  { slotId: 'slot-12b', mapNumber: '12B', x: -3.6, z: -4.7, w: 0.8, d: 0.75, rotY: A_POS, refColor: '#52265D', baseHeight: 1.4 },
  { slotId: 'slot-12a', mapNumber: '12A', x: -2.9, z: -5.1, w: 0.85, d: 0.8, rotY: A_POS, refColor: '#9E132B', baseHeight: 1.4 },

  // === EAST BEND CLUSTER (48, 49, 50, 51, 52, 53, 54) ===
  { slotId: 'slot-49', mapNumber: '49', x: -0.7, z: -4.8, w: 0.8, d: 0.8, rotY: A_POS, refColor: '#EB6358', baseHeight: 1.45 },
  { slotId: 'slot-48', mapNumber: '48', x: -1.3, z: -4.1, w: 1.1, d: 1.0, rotY: A_POS, refColor: '#168C99', baseHeight: 1.5 },
  { slotId: 'slot-50', mapNumber: '50', x: 0.1, z: -4.6, w: 0.85, d: 0.8, rotY: A_POS, refColor: '#C81E32', baseHeight: 1.45 },
  { slotId: 'slot-51', mapNumber: '51', x: 0.4, z: -3.8, w: 0.85, d: 0.8, rotY: A_POS, refColor: '#E88A38', baseHeight: 1.45 },
  { slotId: 'slot-46', mapNumber: '46', x: -2.2, z: -3.1, w: 1.35, d: 1.3, rotY: A_POS, refColor: '#8C152B', baseHeight: 1.55 },
  { slotId: 'slot-52', mapNumber: '52', x: -0.6, z: -2.6, w: 1.45, d: 1.35, rotY: A_POS, refColor: '#65B32E', baseHeight: 1.55 },
  { slotId: 'slot-54', mapNumber: '54', x: -1.2, z: -0.6, w: 1.55, d: 1.85, rotY: A_POS, refColor: '#2E8B45', baseHeight: 1.6 },

  // === WEST FINGER SHOPS (23, 24, 24A, 24B, 55, 56, 57) ===
  { slotId: 'slot-23', mapNumber: '23', x: -13.6, z: 1.3, w: 2.35, d: 1.45, rotY: A_POS, refColor: '#B81D33', baseHeight: 1.55 },
  { slotId: 'slot-24', mapNumber: '24', x: -14.0, z: 2.4, w: 0.95, d: 0.75, rotY: A_POS, refColor: '#8B9420', baseHeight: 1.35 },
  { slotId: 'slot-24b', mapNumber: '24B', x: -13.4, z: 2.9, w: 1.0, d: 0.8, rotY: A_POS, refColor: '#9E4B28', baseHeight: 1.35 },
  { slotId: 'slot-24a', mapNumber: '24A', x: -13.7, z: 3.7, w: 1.25, d: 0.95, rotY: A_POS, refColor: '#E88A38', baseHeight: 1.4 },
  { slotId: 'slot-55', mapNumber: '55', x: -16.9, z: 5.1, w: 2.15, d: 1.95, rotY: A_POS, refColor: '#8C152B', baseHeight: 1.65 },
  { slotId: 'slot-56', mapNumber: '56', x: -17.6, z: 7.2, w: 1.85, d: 1.95, rotY: 0.22, refColor: '#8C2C8C', baseHeight: 1.65 },
  { slotId: 'slot-57', mapNumber: '57', x: -18.0, z: 9.2, w: 1.75, d: 1.85, rotY: 0.14, refColor: '#65B32E', baseHeight: 1.6 },

  // === CENTRAL ISLAND PROMENADE UPPER ROW (33..45) ===
  { slotId: 'slot-33', mapNumber: '33', x: -10.8, z: 2.8, w: 0.95, d: 0.95, rotY: A_POS, refColor: '#168C99', baseHeight: 1.45 },
  { slotId: 'slot-34', mapNumber: '34', x: -9.5, z: 2.1, w: 1.75, d: 1.15, rotY: A_POS, refColor: '#E8A838', baseHeight: 1.5 },
  { slotId: 'slot-35', mapNumber: '35', x: -8.3, z: 1.3, w: 0.9, d: 0.9, rotY: A_POS, refColor: '#168C99', baseHeight: 1.45 },
  { slotId: 'slot-36', mapNumber: '36', x: -7.5, z: 0.9, w: 1.15, d: 0.9, rotY: A_POS, refColor: '#5B9BD5', baseHeight: 1.45 },
  { slotId: 'slot-39', mapNumber: '39', x: -6.1, z: -0.2, w: 1.05, d: 1.05, rotY: A_POS, refColor: '#7BB5E8', baseHeight: 1.4 },
  { slotId: 'slot-43', mapNumber: '43', x: -4.4, z: -1.2, w: 1.15, d: 1.25, rotY: A_POS, refColor: '#7EA6D8', baseHeight: 1.45 },
  { slotId: 'slot-44', mapNumber: '44', x: -3.7, z: -2.0, w: 1.1, d: 0.95, rotY: A_POS, refColor: '#E8A838', baseHeight: 1.45 },
  { slotId: 'slot-45', mapNumber: '45', x: -3.0, z: -2.5, w: 0.85, d: 0.8, rotY: A_POS, refColor: '#334E73', baseHeight: 1.4 },

  // === CENTRAL ISLAND PROMENADE LOWER ROW (31A..42) ===
  { slotId: 'slot-31a', mapNumber: '31A', x: -11.4, z: 3.7, w: 0.85, d: 0.8, rotY: A_POS, refColor: '#5B6B7D', baseHeight: 1.35 },
  { slotId: 'slot-32', mapNumber: '32', x: -10.5, z: 3.6, w: 0.85, d: 0.75, rotY: A_POS, refColor: '#4A5D70', baseHeight: 1.35 },
  { slotId: 'slot-31', mapNumber: '31', x: -10.8, z: 4.3, w: 0.95, d: 0.75, rotY: A_POS, refColor: '#5B9BD5', baseHeight: 1.35 },
  { slotId: 'slot-30', mapNumber: '30', x: -10.4, z: 4.9, w: 1.35, d: 0.85, rotY: A_POS, refColor: '#3A4654', baseHeight: 1.45 },
  { slotId: 'slot-29', mapNumber: '29', x: -9.3, z: 5.2, w: 1.05, d: 0.9, rotY: A_POS, refColor: '#5B9BD5', baseHeight: 1.45 },
  { slotId: 'slot-28', mapNumber: '28', x: -8.3, z: 5.3, w: 1.15, d: 0.9, rotY: A_POS, refColor: '#6DA6DE', baseHeight: 1.45 },
  { slotId: 'slot-26', mapNumber: '26', x: -7.7, z: 3.9, w: 2.55, d: 1.75, rotY: A_POS, refColor: '#223A66', baseHeight: 1.65 },
  { slotId: 'slot-37', mapNumber: '37', x: -6.1, z: 1.8, w: 1.6, d: 1.25, rotY: A_POS, refColor: '#223A66', baseHeight: 1.55 },
  { slotId: 'slot-38', mapNumber: '38', x: -5.4, z: 3.1, w: 1.55, d: 1.3, rotY: A_POS, refColor: '#6DA6DE', baseHeight: 1.5 },
  { slotId: 'slot-42', mapNumber: '42', x: -3.2, z: 0.1, w: 1.75, d: 1.4, rotY: A_POS, refColor: '#2D476E', baseHeight: 1.55 },
  { slotId: 'slot-41', mapNumber: '41', x: -3.1, z: 1.7, w: 1.85, d: 1.45, rotY: A_POS, refColor: '#6DA6DE', baseHeight: 1.55 },

  // === STANDALONE OUTBUILDINGS & DRIVE-THRU PADS ===
  {
    slotId: 'slot-kfc',
    mapNumber: '1611/0001',
    brandBadge: 'KFC',
    x: -22.5,
    z: -10.8,
    w: 2.1,
    d: 1.8,
    rotY: 0,
    refColor: '#C81E32',
    baseHeight: 1.45,
    isOutbuilding: true,
    showRoofLabel: true,
  },
  {
    slotId: 'slot-burgerking',
    mapNumber: '1611/0002',
    brandBadge: 'Burger King',
    x: -25.6,
    z: -7.4,
    w: 2.4,
    d: 2.0,
    rotY: 0,
    refColor: '#EA7B24',
    baseHeight: 1.45,
    isOutbuilding: true,
    showRoofLabel: true,
  },
  {
    slotId: 'slot-nandos',
    mapNumber: '1612/0001',
    brandBadge: "Nando's",
    x: 22.8,
    z: 1.8,
    w: 2.35,
    d: 1.65,
    rotY: -0.68,
    refColor: '#1E3A5F',
    baseHeight: 1.45,
    isOutbuilding: true,
    showRoofLabel: true,
  },
  {
    slotId: 'slot-debonairs',
    mapNumber: '1612/0002',
    brandBadge: 'Debonairs',
    x: 20.6,
    z: 3.7,
    w: 2.2,
    d: 1.45,
    rotY: -0.72,
    refColor: '#253D5B',
    baseHeight: 1.4,
    isOutbuilding: true,
    showRoofLabel: true,
  },

  // === 6 CONCOURSE KIOSKS (Courts 1–4 & Atrium Kiosks) ===
  { slotId: 'slot-kiosk-1', mapNumber: 'K1', brandBadge: 'Court 1', x: -11.3, z: 1.5, w: 0.72, d: 0.56, rotY: A_POS, refColor: '#D2B17C', baseHeight: 0.85, isKiosk: true },
  { slotId: 'slot-kiosk-2', mapNumber: 'K2', brandBadge: 'Court 2', x: -6.8, z: -1.4, w: 0.72, d: 0.56, rotY: A_POS, refColor: '#D2B17C', baseHeight: 0.85, isKiosk: true },
  { slotId: 'slot-kiosk-3', mapNumber: 'K3', brandBadge: 'Court 3', x: -4.9, z: -2.4, w: 0.72, d: 0.56, rotY: A_POS, refColor: '#D2B17C', baseHeight: 0.85, isKiosk: true },
  { slotId: 'slot-kiosk-4', mapNumber: 'K4', brandBadge: 'Court 4', x: -2.5, z: -1.4, w: 0.72, d: 0.56, rotY: A_POS, refColor: '#D2B17C', baseHeight: 0.85, isKiosk: true },
  { slotId: 'slot-kiosk-5', mapNumber: 'K5', brandBadge: 'ATM Hub', x: 1.0, z: -5.4, w: 0.65, d: 0.5, rotY: A_POS, refColor: '#475569', baseHeight: 0.8, isKiosk: true },
  { slotId: 'slot-kiosk-6', mapNumber: 'K6', brandBadge: 'Pod', x: 11.4, z: -2.8, w: 0.9, d: 0.65, rotY: A_NEG, refColor: '#D97706', baseHeight: 0.88, isKiosk: true },
];

/**
 * Generates crisp angled parking stall divider lines matching the concave south-central
 * and Builders Warehouse crescent parking field in the Mall at Newmarket reference map.
 */
export function generateParkingStalls(): ParkingStallTransform[] {
  const stalls: ParkingStallTransform[] = [];

  // 1. West/Central Crescent Parking Field (tilted +23.5 deg CCW, matching central mall wing)
  const addTiltedAisle = (
    originX: number,
    originZ: number,
    angle: number,
    bayCount: number,
    spacing: number,
    stallLen: number,
    doubleSided: boolean
  ) => {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    // Perpendicular vector to aisle direction in XZ
    const perpX = -sin;
    const perpZ = cos;

    for (let i = 0; i < bayCount; i++) {
      const along = (i - (bayCount - 1) / 2) * spacing;
      const ax = originX + cos * along;
      const az = originZ - sin * along;

      if (doubleSided) {
        stalls.push({
          x: ax + perpX * (stallLen * 0.52),
          z: az + perpZ * (stallLen * 0.52),
          rotY: angle,
          len: stallLen,
        });
        stalls.push({
          x: ax - perpX * (stallLen * 0.52),
          z: az - perpZ * (stallLen * 0.52),
          rotY: angle,
          len: stallLen,
        });
      } else {
        stalls.push({
          x: ax,
          z: az,
          rotY: angle,
          len: stallLen,
        });
      }
    }
  };

  // West parking bays (below units 55-57 & 30-26-38)
  addTiltedAisle(-11.4, 8.8, A_POS, 12, 0.52, 1.1, true);
  addTiltedAisle(-9.6, 11.6, A_POS, 12, 0.52, 1.1, true);
  addTiltedAisle(-13.8, 10.6, A_POS + 0.08, 9, 0.52, 1.05, true);

  // Central crescent bays (below 41 / 54 / Food Lover's crescent)
  addTiltedAisle(-3.5, 5.4, A_POS, 15, 0.52, 1.1, true);
  addTiltedAisle(-1.8, 7.9, A_POS, 15, 0.52, 1.1, true);
  addTiltedAisle(0.5, 1.2, A_POS, 8, 0.52, 1.05, true);
  addTiltedAisle(2.6, 2.5, A_POS, 10, 0.52, 1.05, true);

  // Builders Warehouse & Virgin Active apron bays (tilted -23.5 deg CW)
  addTiltedAisle(7.4, -3.5, A_NEG, 14, 0.52, 1.0, false);
  addTiltedAisle(9.8, -1.2, A_NEG, 16, 0.52, 1.1, true);
  addTiltedAisle(11.4, 1.4, A_NEG, 14, 0.52, 1.1, true);
  addTiltedAisle(15.6, -2.1, A_NEG, 9, 0.52, 1.0, false);

  return stalls;
}

/**
 * Maps all units of the active property onto the 3D blueprint slots.
 * For Mall at Newmarket (66 units), each anchor/shop/kiosk maps deterministically
 * to its exact slot on the Mall at Newmarket blueprint.
 */
export function mapUnitsToNewmarket3DSlots<T extends { unit: Unit }>(
  visuals: T[],
  propertyId: string
): MappedUnit3D<T>[] {
  if (propertyId !== 'prop-newmarket' || visuals.length !== NEWMARKET_BLUEPRINT_SLOTS.length) {
    // Clean fallback parametric layout for secondary portfolio demo properties
    return visuals.map((visual) => {
      const { unit } = visual;
      const scaleX = 42 / 1120;
      const scaleZ = 26.5 / 720;
      const w = Math.max(0.75, unit.mapRect.w * scaleX - 0.14);
      const d = Math.max(0.75, unit.mapRect.h * scaleZ - 0.14);
      const x = (unit.mapRect.x + unit.mapRect.w / 2 - 560) * scaleX;
      const z = (unit.mapRect.y + unit.mapRect.h / 2 - 360) * scaleZ;
      const baseHeight =
        unit.unitType === 'anchor' ? 2.35 : unit.unitType === 'kiosk' ? 0.9 : 1.5;

      return {
        visual,
        slot: {
          slotId: `fallback-${unit.id}`,
          mapNumber: unit.unitCode,
          brandBadge: visual.unit.unitCode,
          x,
          z,
          w,
          d,
          rotY: 0,
          refColor:
            unit.unitType === 'anchor'
              ? '#117076'
              : unit.unitType === 'dining'
              ? '#EB6358'
              : '#5B9BD5',
          baseHeight,
          isAnchor: unit.unitType === 'anchor',
          isKiosk: unit.unitType === 'kiosk',
          showRoofLabel: unit.unitType === 'anchor',
        },
      };
    });
  }

  // Deterministic slot assignment preserving exact anchor/kiosk/shop semantics:
  // Anchors NM-A01..A04 -> first 4 slots (Checkers, Builders, Outdoor, Decathlon)
  // Kiosks NM-K01..K06 -> last 6 slots (Courts 1-4, ATM Hub, Pod)
  // Remaining 56 line/dining/service units -> slots 4..59
  const anchors = visuals.filter((v) => v.unit.unitType === 'anchor');
  const kiosks = visuals.filter((v) => v.unit.unitType === 'kiosk');
  const inlineUnits = visuals.filter(
    (v) => v.unit.unitType !== 'anchor' && v.unit.unitType !== 'kiosk'
  );

  const anchorSlots = NEWMARKET_BLUEPRINT_SLOTS.slice(0, 4);
  const kioskSlots = NEWMARKET_BLUEPRINT_SLOTS.slice(NEWMARKET_BLUEPRINT_SLOTS.length - 6);
  const inlineSlots = NEWMARKET_BLUEPRINT_SLOTS.slice(4, NEWMARKET_BLUEPRINT_SLOTS.length - 6);

  const result: MappedUnit3D<T>[] = [];
  anchors.forEach((v, idx) => {
    const slot = anchorSlots[idx] ?? NEWMARKET_BLUEPRINT_SLOTS[idx];
    result.push({ visual: v, slot });
  });
  inlineUnits.forEach((v, idx) => {
    const slot = inlineSlots[idx] ?? NEWMARKET_BLUEPRINT_SLOTS[4 + idx];
    result.push({ visual: v, slot });
  });
  kiosks.forEach((v, idx) => {
    const slot = kioskSlots[idx] ?? NEWMARKET_BLUEPRINT_SLOTS[NEWMARKET_BLUEPRINT_SLOTS.length - 6 + idx];
    result.push({ visual: v, slot });
  });

  return result;
}
