export interface DossierPublicStoreEntry {
  dossierId: string;
  name: string;
  directoryCategory: string;
  shopLabel: string;
  publishedPhone: string;
  profile: string;
  officialProfileUrl?: string;
  reconciliationNote?: string;
  ageRestricted?: boolean;
  isStandalonePrecinct?: boolean;
  formatNote?: string;
}

export interface DossierContact {
  role: string;
  name: string;
  phone: string;
  email: string;
  scope: string;
  sourceNote?: string;
}

export interface PrecinctDestination {
  name: string;
  role: string;
  separationNote: string;
}

export interface PriorityAnchorProfile {
  dossierId: string;
  name: string;
  shopLabel: string;
  category: string;
  shopperRole: string;
  digitalProposal: string;
  officialProfileUrl?: string;
  previewAssetPath: string;
  operationalNote?: string;
}

export interface ReconciliationEntry {
  id: string;
  subject: string;
  evidence: string;
  requiredDecision: string;
  severity: 'conflict' | 'co_location' | 'historical' | 'governance';
}

export interface HistoricalMilestone {
  period: string;
  event: string;
  evidenceRef: string;
}

export interface DirectoryCategoryBreakdown {
  category: string;
  count: number;
  sharePct: number;
}

export interface CuratedVisualReference {
  assetId: string;
  subject: string;
  tenantDossierId?: string;
  directReferenceUrl: string;
  suggestedUse: string;
  localPreviewPath: string;
  rightsStatus: 'approval_required' | 'editorial_permission_required';
  verificationNote: string;
}

export interface ValidationChecklistItem {
  priority: 'P0' | 'P1' | 'P2';
  requirement: string;
  owner: string;
}

export const NEWMARKET_PROPERTY_FACTS = {
  officialName: 'Mall at Newmarket',
  suburb: 'Newmarket Park, Alberton',
  region: 'Gauteng, South Africa',
  address: 'Corner of Heidelberg Road and Ring Road East, Newmarket Park, Alberton',
  gpsDisplay: '26°16′43.28″ S, 28°07′43.31″ E',
  coordinates: { lat: -26.278689, lng: 28.128697 },
  classification: 'Large community shopping centre (2024 development publication)',
  openedDate: '22 October 2015',
  expandedDate: '28 September 2023 (+2,000 m² refurbishment)',
  publishedGlaSqm: 43776.65,
  moolmanPortfolioGlaSqm: 42756,
  websiteGlaSqm: 42488,
  precinctLandHa: 77.3,
  freeParkingBays: 1803,
  directoryEntriesCount: 72,
  brochureStoreCountAug2024: 69,
  moolmanStoreCount: 66,
  mappedPhysicalUnits: 66,
  receptionPhone: '011 907 1000',
  websiteUrl: 'https://www.mallatnewmarket.co.za/',
  directoryUrl: 'https://www.mallatnewmarket.co.za/newmarket-mall-store-directory',
  moolmanUrl: 'https://moolmangroup.co.za/portfolio/mall-at-newmarket/',
  precinctUrl: 'https://www.newmarket.co.za/',
  facebookUrl: 'https://www.facebook.com/Mall-At-Newmarket-1497553307230381/',
  developmentPartners:
    'Moolman Group · Rejem Property Development · Nedbank Property Partners (Linton Projects)',
  dossierVersion: 'Master Research Dossier v1.1 · 27 Nov 2026',
  tradingHours: [
    { days: 'Monday – Friday', hours: '09:00 – 18:00' },
    { days: 'Saturday', hours: '09:00 – 17:00' },
    { days: 'Sunday & Public Holidays', hours: '09:00 – 15:00' },
  ],
} as const;

export const NEWMARKET_HISTORICAL_MILESTONES: HistoricalMilestone[] = [
  {
    period: 'Pre-2015',
    event: 'Site of the former Newmarket Racecourse prior to commercial mixed-use redevelopment.',
    evidenceRef: 'S1, S3, S4',
  },
  {
    period: '22 Oct 2015',
    event: 'Mall at Newmarket officially opens in Alberton Newmarket Park.',
    evidenceRef: 'S3, S7',
  },
  {
    period: 'Jan – Sep 2023',
    event: 'Refurbishment and ~2,000 m² expansion relaunched 28 Sep 2023; upgraded entrances, restrooms, fashion & dining.',
    evidenceRef: 'S3, S6, S15',
  },
  {
    period: 'May 2024',
    event: 'Town Square at Newmarket (~35,000 m² separate lifestyle centre) joins wider Newmarket precinct.',
    evidenceRef: 'S4, S14',
  },
  {
    period: 'Oct – Nov 2025',
    event: 'Tenth-anniversary centre celebration featuring R10,000 anniversary voucher promotion.',
    evidenceRef: 'S10',
  },
  {
    period: '2026',
    event: 'Moolman Group reports 2,036 m² flagship Mr Price Home in former Decathlon site and Yuppiechef return inside centre.',
    evidenceRef: 'S11',
  },
  {
    period: '1 Apr 2026',
    event: 'Leroy Merlin Alberton opens as separate home-improvement destination within wider Newmarket node.',
    evidenceRef: 'S12, S13',
  },
];

