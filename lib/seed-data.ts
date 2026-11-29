import type {
  ActivityEvent,
  Announcement,
  AppState,
  Campaign,
  ComplianceCertificate,
  Contractor,
  ContractorAccessRequest,
  DemoUser,
  DocumentItem,
  ExhibitionBooking,
  ExhibitionSpace,
  MaintenanceTicket,
  MallZone,
  NotificationItem,
  Occupancy,
  Property,
  ReportingPeriod,
  RetailCategory,
  Retailer,
  SalesReturn,
  SecurityIncident,
  Unit,
  UnitType,
} from './types';

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DEMO_PROPERTIES: Property[] = [
  {
    id: 'prop-newmarket',
    slug: 'mall-at-newmarket',
    name: 'Mall at Newmarket',
    suburb: 'Newmarket Park, Alberton',
    city: 'Johannesburg South · Gauteng',
    timezone: 'Africa/Johannesburg',
    currency: 'ZAR',
    totalGlaSqm: 43776.65,
    isFlagshipDemo: true,
    address: 'Corner of Heidelberg Road and Ring Road East, Newmarket Park, Alberton',
    gps: '26°16′43.28″ S, 28°07′43.31″ E (-26.278689, 28.128697)',
    precinctSizeHa: 77.3,
    openedDate: '22 October 2015',
    refurbishedDate: '28 September 2023 (+2,000 m²)',
    parkingBays: 1803,
    tradingHoursSummary: 'Mon–Fri 09:00–18:00 · Sat 09:00–17:00 · Sun & Public Holidays 09:00–15:00',
    receptionPhone: '011 907 1000',
    websiteUrl: 'https://www.mallatnewmarket.co.za/',
    managementSummary: 'Moolman Group · Rejem Property Development · Nedbank Property Partners (Linton Projects)',
    description:
      'Mall at Newmarket operations twin grounded in the 72-entry public store directory (66 mapped physical units, 43,776.65 m² GLA) with synthetic workflow & financial demonstration records.',
  },
  {
    id: 'prop-alberton-crossing',
    slug: 'alberton-crossing-demo',
    name: 'Alberton Crossing (Portfolio Demo)',
    suburb: 'Verwoerdpark, Alberton',
    city: 'Gauteng',
    timezone: 'Africa/Johannesburg',
    currency: 'ZAR',
    totalGlaSqm: 11200,
    isFlagshipDemo: false,
    description:
      'Synthetic second centre demonstrating Carter Retail OS multi-property portfolio isolation and executive aggregation.',
  },
];

export const DEMO_USERS: DemoUser[] = [
  {
    id: 'user-centre-mgr',
    name: 'Farhaana Malahlela',
    role: 'centre_manager',
    roleLabel: 'General Manager',
    title: 'General Manager · Mall at Newmarket',
    email: 'gm@mallatnewmarket.co.za',
    phone: '011 907 1000',
    organization: 'Mall at Newmarket',
    isPublishedLeader: true,
    sourceNote: 'Official Mall at Newmarket www website (legacy brochure/non-www lists Jamila Keshwar).',
    propertyIds: ['prop-newmarket'],
    department: 'Centre Management',
    scopeSummary: 'Full operational command for Mall at Newmarket across all 66 mapped retail bays, SLAs, notices, and compliance.',
  },
  {
    id: 'user-marketing',
    name: 'Sihle Makama',
    role: 'marketing_lead',
    roleLabel: 'Marketing Manager',
    title: 'Marketing Manager · Mall at Newmarket',
    email: 'marketing@mallatnewmarket.co.za',
    phone: '079 695 1055',
    organization: 'Mall at Newmarket',
    isPublishedLeader: true,
    sourceNote: 'Published Centre Marketing Manager (also co-proposer of Carter Retail OS).',
    propertyIds: ['prop-newmarket'],
    department: 'Marketing & Communications',
    scopeSummary: 'Seasonal campaign approvals, store creative reviews, tenant bulletins, and centre promotions; raw turnover hidden.',
  },
  {
    id: 'user-exhibitions',
    name: 'Yvette Pheko',
    role: 'marketing_lead',
    roleLabel: 'Exhibitions Manager',
    title: 'Exhibitions Manager · Mall at Newmarket',
    email: 'reception@mallatnewmarket.co.za',
    phone: '011 907 1000',
    organization: 'Mall at Newmarket',
    isPublishedLeader: true,
    sourceNote: 'Published Exhibitions Manager on Mall at Newmarket reception switchboard.',
    propertyIds: ['prop-newmarket'],
    department: 'Atrium Courts & Activations',
    scopeSummary: 'Promotional Courts 1–4 scheduling, activation contracts, after-hours staging, and exhibitor conflict control.',
  },
  {
    id: 'user-leasing',
    name: 'Hennie van Staden',
    role: 'leasing_officer',
    roleLabel: 'Property & Leasing',
    title: 'Property & Leasing Manager · Moolman Group',
    email: 'hennie@moolmangroup.co.za',
    phone: '083 534 1253',
    organization: 'Moolman Group',
    isPublishedLeader: true,
    sourceNote: 'Published Moolman Group commercial leasing & portfolio representative.',
    propertyIds: ['prop-newmarket'],
    department: 'Leasing & GLA Strategy',
    scopeSummary: 'Vacant bay pipeline, occupancy lifecycle, Moolman Group lease renewals, and statutory tenant compliance.',
  },
  {
    id: 'user-executive',
    name: 'Riaan Jonker',
    role: 'executive',
    roleLabel: 'Precinct Executive',
    title: 'Precinct Development Director · Rejem-Linton JV',
    email: 'riaanjonker@rejem.co.za',
    phone: '082 444 7894',
    organization: 'Rejem-Linton JV',
    isPublishedLeader: true,
    sourceNote: 'Published wider Newmarket Park precinct development executive.',
    propertyIds: ['prop-newmarket', 'prop-alberton-crossing'],
    department: 'Precinct Development',
    scopeSummary: 'Executive multi-property KPIs across the 77.3 ha Newmarket node, Mall GLA benchmarks, and lease horizon reporting.',
  },
  {
    id: 'user-precinct-liaison',
    name: 'Elmi Jonker van Renssen',
    role: 'leasing_officer',
    roleLabel: 'Precinct Tenant Liaison',
    title: 'Wider Precinct Tenant Liaison · Jonker Evolution',
    email: 'elmi@jonkerevolution.co.za',
    phone: '083 679 2009',
    organization: 'Jonker Evolution',
    isPublishedLeader: true,
    sourceNote: 'Published wider Newmarket precinct tenant & partner liaison.',
    propertyIds: ['prop-newmarket'],
    department: 'Precinct Partner Liaison',
    scopeSummary: 'Wider Newmarket partner onboarding, tenant occupancy coordination, and promotional court alignment.',
  },
  {
    id: 'user-facilities',
    name: 'Pieter van der Merwe',
    role: 'facilities_lead',
    roleLabel: 'Facilities Lead',
    title: 'Technical & Facilities Manager (Demo Role)',
    email: 'facilities.demo@newmarketone.example',
    organization: 'Operational Sandbox',
    isPublishedLeader: false,
    propertyIds: ['prop-newmarket'],
    department: 'Facilities & Maintenance',
    scopeSummary: 'Triage, 4h–24h SLA policy, contractor work-order assignment, and post-repair verification.',
  },
  {
    id: 'user-finance',
    name: 'Anushka Naidoo',
    role: 'finance_reviewer',
    roleLabel: 'Finance Reviewer',
    title: 'Commercial Finance Controller (Demo Role)',
    email: 'finance.demo@newmarketone.example',
    organization: 'Operational Sandbox',
    isPublishedLeader: false,
    propertyIds: ['prop-newmarket'],
    department: 'Finance & Reporting',
    scopeSummary: 'Confidential ex-VAT ZAR turnover periods, missing vs R0 exception review, approvals, and authorised exports.',
  },
  {
    id: 'user-security',
    name: 'Mpho Ndlovu',
    role: 'security_officer',
    roleLabel: 'Security Officer',
    title: 'Site Operations & Access Lead (Demo Role)',
    email: 'security.demo@newmarketone.example',
    organization: 'Operational Sandbox',
    isPublishedLeader: false,
    propertyIds: ['prop-newmarket'],
    department: 'Security & Site Access',
    scopeSummary: 'Non-emergency incident logging and contractor service-yard gate clearances across Entrances A–H.',
  },
  {
    id: 'user-store-mgr',
    name: 'Naledi Khumalo',
    role: 'store_manager',
    roleLabel: 'Store Manager',
    title: 'Store Manager · Mugg & Bean (Unit NM-035 · Shop 36)',
    email: 'shop36.demo@newmarketone.example',
    organization: 'Tenant Portal Sandbox',
    isPublishedLeader: false,
    propertyIds: ['prop-newmarket'],
    occupancyId: 'occ-nm-035',
    department: 'Retail Tenant Portal',
    scopeSummary: 'Restricted to Mugg & Bean (NM-035 · Shop 36): own tickets, notices, campaign offers, and monthly ZAR turnover.',
  },
  {
    id: 'user-contractor',
    name: 'Bongani Zulu',
    role: 'contractor',
    roleLabel: 'Contractor',
    title: 'Lead Technician · Highveld Mechanical & Plumbing (Demo Role)',
    email: 'contractor.demo@newmarketone.example',
    organization: 'Service Partner Sandbox',
    isPublishedLeader: false,
    propertyIds: ['prop-newmarket'],
    contractorId: 'ctr-highveld-mech',
    department: 'External Service Partner',
    scopeSummary: 'Assigned mechanical & HVAC work orders only; cannot inspect unrelated stores, financials, or close own tickets.',
  },
];

interface DirectoryRetailerSeed {
  name: string;
  category: RetailCategory;
  accent: string;
  tagline: string;
  dossierId?: string;
  publicUnitLabel?: string;
  publicPhone?: string;
  sharedBrands?: string[];
  officialProfileUrl?: string;
  reconciliationNote?: string;
  isFictionalDemo?: boolean;
}

const NEWMARKET_DIRECTORY_RETAILERS: DirectoryRetailerSeed[] = [
  // 4 Primary Anchors (0..3)
  {
    name: 'Checkers Hyper',
    category: 'Grocery & Anchor',
    accent: '#1E7A56',
    tagline: 'Large supermarket and household goods anchor',
    dossierId: 'NM-042',
    publicUnitLabel: 'Shop 11',
    publicPhone: '011 724 9970',
    sharedBrands: ['Checkers Medirite (NM-045 · 011 724 9980)'],
    officialProfileUrl: 'https://www.mallatnewmarket.co.za/store/checkers-hyper',
    reconciliationNote: 'Checkers Medirite operates as a pharmacy service within Shop 11.',
  },
  {
    name: 'Builders Warehouse',
    category: 'Home & Lifestyle',
    accent: '#117076',
    tagline: 'Building materials, home improvement and DIY anchor',
    dossierId: 'NM-053',
    publicUnitLabel: 'Shop 2',
    publicPhone: '010 594 2012',
    officialProfileUrl: 'https://www.mallatnewmarket.co.za/store/builders-warehouse',
  },
  {
    name: 'Outdoor Warehouse',
    category: 'Home & Lifestyle',
    accent: '#C81E32',
    tagline: 'Camping, hiking and outdoor equipment anchor',
    dossierId: 'NM-072',
    publicUnitLabel: 'Shop 25',
    publicPhone: '011 907 5511',
    officialProfileUrl: 'https://www.outdoorwarehouse.co.za/store/outdoor-warehouse-alberton',
  },
  {
    name: 'Mr Price Home',
    category: 'Home & Lifestyle',
    accent: '#DC1E28',
    tagline: 'Homeware, furnishings and décor flagship (2,036 m²)',
    dossierId: 'NM-055',
    publicUnitLabel: 'Shop 59',
    publicPhone: '087 754 2892',
    officialProfileUrl: 'https://www.mallatnewmarket.co.za/store/mr-price-mrp-home',
    reconciliationNote: '2026 Moolman Waterpas reports flagship relocation to former Decathlon Shop 59.',
  },

  // North Wing 8 (4..11) -> NM-001..NM-008
  {
    name: "Food Lover's Market",
    category: 'Grocery & Anchor',
    accent: '#15803D',
    tagline: 'Fresh produce and speciality grocery anchor',
    dossierId: 'NM-043',
    publicUnitLabel: 'Shop 8',
    publicPhone: '011 907 0191',
    officialProfileUrl: 'https://www.mallatnewmarket.co.za/store/food-lovers-market',
  },
  {
    name: 'Dis-Chem',
    category: 'Health & Beauty',
    accent: '#EB6358',
    tagline: 'Pharmacy, dispensary, health and beauty anchor',
    dossierId: 'NM-046',
    publicUnitLabel: 'Shop 9',
    publicPhone: '010 003 9993 / 010 003 9994',
    officialProfileUrl: 'https://www.mallatnewmarket.co.za/store/dis-chem',
  },
  {
    name: 'Virgin Active',
    category: 'Health & Beauty',
    accent: '#DC2626',
    tagline: 'Fitness club, training floor and wellness anchor',
    dossierId: 'NM-052',
    publicUnitLabel: 'Shop 1',
    publicPhone: '011 869 1515',
    officialProfileUrl: 'https://www.mallatnewmarket.co.za/store/virgin-active',
  },
  {
    name: 'Icare Optometrist',
    category: 'Health & Beauty',
    accent: '#0F766E',
    tagline: 'Clinical optometry, eye testing and eyewear',
    dossierId: 'NM-047',
    publicUnitLabel: 'Shop 51',
    publicPhone: '011 907 0202',
  },
  {
    name: 'Rochester',
    category: 'Home & Lifestyle',
    accent: '#7C6A4E',
    tagline: 'Furniture and contemporary home furnishings',
    dossierId: 'NM-056',
    publicUnitLabel: 'Shop 4',
    publicPhone: '010 133 0955 / 010 133 0956',
  },
  {
    name: 'Bargain Books',
    category: 'Specialty & Kiosk',
    accent: '#4338CA',
    tagline: 'Books, children’s reading and stationery gifts',
    dossierId: 'NM-014',
    publicUnitLabel: 'Shop 48',
    publicPhone: '010 753 1771',
  },
  {
    name: 'Seattle Coffee Company',
    category: 'Dining & Coffee',
    accent: '#78350F',
    tagline: 'Speciality coffee bar and café counter',
    dossierId: 'NM-038',
    publicUnitLabel: 'Shop 5-7',
    publicPhone: '010 593 0815',
  },
  {
    name: 'Checkers Liquor',
    category: 'Grocery & Anchor',
    accent: '#8B9420',
    tagline: 'Age-restricted wine, spirits and beverage retail',
    dossierId: 'NM-059',
    publicUnitLabel: 'Shop 21',
    publicPhone: '011 724 9970',
  },

  // Central Atrium 12 (12..23) -> NM-009..NM-020 (NM-018 idx 21 is VACANT)
  {
    name: 'Woolworths',
    category: 'Fashion & Apparel',
    accent: '#1E293B',
    tagline: 'Fashion and lifestyle (Edit format)',
    dossierId: 'NM-025',
    publicUnitLabel: 'Shop 63',
    publicPhone: '011 861 6170',
    officialProfileUrl: 'https://www.mallatnewmarket.co.za/store/woolworths',
  },
  {
    name: 'Miladys',
    category: 'Fashion & Apparel',
    accent: '#9D174D',
    tagline: "Women's fashion, footwear and seasonal capsule wear",
    dossierId: 'NM-018',
    publicUnitLabel: 'Shop 34',
    publicPhone: '087 754 1737',
  },
  {
    name: 'Mr Price Clothing',
    category: 'Fashion & Apparel',
    accent: '#1E3A8A',
    tagline: 'Value fashion, denim and everyday apparel',
    dossierId: 'NM-019',
    publicUnitLabel: 'Shop 61',
    publicPhone: '087 754 1682',
  },
  {
    name: 'La-Ve Jewellery',
    category: 'Specialty & Kiosk',
    accent: '#D2B17C',
    tagline: 'Fine jewellery, timepieces and gifts',
    dossierId: 'NM-027',
    publicUnitLabel: 'Shop 35A',
    publicPhone: '072 500 9817',
  },
  {
    name: 'FNB & ATMs',
    category: 'Banking & Services',
    accent: '#0E7490',
    tagline: 'Retail banking branch and 24h ATM lobby',
    dossierId: 'NM-011',
    publicUnitLabel: 'Shop 19',
    publicPhone: '087 345 7600',
  },
  {
    name: 'CellC',
    category: 'Electronics & Tech',
    accent: '#2563EB',
    tagline: 'Mobile connectivity, devices and airtime',
    dossierId: 'NM-001',
    publicUnitLabel: 'Shop 20A',
    publicPhone: '061 818 6431',
    officialProfileUrl: 'https://www.mallatnewmarket.co.za/store/cellc',
  },
  {
    name: 'Incredible Connection',
    category: 'Electronics & Tech',
    accent: '#0284C7',
    tagline: 'Computers, consumer electronics and tech support',
    dossierId: 'NM-002',
    publicUnitLabel: 'Shop 16-18',
    publicPhone: '011 907 0270',
  },
  {
    name: 'Pick n Pay Clothing',
    category: 'Fashion & Apparel',
    accent: '#334155',
    tagline: 'Everyday family clothing and essentials',
    dossierId: 'NM-021',
    publicUnitLabel: 'Shop 62',
    publicPhone: '011 907 0021',
  },
  {
    name: 'Verimark',
    category: 'Specialty & Kiosk',
    accent: '#059669',
    tagline: 'Household, fitness and lifestyle innovations',
    dossierId: 'NM-065',
    publicUnitLabel: 'Shop 13',
    publicPhone: '087 151 1547',
    officialProfileUrl: 'https://www.verimark.co.za/store-locator/verimark-newmarket-mall/',
  },
  {
    name: 'Former Inline Bay (NM-018)',
    category: 'Fashion & Apparel',
    accent: '#64748B',
    tagline: 'Available inline space — historical occupancy offboarded',
    reconciliationNote: 'Demonstrates physical unit vs. closed lease lifecycle separation.',
    isFictionalDemo: true,
  },
  {
    name: 'The Crazy Store',
    category: 'Specialty & Kiosk',
    accent: '#EA580C',
    tagline: 'Value novelty, gifts, toys and home essentials',
    dossierId: 'NM-064',
    publicUnitLabel: 'Shop 19A',
    publicPhone: '087 135 8953',
  },
  {
    name: 'Capitec & ATM',
    category: 'Banking & Services',
    accent: '#1D4ED8',
    tagline: 'Retail banking and express ATM access',
    dossierId: 'NM-010',
    publicUnitLabel: 'Shop 14',
    publicPhone: '087 756 0000',
  },

  // Atrium Kiosks 6 (24..29) -> NM-K01..NM-K06 (NM-K05 idx 28 is VACANT)
  {
    name: 'Bruchs Biltong',
    category: 'Specialty & Kiosk',
    accent: '#7F1D1D',
    tagline: 'Hand-sliced biltong and dried meat snacks',
    dossierId: 'NM-069',
    publicUnitLabel: 'Shop 31A',
    publicPhone: '083 227 4842',
  },
  {
    name: 'Vuse',
    category: 'Specialty & Kiosk',
    accent: '#334155',
    tagline: 'Age-restricted nicotine product kiosk',
    dossierId: 'NM-066',
    publicUnitLabel: 'Kiosk',
    publicPhone: '081 758 6214',
  },
  {
    name: 'Vodacom Repair Store',
    category: 'Electronics & Tech',
    accent: '#DC2626',
    tagline: 'Mobile device diagnostics and screen repairs',
    dossierId: 'NM-007',
    publicUnitLabel: 'Shop 32',
    publicPhone: '011 907 8888 / 011 869 1111',
  },
  {
    name: 'Popsicle Nail Bar',
    category: 'Health & Beauty',
    accent: '#BE185D',
    tagline: 'Nail care and express beauty treatments',
    dossierId: 'NM-051',
    publicUnitLabel: 'Not listed',
    publicPhone: '078 307 9193',
  },
  {
    name: 'Available Concourse Kiosk (NM-K05)',
    category: 'Specialty & Kiosk',
    accent: '#64748B',
    tagline: 'Vacant concourse promotional kiosk bay',
    isFictionalDemo: true,
  },
  {
    name: 'WeBuyCars',
    category: 'Banking & Services',
    accent: '#2563EB',
    tagline: 'Vehicle buying service point (external parking lot pod)',
    dossierId: 'NM-016',
    publicUnitLabel: 'Parking Lot Pod',
    publicPhone: '066 289 0649',
  },

  // Fashion Promenade 14 (30..43) -> NM-021..NM-034 (NM-029 idx 38 VACANT, NM-033 idx 42 FIT-OUT)
  {
    name: 'PEP',
    category: 'Fashion & Apparel',
    accent: '#0284C7',
    tagline: 'Value apparel and everyday family essentials',
    dossierId: 'NM-020',
    publicUnitLabel: 'Shop 3',
    publicPhone: '010 216 9850',
  },
  {
    name: 'Senqu',
    category: 'Fashion & Apparel',
    accent: '#3F6212',
    tagline: 'Casual and outdoor-inspired South African apparel',
    dossierId: 'NM-023',
    publicUnitLabel: 'Shop 15A',
    publicPhone: '087 292 4062',
  },
  {
    name: 'Uniq',
    category: 'Fashion & Apparel',
    accent: '#475569',
    tagline: 'Contemporary everyday wardrobe basics',
    dossierId: 'NM-024',
    publicUnitLabel: 'Shop 60',
    publicPhone: '011 724 7870',
  },
  {
    name: 'Eagle Clothing',
    category: 'Fashion & Apparel',
    accent: '#A16207',
    tagline: 'Apparel, including size-inclusive fashion',
    dossierId: 'NM-017',
    publicUnitLabel: 'Shop 44',
    publicPhone: '011 907 0419',
  },
  {
    name: 'Refinery',
    category: 'Fashion & Apparel',
    accent: '#1E293B',
    tagline: 'Modern casual fashion and suiting staples',
    dossierId: 'NM-022',
    publicUnitLabel: 'Shop 12A',
    publicPhone: '010 216 9044',
  },
  {
    name: 'Mr Price Sport',
    category: 'Fashion & Apparel',
    accent: '#DC2626',
    tagline: 'Sports apparel, footwear and training equipment',
    dossierId: 'NM-071',
    publicUnitLabel: 'Shop 38',
    publicPhone: '087 754 2895',
    officialProfileUrl: 'https://www.mallatnewmarket.co.za/store/mr-price-sport',
  },
  {
    name: 'Sheet Street',
    category: 'Home & Lifestyle',
    accent: '#DB2777',
    tagline: 'Bedding, bath textiles and homeware',
    dossierId: 'NM-057',
    publicUnitLabel: 'Shop 34A',
    publicPhone: '087 754 1643',
  },
  {
    name: 'Volpes',
    category: 'Home & Lifestyle',
    accent: '#8C2C8C',
    tagline: 'Fine linen, bedding and custom curtains',
    dossierId: 'NM-058',
    publicUnitLabel: 'Shop 56',
    publicPhone: '010 730 0256',
  },
  {
    name: 'Available Promenade Bay (NM-029)',
    category: 'Fashion & Apparel',
    accent: '#64748B',
    tagline: 'Vacant line shop ready for apparel or speciality retail',
    isFictionalDemo: true,
  },
  {
    name: 'Bag Square',
    category: 'Fashion & Apparel',
    accent: '#9A3412',
    tagline: 'Handbags, luggage and travel accessories',
    dossierId: 'NM-026',
    publicUnitLabel: 'Shop 24A',
    publicPhone: '083 288 8999',
  },
  {
    name: "Osman's Optical",
    category: 'Health & Beauty',
    accent: '#0369A1',
    tagline: 'Optical testing, frames and eyewear services',
    dossierId: 'NM-050',
    publicUnitLabel: 'Shop 31',
    publicPhone: '084 451 1912',
  },
  {
    name: "Jamal's Moroccan Barber",
    category: 'Health & Beauty',
    accent: '#7E22CE',
    tagline: 'Precision barbering and grooming services',
    dossierId: 'NM-049',
    publicUnitLabel: 'Shop 12',
    publicPhone: '061 118 1248',
  },
  {
    name: 'Yuppiechef',
    category: 'Home & Lifestyle',
    accent: '#D97706',
    tagline: 'Kitchenware, coffee gear and culinary store (Fit-Out)',
    dossierId: 'NM-067',
    publicUnitLabel: 'Shop 37',
    publicPhone: '021 702 4969',
    officialProfileUrl: 'https://www.mallatnewmarket.co.za/store/yuppiechef',
    reconciliationNote: '2026 Moolman Waterpas highlights Yuppiechef returning inside the centre.',
  },
  {
    name: 'IV Bar',
    category: 'Health & Beauty',
    accent: '#16A34A',
    tagline: 'Wellness lounge and IV hydration services',
    dossierId: 'NM-048',
    publicUnitLabel: 'Shop 24',
    publicPhone: '010 443 3981',
  },

  // Dining Terrace 10 (44..53) -> NM-035..NM-044 (NM-043 idx 52 is VACANT)
  {
    name: 'Mugg & Bean',
    category: 'Dining & Coffee',
    accent: '#B45309',
    tagline: 'Full-service café, meals and coffee roastery',
    dossierId: 'NM-033',
    publicUnitLabel: 'Shop 36',
    publicPhone: '011 869 8754',
    reconciliationNote: 'Shares published contact line with Milky Lane in public directory.',
  },
  {
    name: 'Spur',
    category: 'Dining & Coffee',
    accent: '#B91C1C',
    tagline: 'Family steakhouse and grill dining',
    dossierId: 'NM-039',
    publicUnitLabel: 'Shop 39-41',
    publicPhone: '011 869 5371',
  },
  {
    name: 'RocoMamas',
    category: 'Dining & Coffee',
    accent: '#C2410C',
    tagline: 'Smash burgers, ribs and casual dining',
    dossierId: 'NM-036',
    publicUnitLabel: 'Shop 28',
    publicPhone: '011 907 5453',
  },
  {
    name: 'Panarottis',
    category: 'Dining & Coffee',
    accent: '#DC2626',
    tagline: 'Wood-fired pizza, pasta and family dining',
    dossierId: 'NM-035',
    publicUnitLabel: 'Shop 43',
    publicPhone: '011 907 5258',
  },
  {
    name: 'KFC',
    category: 'Dining & Coffee',
    accent: '#C81E32',
    tagline: 'Quick-service chicken and drive-through pad',
    dossierId: 'NM-031',
    publicUnitLabel: '1611/0001',
    publicPhone: '087 055 0876',
  },
  {
    name: 'Burger King',
    category: 'Dining & Coffee',
    accent: '#EA7B24',
    tagline: 'Flame-grilled burgers and drive-through pad',
    dossierId: 'NM-028',
    publicUnitLabel: '1611/0002',
    publicPhone: '021 417 5874',
  },
  {
    name: 'Flour & Faith Home Industry',
    category: 'Dining & Coffee',
    accent: '#92400E',
    tagline: 'Home-industry baked goods, tarts and pantry meals',
    dossierId: 'NM-070',
    publicUnitLabel: 'Shop 35',
    publicPhone: '011 907 0088',
  },
  {
    name: "Nando's",
    category: 'Dining & Coffee',
    accent: '#1E3A5F',
    tagline: 'Flame-grilled PERi-PERi chicken dining pad',
    dossierId: 'NM-034',
    publicUnitLabel: '1612/0001',
    publicPhone: '010 216 9149',
  },
  {
    name: 'Available Terrace Pad (NM-043)',
    category: 'Dining & Coffee',
    accent: '#64748B',
    tagline: 'Vacant dining terrace hospitality unit',
    isFictionalDemo: true,
  },
  {
    name: 'Debonairs · Fishaways · Steers',
    category: 'Dining & Coffee',
    accent: '#253D5B',
    tagline: 'Multi-brand QSR pad (Debonairs Pizza, Fishaways & Steers)',
    dossierId: 'NM-029',
    publicUnitLabel: '1612/0002',
    publicPhone: '011 907 2844',
    sharedBrands: ['Debonairs Pizza (NM-029)', 'Fishaways (NM-030)', 'Steers (NM-040)'],
    reconciliationNote: 'Three separate directory entries sharing unit 1612/0002 and published telephone.',
  },

  // Services & Banking 8 (54..61) -> NM-045..NM-052 (NM-050 idx 59 is VACANT)
  {
    name: 'Nedbank & ATMs',
    category: 'Banking & Services',
    accent: '#15803D',
    tagline: 'Retail banking branch and Gate 1 ATM zone',
    dossierId: 'NM-012',
    publicUnitLabel: 'Shop 23',
    publicPhone: '0800 555 111',
  },
  {
    name: 'Standard Bank',
    category: 'Banking & Services',
    accent: '#1D4ED8',
    tagline: 'Personal and business banking centre',
    dossierId: 'NM-013',
    publicUnitLabel: 'Shop 55',
    publicPhone: '0860 123 3000',
  },
  {
    name: 'ABSA & ATMs',
    category: 'Banking & Services',
    accent: '#991B1B',
    tagline: 'Retail banking branch and ATM suite',
    dossierId: 'NM-008',
    publicUnitLabel: 'Shop 46-47',
    publicPhone: '011 724 9920',
  },
  {
    name: 'African Bank',
    category: 'Banking & Services',
    accent: '#0F766E',
    tagline: 'Personal banking and credit advisory',
    dossierId: 'NM-009',
    publicUnitLabel: 'Shop 12B',
    publicPhone: '011 907 0345',
  },
  {
    name: 'MTN',
    category: 'Electronics & Tech',
    accent: '#D97706',
    tagline: 'Mobile network contracts, devices and fibre support',
    dossierId: 'NM-003',
    publicUnitLabel: 'Shop 45',
    publicPhone: '011 907 0368',
  },
  {
    name: 'Available Service Bay (NM-050)',
    category: 'Banking & Services',
    accent: '#64748B',
    tagline: 'Vacant south concourse service unit',
    isFictionalDemo: true,
  },
  {
    name: 'Telkom',
    category: 'Electronics & Tech',
    accent: '#0284C7',
    tagline: 'Home fibre, LTE and mobile connectivity',
    dossierId: 'NM-005',
    publicUnitLabel: 'Shop 22A',
    publicPhone: '010 216 9297',
  },
  {
    name: 'RE/MAX',
    category: 'Banking & Services',
    accent: '#1E40AF',
    tagline: 'Alberton residential & commercial real estate services',
    dossierId: 'NM-004',
    publicUnitLabel: 'Shop 20',
    publicPhone: '076 746 4887',
  },

  // South Wing 4 (62..65) -> NM-053..NM-056
  {
    name: 'Bidvest Waltons',
    category: 'Specialty & Kiosk',
    accent: '#1E3A8A',
    tagline: 'Stationery, office furniture and school supplies',
    dossierId: 'NM-015',
    publicUnitLabel: 'Shop 54',
    publicPhone: '011 907 2223',
  },
  {
    name: 'Cat Box Hyper',
    category: 'Home & Lifestyle',
    accent: '#65B32E',
    tagline: 'Pet food, nutrition and accessories',
    dossierId: 'NM-061',
    publicUnitLabel: 'Shop 52',
    publicPhone: '011 869 1519',
  },
  {
    name: 'Goldrush Bingo',
    category: 'Specialty & Kiosk',
    accent: '#854D0E',
    tagline: 'Age-restricted gaming and electronic bingo lounge',
    dossierId: 'NM-062',
    publicUnitLabel: 'Shop 26',
    publicPhone: '011 017 0550',
  },
  {
    name: 'Wimpy',
    category: 'Dining & Coffee',
    accent: '#DC2626',
    tagline: 'Casual family dining, breakfasts and coffee',
    dossierId: 'NM-041',
    publicUnitLabel: 'Shop 30',
    publicPhone: '011 907 0217',
  },
];