export const NEWMARKET_MANAGEMENT_CONTACTS: DossierContact[] = [
  {
    role: 'General Manager',
    name: 'Farhaana Malahlela',
    phone: '011 907 1000',
    email: 'gm@mallatnewmarket.co.za',
    scope: 'Centre Management (current official www website)',
    sourceNote: 'Older brochure & non-www pages list Jamila Keshwar; confirm authorised signatory.',
  },
  {
    role: 'Marketing Manager',
    name: 'Sihle Makama',
    phone: '079 695 1055',
    email: 'marketing@mallatnewmarket.co.za',
    scope: 'Campaigns, tenant promotions & centre communications',
  },
  {
    role: 'Exhibitions Manager',
    name: 'Yvette Pheko',
    phone: '011 907 1000',
    email: 'reception@mallatnewmarket.co.za',
    scope: 'Promotional courts 1–4, contracts & after-hours staging',
  },
  {
    role: 'Mall Reception',
    name: 'Centre Reception Desk',
    phone: '011 907 1000',
    email: 'reception@mallatnewmarket.co.za',
    scope: 'General shopper & operational switchboard',
  },
  {
    role: 'Property & Leasing',
    name: 'Hennie van Staden',
    phone: '083 534 1253',
    email: 'hennie@moolmangroup.co.za',
    scope: 'Moolman Group commercial leasing & space enquiries',
  },
  {
    role: 'Wider Precinct Development',
    name: 'Riaan Jonker',
    phone: '082 444 7894',
    email: 'riaanjonker@rejem.co.za',
    scope: 'Rejem-Linton JV broader Newmarket Park site',
  },
  {
    role: 'Wider Precinct Tenant Liaison',
    name: 'Elmi Jonker van Renssen',
    phone: '083 679 2009',
    email: 'elmi@jonkerevolution.co.za',
    scope: 'Wider Newmarket precinct partner coordination',
  },
];

export const NEWMARKET_PRECINCT_DESTINATIONS: PrecinctDestination[] = [
  {
    name: 'Mall at Newmarket',
    role: 'Core community shopping centre (42,488–43,776.65 m² published GLA)',
    separationNote: 'Primary subject of this 66-bay operational digital twin.',
  },
  {
    name: 'Town Square at Newmarket',
    role: 'Separate lifestyle retail centre (~35,000 m²)',
    separationNote: 'Joined wider node May 2024; distinct property ID, directory, and lease schedule.',
  },
  {
    name: 'Makro at Newmarket',
    role: 'Standalone bulk-retail destination',
    separationNote: 'Included in public directory (NM-044), excluded from indoor mall GLA.',
  },
  {
    name: 'Netcare Alberton Hospital',
    role: 'Adjacent acute healthcare destination',
    separationNote: 'Landmark G on site access diagram; separate healthcare operator.',
  },
  {
    name: 'MediMix at Newmarket',
    role: 'Medical suites & clinical services node',
    separationNote: 'Health destination outside mall retail leases.',
  },
  {
    name: 'Leroy Merlin Alberton',
    role: 'Home improvement warehouse (opened 1 Apr 2026)',
    separationNote: 'Separately located within broader Newmarket node.',
  },
  {
    name: 'Pegasus & NuPay at Newmarket',
    role: 'Named commercial precinct developments',
    separationNote: 'Commercial node (Landmark F for NuPay); separate tenant governance.',
  },
  {
    name: 'CMH Toyota & Jonsson Workwear',
    role: 'Automotive dealership & industrial workwear pads',
    separationNote: 'Standalone precinct pads outside enclosed mall bays.',
  },
  {
    name: 'Remaining Precinct Reserve Land',
    role: 'Future development opportunities',
    separationNote: 'Not confirmed delivery commitments or active retail GLA.',
  },
];