interface UnitBlueprint {
  code: string;
  zone: MallZone;
  type: UnitType;
  areaSqm: number;
  x: number;
  y: number;
  w: number;
  h: number;
  vacant?: boolean;
  underFitout?: boolean;
}

function buildNewmarketBlueprints(): UnitBlueprint[] {
  const list: UnitBlueprint[] = [];

  // Total SVG canvas: 1120 x 720
  // 4 Anchors at corners
  list.push({ code: 'NM-A01', zone: 'North Anchor Wing', type: 'anchor', areaSqm: 4200, x: 40, y: 40, w: 220, h: 170 });
  list.push({ code: 'NM-A02', zone: 'North Anchor Wing', type: 'anchor', areaSqm: 2600, x: 860, y: 40, w: 220, h: 170 });
  list.push({ code: 'NM-A03', zone: 'South Anchor Wing', type: 'anchor', areaSqm: 2200, x: 40, y: 510, w: 220, h: 170 });
  list.push({ code: 'NM-A04', zone: 'South Anchor Wing', type: 'anchor', areaSqm: 1450, x: 860, y: 510, w: 220, h: 170 });

  // North Wing: 8 line shops across top strip (x: 274..846, y: 40, h: 100)
  const northAreas = [165, 140, 185, 130, 155, 190, 120, 150];
  for (let i = 0; i < 8; i++) {
    list.push({
      code: `NM-${String(i + 1).padStart(3, '0')}`,
      zone: 'North Anchor Wing',
      type: 'line_shop',
      areaSqm: northAreas[i],
      x: 274 + i * 72,
      y: 40,
      w: 66,
      h: 102,
    });
  }

  // Central Atrium: 12 shops flanking central atrium court (6 top-mid, 6 bottom-mid)
  // Top-mid row: y=195, h=86; Bottom-mid row: y=435, h=86
  const atriumAreas = [210, 180, 195, 175, 220, 160, 185, 170, 205, 150, 190, 165];
  for (let i = 0; i < 6; i++) {
    list.push({
      code: `NM-${String(i + 9).padStart(3, '0')}`,
      zone: 'Central Atrium',
      type: 'line_shop',
      areaSqm: atriumAreas[i],
      x: 288 + i * 91,
      y: 192,
      w: 84,
      h: 78,
    });
  }
  for (let i = 0; i < 6; i++) {
    const codeNum = i + 15;
    list.push({
      code: `NM-${String(codeNum).padStart(3, '0')}`,
      zone: 'Central Atrium',
      type: 'line_shop',
      areaSqm: atriumAreas[i + 6],
      x: 288 + i * 91,
      y: 448,
      w: 84,
      h: 78,
      vacant: codeNum === 18,
    });
  }

  // 6 Atrium Kiosks inside central concourse (y: 332..386)
  for (let i = 0; i < 6; i++) {
    const kNum = i + 1;
    list.push({
      code: `NM-K0${kNum}`,
      zone: 'Central Atrium',
      type: 'kiosk',
      areaSqm: 28 + (i % 3) * 6,
      x: 356 + i * 68,
      y: 340,
      w: 48,
      h: 38,
      vacant: kNum === 5,
    });
  }

  // Fashion Promenade: 14 units along Left Inner Spine (7 outer-left, 7 inner-left)
  // Left outer x=40, w=95, y=224..496 (7 stacked) -> actually 7 * 38 = 266
  const fashionAreas = [195, 240, 160, 210, 185, 225, 150, 175, 190, 215, 145, 180, 165, 205];
  for (let i = 0; i < 7; i++) {
    const num = 21 + i;
    list.push({
      code: `NM-${String(num).padStart(3, '0')}`,
      zone: 'Fashion Promenade',
      type: 'line_shop',
      areaSqm: fashionAreas[i],
      x: 40,
      y: 224 + i * 39,
      w: 102,
      h: 34,
    });
  }
  for (let i = 0; i < 7; i++) {
    const num = 28 + i;
    list.push({
      code: `NM-${String(num).padStart(3, '0')}`,
      zone: 'Fashion Promenade',
      type: 'line_shop',
      areaSqm: fashionAreas[i + 7],
      x: 158,
      y: 224 + i * 39,
      w: 102,
      h: 34,
      vacant: num === 29,
      underFitout: num === 33,
    });
  }

  // Dining Terrace: 10 units on Right Promenade (5 outer-right, 5 inner-right top half)
  const diningAreas = [340, 285, 240, 210, 260, 220, 195, 180, 230, 175];
  for (let i = 0; i < 5; i++) {
    const num = 35 + i;
    list.push({
      code: `NM-${String(num).padStart(3, '0')}`,
      zone: 'Dining Terrace',
      type: 'dining',
      areaSqm: diningAreas[i],
      x: 860,
      y: 224 + i * 54,
      w: 104,
      h: 48,
    });
  }
  for (let i = 0; i < 5; i++) {
    const num = 40 + i;
    list.push({
      code: `NM-${String(num).padStart(3, '0')}`,
      zone: 'Dining Terrace',
      type: 'dining',
      areaSqm: diningAreas[i + 5],
      x: 976,
      y: 224 + i * 54,
      w: 104,
      h: 48,
      vacant: num === 43,
    });
  }

  // Services & Banking: 8 units along South Concourse strip (x: 274..846, y: 580, h: 100)
  const serviceAreas = [320, 245, 210, 165, 140, 180, 195, 155];
  for (let i = 0; i < 8; i++) {
    const num = 45 + i;
    list.push({
      code: `NM-${String(num).padStart(3, '0')}`,
      zone: 'Services & Banking',
      type: i < 2 ? 'bank' : 'service',
      areaSqm: serviceAreas[i],
      x: 274 + i * 72,
      y: 580,
      w: 66,
      h: 100,
      vacant: num === 50,
    });
  }

  // South Wing 4 units: placed neatly between South Concourse and Central Atrium (y: 534, w: 134, h: 36)
  const southAreas = [290, 310, 195, 150];
  for (let i = 0; i < 4; i++) {
    const num = 53 + i;
    list.push({
      code: `NM-${String(num).padStart(3, '0')}`,
      zone: 'South Anchor Wing',
      type: 'line_shop',
      areaSqm: southAreas[i],
      x: 274 + i * 144,
      y: 536,
      w: 136,
      h: 34,
    });
  }

  return list;
}