export const NEWMARKET_PUBLIC_DIRECTORY_72: DossierPublicStoreEntry[] = [
  {
    dossierId: 'NM-001',
    name: 'CellC',
    directoryCategory: 'Technology & communications',
    shopLabel: '20A',
    publishedPhone: '061 818 6431',
    profile: 'Mobile connectivity, devices and airtime',
    officialProfileUrl: 'https://www.mallatnewmarket.co.za/store/cellc',
  },
  {
    dossierId: 'NM-002',
    name: 'Incredible Connection',
    directoryCategory: 'Technology & communications',
    shopLabel: '16-18',
    publishedPhone: '011 907 0270',
    profile: 'Computers, consumer electronics and accessories',
  },
  {
    dossierId: 'NM-003',
    name: 'MTN',
    directoryCategory: 'Technology & communications',
    shopLabel: '45',
    publishedPhone: '011 907 0368',
    profile: 'Mobile network, devices and connectivity',
  },
  {
    dossierId: 'NM-004',
    name: 'Remax',
    directoryCategory: 'Technology & communications',
    shopLabel: '20',
    publishedPhone: '076 746 4887',
    profile: 'Property sales and real estate services',
    reconciliationNote: 'Listed under Technology in source directory; reclassify under Property / Services in product taxonomy.',
  },
  {
    dossierId: 'NM-005',
    name: 'Telkom',
    directoryCategory: 'Technology & communications',
    shopLabel: '22A',
    publishedPhone: '010 216 9297',
    profile: 'Telecommunications and connectivity',
  },
  {
    dossierId: 'NM-006',
    name: 'The Cellhub',
    directoryCategory: 'Technology & communications',
    shopLabel: '58',
    publishedPhone: '060 401 0604',
    profile: 'Mobile devices and accessories; exact repair services to confirm',
  },
  {
    dossierId: 'NM-007',
    name: 'Vodacom Repair Store',
    directoryCategory: 'Technology & communications',
    shopLabel: '32',
    publishedPhone: '011 907 8888 / 011 869 1111',
    profile: 'Mobile device support and repairs',
    reconciliationNote: 'Public directory lists Shop 32; older brochure/map drawing notes 32-33.',
  },
  {
    dossierId: 'NM-008',
    name: 'ABSA and ATMs',
    directoryCategory: 'Banking & finance',
    shopLabel: '46-47',
    publishedPhone: '011 724 9920',
    profile: 'Retail banking and ATM access',
  },
  {
    dossierId: 'NM-009',
    name: 'African Bank',
    directoryCategory: 'Banking & finance',
    shopLabel: '12B',
    publishedPhone: '011 907 0345',
    profile: 'Banking and financial services',
  },
  {
    dossierId: 'NM-010',
    name: 'Capitec and ATM',
    directoryCategory: 'Banking & finance',
    shopLabel: '14',
    publishedPhone: '087 756 0000',
    profile: 'Retail banking and ATM access',
  },
  {
    dossierId: 'NM-011',
    name: 'FNB and ATMs',
    directoryCategory: 'Banking & finance',
    shopLabel: '19',
    publishedPhone: '087 345 7600',
    profile: 'Retail banking and ATM access',
  },
  {
    dossierId: 'NM-012',
    name: 'Nedbank and ATMs',
    directoryCategory: 'Banking & finance',
    shopLabel: '23',
    publishedPhone: '0800 555 111',
    profile: 'Retail banking and ATM access',
  },
  {
    dossierId: 'NM-013',
    name: 'Standard Bank',
    directoryCategory: 'Banking & finance',
    shopLabel: '55',
    publishedPhone: '0860 123 3000',
    profile: 'Retail banking',
  },
  {
    dossierId: 'NM-014',
    name: 'Bargain Books',
    directoryCategory: 'Books & stationery',
    shopLabel: '48',
    publishedPhone: '010 753 1771',
    profile: 'Books and reading gifts',
  },
  {
    dossierId: 'NM-015',
    name: 'Bidvest Waltons',
    directoryCategory: 'Books & stationery',
    shopLabel: '54',
    publishedPhone: '011 907 2223',
    profile: 'Stationery, office and school supplies',
  },
  {
    dossierId: 'NM-016',
    name: 'WeBuyCars',
    directoryCategory: 'Automotive',
    shopLabel: 'Parking Lot Pod',
    publishedPhone: '066 289 0649',
    profile: 'Vehicle buying service point; external parking pod',
  },
  {
    dossierId: 'NM-017',
    name: 'Eagle Clothing',
    directoryCategory: 'Clothing & shoes',
    shopLabel: '44',
    publishedPhone: '011 907 0419',
    profile: 'Apparel, including size-inclusive fashion',
  },
  {
    dossierId: 'NM-018',
    name: 'Miladys',
    directoryCategory: 'Clothing & shoes',
    shopLabel: '34',
    publishedPhone: '087 754 1737',
    profile: "Women's fashion",
  },
  {
    dossierId: 'NM-019',
    name: 'Mr Price Clothing',
    directoryCategory: 'Clothing & shoes',
    shopLabel: '61',
    publishedPhone: '087 754 1682',
    profile: 'Value fashion and apparel',
  },
  {
    dossierId: 'NM-020',
    name: 'PEP',
    directoryCategory: 'Clothing & shoes',
    shopLabel: '3',
    publishedPhone: '010 216 9850',
    profile: 'Value apparel and everyday essentials',
  },
  {
    dossierId: 'NM-021',
    name: 'Pick n Pay Clothing',
    directoryCategory: 'Clothing & shoes',
    shopLabel: '62',
    publishedPhone: '011 907 0021',
    profile: 'Everyday clothing and basics',
  },
  {
    dossierId: 'NM-022',
    name: 'Refinery',
    directoryCategory: 'Clothing & shoes',
    shopLabel: '12A',
    publishedPhone: '010 216 9044',
    profile: 'Casual fashion and apparel',
  },
  {
    dossierId: 'NM-023',
    name: 'Senqu',
    directoryCategory: 'Clothing & shoes',
    shopLabel: '15A',
    publishedPhone: '087 292 4062',
    profile: 'Casual and outdoor-inspired apparel',
  },
  {
    dossierId: 'NM-024',
    name: 'Uniq',
    directoryCategory: 'Clothing & shoes',
    shopLabel: '60',
    publishedPhone: '011 724 7870',
    profile: 'Contemporary everyday basics',
  },
  {
    dossierId: 'NM-025',
    name: 'Woolworths',
    directoryCategory: 'Clothing & shoes',
    shopLabel: '63',
    publishedPhone: '011 861 6170',
    profile: 'Fashion and lifestyle; Edit apparel format (food department not confirmed)',
    officialProfileUrl: 'https://www.mallatnewmarket.co.za/store/woolworths',
    formatNote: 'Edit Format',
  },
  {
    dossierId: 'NM-026',
    name: 'Bag Square',
    directoryCategory: 'Fashion accessories & jewellery',
    shopLabel: '24A',
    publishedPhone: '083 288 8999',
    profile: 'Bags and accessories',
  },
  {
    dossierId: 'NM-027',
    name: 'La-Ve Jewellery',
    directoryCategory: 'Fashion accessories & jewellery',
    shopLabel: '35A',
    publishedPhone: '072 500 9817',
    profile: 'Jewellery and accessories',
  },
  {
    dossierId: 'NM-028',
    name: 'Burger King',
    directoryCategory: 'Restaurants & takeaways',
    shopLabel: '1611/0002',
    publishedPhone: '021 417 5874',
    profile: 'Burgers and quick-service dining (drive-through building)',
  },
  {
    dossierId: 'NM-029',
    name: 'Debonairs Pizza',
    directoryCategory: 'Restaurants & takeaways',
    shopLabel: '1612/0002',
    publishedPhone: '011 907 2844',
    profile: 'Pizza takeaway and delivery brand',
    reconciliationNote: 'Shares unit 1612/0002 and published telephone with Fishaways and Steers.',
  },
  {
    dossierId: 'NM-030',
    name: 'Fishaways',
    directoryCategory: 'Restaurants & takeaways',
    shopLabel: '1612/0002',
    publishedPhone: '011 907 2844',
    profile: 'Seafood quick-service dining',
    reconciliationNote: 'Shares unit 1612/0002 with Debonairs Pizza and Steers.',
  },
  {
    dossierId: 'NM-031',
    name: 'KFC',
    directoryCategory: 'Restaurants & takeaways',
    shopLabel: '1611/0001',
    publishedPhone: '087 055 0876',
    profile: 'Chicken quick-service dining (drive-through building)',
  },
  {
    dossierId: 'NM-032',
    name: 'Milky Lane',
    directoryCategory: 'Restaurants & takeaways',
    shopLabel: '43b',
    publishedPhone: '011 869 8754',
    profile: 'Ice cream and desserts',
    reconciliationNote: 'Shares published contact number with Mugg & Bean (011 869 8754); verify line.',
  },
  {
    dossierId: 'NM-033',
    name: 'Mugg and Bean',
    directoryCategory: 'Restaurants & takeaways',
    shopLabel: '36',
    publishedPhone: '011 869 8754',
    profile: 'Café, meals and speciality coffee',
    reconciliationNote: 'Shares published contact number with Milky Lane (011 869 8754).',
  },
  {
    dossierId: 'NM-034',
    name: "Nando's",
    directoryCategory: 'Restaurants & takeaways',
    shopLabel: '1612/0001',
    publishedPhone: '010 216 9149',
    profile: 'Flame-grilled chicken dining',
  },
  {
    dossierId: 'NM-035',
    name: 'Panarottis',
    directoryCategory: 'Restaurants & takeaways',
    shopLabel: '43',
    publishedPhone: '011 907 5258',
    profile: 'Pizza, pasta and family dining',
  },
  {
    dossierId: 'NM-036',
    name: 'RocoMamas',
    directoryCategory: 'Restaurants & takeaways',
    shopLabel: '28',
    publishedPhone: '011 907 5453',
    profile: 'Smash burgers and casual dining',
  },
  {
    dossierId: 'NM-037',
    name: 'Romans Pizza',
    directoryCategory: 'Restaurants & takeaways',
    shopLabel: '29',
    publishedPhone: '010 023 0792',
    profile: 'Pizza takeaway',
  },
  {
    dossierId: 'NM-038',
    name: 'Seattle Coffee Company',
    directoryCategory: 'Restaurants & takeaways',
    shopLabel: '5-7',
    publishedPhone: '010 593 0815',
    profile: 'Speciality coffee and café service',
    reconciliationNote: 'Current directory lists Shop 5-7; older map/brochure noted 8B.',
  },
  {
    dossierId: 'NM-039',
    name: 'Spur',
    directoryCategory: 'Restaurants & takeaways',
    shopLabel: '39-41',
    publishedPhone: '011 869 5371',
    profile: 'Family steakhouse dining',
    reconciliationNote: 'Directory & newer legend list 39-41; historic drawing showed 41-42.',
  },
  {
    dossierId: 'NM-040',
    name: 'Steers',
    directoryCategory: 'Restaurants & takeaways',
    shopLabel: '1612/0002',
    publishedPhone: '011 907 2844',
    profile: 'Burgers and quick-service meals',
    reconciliationNote: 'Shares unit 1612/0002 with Debonairs Pizza and Fishaways.',
  },
  {
    dossierId: 'NM-041',
    name: 'Wimpy',
    directoryCategory: 'Restaurants & takeaways',
    shopLabel: '30',
    publishedPhone: '011 907 0217',
    profile: 'Casual dining and breakfast',
  },
  {
    dossierId: 'NM-042',
    name: 'Checkers Hyper',
    directoryCategory: 'Groceries & department stores',
    shopLabel: '11',
    publishedPhone: '011 724 9970',
    profile: 'Large supermarket and household goods anchor',
    officialProfileUrl: 'https://www.mallatnewmarket.co.za/store/checkers-hyper',
    reconciliationNote: 'Medirite pharmacy (NM-045) co-located in Shop 11; Checkers Liquor separate at Shop 21.',
  },
  {
    dossierId: 'NM-043',
    name: 'Food Lovers Market',
    directoryCategory: 'Groceries & department stores',
    shopLabel: '8',
    publishedPhone: '011 907 0191',
    profile: 'Fresh produce and grocery anchor',
    officialProfileUrl: 'https://www.mallatnewmarket.co.za/store/food-lovers-market',
  },
  {
    dossierId: 'NM-044',
    name: 'Makro',
    directoryCategory: 'Groceries & department stores',
    shopLabel: 'Not listed',
    publishedPhone: '010 593 7241',
    profile: 'Bulk retail and general merchandise; standalone precinct property',
    isStandalonePrecinct: true,
    reconciliationNote: 'Listed in public mall directory, but operates as standalone precinct property outside mall GLA.',
  },
  {
    dossierId: 'NM-045',
    name: 'Checkers Medirite',
    directoryCategory: 'Health, beauty & fitness',
    shopLabel: '11',
    publishedPhone: '011 724 9980',
    profile: 'Pharmacy service within Checkers Hyper (exclude clinical/patient tracking)',
    reconciliationNote: 'Co-located within Shop 11 (Checkers Hyper) with dedicated pharmacy telephone.',
  },
  {
    dossierId: 'NM-046',
    name: 'Dis-Chem',
    directoryCategory: 'Health, beauty & fitness',
    shopLabel: '9',
    publishedPhone: '010 003 9993 / 010 003 9994',
    profile: 'Pharmacy, health and beauty anchor',
    officialProfileUrl: 'https://www.mallatnewmarket.co.za/store/dis-chem',
    reconciliationNote: 'Current directory & map legend show Shop 9; Aug 2024 brochure printed Shop 10.',
  },
  {
    dossierId: 'NM-047',
    name: 'Icare Optometrist',
    directoryCategory: 'Health, beauty & fitness',
    shopLabel: '51',
    publishedPhone: '011 907 0202',
    profile: 'Optometry and eyewear',
  },
  {
    dossierId: 'NM-048',
    name: 'IV Bar',
    directoryCategory: 'Health, beauty & fitness',
    shopLabel: '24',
    publishedPhone: '010 443 3981',
    profile: 'IV wellness services (non-diagnostic wellness directory record)',
  },
  {
    dossierId: 'NM-049',
    name: "Jamal's Moroccan Barber",
    directoryCategory: 'Health, beauty & fitness',
    shopLabel: '12',
    publishedPhone: '061 118 1248',
    profile: 'Barber and grooming services',
  },
  {
    dossierId: 'NM-050',
    name: "Osman's Optical",
    directoryCategory: 'Health, beauty & fitness',
    shopLabel: '31',
    publishedPhone: '084 451 1912',
    profile: 'Optical and eyewear services',
  },
  {
    dossierId: 'NM-051',
    name: 'Popsicle Nail Bar',
    directoryCategory: 'Health, beauty & fitness',
    shopLabel: 'Not listed',
    publishedPhone: '078 307 9193',
    profile: 'Nail and beauty services',
    reconciliationNote: 'Public directory includes phone but no shop number; absent from inspected map legend.',
  },
  {
    dossierId: 'NM-052',
    name: 'Virgin Active',
    directoryCategory: 'Health, beauty & fitness',
    shopLabel: '1',
    publishedPhone: '011 869 1515',
    profile: 'Fitness club anchor (independent peak-hour exceptions apply)',
    officialProfileUrl: 'https://www.mallatnewmarket.co.za/store/virgin-active',
  },
  {
    dossierId: 'NM-053',
    name: 'Builders Warehouse',
    directoryCategory: 'Hardware & DIY',
    shopLabel: '2',
    publishedPhone: '010 594 2012',
    profile: 'Building materials, home improvement and DIY anchor',
    officialProfileUrl: 'https://www.mallatnewmarket.co.za/store/builders-warehouse',
  },
  {
    dossierId: 'NM-054',
    name: 'Plumblink Plus',
    directoryCategory: 'Hardware & DIY',
    shopLabel: 'Not listed',
    publishedPhone: '087 285 0365',
    profile: 'Plumbing products and supplies',
    reconciliationNote: 'Directory omits shop number; layout map legend identifies candidate bay 59A.',
  },
  {
    dossierId: 'NM-055',
    name: 'Mr Price Home',
    directoryCategory: 'Home & furniture',
    shopLabel: '59',
    publishedPhone: '087 754 2892',
    profile: 'Homeware, furnishings and décor flagship (2,036 m²)',
    officialProfileUrl: 'https://www.mallatnewmarket.co.za/store/mr-price-mrp-home',
    formatNote: '2,036 m² Flagship',
    reconciliationNote: '2026 Moolman Waterpas reports relocation to former Decathlon Shop 59 (previously listed at Shop 37).',
  },
  {
    dossierId: 'NM-056',
    name: 'Rochester',
    directoryCategory: 'Home & furniture',
    shopLabel: '4',
    publishedPhone: '010 133 0955 / 010 133 0956',
    profile: 'Furniture and home furnishings',
  },
  {
    dossierId: 'NM-057',
    name: 'Sheet Street',
    directoryCategory: 'Home & furniture',
    shopLabel: '34A',
    publishedPhone: '087 754 1643',
    profile: 'Bedding, textiles and homeware',
  },
  {
    dossierId: 'NM-058',
    name: 'Volpes',
    directoryCategory: 'Home & furniture',
    shopLabel: '56',
    publishedPhone: '010 730 0256',
    profile: 'Bedding, linen and curtains',
  },
  {
    dossierId: 'NM-059',
    name: 'Checkers Liquor',
    directoryCategory: 'Liquor',
    shopLabel: '21',
    publishedPhone: '011 724 9970',
    profile: 'Age-restricted beverage retail',
    ageRestricted: true,
  },
  {
    dossierId: 'NM-060',
    name: 'Bay Wash',
    directoryCategory: 'Services',
    shopLabel: 'Not listed',
    publishedPhone: '071 479 5697',
    profile: 'Car wash and valet service (dedicated map service bay)',
  },
  {
    dossierId: 'NM-061',
    name: 'Cat Box Hyper',
    directoryCategory: 'Speciality',
    shopLabel: '52',
    publishedPhone: '011 869 1519',
    profile: 'Pet food and accessories',
  },
  {
    dossierId: 'NM-062',
    name: 'Goldrush Bingo',
    directoryCategory: 'Speciality',
    shopLabel: '26',
    publishedPhone: '011 017 0550',
    profile: 'Age-restricted gaming and entertainment',
    ageRestricted: true,
  },
  {
    dossierId: 'NM-063',
    name: 'Q No More',
    directoryCategory: 'Speciality',
    shopLabel: 'Not listed',
    publishedPhone: '011 436 8013',
    profile: 'Service business (exact branch offering and unit to confirm)',
  },
  {
    dossierId: 'NM-064',
    name: 'The Crazy Store',
    directoryCategory: 'Speciality',
    shopLabel: '19A',
    publishedPhone: '087 135 8953',
    profile: 'Value novelty, gifts and general goods',
  },
  {
    dossierId: 'NM-065',
    name: 'Verimark',
    directoryCategory: 'Speciality',
    shopLabel: '13',
    publishedPhone: '087 151 1547',
    profile: 'Household, fitness and lifestyle products',
    officialProfileUrl: 'https://www.verimark.co.za/store-locator/verimark-newmarket-mall/',
  },
  {
    dossierId: 'NM-066',
    name: 'Vuse',
    directoryCategory: 'Speciality',
    shopLabel: 'Kiosk',
    publishedPhone: '081 758 6214',
    profile: 'Age-restricted nicotine product kiosk',
    ageRestricted: true,
  },
  {
    dossierId: 'NM-067',
    name: 'Yuppiechef',
    directoryCategory: 'Speciality',
    shopLabel: '37',
    publishedPhone: '021 702 4969',
    profile: 'Kitchenware and homeware',
    officialProfileUrl: 'https://www.mallatnewmarket.co.za/store/yuppiechef',
    reconciliationNote: 'Reclassify under Home & kitchenware in taxonomy; 2026 Moolman Waterpas highlights centre return.',
  },
  {
    dossierId: 'NM-068',
    name: 'Absolutely Water',
    directoryCategory: 'Speciality food',
    shopLabel: '22',
    publishedPhone: '010 880 8675',
    profile: 'Drinking water and related products',
  },
  {
    dossierId: 'NM-069',
    name: 'Bruchs Biltong',
    directoryCategory: 'Speciality food',
    shopLabel: '31A',
    publishedPhone: '083 227 4842',
    profile: 'Biltong and dried meat snacks',
  },
  {
    dossierId: 'NM-070',
    name: 'Flour & Faith Home Industry',
    directoryCategory: 'Speciality food',
    shopLabel: '35',
    publishedPhone: '011 907 0088',
    profile: 'Home-industry baked goods and food products',
  },
  {
    dossierId: 'NM-071',
    name: 'Mr Price Sport',
    directoryCategory: 'Sports & outdoor',
    shopLabel: '38',
    publishedPhone: '087 754 2895',
    profile: 'Sports apparel and equipment',
    officialProfileUrl: 'https://www.mallatnewmarket.co.za/store/mr-price-sport',
  },
  {
    dossierId: 'NM-072',
    name: 'Outdoor Warehouse',
    directoryCategory: 'Sports & outdoor',
    shopLabel: '25',
    publishedPhone: '011 907 5511',
    profile: 'Camping and outdoor equipment',
    officialProfileUrl: 'https://www.outdoorwarehouse.co.za/store/outdoor-warehouse-alberton',
  },
];