export function createInitialDemoState(): AppState {
  const rng = mulberry32(20261126);
  const blueprints = buildNewmarketBlueprints();

  const units: Unit[] = [];
  const retailers: Retailer[] = [];
  const occupancies: Occupancy[] = [];

  const firstNames = ['Sipho', 'Lerato', 'Johan', 'Priya', 'Tshepo', 'Ayesha', 'Willem', 'Nomsa', 'Kagiso', 'Claire', 'Rohan', 'Zinhle'];
  const lastNames = ['Nkosi', 'Mahlangu', 'Botha', 'Pillay', 'Mthembu', 'Jacobs', 'Venter', 'Dube', 'Kriel', 'Molefe', 'Govender', 'Sithole'];

  blueprints.forEach((bp, idx) => {
    const unitId = `unit-${bp.code.toLowerCase()}`;
    units.push({
      id: unitId,
      propertyId: 'prop-newmarket',
      unitCode: bp.code,
      zone: bp.zone,
      floorLevel: 'Ground Level',
      areaSqm: bp.areaSqm,
      unitType: bp.type,
      status: bp.underFitout ? 'under_fitout' : 'operational',
      mapRect: { x: bp.x, y: bp.y, w: bp.w, h: bp.h, wing: bp.zone },
      rentable: true,
    });

    const spec = NEWMARKET_DIRECTORY_RETAILERS[idx % NEWMARKET_DIRECTORY_RETAILERS.length];
    const retId = `ret-${bp.code.toLowerCase()}`;
    const words = spec.name.split(/\s+/).filter((w) => w !== '&' && w !== '·');
    const monogram =
      words.length >= 2
        ? `${words[0][0]}${words[1][0]}`.toUpperCase()
        : spec.name.slice(0, 2).toUpperCase();

    retailers.push({
      id: retId,
      displayName: spec.name,
      category: spec.category,
      monogram,
      accentHex: spec.accent,
      tagline: spec.tagline,
      dossierId: spec.dossierId,
      publicUnitLabel: spec.publicUnitLabel,
      publicPhone: spec.publicPhone,
      sharedBrands: spec.sharedBrands,
      officialProfileUrl: spec.officialProfileUrl,
      reconciliationNote: spec.reconciliationNote,
      isFictionalDemo: spec.isFictionalDemo ?? false,
    });

    if (!bp.vacant) {
      const fn = idx === 44 ? 'Naledi' : firstNames[Math.floor(rng() * firstNames.length)];
      const ln = idx === 44 ? 'Khumalo' : lastNames[Math.floor(rng() * lastNames.length)];
      const email = `${fn.toLowerCase()}.${ln.toLowerCase()}@example.com`;
      const isFlagshipStorePortal = bp.code === 'NM-035';
      const occId = isFlagshipStorePortal ? 'occ-nm-035' : `occ-${bp.code.toLowerCase()}`;
      const startYear = 2022 + (idx % 4);
      const endYear = 2027 + (idx % 4);
      const endMonth = String(((idx * 3) % 12) + 1).padStart(2, '0');
      const reportingRequired = bp.type !== 'kiosk' && bp.type !== 'bank' && idx % 5 !== 4;

      occupancies.push({
        id: occId,
        propertyId: 'prop-newmarket',
        unitId,
        retailerId: retId,
        activeFrom: `${startYear}-03-01`,
        activeTo: `${endYear}-${endMonth}-28`,
        tradingStatus: bp.underFitout ? 'pending_open' : 'active',
        reportingRequired,
        leaseRefId: `MRI-DEMO-${2400 + idx}`,
        contacts: [
          {
            id: `cnt-${idx}-1`,
            name: `${fn} ${ln}`,
            role: 'Store Manager',
            email,
            phoneMasked: '+27 11 000 0' + String(100 + idx),
            isPrimary: true,
          },
        ],
        monthlyBaseRentEstimateCents: bp.areaSqm * (bp.type === 'anchor' ? 14500 : 28500),
        version: 1,
      });
    }
  });

  // Historical closed occupancy on Unit NM-018 (currently vacant) to demonstrate unit/occupancy separation!
  occupancies.push({
    id: 'occ-nm-018-hist',
    propertyId: 'prop-newmarket',
    unitId: 'unit-nm-018',
    retailerId: 'ret-nm-018',
    activeFrom: '2021-04-01',
    activeTo: '2026-09-30',
    tradingStatus: 'ended',
    reportingRequired: true,
    leaseRefId: 'MRI-DEMO-1904',
    contacts: [
      {
        id: 'cnt-hist-18',
        name: 'Former Manager (Offboarded)',
        role: 'Store Manager',
        email: 'former.tenant18@example.com',
        phoneMasked: '+27 11 000 0018',
        isPrimary: true,
      },
    ],
    monthlyBaseRentEstimateCents: 150 * 27000,
    version: 2,
  });

  // Synthetic 2nd Property: Alberton Crossing (28 units, 25 occupied) for Portfolio & Isolation demo
  const acCategories: RetailCategory[] = [
    'Grocery & Anchor',
    'Fashion & Apparel',
    'Dining & Coffee',
    'Health & Beauty',
    'Banking & Services',
    'Home & Lifestyle',
  ];
  for (let i = 0; i < 28; i++) {
    const code = i === 0 ? 'AC-A01' : `AC-${String(i).padStart(3, '0')}`;
    const uId = `unit-ac-${i}`;
    const area = i === 0 ? 2800 : 120 + (i % 5) * 45;
    const col = i % 7;
    const row = Math.floor(i / 7);
    units.push({
      id: uId,
      propertyId: 'prop-alberton-crossing',
      unitCode: code,
      zone: row < 2 ? 'North Anchor Wing' : 'Central Atrium',
      floorLevel: 'Ground Level',
      areaSqm: area,
      unitType: i === 0 ? 'anchor' : 'line_shop',
      status: 'operational',
      mapRect: { x: 60 + col * 140, y: 80 + row * 140, w: 120, h: 110, wing: 'Central Atrium' },
      rentable: true,
    });

    const retId = `ret-ac-${i}`;
    const cat = acCategories[i % acCategories.length];
    retailers.push({
      id: retId,
      displayName: i === 0 ? 'Protea Fresh Market' : `Alberton Trade Co. ${i}`,
      category: cat,
      monogram: i === 0 ? 'PF' : `A${i}`,
      accentHex: '#475569',
      tagline: 'Portfolio demo retailer',
      isFictionalDemo: true,
    });

    if (i < 25) {
      occupancies.push({
        id: `occ-ac-${i}`,
        propertyId: 'prop-alberton-crossing',
        unitId: uId,
        retailerId: retId,
        activeFrom: '2024-01-01',
        activeTo: '2028-12-31',
        tradingStatus: 'active',
        reportingRequired: i < 20,
        leaseRefId: `MRI-AC-${3100 + i}`,
        contacts: [
          {
            id: `cnt-ac-${i}`,
            name: `Portfolio Contact ${i}`,
            role: 'Store Manager',
            email: `ac.store${i}@example.com`,
            phoneMasked: '+27 11 000 1' + String(100 + i),
            isPrimary: true,
          },
        ],
        monthlyBaseRentEstimateCents: area * 21500,
        version: 1,
      });
    }
  }

  const contractors: Contractor[] = [
    {
      id: 'ctr-highveld-mech',
      companyName: 'Highveld Mechanical & Plumbing (Demo)',
      trade: 'Plumbing & HVAC',
      leadName: 'Bongani Zulu',
      email: 'bongani.zulu@example.com',
      status: 'approved',
    },
    {
      id: 'ctr-rand-elec',
      companyName: 'RandSpark Electrical Services (Demo)',
      trade: 'Electrical & Lighting',
      leadName: 'Hendrik Coetzee',
      email: 'hendrik.coetzee@example.com',
      status: 'approved',
    },
    {
      id: 'ctr-apex-glaze',
      companyName: 'Apex Glazing & Shopfronts (Demo)',
      trade: 'Glazing & Roller Shutters',
      leadName: 'Farai Moyo',
      email: 'farai.moyo@example.com',
      status: 'approved',
    },
  ];

  const tickets: MaintenanceTicket[] = [
    {
      id: 'tkt-101',
      ticketNumber: 'NM-2026-0412',
      propertyId: 'prop-newmarket',
      unitId: 'unit-nm-035',
      occupancyId: 'occ-nm-035',
      locationLabel: 'NM-035 · Mugg & Bean',
      title: 'Grease trap isolation valve weeping near prep sink',
      description: 'Slow water pooling beneath the rear scullery counter since 06:30 prep shift. Floor drain coping, but valve seal requires replacement before lunch peak.',
      category: 'Plumbing',
      priority: 'high',
      status: 'in_progress',
      reporterName: 'Naledi Khumalo',
      reporterRole: 'store_manager',
      createdAt: '2026-11-25T07:15:00+02:00',
      updatedAt: '2026-11-26T08:10:00+02:00',
      slaDueAt: '2026-11-26T14:00:00+02:00',
      assignedContractorId: 'ctr-highveld-mech',
      version: 3,
      events: [
        { id: 'ev-101-1', occurredAt: '2026-11-25T07:15:00+02:00', actorName: 'Naledi Khumalo', actorRole: 'Store Manager', fromStatus: null, toStatus: 'submitted', note: 'Submitted with scullery valve photo.' },
        { id: 'ev-101-2', occurredAt: '2026-11-25T08:05:00+02:00', actorName: 'Pieter van der Merwe', actorRole: 'Facilities Lead', fromStatus: 'submitted', toStatus: 'triaged', note: 'Triaged High priority · 30h plumbing SLA.' },
        { id: 'ev-101-3', occurredAt: '2026-11-25T08:30:00+02:00', actorName: 'Pieter van der Merwe', actorRole: 'Facilities Lead', fromStatus: 'triaged', toStatus: 'assigned', note: 'Assigned to Highveld Mechanical & Plumbing.' },
        { id: 'ev-101-4', occurredAt: '2026-11-26T08:10:00+02:00', actorName: 'Bongani Zulu', actorRole: 'Contractor', fromStatus: 'assigned', toStatus: 'in_progress', note: 'On site; pressure-testing replacement brass valve.' },
      ],
    },
    {
      id: 'tkt-102',
      ticketNumber: 'NM-2026-0408',
      propertyId: 'prop-newmarket',
      unitId: 'unit-nm-012',
      occupancyId: 'occ-nm-012',
      locationLabel: 'NM-012 · La-Ve Jewellery',
      title: 'HVAC diffuser condensation dripping onto display case',
      description: 'Supply air grille near west wall dripping intermittently onto vitrine frame. Needs condensate pan flush.',
      category: 'HVAC',
      priority: 'urgent',
      status: 'submitted',
      reporterName: 'Claire Molefe',
      reporterRole: 'store_manager',
      createdAt: '2026-11-24T11:20:00+02:00',
      updatedAt: '2026-11-24T11:20:00+02:00',
      slaDueAt: '2026-11-25T11:20:00+02:00', // Overdue!
      assignedContractorId: null,
      version: 1,
      events: [
        { id: 'ev-102-1', occurredAt: '2026-11-24T11:20:00+02:00', actorName: 'Claire Molefe', actorRole: 'Store Manager', fromStatus: null, toStatus: 'submitted', note: 'Initial fault report logged.' },
      ],
    },
    {
      id: 'tkt-103',
      ticketNumber: 'NM-2026-0410',
      propertyId: 'prop-newmarket',
      unitId: 'unit-nm-025',
      occupancyId: 'occ-nm-025',
      locationLabel: 'NM-025 · Refinery',
      title: 'Shopfront track spotlight circuit tripping DB breaker',
      description: 'Two ceiling spotlights flicker and trip lighting breaker B2 after 15 minutes of operation.',
      category: 'Electrical',
      priority: 'medium',
      status: 'awaiting_verification',
      reporterName: 'Rohan Pillay',
      reporterRole: 'store_manager',
      createdAt: '2026-11-23T09:40:00+02:00',
      updatedAt: '2026-11-25T16:45:00+02:00',
      slaDueAt: '2026-11-27T17:00:00+02:00',
      assignedContractorId: 'ctr-rand-elec',
      completionNotes: 'Replaced two faulty LED drivers on track B2 and tested load over 45 minutes with thermal camera.',
      version: 4,
      events: [
        { id: 'ev-103-1', occurredAt: '2026-11-23T09:40:00+02:00', actorName: 'Rohan Pillay', actorRole: 'Store Manager', fromStatus: null, toStatus: 'submitted', note: 'Reported breaker trip.' },
        { id: 'ev-103-2', occurredAt: '2026-11-23T11:00:00+02:00', actorName: 'Pieter van der Merwe', actorRole: 'Facilities Lead', fromStatus: 'submitted', toStatus: 'triaged', note: 'Medium electrical fault.' },
        { id: 'ev-103-3', occurredAt: '2026-11-23T11:15:00+02:00', actorName: 'Pieter van der Merwe', actorRole: 'Facilities Lead', fromStatus: 'triaged', toStatus: 'assigned', note: 'Assigned to RandSpark Electrical.' },
        { id: 'ev-103-4', occurredAt: '2026-11-25T16:45:00+02:00', actorName: 'Hendrik Coetzee', actorRole: 'Contractor', fromStatus: 'in_progress', toStatus: 'awaiting_verification', note: 'Drivers replaced; awaiting facilities inspection sign-off.' },
      ],
    },
    {
      id: 'tkt-104',
      ticketNumber: 'NM-2026-0411',
      propertyId: 'prop-newmarket',
      unitId: null,
      occupancyId: null,
      locationLabel: 'Central Atrium · North Entrance Lobby',
      title: 'Automatic sliding door sensor alignment drift',
      description: 'Outer leaf slows prematurely on approach from parking walkway. Non-urgent calibration required.',
      category: 'Shopfront & Glazing',
      priority: 'medium',
      status: 'assigned',
      reporterName: 'Mpho Ndlovu',
      reporterRole: 'security_officer',
      createdAt: '2026-11-25T14:00:00+02:00',
      updatedAt: '2026-11-26T07:50:00+02:00',
      slaDueAt: '2026-11-27T14:00:00+02:00',
      assignedContractorId: 'ctr-apex-glaze',
      version: 2,
      events: [
        { id: 'ev-104-1', occurredAt: '2026-11-25T14:00:00+02:00', actorName: 'Mpho Ndlovu', actorRole: 'Security Officer', fromStatus: null, toStatus: 'submitted', note: 'Noted during morning patrol.' },
        { id: 'ev-104-2', occurredAt: '2026-11-26T07:50:00+02:00', actorName: 'Pieter van der Merwe', actorRole: 'Facilities Lead', fromStatus: 'triaged', toStatus: 'assigned', note: 'Dispatched Apex Glazing for radar recalibration.' },
      ],
    },
    {
      id: 'tkt-105',
      ticketNumber: 'NM-2026-0404',
      propertyId: 'prop-newmarket',
      unitId: 'unit-nm-041',
      occupancyId: 'occ-nm-041',
      locationLabel: 'NM-041 · Flour & Faith Home Industry',
      title: 'Extraction hood damper rattle during morning bake',
      description: 'Vibration noticeable on terrace seating wall when booster fan reaches 80% speed.',
      category: 'HVAC',
      priority: 'low',
      status: 'triaged',
      reporterName: 'Sipho Nkosi',
      reporterRole: 'store_manager',
      createdAt: '2026-11-22T06:50:00+02:00',
      updatedAt: '2026-11-23T10:00:00+02:00',
      slaDueAt: '2026-11-28T17:00:00+02:00',
      assignedContractorId: null,
      version: 2,
      events: [
        { id: 'ev-105-1', occurredAt: '2026-11-22T06:50:00+02:00', actorName: 'Sipho Nkosi', actorRole: 'Store Manager', fromStatus: null, toStatus: 'submitted', note: 'Logged vibration issue.' },
        { id: 'ev-105-2', occurredAt: '2026-11-23T10:00:00+02:00', actorName: 'Pieter van der Merwe', actorRole: 'Facilities Lead', fromStatus: 'submitted', toStatus: 'triaged', note: 'Scheduled damper inspection.' },
      ],
    },
    {
      id: 'tkt-106',
      ticketNumber: 'NM-2026-0413',
      propertyId: 'prop-newmarket',
      unitId: 'unit-nm-a01',
      occupancyId: 'occ-nm-a01',
      locationLabel: 'NM-A01 · Checkers Hyper',
      title: 'Receiving bay roller shutter limit switch adjustment',
      description: 'Rear delivery shutter stops 15 cm short of full top travel.',
      category: 'Shopfront & Glazing',
      priority: 'high',
      status: 'assigned',
      reporterName: 'Willem Venter',
      reporterRole: 'store_manager',
      createdAt: '2026-11-25T15:30:00+02:00',
      updatedAt: '2026-11-26T08:00:00+02:00',
      slaDueAt: '2026-11-27T10:00:00+02:00',
      assignedContractorId: 'ctr-highveld-mech',
      version: 2,
      events: [
        { id: 'ev-106-1', occurredAt: '2026-11-25T15:30:00+02:00', actorName: 'Willem Venter', actorRole: 'Store Manager', fromStatus: null, toStatus: 'submitted', note: 'Reported limit switch drift.' },
        { id: 'ev-106-2', occurredAt: '2026-11-26T08:00:00+02:00', actorName: 'Pieter van der Merwe', actorRole: 'Facilities Lead', fromStatus: 'triaged', toStatus: 'assigned', note: 'Assigned Highveld Mechanical for afternoon check.' },
      ],
    },
    {
      id: 'tkt-107',
      ticketNumber: 'NM-2026-0396',
      propertyId: 'prop-newmarket',
      unitId: 'unit-nm-035',
      occupancyId: 'occ-nm-035',
      locationLabel: 'NM-035 · Mugg & Bean',
      title: 'Patio awning LED strip replacement',
      description: 'Warm white facade strip flickering along right bay.',
      category: 'Electrical',
      priority: 'low',
      status: 'resolved',
      reporterName: 'Naledi Khumalo',
      reporterRole: 'store_manager',
      createdAt: '2026-11-12T09:00:00+02:00',
      updatedAt: '2026-11-15T15:20:00+02:00',
      slaDueAt: '2026-11-18T17:00:00+02:00',
      assignedContractorId: 'ctr-rand-elec',
      completionNotes: 'Replaced IP65 LED strip and sealed junction box.',
      version: 5,
      events: [
        { id: 'ev-107-1', occurredAt: '2026-11-12T09:00:00+02:00', actorName: 'Naledi Khumalo', actorRole: 'Store Manager', fromStatus: null, toStatus: 'submitted', note: 'Submitted request.' },
        { id: 'ev-107-2', occurredAt: '2026-11-15T15:20:00+02:00', actorName: 'Pieter van der Merwe', actorRole: 'Facilities Lead', fromStatus: 'awaiting_verification', toStatus: 'resolved', note: 'Verified lighting uniformity after dusk test.' },
      ],
    },
    {
      id: 'tkt-108',
      ticketNumber: 'NM-2026-0401',
      propertyId: 'prop-newmarket',
      unitId: 'unit-nm-047',
      occupancyId: 'occ-nm-047',
      locationLabel: 'NM-047 · ABSA & ATMs',
      title: 'Fire exit push-bar stiff latch inspection',
      description: 'Secondary corridor fire door requires heavier force than normal to latch cleanly.',
      category: 'Fire & Safety',
      priority: 'high',
      status: 'resolved',
      reporterName: 'Mpho Ndlovu',
      reporterRole: 'security_officer',
      createdAt: '2026-11-18T10:15:00+02:00',
      updatedAt: '2026-11-19T14:40:00+02:00',
      slaDueAt: '2026-11-19T18:00:00+02:00',
      assignedContractorId: 'ctr-apex-glaze',
      completionNotes: 'Adjusted panic-bar strike plate and verified smooth latch engagement.',
      version: 4,
      events: [
        { id: 'ev-108-1', occurredAt: '2026-11-18T10:15:00+02:00', actorName: 'Mpho Ndlovu', actorRole: 'Security Officer', fromStatus: null, toStatus: 'submitted', note: 'Compliance check observation.' },
        { id: 'ev-108-2', occurredAt: '2026-11-19T14:40:00+02:00', actorName: 'Pieter van der Merwe', actorRole: 'Facilities Lead', fromStatus: 'awaiting_verification', toStatus: 'resolved', note: 'Tested and verified.' },
      ],
    },
    {
      id: 'tkt-109',
      ticketNumber: 'NM-2026-0414',
      propertyId: 'prop-newmarket',
      unitId: 'unit-nm-004',
      occupancyId: 'occ-nm-004',
      locationLabel: 'NM-004 · Icare Optometrist',
      title: 'Suspended ceiling tile water stain near sprinkler rose',
      description: 'Light discolouration on 600x600 acoustic tile; needs roof check after yesterday afternoon thunderstorm.',
      category: 'Plumbing',
      priority: 'medium',
      status: 'submitted',
      reporterName: 'Ayesha Jacobs',
      reporterRole: 'store_manager',
      createdAt: '2026-11-26T08:05:00+02:00',
      updatedAt: '2026-11-26T08:05:00+02:00',
      slaDueAt: '2026-11-28T12:00:00+02:00',
      assignedContractorId: null,
      version: 1,
      events: [
        { id: 'ev-109-1', occurredAt: '2026-11-26T08:05:00+02:00', actorName: 'Ayesha Jacobs', actorRole: 'Store Manager', fromStatus: null, toStatus: 'submitted', note: 'Logged post-storm inspection request.' },
      ],
    },
  ];

  // Campaigns
  const campaigns: Campaign[] = [
    {
      id: 'cmp-festive-2026',
      propertyId: 'prop-newmarket',
      name: 'Festive Golden Summer 2026',
      seasonTag: 'Festive Season',
      brief:
        'Centre-wide festive retail and dining showcase across Alberton. Participating stores submit curated holiday offers, gifting bundles, and high-contrast promotional artwork for atrium screens and web directory.',
      startDate: '2026-12-01',
      endDate: '2026-12-31',
      submissionDeadline: '2026-11-28',
      channels: ['Atrium Digital Totems', 'Mall Directory Web', 'Weekend Newsletter (Simulated)'],
      status: 'open',
      accentHex: '#D2B17C',
      invitations: [
        { occupancyId: 'occ-nm-035', retailerName: 'Mugg & Bean', unitCode: 'NM-035', response: 'accepted', invitedAt: '2026-11-15T09:00:00+02:00' },
        { occupancyId: 'occ-nm-012', retailerName: 'La-Ve Jewellery', unitCode: 'NM-012', response: 'submitted', invitedAt: '2026-11-15T09:00:00+02:00' },
        { occupancyId: 'occ-nm-009', retailerName: 'Woolworths', unitCode: 'NM-009', response: 'submitted', invitedAt: '2026-11-15T09:00:00+02:00' },
        { occupancyId: 'occ-nm-010', retailerName: 'Miladys', unitCode: 'NM-010', response: 'submitted', invitedAt: '2026-11-15T09:00:00+02:00' },
        { occupancyId: 'occ-nm-041', retailerName: 'Flour & Faith Home Industry', unitCode: 'NM-041', response: 'invited', invitedAt: '2026-11-15T09:00:00+02:00' },
        { occupancyId: 'occ-nm-a01', retailerName: 'Checkers Hyper', unitCode: 'NM-A01', response: 'submitted', invitedAt: '2026-11-15T09:00:00+02:00' },
        { occupancyId: 'occ-nm-025', retailerName: 'Refinery', unitCode: 'NM-025', response: 'invited', invitedAt: '2026-11-15T09:00:00+02:00' },
        { occupancyId: 'occ-nm-016', retailerName: 'Pick n Pay Clothing', unitCode: 'NM-016', response: 'declined', invitedAt: '2026-11-15T09:00:00+02:00' },
      ],
      submissions: [
        {
          id: 'sub-fest-1',
          campaignId: 'cmp-festive-2026',
          occupancyId: 'occ-nm-012',
          retailerName: 'La-Ve Jewellery',
          unitCode: 'NM-012',
          revision: 2,
          offerHeadline: '15% Complimentary Engraving on Summer Solitaires',
          offerDetails: 'Valid 1–24 Dec on custom yellow-gold pieces over R 4 500. Includes velvet presentation box.',
          artworkLabel: 'LaVe_Festive_1080x1920_v2.png',
          artworkColor: '#D2B17C',
          channels: ['Atrium Digital Totems', 'Mall Directory Web'],
          reviewStatus: 'submitted',
          submittedAt: '2026-11-24T14:20:00+02:00',
        },
        {
          id: 'sub-fest-2',
          campaignId: 'cmp-festive-2026',
          occupancyId: 'occ-nm-009',
          retailerName: 'Woolworths',
          unitCode: 'NM-009',
          revision: 1,
          offerHeadline: 'Linen & Tailored Summer Capsule Launch',
          offerDetails: 'Explore the Edit summer collection with complimentary garment steaming in-store.',
          artworkLabel: 'Woolworths_Edit_Summer_v1.png',
          artworkColor: '#1E293B',
          channels: ['Atrium Digital Totems', 'Weekend Newsletter (Simulated)'],
          reviewStatus: 'approved',
          reviewerNote: 'Crisp typography and approved ZAR offer terms.',
          submittedAt: '2026-11-21T10:15:00+02:00',
          reviewedAt: '2026-11-22T11:30:00+02:00',
        },
        {
          id: 'sub-fest-3',
          campaignId: 'cmp-festive-2026',
          occupancyId: 'occ-nm-010',
          retailerName: 'Miladys',
          unitCode: 'NM-010',
          revision: 1,
          offerHeadline: 'Summer Occasion Linen Sets from R 495',
          offerDetails: 'Curated seasonal resort wear and gifting accessories.',
          artworkLabel: 'Miladys_Resort_Totem_v1.png',
          artworkColor: '#9D174D',
          channels: ['Mall Directory Web', 'Weekend Newsletter (Simulated)'],
          reviewStatus: 'changes_requested',
          reviewerNote: 'Please increase contrast on the R 495 price callout for atrium totem legibility.',
          submittedAt: '2026-11-22T16:40:00+02:00',
          reviewedAt: '2026-11-23T09:10:00+02:00',
        },
        {
          id: 'sub-fest-4',
          campaignId: 'cmp-festive-2026',
          occupancyId: 'occ-nm-a01',
          retailerName: 'Checkers Hyper',
          unitCode: 'NM-A01',
          revision: 1,
          offerHeadline: 'Festive Table & Summer Braai Hampers',
          offerDetails: 'Pre-order gourmet hampers 48 hours ahead for dedicated Shop 11 collection.',
          artworkLabel: 'Checkers_Hyper_Hamper_Totem.png',
          artworkColor: '#1E7A56',
          channels: ['Atrium Digital Totems', 'Mall Directory Web'],
          reviewStatus: 'approved',
          reviewerNote: 'Ready for December 1 publication.',
          submittedAt: '2026-11-20T13:00:00+02:00',
          reviewedAt: '2026-11-21T08:45:00+02:00',
        },
      ],
    },
    {
      id: 'cmp-black-friday-2026',
      propertyId: 'prop-newmarket',
      name: 'Newmarket Late-Night Trading Weekend',
      seasonTag: 'November Retail',
      brief: 'Extended trading until 20:00 across fashion, electronics, and dining terrace with live acoustic jazz in Central Atrium.',
      startDate: '2026-11-27',
      endDate: '2026-11-29',
      submissionDeadline: '2026-11-20',
      channels: ['Atrium Digital Totems', 'Mall Directory Web'],
      status: 'published',
      accentHex: '#3B82F6',
      invitations: [
        { occupancyId: 'occ-nm-035', retailerName: 'Mugg & Bean', unitCode: 'NM-035', response: 'submitted', invitedAt: '2026-11-05T09:00:00+02:00' },
        { occupancyId: 'occ-nm-011', retailerName: 'Mr Price Clothing', unitCode: 'NM-011', response: 'submitted', invitedAt: '2026-11-05T09:00:00+02:00' },
        { occupancyId: 'occ-nm-015', retailerName: 'Incredible Connection', unitCode: 'NM-015', response: 'submitted', invitedAt: '2026-11-05T09:00:00+02:00' },
      ],
      submissions: [
        {
          id: 'sub-bf-1',
          campaignId: 'cmp-black-friday-2026',
          occupancyId: 'occ-nm-035',
          retailerName: 'Mugg & Bean',
          unitCode: 'NM-035',
          revision: 1,
          offerHeadline: 'Bottomless Roast & Two Giant Muffins — R 185',
          offerDetails: 'Available Friday & Saturday 17:30–20:30.',
          artworkLabel: 'MuggAndBean_Evening_v1.png',
          artworkColor: '#B45309',
          channels: ['Atrium Digital Totems'],
          reviewStatus: 'approved',
          submittedAt: '2026-11-14T11:00:00+02:00',
          reviewedAt: '2026-11-15T10:00:00+02:00',
        },
      ],
    },
    {
      id: 'cmp-back-to-school-2027',
      propertyId: 'prop-newmarket',
      name: 'Back-to-School & Family Essentials 2027',
      seasonTag: 'January 2027',
      brief: 'Early January stationery, school footwear, optical checks, and lunchbox essentials campaign.',
      startDate: '2027-01-06',
      endDate: '2027-01-24',
      submissionDeadline: '2026-12-18',
      channels: ['Mall Directory Web', 'Weekend Newsletter (Simulated)'],
      status: 'draft',
      accentHex: '#10B981',
      invitations: [
        { occupancyId: 'occ-nm-004', retailerName: 'Icare Optometrist', unitCode: 'NM-004', response: 'invited', invitedAt: '2026-11-25T12:00:00+02:00' },
        { occupancyId: 'occ-nm-006', retailerName: 'Bargain Books', unitCode: 'NM-006', response: 'invited', invitedAt: '2026-11-25T12:00:00+02:00' },
      ],
      submissions: [],
    },
  ];

  // Announcements
  const announcements: Announcement[] = [
    {
      id: 'ann-001',
      propertyId: 'prop-newmarket',
      title: 'Extended Festive Trading Hours Schedule (11–24 Dec 2026)',
      body: 'Standard hours (Mon–Fri 09:00–18:00, Sat 09:00–17:00, Sun/PH 09:00–15:00) extend for festive trading: Weekdays 09:00–19:00, Saturdays 09:00–18:00, Sundays 09:00–16:00. Service corridors remain open from 06:30.',
      category: 'Trading Hours',
      audienceType: 'all_tenants',
      audienceFilterLabel: 'All Active Tenants (60)',
      requiresAcknowledgement: true,
      ackDeadline: '2026-11-30',
      status: 'published',
      publishedAt: '2026-11-23T08:30:00+02:00',
      authorName: 'Farhaana Malahlela',
      version: 1,
      receipts: [
        { occupancyId: 'occ-nm-035', retailerName: 'Mugg & Bean', unitCode: 'NM-035', readAt: '2026-11-24T10:15:00+02:00', acknowledgedAt: null },
        { occupancyId: 'occ-nm-a01', retailerName: 'Checkers Hyper', unitCode: 'NM-A01', readAt: '2026-11-23T09:10:00+02:00', acknowledgedAt: '2026-11-23T09:12:00+02:00' },
        { occupancyId: 'occ-nm-012', retailerName: 'La-Ve Jewellery', unitCode: 'NM-012', readAt: '2026-11-23T11:00:00+02:00', acknowledgedAt: '2026-11-23T11:05:00+02:00' },
        { occupancyId: 'occ-nm-009', retailerName: 'Woolworths', unitCode: 'NM-009', readAt: '2026-11-24T08:20:00+02:00', acknowledgedAt: '2026-11-24T08:25:00+02:00' },
        { occupancyId: 'occ-nm-041', retailerName: 'Flour & Faith Home Industry', unitCode: 'NM-041', readAt: null, acknowledgedAt: null },
        { occupancyId: 'occ-nm-025', retailerName: 'Refinery', unitCode: 'NM-025', readAt: '2026-11-25T13:45:00+02:00', acknowledgedAt: null },
      ],
    },
    {
      id: 'ann-002',
      propertyId: 'prop-newmarket',
      title: 'Planned Generator Load-Bank Test — Sunday 29 Nov (06:00–07:30)',
      body: 'Facilities will conduct a routine 90-minute standby generator transfer test prior to Sunday opening. Two brief 3-second changeover dips may occur on non-UPS circuits. Emergency channels remain on standard radio protocol.',
      category: 'Facilities Shutdown',
      audienceType: 'all_tenants',
      audienceFilterLabel: 'All Active Tenants & Anchors',
      requiresAcknowledgement: true,
      ackDeadline: '2026-11-28',
      status: 'published',
      publishedAt: '2026-11-24T14:00:00+02:00',
      authorName: 'Pieter van der Merwe',
      version: 1,
      receipts: [
        { occupancyId: 'occ-nm-035', retailerName: 'Mugg & Bean', unitCode: 'NM-035', readAt: null, acknowledgedAt: null },
        { occupancyId: 'occ-nm-a01', retailerName: 'Checkers Hyper', unitCode: 'NM-A01', readAt: '2026-11-24T15:00:00+02:00', acknowledgedAt: '2026-11-24T15:05:00+02:00' },
        { occupancyId: 'occ-nm-041', retailerName: 'Flour & Faith Home Industry', unitCode: 'NM-041', readAt: '2026-11-25T07:30:00+02:00', acknowledgedAt: '2026-11-25T07:35:00+02:00' },
      ],
    },
    {
      id: 'ann-003',
      propertyId: 'prop-newmarket',
      title: 'Dining Terrace Acoustic Lighting & Patio Planter Refresh',
      body: 'Nightly cleaning and timber oiling along the Dining Terrace pergola takes place Monday & Tuesday after 22:00. Please stack loose terrace chairs indoors by 21:45.',
      category: 'Operations',
      audienceType: 'category',
      audienceFilterLabel: 'Dining & Coffee (11)',
      requiresAcknowledgement: false,
      status: 'published',
      publishedAt: '2026-11-20T10:00:00+02:00',
      authorName: 'Farhaana Malahlela',
      version: 1,
      receipts: [
        { occupancyId: 'occ-nm-035', retailerName: 'Mugg & Bean', unitCode: 'NM-035', readAt: '2026-11-20T11:30:00+02:00', acknowledgedAt: '2026-11-20T11:31:00+02:00' },
        { occupancyId: 'occ-nm-041', retailerName: 'Flour & Faith Home Industry', unitCode: 'NM-041', readAt: '2026-11-20T14:00:00+02:00', acknowledgedAt: null },
      ],
    },
  ];

  // Exhibition Spaces & Bookings (aligned with Mall at Newmarket Courts 1–4)
  const exhibitionSpaces: ExhibitionSpace[] = [
    {
      id: 'spc-atrium-central',
      propertyId: 'prop-newmarket',
      code: 'EX-01',
      name: 'Court 1 — Nedbank / Gate 1',
      zone: 'Central Atrium',
      dimensionsM: '4m × 4m',
      areaSqm: 16,
      powerSupply: '3-Phase 32A + Floor Data',
      permittedUses: ['Automotive Display', 'Brand Activation', 'Financial Advisory'],
      indicativeDailyRateCents: 100000, // Historic 2024 brochure: R 1,000/day (R 4,000/week)
      mapRect: { x: 480, y: 282, w: 160, h: 40 },
    },
    {
      id: 'spc-north-foyer',
      propertyId: 'prop-newmarket',
      code: 'EX-02',
      name: 'Court 2 — Dis-Chem / Gate 3',
      zone: 'North Anchor Wing',
      dimensionsM: '4m × 4m',
      areaSqm: 16,
      powerSupply: 'Single Phase 16A',
      permittedUses: ['Health & Wellness', 'Fibre & Telecoms', 'Brand Sampling'],
      indicativeDailyRateCents: 160000, // Historic 2024 brochure: R 1,600/day (R 5,000/week)
      mapRect: { x: 300, y: 151, w: 110, h: 32 },
    },
    {
      id: 'spc-dining-terrace',
      propertyId: 'prop-newmarket',
      code: 'EX-03',
      name: 'Court 3 — Incredible Connection',
      zone: 'Dining Terrace',
      dimensionsM: '4m × 4m',
      areaSqm: 16,
      powerSupply: 'Single Phase 16A + Floor Power',
      permittedUses: ['Tech Showcase', 'Artisan Pop-Up', 'Live Acoustic Stage'],
      indicativeDailyRateCents: 150000, // Historic 2024 brochure: R 1,500/day (R 4,500/week)
      mapRect: { x: 720, y: 282, w: 100, h: 40 },
    },
    {
      id: 'spc-south-promo',
      propertyId: 'prop-newmarket',
      code: 'EX-04',
      name: 'Court 4 — Central Concourse',
      zone: 'South Anchor Wing',
      dimensionsM: '4m × 4m',
      areaSqm: 16,
      powerSupply: 'Single Phase 16A (Pending confirmation)',
      permittedUses: ['Retail Pop-Up', 'Community Drive', 'Seasonal Activation'],
      indicativeDailyRateCents: 120000,
      mapRect: { x: 300, y: 282, w: 105, h: 40 },
    },
  ];

  const exhibitionBookings: ExhibitionBooking[] = [
    {
      id: 'bkg-01',
      propertyId: 'prop-newmarket',
      spaceId: 'spc-atrium-central',
      applicantCompany: 'Ekurhuleni EV Mobility Showcase (Demo)',
      contactName: 'Tumi Moleko',
      contactEmail: 'tumi.moleko@example.com',
      activationTitle: 'Compact Urban EV Display & Test-Drive Desk',
      startDate: '2026-11-27',
      endDate: '2026-11-30',
      status: 'confirmed',
      quoteAmountCents: 1800000,
      paymentRefStatus: 'paid_manual_ref',
      notes: 'Requires after-hours vehicle roll-in via North Service Gate at 22:00 on 26 Nov.',
      createdAt: '2026-11-10T10:00:00+02:00',
      version: 2,
    },
    {
      id: 'bkg-02',
      propertyId: 'prop-newmarket',
      spaceId: 'spc-atrium-central',
      applicantCompany: 'Southern Cross Festive Gift Wrap',
      contactName: 'Lehlohonolo Phiri',
      contactEmail: 'lehlohonolo@example.com',
      activationTitle: 'Charity Gift Wrapping Pavilion',
      startDate: '2026-12-12',
      endDate: '2026-12-24',
      status: 'approved',
      quoteAmountCents: 3900000,
      paymentRefStatus: 'invoiced',
      notes: 'Public liability certificate verified.',
      createdAt: '2026-11-18T11:30:00+02:00',
      version: 1,
    },
    {
      id: 'bkg-03',
      propertyId: 'prop-newmarket',
      spaceId: 'spc-north-foyer',
      applicantCompany: 'FibreLink Gauteng (Demo)',
      contactName: 'Devon Govender',
      contactEmail: 'devon.govender@example.com',
      activationTitle: 'Alberton Fibre Coverage Roadshow',
      startDate: '2026-12-01',
      endDate: '2026-12-05',
      status: 'provisional_hold',
      quoteAmountCents: 1300000,
      paymentRefStatus: 'pending',
      notes: 'Provisional 48h hold awaiting signed indemnity.',
      createdAt: '2026-11-24T15:00:00+02:00',
      version: 1,
    },
    {
      id: 'bkg-04',
      propertyId: 'prop-newmarket',
      spaceId: 'spc-dining-terrace',
      applicantCompany: 'Highveld Acoustic Sessions',
      contactName: 'Kagiso Tau',
      contactEmail: 'kagiso.tau@example.com',
      activationTitle: 'Twilight Jazz Quartet & Craft Tasting',
      startDate: '2026-11-28',
      endDate: '2026-11-29',
      status: 'requested',
      quoteAmountCents: 620000,
      paymentRefStatus: 'pending',
      notes: 'Sound level cap 72 dB confirmed.',
      createdAt: '2026-11-25T16:10:00+02:00',
      version: 1,
    },
  ];

  // Reporting Periods (May 2026 - Nov 2026) & Sales Returns
  const reportingPeriods: ReportingPeriod[] = [
    { id: 'per-2026-06', propertyId: 'prop-newmarket', monthKey: '2026-06', label: 'June 2026', deadline: '2026-07-07', status: 'closed', footfallTotal: 412800, footfallCoveragePct: 98.4 },
    { id: 'per-2026-07', propertyId: 'prop-newmarket', monthKey: '2026-07', label: 'July 2026', deadline: '2026-08-07', status: 'closed', footfallTotal: 429500, footfallCoveragePct: 99.1 },
    { id: 'per-2026-08', propertyId: 'prop-newmarket', monthKey: '2026-08', label: 'August 2026', deadline: '2026-09-07', status: 'closed', footfallTotal: 438100, footfallCoveragePct: 99.0 },
    { id: 'per-2026-09', propertyId: 'prop-newmarket', monthKey: '2026-09', label: 'September 2026', deadline: '2026-10-07', status: 'closed', footfallTotal: 451200, footfallCoveragePct: 99.5 },
    { id: 'per-2026-10', propertyId: 'prop-newmarket', monthKey: '2026-10', label: 'October 2026', deadline: '2026-11-07', status: 'closed', footfallTotal: 468900, footfallCoveragePct: 100.0 },
    { id: 'per-2026-11', propertyId: 'prop-newmarket', monthKey: '2026-11', label: 'November 2026', deadline: '2026-12-07', status: 'open', footfallTotal: 441600, footfallCoveragePct: 86.7 },
    { id: 'per-ac-2026-11', propertyId: 'prop-alberton-crossing', monthKey: '2026-11', label: 'November 2026', deadline: '2026-12-07', status: 'open', footfallTotal: 194200, footfallCoveragePct: 92.0 },
  ];

  const salesReturns: SalesReturn[] = [];
  const nmReportingOccupancies = occupancies.filter(
    (o) => o.propertyId === 'prop-newmarket' && o.tradingStatus === 'active' && o.reportingRequired
  );
  const unitMap = new Map(units.map((u) => [u.id, u]));
  const retMap = new Map(retailers.map((r) => [r.id, r]));

  // Seed historical approved months (Jun - Oct 2026) + active Nov 2026 with realistic mix of approved, submitted, changes_requested, zero-reported, and missing!
  for (const period of reportingPeriods.filter((p) => p.propertyId === 'prop-newmarket')) {
    nmReportingOccupancies.forEach((occ, idx) => {
      const unit = unitMap.get(occ.unitId)!;
      const ret = retMap.get(occ.retailerId)!;
      const baseRatePerSqmCents =
        ret.category === 'Grocery & Anchor'
          ? 520000
          : ret.category === 'Dining & Coffee'
          ? 440000
          : ret.category === 'Electronics & Tech'
          ? 610000
          : 340000;
      const seasonMult = period.monthKey === '2026-11' ? 1.12 : period.monthKey === '2026-10' ? 1.05 : 0.96 + (idx % 5) * 0.02;
      const simulatedCents = Math.round(unit.areaSqm * baseRatePerSqmCents * seasonMult * (0.85 + rng() * 0.3));

      if (period.status === 'closed') {
        salesReturns.push({
          id: `sr-${period.monthKey}-${occ.id}`,
          propertyId: 'prop-newmarket',
          periodId: period.id,
          occupancyId: occ.id,
          retailerName: ret.displayName,
          unitCode: unit.unitCode,
          category: ret.category,
          areaSqm: unit.areaSqm,
          revision: 1,
          amountCents: simulatedCents,
          vatBasis: 'excl_vat',
          status: 'approved',
          submittedAt: `${period.deadline}T10:15:00+02:00`,
          reviewedAt: `${period.deadline}T16:20:00+02:00`,
          version: 2,
        });
      } else {
        // November 2026 open period
        let status: SalesReturn['status'] = 'approved';
        let amountCents: number | null = simulatedCents;
        let reviewerNote: string | undefined;

        if (occ.id === 'occ-nm-035') {
          // Mugg & Bean has not submitted Nov yet so Store Manager can submit during demo!
          status = 'missing';
          amountCents = null;
        } else if (idx % 7 === 1) {
          status = 'submitted';
        } else if (idx % 9 === 2) {
          status = 'changes_requested';
          reviewerNote = 'Please confirm figure is excl. VAT as per lease obligation.';
        } else if (idx % 6 === 3) {
          status = 'missing';
          amountCents = null;
        } else if (idx === 14) {
          // Explicit R 0 reported (e.g. store temporarily renovating) distinct from missing!
          status = 'approved';
          amountCents = 0;
          reviewerNote = 'Approved R 0 return: store closed for interior refit during period.';
        }

        salesReturns.push({
          id: `sr-${period.monthKey}-${occ.id}`,
          propertyId: 'prop-newmarket',
          periodId: period.id,
          occupancyId: occ.id,
          retailerName: ret.displayName,
          unitCode: unit.unitCode,
          category: ret.category,
          areaSqm: unit.areaSqm,
          revision: status === 'missing' ? 0 : 1,
          amountCents,
          vatBasis: 'excl_vat',
          status,
          submittedAt: status === 'missing' ? undefined : '2026-11-25T11:30:00+02:00',
          reviewedAt: status === 'approved' || status === 'changes_requested' ? '2026-11-26T08:40:00+02:00' : undefined,
          reviewerNote,
          version: 1,
        });
      }
    });
  }

  // Alberton Crossing Nov 2026 returns for executive aggregate view
  for (const occ of occupancies.filter((o) => o.propertyId === 'prop-alberton-crossing' && o.reportingRequired)) {
    const unit = unitMap.get(occ.unitId)!;
    const ret = retMap.get(occ.retailerId)!;
    salesReturns.push({
      id: `sr-ac-${occ.id}`,
      propertyId: 'prop-alberton-crossing',
      periodId: 'per-ac-2026-11',
      occupancyId: occ.id,
      retailerName: ret.displayName,
      unitCode: unit.unitCode,
      category: ret.category,
      areaSqm: unit.areaSqm,
      revision: 1,
      amountCents: Math.round(unit.areaSqm * 360000),
      vatBasis: 'excl_vat',
      status: 'approved',
      submittedAt: '2026-11-24T10:00:00+02:00',
      reviewedAt: '2026-11-25T15:00:00+02:00',
      version: 1,
    });
  }

  // Compliance Certificates
  const complianceCerts: ComplianceCertificate[] = [
    {
      id: 'cert-1',
      propertyId: 'prop-newmarket',
      occupancyId: 'occ-nm-035',
      retailerName: 'Mugg & Bean',
      unitCode: 'NM-035',
      docType: 'Food Hygiene Certificate',
      issuer: 'City of Ekurhuleni Environmental Health (Demo)',
      effectiveDate: '2025-12-01',
      expiryDate: '2026-12-10',
      status: 'expiring_soon',
      lastReviewedBy: 'Lindiwe Sithole',
    },
    {
      id: 'cert-2',
      propertyId: 'prop-newmarket',
      occupancyId: 'occ-nm-041',
      retailerName: 'Flour & Faith Home Industry',
      unitCode: 'NM-041',
      docType: 'Gas Compliance',
      issuer: 'SAQCC Gas Registered Inspector (Demo)',
      effectiveDate: '2025-11-01',
      expiryDate: '2026-11-15',
      status: 'expired',
      lastReviewedBy: 'Pieter van der Merwe',
    },
    {
      id: 'cert-3',
      propertyId: 'prop-newmarket',
      occupancyId: 'occ-nm-a01',
      retailerName: 'Checkers Hyper',
      unitCode: 'NM-A01',
      docType: 'Public Liability Insurance',
      issuer: 'Gauteng Commercial Underwriters (Demo)',
      effectiveDate: '2026-03-01',
      expiryDate: '2027-02-28',
      status: 'valid',
      lastReviewedBy: 'Lindiwe Sithole',
    },
    {
      id: 'cert-4',
      propertyId: 'prop-newmarket',
      occupancyId: 'occ-nm-012',
      retailerName: 'La-Ve Jewellery',
      unitCode: 'NM-012',
      docType: 'Electrical COC',
      issuer: 'Ekurhuleni Master Electricians (Demo)',
      effectiveDate: '2026-01-15',
      expiryDate: '2027-01-14',
      status: 'valid',
      lastReviewedBy: 'Pieter van der Merwe',
    },
    {
      id: 'cert-5',
      propertyId: 'prop-newmarket',
      occupancyId: 'occ-nm-025',
      retailerName: 'Refinery',
      unitCode: 'NM-025',
      docType: 'Public Liability Insurance',
      issuer: 'Alberton Risk Mutual (Demo)',
      effectiveDate: '2025-12-15',
      expiryDate: '2026-12-14',
      status: 'expiring_soon',
    },
    {
      id: 'cert-6',
      propertyId: 'prop-newmarket',
      occupancyId: 'occ-nm-033',
      retailerName: 'Yuppiechef',
      unitCode: 'NM-033',
      docType: 'Fire Safety Clearance',
      issuer: 'Ekurhuleni Fire Services (Demo)',
      effectiveDate: '2026-11-20',
      expiryDate: '2027-11-19',
      status: 'pending_review',
    },
  ];

  // Security Incidents & Access Requests
  const securityIncidents: SecurityIncident[] = [
    {
      id: 'inc-01',
      propertyId: 'prop-newmarket',
      referenceCode: 'SEC-2026-118',
      title: 'Lost child reunited at Central Atrium Information Desk',
      zone: 'Central Atrium',
      severity: 'low',
      status: 'closed',
      occurredAt: '2026-11-24T15:20:00+02:00',
      summary: 'Patrol officer located 6-year-old near Atrium Kiosk K03; reunited with guardian within 7 minutes.',
      reportedBy: 'Mpho Ndlovu',
    },
    {
      id: 'inc-02',
      propertyId: 'prop-newmarket',
      referenceCode: 'SEC-2026-119',
      title: 'After-hours loading bay barrier arm sensor fault',
      zone: 'North Anchor Wing',
      severity: 'medium',
      status: 'under_review',
      occurredAt: '2026-11-25T21:40:00+02:00',
      summary: 'Barrier arm stayed upright after delivery truck exit; manual lock engaged and facilities ticket logged.',
      reportedBy: 'Mpho Ndlovu',
    },
    {
      id: 'inc-03',
      propertyId: 'prop-newmarket',
      referenceCode: 'SEC-2026-120',
      title: 'Suspicious unattended package cleared by control protocol',
      zone: 'Services & Banking',
      severity: 'elevated',
      status: 'closed',
      occurredAt: '2026-11-21T11:10:00+02:00',
      summary: 'Left parcel identified as customer stationery bag; owner returned within 12 minutes.',
      reportedBy: 'Mpho Ndlovu',
    },
  ];

  const accessRequests: ContractorAccessRequest[] = [
    {
      id: 'acc-01',
      propertyId: 'prop-newmarket',
      contractorCompany: 'Highveld Mechanical & Plumbing (Demo)',
      linkedTicketNumber: 'NM-2026-0412',
      workZone: 'Dining Terrace · Unit NM-035 (Mugg & Bean) & Service Corridor',
      requestedDate: '2026-11-26',
      windowHours: '07:30 – 12:30',
      status: 'approved',
      reviewedBy: 'Mpho Ndlovu',
    },
    {
      id: 'acc-02',
      propertyId: 'prop-newmarket',
      contractorCompany: 'Apex Glazing & Shopfronts (Demo)',
      linkedTicketNumber: 'NM-2026-0411',
      workZone: 'Central Atrium · North Entrance',
      requestedDate: '2026-11-27',
      windowHours: '06:00 – 08:30',
      status: 'pending',
    },
    {
      id: 'acc-03',
      propertyId: 'prop-newmarket',
      contractorCompany: 'Ekurhuleni EV Mobility Setup Crew (Demo)',
      workZone: 'North Service Gate → Court 1 (Nedbank / Gate 1 · EX-01)',
      requestedDate: '2026-11-26',
      windowHours: '21:30 – 23:30',
      status: 'pending',
    },
  ];

  const documents: DocumentItem[] = [
    {
      id: 'doc-01',
      propertyId: 'prop-newmarket',
      title: 'Mall at Newmarket Retailer Operations Handbook (Demo)',
      category: 'Operations Manuals',
      fileName: 'Newmarket_Retailer_Handbook_2026_DEMO.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 2450120,
      scanStatus: 'clean',
      uploadedBy: 'Farhaana Malahlela',
      uploadedAt: '2026-10-12T09:00:00+02:00',
      visibility: 'all_tenants',
    },
    {
      id: 'doc-02',
      propertyId: 'prop-newmarket',
      title: 'Shopfront Fit-Out & Signage Design Criteria (Demo)',
      category: 'Tenant Policies',
      fileName: 'Shopfront_Design_Criteria_v2_DEMO.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 4120800,
      scanStatus: 'clean',
      uploadedBy: 'Lindiwe Sithole',
      uploadedAt: '2026-09-28T14:20:00+02:00',
      visibility: 'all_tenants',
    },
    {
      id: 'doc-03',
      propertyId: 'prop-newmarket',
      title: 'Festive Golden Summer Artwork Specs & Totem Dimensions',
      category: 'Campaign Kits',
      fileName: 'Festive_2026_Creative_Specs_DEMO.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 1840500,
      scanStatus: 'clean',
      uploadedBy: 'Sihle Makama',
      uploadedAt: '2026-11-14T11:10:00+02:00',
      visibility: 'all_tenants',
    },
    {
      id: 'doc-04',
      propertyId: 'prop-newmarket',
      title: 'Q4 Compliance & Certificate Renewal Checklist',
      category: 'Compliance Templates',
      fileName: 'Q4_Compliance_Checklist_DEMO.xlsx',
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      sizeBytes: 345200,
      scanStatus: 'clean',
      uploadedBy: 'Lindiwe Sithole',
      uploadedAt: '2026-11-02T16:00:00+02:00',
      visibility: 'management_only',
    },
    {
      id: 'doc-05',
      propertyId: 'prop-newmarket',
      title: 'MRI Lease Reference Reconciliation Mapping (Draft)',
      category: 'Lease References',
      fileName: 'MRI_Reference_Mapping_Note_DEMO.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 682400,
      scanStatus: 'clean',
      uploadedBy: 'Anushka Naidoo',
      uploadedAt: '2026-11-19T10:30:00+02:00',
      visibility: 'finance_leasing',
    },
  ];

  const notifications: NotificationItem[] = [
    {
      id: 'notif-1',
      propertyId: 'prop-newmarket',
      title: 'Overdue Urgent Ticket: NM-2026-0408',
      description: 'La-Ve Jewellery HVAC drip passed SLA deadline (25 Nov 11:20).',
      targetRoles: ['centre_manager', 'facilities_lead'],
      linkHref: '/maintenance',
      createdAt: '2026-11-26T08:00:00+02:00',
      read: false,
      severity: 'urgent',
    },
    {
      id: 'notif-2',
      propertyId: 'prop-newmarket',
      title: 'Repair Awaiting Verification: NM-2026-0410',
      description: 'RandSpark Electrical submitted thermal evidence for Refinery (NM-025).',
      targetRoles: ['centre_manager', 'facilities_lead'],
      linkHref: '/maintenance',
      createdAt: '2026-11-25T16:46:00+02:00',
      read: false,
      severity: 'warning',
    },
    {
      id: 'notif-3',
      propertyId: 'prop-newmarket',
      title: 'Action Required: Extended Festive Trading Hours Notice',
      description: 'Please acknowledge receipt before 30 Nov 2026.',
      targetRoles: ['store_manager'],
      targetOccupancyId: 'occ-nm-035',
      linkHref: '/notices',
      createdAt: '2026-11-23T08:35:00+02:00',
      read: false,
      severity: 'warning',
    },
    {
      id: 'notif-4',
      propertyId: 'prop-newmarket',
      title: 'November 2026 Turnover Return Open',
      description: 'Mugg & Bean (NM-035 · Shop 36) submission due by 07 Dec 2026.',
      targetRoles: ['store_manager'],
      targetOccupancyId: 'occ-nm-035',
      linkHref: '/reporting',
      createdAt: '2026-11-24T09:00:00+02:00',
      read: false,
      severity: 'info',
    },
    {
      id: 'notif-5',
      propertyId: 'prop-newmarket',
      title: 'Festive Campaign Submission Pending Review',
      description: 'La-Ve Jewellery uploaded revision 2 artwork.',
      targetRoles: ['centre_manager', 'marketing_lead'],
      linkHref: '/campaigns',
      createdAt: '2026-11-24T14:25:00+02:00',
      read: false,
      severity: 'info',
    },
  ];

  const activities: ActivityEvent[] = [
    {
      id: 'act-1',
      propertyId: 'prop-newmarket',
      occurredAt: '2026-11-26T08:40:00+02:00',
      actorName: 'Anushka Naidoo',
      actorRole: 'Finance Reviewer',
      module: 'reporting',
      summary: 'Reviewed November 2026 turnover submissions batch (ex-VAT verification).',
      entityRef: 'November 2026',
      restricted: true,
    },
    {
      id: 'act-2',
      propertyId: 'prop-newmarket',
      occurredAt: '2026-11-26T08:10:00+02:00',
      actorName: 'Bongani Zulu',
      actorRole: 'Contractor',
      module: 'maintenance',
      summary: 'Started work on NM-2026-0412 (Mugg & Bean plumbing valve).',
      entityRef: 'NM-2026-0412',
    },
    {
      id: 'act-3',
      propertyId: 'prop-newmarket',
      occurredAt: '2026-11-26T08:05:00+02:00',
      actorName: 'Ayesha Jacobs',
      actorRole: 'Store Manager',
      module: 'maintenance',
      summary: 'Submitted ceiling tile inspection request NM-2026-0414 for Unit NM-004 (Icare Optometrist).',
      entityRef: 'NM-2026-0414',
    },
    {
      id: 'act-4',
      propertyId: 'prop-newmarket',
      occurredAt: '2026-11-25T16:45:00+02:00',
      actorName: 'Hendrik Coetzee',
      actorRole: 'Contractor',
      module: 'maintenance',
      summary: 'Submitted completion notes for NM-2026-0410 awaiting facilities verification.',
      entityRef: 'NM-2026-0410',
    },
    {
      id: 'act-5',
      propertyId: 'prop-newmarket',
      occurredAt: '2026-11-25T16:10:00+02:00',
      actorName: 'Sihle Makama',
      actorRole: 'Marketing Lead',
      module: 'exhibitions',
      summary: 'Logged exhibition enquiry for Court 3 — Incredible Connection (28–29 Nov).',
      entityRef: 'EX-03',
    },
    {
      id: 'act-6',
      propertyId: 'prop-newmarket',
      occurredAt: '2026-11-24T14:20:00+02:00',
      actorName: 'Claire Molefe',
      actorRole: 'Store Manager',
      module: 'campaigns',
      summary: 'Uploaded revision 2 Festive Golden Summer artwork for La-Ve Jewellery.',
      entityRef: 'NM-012',
    },
  ];

  return {
    schemaVersion: 2,
    demoClockIso: '2026-11-26T09:15:00+02:00',
    activePropertyId: 'prop-newmarket',
    activeUserId: 'user-centre-mgr',
    guidedStep: null,
    properties: DEMO_PROPERTIES,
    users: DEMO_USERS,
    units,
    retailers,
    occupancies,
    contractors,
    tickets,
    campaigns,
    announcements,
    exhibitionSpaces,
    exhibitionBookings,
    reportingPeriods,
    salesReturns,
    complianceCerts,
    securityIncidents,
    accessRequests,
    documents,
    notifications,
    activities,
  };
}