export const NEWMARKET_PRIORITY_ANCHORS_8: PriorityAnchorProfile[] = [
  {
    dossierId: 'NM-042',
    name: 'Checkers Hyper',
    shopLabel: 'Shop 11',
    category: 'Groceries & department stores',
    shopperRole: 'Primary routine grocery & general merchandise draw driving weekly footfall.',
    digitalProposal: 'Grocery campaign landing pages, verified branch hours & nearby services; Medirite (Shop 11) and Liquor (Shop 21) linked separately.',
    officialProfileUrl: 'https://www.mallatnewmarket.co.za/store/checkers-hyper',
    previewAssetPath: '/images/newmarket-atrium-hero.jpg',
    operationalNote: 'Verify co-location links between Shop 11 Hyper & Checkers Medirite pharmacy.',
  },
  {
    dossierId: 'NM-043',
    name: "Food Lover's Market",
    shopLabel: 'Shop 8',
    category: 'Groceries & department stores',
    shopperRole: 'Fresh produce, bakery & speciality food theatre anchor.',
    digitalProposal: 'Seasonal fresh-produce features, recipe-led offers & cross-mall dining pairing.',
    officialProfileUrl: 'https://www.mallatnewmarket.co.za/store/food-lovers-market',
    previewAssetPath: '/images/newmarket-concourse-dusk.jpg',
  },
  {
    dossierId: 'NM-053',
    name: 'Builders Warehouse',
    shopLabel: 'Shop 2',
    category: 'Hardware & DIY',
    shopperRole: 'Regional DIY, hardware & home-improvement destination.',
    digitalProposal: 'Project category navigation, clinic workshops & store-approved trade yard wayfinding.',
    officialProfileUrl: 'https://www.mallatnewmarket.co.za/store/builders-warehouse',
    previewAssetPath: '/images/newmarket-atrium-hero.jpg',
  },
  {
    dossierId: 'NM-052',
    name: 'Virgin Active',
    shopLabel: 'Shop 1',
    category: 'Health, beauty & fitness',
    shopperRole: 'Recurring daily wellness & athletic member traffic.',
    digitalProposal: 'Gym-approved club links, early/late opening exceptions & dedicated entrance parking cues.',
    officialProfileUrl: 'https://www.mallatnewmarket.co.za/store/virgin-active',
    previewAssetPath: '/images/newmarket-court-activation.jpg',
    operationalNote: 'Gym hours differ from standard centre schedule (09:00–18:00).',
  },
  {
    dossierId: 'NM-046',
    name: 'Dis-Chem',
    shopLabel: 'Shop 9',
    category: 'Health, beauty & fitness',
    shopperRole: 'Dispensary, pharmacy & personal-care anchor near Gate 3.',
    digitalProposal: 'Public branch contact & directional routes; strictly exclude clinical records per POPIA.',
    officialProfileUrl: 'https://www.mallatnewmarket.co.za/store/dis-chem',
    previewAssetPath: '/images/newmarket-concourse-dusk.jpg',
    operationalNote: 'Current directory lists Shop 9; Aug 2024 brochure listed Shop 10.',
  },
  {
    dossierId: 'NM-055',
    name: 'Mr Price Home',
    shopLabel: 'Shop 59 (2,036 m²)',
    category: 'Home & furniture',
    shopperRole: 'Flagship homeware & interior décor anchor in former Decathlon box.',
    digitalProposal: 'Seasonal home lookbooks, flagship locator & cross-links with Yuppiechef, Rochester & Volpes.',
    officialProfileUrl: 'https://www.mallatnewmarket.co.za/store/mr-price-mrp-home',
    previewAssetPath: '/images/newmarket-court-activation.jpg',
    operationalNote: '2026 Moolman Waterpas confirms flagship opening in Shop 59.',
  },
  {
    dossierId: 'NM-025',
    name: 'Woolworths',
    shopLabel: 'Shop 63',
    category: 'Clothing & shoes',
    shopperRole: 'Curated apparel, beauty & lifestyle Edit format draw.',
    digitalProposal: 'Format-accurate clothing & lifestyle promotions without presuming a full food market.',
    officialProfileUrl: 'https://www.mallatnewmarket.co.za/store/woolworths',
    previewAssetPath: '/images/newmarket-atrium-hero.jpg',
    operationalNote: 'Identified as Edit format in brochure; full food hall unconfirmed.',
  },
  {
    dossierId: 'NM-044',
    name: 'Makro',
    shopLabel: 'Standalone Precinct',
    category: 'Groceries & department stores',
    shopperRole: 'Bulk wholesale & general merchandise draw within wider node.',
    digitalProposal: 'Cross-precinct discovery card clearly labelled outside indoor mall bays & GLA.',
    previewAssetPath: '/images/newmarket-concourse-dusk.jpg',
    operationalNote: 'Standalone precinct property excluded from indoor mall rent roll.',
  },
];

export const NEWMARKET_RECONCILIATION_LOG: ReconciliationEntry[] = [
  {
    id: 'REC-01',
    subject: 'Decathlon → Mr Price Home (Shop 59)',
    evidence: '2024 brochure & 2021 map show Decathlon at Shop 59; 2026 Moolman Waterpas reports flagship Mr Price Home (2,036 m²) occupies the premises.',
    requiredDecision: 'Retain Decathlon as historical occupancy only; map active Shop 59 to Mr Price Home.',
    severity: 'historical',
  },
  {
    id: 'REC-02',
    subject: 'Yuppiechef & Mr Price Home (Shop 37 vs 59)',
    evidence: '2024 brochure assigned Shop 37 to Mr Price Home; current directory & 2026 report list Yuppiechef at Shop 37 and Mr Price Home at Shop 59.',
    requiredDecision: 'Follow current directory provisional assignments; confirm exact CAD floorplan boundaries.',
    severity: 'conflict',
  },
  {
    id: 'REC-03',
    subject: 'Debonairs, Fishaways & Steers (1612/0002)',
    evidence: 'All three directory records share unit 1612/0002 and published line 011 907 2844.',
    requiredDecision: 'Keep physical unit ID separate from brand records so one QSR pad maps cleanly to 3 directory brands.',
    severity: 'co_location',
  },
  {
    id: 'REC-04',
    subject: 'Checkers Hyper & Medirite (Shop 11)',
    evidence: 'Both brands occupy Shop 11 with separate telephones (9970 vs 9980), while Checkers Liquor trades separately at Shop 21.',
    requiredDecision: 'Model Shop 11 parent-child / co-location linkage without duplicating physical GLA.',
    severity: 'co_location',
  },
  {
    id: 'REC-05',
    subject: 'Makro Standalone Precinct Boundary',
    evidence: 'Listed in Mall at Newmarket public directory (NM-044), yet Moolman identifies Makro as a standalone precinct property.',
    requiredDecision: 'Surface in Precinct Explorer with explicit non-mall GLA boundary.',
    severity: 'governance',
  },
  {
    id: 'REC-06',
    subject: 'Published GLA & Store Count Variance',
    evidence: 'Three published GLAs exist (42,488 m² website · 42,756 m² Moolman · 43,776.65 m² Aug 2024 brochure) and counts vary (66 · 69 · 72 rows).',
    requiredDecision: 'Preserve provenance tags per metric until management signs off the dated rent roll.',
    severity: 'governance',
  },
  {
    id: 'REC-07',
    subject: 'Dis-Chem (Shop 9 vs 10) & Spur (39–41 vs 41–42)',
    evidence: 'Current directory/legend place Dis-Chem at Shop 9 and Spur at 39–41; 2024 brochure & older drawings cite 10 and 41–42.',
    requiredDecision: 'Display current published directory shop numbers provisionally pending vector plan sign-off.',
    severity: 'conflict',
  },
  {
    id: 'REC-08',
    subject: 'Seattle Coffee (5–7 vs 8B) & Vodacom Repair (32 vs 32–33)',
    evidence: 'Directory records 5–7 and 32 respectively whereas archival maps show 8B and 32–33.',
    requiredDecision: 'Retain current published shop labels; verify physical frontage extents on site.',
    severity: 'conflict',
  },
  {
    id: 'REC-09',
    subject: 'Plumblink Plus (59A) & Popsicle Nail Bar (Not listed)',
    evidence: 'Directory omits shop numbers for both; inspected map legend notes Plumblink 59A while Popsicle is absent from legend.',
    requiredDecision: 'Store 59A as unapproved map candidate; keep unverified fields flagged before public launch.',
    severity: 'conflict',
  },
  {
    id: 'REC-10',
    subject: 'Milky Lane & Mugg & Bean Shared Telephone',
    evidence: 'Directory lists 011 869 8754 for both Milky Lane (Shop 43b) and Mugg & Bean (Shop 36).',
    requiredDecision: 'Confirm separate branch landlines with store managers during P1 tenant verification.',
    severity: 'co_location',
  },
  {
    id: 'REC-11',
    subject: 'General Manager Signatory Conflict',
    evidence: 'Current www About page names Farhaana Malahlela; older non-www page & 2024 brochure name Jamila Keshwar.',
    requiredDecision: 'Use Farhaana Malahlela & role mailbox gm@mallatnewmarket.co.za pending contract sign-off.',
    severity: 'governance',
  },
  {
    id: 'REC-12',
    subject: '10 Historic Entries Absent from Current Directory',
    evidence: 'Paul James Hair Dressing, Ackermans Woman, Ackermans Connect, Cartridge Depot, Westpack, Levingers, Simply School, Pizza Hut, Bakgat Biltong, Decathlon.',
    requiredDecision: 'Never auto-mark absent archival names as closed without management confirmation—may reflect rebrands or directory omissions.',
    severity: 'historical',
  },
];

export const NEWMARKET_HISTORIC_ABSENT_BRANDS = [
  'Paul James Hair Dressing',
  'Ackermans Woman',
  'Ackermans Connect',
  'Cartridge Depot',
  'Westpack',
  'Levingers',
  'Simply School',
  'Pizza Hut',
  'Bakgat Biltong',
  'Decathlon',
] as const;

export const NEWMARKET_EXHIBITION_BENCHMARKS = [
  {
    code: 'EX-01',
    court: 'Court 1 — Nedbank / Gate 1',
    dimensions: '4 m × 4 m',
    historicDailyZar: 1000,
    historicWeeklyZar: 4000,
    status: 'Aug 2024 Brochure Benchmark',
  },
  {
    code: 'EX-02',
    court: 'Court 2 — Dis-Chem / Gate 3',
    dimensions: '4 m × 4 m',
    historicDailyZar: 1600,
    historicWeeklyZar: 5000,
    status: 'Aug 2024 Brochure Benchmark',
  },
  {
    code: 'EX-03',
    court: 'Court 3 — Incredible Connection',
    dimensions: '4 m × 4 m',
    historicDailyZar: 1500,
    historicWeeklyZar: 4500,
    status: 'Aug 2024 Brochure Benchmark',
  },
  {
    code: 'EX-04',
    court: 'Court 4 — Central Concourse',
    dimensions: 'New layout pin',
    historicDailyZar: null,
    historicWeeklyZar: null,
    status: 'Shown on 2026 map; rates pending confirmation',
  },
] as const;

export const NEWMARKET_EXHIBITION_TERMS = [
  '4-day minimum booking duration (historical 2024 brochure policy)',
  'Full payment and signed exhibition contract required prior to confirmation',
  'After-hours setup and strike mandatory outside core trading hours',
  'Displays must remain staffed during trading hours with 1.5 m maximum display height',
  'Parking-lot solicitation and excessive amplified noise strictly prohibited',
] as const;

export const NEWMARKET_MAP_ACCESS_CODES = [
  { code: 'A', label: 'Main access via Voortrekker Road (historic map legend)' },
  { code: 'B', label: 'Heidelberg Road entrance' },
  { code: 'C', label: 'Ascot Road entrance' },
  { code: 'D', label: 'Ring Road East entrance' },
  { code: 'E', label: 'Ring Road West entrance' },
  { code: 'F', label: 'NuPay landmark (precinct node, not indoor entrance)' },
  { code: 'G', label: 'Netcare Alberton Hospital landmark (precinct node)' },
] as const;

export const NEWMARKET_VISUAL_REFERENCES: CuratedVisualReference[] = [
  {
    assetId: 'IMG-02',
    subject: 'Mall at Newmarket Exterior',
    directReferenceUrl: 'https://www.mallatnewmarket.co.za/images/slider3/LandingPagepicture49.jpeg',
    suggestedUse: 'Command hero & arrival orientation',
    localPreviewPath: '/images/newmarket-atrium-hero.jpg',
    rightsStatus: 'approval_required',
    verificationNote: 'Public website reference; local bundled photography rendered offline.',
  },
  {
    assetId: 'IMG-04',
    subject: 'Mugg & Bean Interior Pavilion',
    tenantDossierId: 'NM-033',
    directReferenceUrl: 'https://www.mallatnewmarket.co.za/images/slider/26-mug-n-bean.jpg',
    suggestedUse: 'Dining Terrace & Store NM-035 (Shop 36) showcase',
    localPreviewPath: '/images/newmarket-concourse-dusk.jpg',
    rightsStatus: 'approval_required',
    verificationNote: 'Verified official gallery lead; requires rights clearance before commercial CDN hosting.',
  },
  {
    assetId: 'IMG-05',
    subject: '2023 Refurbished Atrium Circulation',
    directReferenceUrl: 'https://images.caxton.co.za/wp-content/uploads/sites/35/2023/10/img3_07729-520x390.jpg',
    suggestedUse: 'Atrium activation & refurbishment archive',
    localPreviewPath: '/images/newmarket-court-activation.jpg',
    rightsStatus: 'editorial_permission_required',
    verificationNote: 'Editorial Alberton Record photo (2023); do not republish commercially without licence.',
  },
  {
    assetId: 'IMG-07',
    subject: 'Checkers Hyper Brand Reference',
    tenantDossierId: 'NM-042',
    directReferenceUrl: 'https://www.mallatnewmarket.co.za/images/store_checkers-hyper.jpg',
    suggestedUse: 'Grocery anchor directory card',
    localPreviewPath: '/images/newmarket-atrium-hero.jpg',
    rightsStatus: 'approval_required',
    verificationNote: 'Official directory brand tile; request transparent SVG (`NM-042-logo.svg`).',
  },
  {
    assetId: 'IMG-08',
    subject: 'Woolworths Edit Brand Reference',
    tenantDossierId: 'NM-025',
    directReferenceUrl: 'https://www.mallatnewmarket.co.za/images/Woolworths.jpg',
    suggestedUse: 'Fashion Edit anchor directory card',
    localPreviewPath: '/images/newmarket-concourse-dusk.jpg',
    rightsStatus: 'approval_required',
    verificationNote: 'Official directory brand tile; request storefront & transparent SVG (`NM-025-logo.svg`).',
  },
];

export const NEWMARKET_VALIDATION_CHECKLIST: ValidationChecklistItem[] = [
  {
    priority: 'P0',
    requirement: 'Dated approved tenant register with branch IDs, physical units, and active/closed status',
    owner: 'Centre Management / Leasing',
  },
  {
    priority: 'P0',
    requirement: 'As-built vector floorplan, public entrances (A–E), accessible routes & emergency exits',
    owner: 'Facilities / Centre Management',
  },
  {
    priority: 'P0',
    requirement: 'Licensed mall brand kit and approved store logo/photo bundle (`NM-XXX-logo.svg`)',
    owner: 'Marketing & Tenants',
  },
  {
    priority: 'P0',
    requirement: 'Confirm authorised GM signatory, legal entity schedule & POPIA data controller',
    owner: 'Management / Property Partners',
  },
  {
    priority: 'P1',
    requirement: 'Store-specific hours, branch emails, contact consent & official external URLs',
    owner: 'Store Managers / Tenants',
  },
  {
    priority: 'P1',
    requirement: 'Confirmed Courts 1–4 exhibition rate card, VAT treatment, power points & booking calendar',
    owner: 'Exhibitions Manager',
  },
  {
    priority: 'P2',
    requirement: 'Authorised footfall counters, historical campaign outcomes & aggregate turnover feeds',
    owner: 'Management / Finance Owners',
  },
];

export function computeDirectoryCategoryBreakdown(
  entries: DossierPublicStoreEntry[] = NEWMARKET_PUBLIC_DIRECTORY_72
): DirectoryCategoryBreakdown[] {
  const total = entries.length || 1;
  const counts = new Map<string, number>();
  for (const item of entries) {
    counts.set(item.directoryCategory, (counts.get(item.directoryCategory) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([category, count]) => ({
      category,
      count,
      sharePct: Number(((count / total) * 100).toFixed(1)),
    }))
    .sort((a, b) => b.count - a.count || a.category.localeCompare(b.category));
}

export function findDossierEntryById(dossierId?: string | null): DossierPublicStoreEntry | null {
  if (!dossierId) return null;
  return NEWMARKET_PUBLIC_DIRECTORY_72.find((e) => e.dossierId === dossierId) ?? null;
}

export function findAnchorProfileByDossierId(dossierId?: string | null): PriorityAnchorProfile | null {
  if (!dossierId) return null;
  return NEWMARKET_PRIORITY_ANCHORS_8.find((a) => a.dossierId === dossierId) ?? null;
}
