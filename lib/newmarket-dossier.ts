export interface DossierPublicStoreEntry {
  dossierId: string;
  name: string;
  directoryCategory: string;
  shopLabel: string;
  publishedPhone: string;
  profile: string;
  officialProfileUrl?: string;
  reconciliationNote?: string;
}

export interface DossierContact {
  role: string;
  name: string;
  phone: string;
  email: string;
  scope: string;
}

export interface PrecinctDestination {
  name: string;
  role: string;
  separationNote: string;
}

export const NEWMARKET_PROPERTY_FACTS = {
  officialName: 'Mall at Newmarket',
  suburb: 'Newmarket Park, Alberton',
  region: 'Gauteng, South Africa',
  address: 'Corner of Heidelberg Road and Ring Road East, Newmarket Park, Alberton',
  gpsDisplay: '26°16′43.28″ S, 28°07′43.31″ E',
  coordinates: { lat: -26.278689, lng: 28.128697 },
  openedDate: '22 October 2015',
  expandedDate: '28 September 2023 (+2,000 m² refurbishment)',
  publishedGlaSqm: 43776.65,
  websiteGlaSqm: 42488,
  precinctLandHa: 77.3,
  freeParkingBays: 1803,
  directoryEntriesCount: 72,
  mappedPhysicalUnits: 66,
  receptionPhone: '011 907 1000',
  websiteUrl: 'https://www.mallatnewmarket.co.za/',
  directoryUrl: 'https://www.mallatnewmarket.co.za/newmarket-mall-store-directory',
  moolmanUrl: 'https://moolmangroup.co.za/portfolio/mall-at-newmarket/',
  precinctUrl: 'https://www.newmarket.co.za/',
  developmentPartners: 'Moolman Group · Rejem Property Development · Nedbank Property Partners (Linton Projects)',
  tradingHours: [
    { days: 'Monday – Friday', hours: '09:00 – 18:00' },
    { days: 'Saturday', hours: '09:00 – 17:00' },
    { days: 'Sunday & Public Holidays', hours: '09:00 – 15:00' },
  ],
} as const;

export const NEWMARKET_MANAGEMENT_CONTACTS: DossierContact[] = [
  {
    role: 'General Manager',
    name: 'Farhaana Malahlela',
    phone: '011 907 1000',
    email: 'gm@mallatnewmarket.co.za',
    scope: 'Centre Management (official website directory)',
  },
  {
    role: 'Marketing Manager',
    name: 'Sihle Makama',
    phone: '079 695 1055',
    email: 'marketing@mallatnewmarket.co.za',
    scope: 'Campaigns, tenant promotions & centre marketing',
  },
  {
    role: 'Exhibitions Manager',
    name: 'Yvette Pheko',
    phone: '011 907 1000',
    email: 'reception@mallatnewmarket.co.za',
    scope: 'Promotional courts 1–4 & activations',
  },
  {
    role: 'Property & Leasing',
    name: 'Hennie van Staden',
    phone: '083 534 1253',
    email: 'hennie@moolmangroup.co.za',
    scope: 'Moolman Group leasing & tenant enquiries',
  },
];

export const NEWMARKET_PRECINCT_DESTINATIONS: PrecinctDestination[] = [
  {
    name: 'Town Square at Newmarket',
    role: 'Separate lifestyle retail centre (~35,000 m²)',
    separationNote: 'Distinct property boundary & lease schedule',
  },
  {
    name: 'Makro at Newmarket',
    role: 'Standalone bulk-retail destination',
    separationNote: 'Listed in public directory; separate standalone property',
  },
  {
    name: 'Netcare Alberton Hospital & MediMix',
    role: 'Healthcare & medical suites destination',
    separationNote: 'Adjacent healthcare node on Newmarket Park site',
  },
  {
    name: 'Leroy Merlin Alberton',
    role: 'Home improvement destination (opened 1 Apr 2026)',
    separationNote: 'Separately located within broader Newmarket node',
  },
  {
    name: 'Pegasus · NuPay · CMH Toyota · Jonsson Workwear',
    role: 'Mixed-use commercial & automotive precinct pads',
    separationNote: 'Neighbouring commercial developments',
  },
];

export const NEWMARKET_PUBLIC_DIRECTORY_72: DossierPublicStoreEntry[] = [
  { dossierId: 'NM-001', name: 'CellC', directoryCategory: 'Technology & communications', shopLabel: '20A', publishedPhone: '061 818 6431', profile: 'Mobile connectivity, devices and airtime', officialProfileUrl: 'https://www.mallatnewmarket.co.za/store/cellc' },
  { dossierId: 'NM-002', name: 'Incredible Connection', directoryCategory: 'Technology & communications', shopLabel: '16-18', publishedPhone: '011 907 0270', profile: 'Computers, consumer electronics and accessories' },
  { dossierId: 'NM-003', name: 'MTN', directoryCategory: 'Technology & communications', shopLabel: '45', publishedPhone: '011 907 0368', profile: 'Mobile network, devices and connectivity' },
  { dossierId: 'NM-004', name: 'Remax', directoryCategory: 'Technology & communications', shopLabel: '20', publishedPhone: '076 746 4887', profile: 'Property sales and real estate services' },
  { dossierId: 'NM-005', name: 'Telkom', directoryCategory: 'Technology & communications', shopLabel: '22A', publishedPhone: '010 216 9297', profile: 'Telecommunications and connectivity' },
  { dossierId: 'NM-006', name: 'The Cellhub', directoryCategory: 'Technology & communications', shopLabel: '58', publishedPhone: '060 401 0604', profile: 'Mobile devices and accessories' },
  { dossierId: 'NM-007', name: 'Vodacom Repair Store', directoryCategory: 'Technology & communications', shopLabel: '32', publishedPhone: '011 907 8888 / 011 869 1111', profile: 'Mobile device support and repairs' },
  { dossierId: 'NM-008', name: 'ABSA and ATMs', directoryCategory: 'Banking & finance', shopLabel: '46-47', publishedPhone: '011 724 9920', profile: 'Retail banking and ATM access' },
  { dossierId: 'NM-009', name: 'African Bank', directoryCategory: 'Banking & finance', shopLabel: '12B', publishedPhone: '011 907 0345', profile: 'Banking and financial services' },
  { dossierId: 'NM-010', name: 'Capitec and ATM', directoryCategory: 'Banking & finance', shopLabel: '14', publishedPhone: '087 756 0000', profile: 'Retail banking and ATM access' },
  { dossierId: 'NM-011', name: 'FNB and ATMs', directoryCategory: 'Banking & finance', shopLabel: '19', publishedPhone: '087 345 7600', profile: 'Retail banking and ATM access' },
  { dossierId: 'NM-012', name: 'Nedbank and ATMs', directoryCategory: 'Banking & finance', shopLabel: '23', publishedPhone: '0800 555 111', profile: 'Retail banking and ATM access' },
  { dossierId: 'NM-013', name: 'Standard Bank', directoryCategory: 'Banking & finance', shopLabel: '55', publishedPhone: '0860 123 3000', profile: 'Retail banking' },
  { dossierId: 'NM-014', name: 'Bargain Books', directoryCategory: 'Books & stationery', shopLabel: '48', publishedPhone: '010 753 1771', profile: 'Books and reading gifts' },
  { dossierId: 'NM-015', name: 'Bidvest Waltons', directoryCategory: 'Books & stationery', shopLabel: '54', publishedPhone: '011 907 2223', profile: 'Stationery, office and school supplies' },
  { dossierId: 'NM-016', name: 'WeBuyCars', directoryCategory: 'Automotive', shopLabel: 'Parking Lot Pod', publishedPhone: '066 289 0649', profile: 'Vehicle buying service point; external pod' },
  { dossierId: 'NM-017', name: 'Eagle Clothing', directoryCategory: 'Clothing & shoes', shopLabel: '44', publishedPhone: '011 907 0419', profile: 'Apparel, including size-inclusive fashion' },
  { dossierId: 'NM-018', name: 'Miladys', directoryCategory: 'Clothing & shoes', shopLabel: '34', publishedPhone: '087 754 1737', profile: "Women's fashion" },
  { dossierId: 'NM-019', name: 'Mr Price Clothing', directoryCategory: 'Clothing & shoes', shopLabel: '61', publishedPhone: '087 754 1682', profile: 'Value fashion and apparel' },
  { dossierId: 'NM-020', name: 'PEP', directoryCategory: 'Clothing & shoes', shopLabel: '3', publishedPhone: '010 216 9850', profile: 'Value apparel and everyday essentials' },
  { dossierId: 'NM-021', name: 'Pick n Pay Clothing', directoryCategory: 'Clothing & shoes', shopLabel: '62', publishedPhone: '011 907 0021', profile: 'Everyday clothing and basics' },
  { dossierId: 'NM-022', name: 'Refinery', directoryCategory: 'Clothing & shoes', shopLabel: '12A', publishedPhone: '010 216 9044', profile: 'Casual fashion and apparel' },
  { dossierId: 'NM-023', name: 'Senqu', directoryCategory: 'Clothing & shoes', shopLabel: '15A', publishedPhone: '087 292 4062', profile: 'Casual and outdoor-inspired apparel' },
  { dossierId: 'NM-024', name: 'Uniq', directoryCategory: 'Clothing & shoes', shopLabel: '60', publishedPhone: '011 724 7870', profile: 'Contemporary everyday basics' },
  { dossierId: 'NM-025', name: 'Woolworths', directoryCategory: 'Clothing & shoes', shopLabel: '63', publishedPhone: '011 861 6170', profile: 'Fashion and lifestyle (Edit format)', officialProfileUrl: 'https://www.mallatnewmarket.co.za/store/woolworths' },
  { dossierId: 'NM-026', name: 'Bag Square', directoryCategory: 'Fashion accessories & jewellery', shopLabel: '24A', publishedPhone: '083 288 8999', profile: 'Bags and accessories' },
  { dossierId: 'NM-027', name: 'La-Ve Jewellery', directoryCategory: 'Fashion accessories & jewellery', shopLabel: '35A', publishedPhone: '072 500 9817', profile: 'Jewellery and accessories' },
  { dossierId: 'NM-028', name: 'Burger King', directoryCategory: 'Restaurants & takeaways', shopLabel: '1611/0002', publishedPhone: '021 417 5874', profile: 'Burgers and quick-service dining (drive-through)' },
  { dossierId: 'NM-029', name: 'Debonairs Pizza', directoryCategory: 'Restaurants & takeaways', shopLabel: '1612/0002', publishedPhone: '011 907 2844', profile: 'Pizza takeaway and delivery brand', reconciliationNote: 'Shares unit 1612/0002 and phone with Fishaways and Steers.' },
  { dossierId: 'NM-030', name: 'Fishaways', directoryCategory: 'Restaurants & takeaways', shopLabel: '1612/0002', publishedPhone: '011 907 2844', profile: 'Seafood quick-service dining', reconciliationNote: 'Shares unit 1612/0002 with Debonairs Pizza and Steers.' },
  { dossierId: 'NM-031', name: 'KFC', directoryCategory: 'Restaurants & takeaways', shopLabel: '1611/0001', publishedPhone: '087 055 0876', profile: 'Chicken quick-service dining (drive-through)' },
  { dossierId: 'NM-032', name: 'Milky Lane', directoryCategory: 'Restaurants & takeaways', shopLabel: '43b', publishedPhone: '011 869 8754', profile: 'Ice cream and desserts' },
  { dossierId: 'NM-033', name: 'Mugg and Bean', directoryCategory: 'Restaurants & takeaways', shopLabel: '36', publishedPhone: '011 869 8754', profile: 'Café, meals and coffee' },
  { dossierId: 'NM-034', name: "Nando's", directoryCategory: 'Restaurants & takeaways', shopLabel: '1612/0001', publishedPhone: '010 216 9149', profile: 'Flame-grilled chicken dining' },
  { dossierId: 'NM-035', name: 'Panarottis', directoryCategory: 'Restaurants & takeaways', shopLabel: '43', publishedPhone: '011 907 5258', profile: 'Pizza, pasta and family dining' },
  { dossierId: 'NM-036', name: 'RocoMamas', directoryCategory: 'Restaurants & takeaways', shopLabel: '28', publishedPhone: '011 907 5453', profile: 'Burgers and casual dining' },
  { dossierId: 'NM-037', name: 'Romans Pizza', directoryCategory: 'Restaurants & takeaways', shopLabel: '29', publishedPhone: '010 023 0792', profile: 'Pizza takeaway' },
  { dossierId: 'NM-038', name: 'Seattle Coffee Company', directoryCategory: 'Restaurants & takeaways', shopLabel: '5-7', publishedPhone: '010 593 0815', profile: 'Speciality coffee and café service' },
  { dossierId: 'NM-039', name: 'Spur', directoryCategory: 'Restaurants & takeaways', shopLabel: '39-41', publishedPhone: '011 869 5371', profile: 'Family steakhouse dining' },
  { dossierId: 'NM-040', name: 'Steers', directoryCategory: 'Restaurants & takeaways', shopLabel: '1612/0002', publishedPhone: '011 907 2844', profile: 'Burgers and quick-service meals', reconciliationNote: 'Shares unit 1612/0002 with Debonairs Pizza and Fishaways.' },
  { dossierId: 'NM-041', name: 'Wimpy', directoryCategory: 'Restaurants & takeaways', shopLabel: '30', publishedPhone: '011 907 0217', profile: 'Casual dining and breakfast' },
  { dossierId: 'NM-042', name: 'Checkers Hyper', directoryCategory: 'Groceries & department stores', shopLabel: '11', publishedPhone: '011 724 9970', profile: 'Large supermarket and household goods anchor', officialProfileUrl: 'https://www.mallatnewmarket.co.za/store/checkers-hyper' },
  { dossierId: 'NM-043', name: 'Food Lovers Market', directoryCategory: 'Groceries & department stores', shopLabel: '8', publishedPhone: '011 907 0191', profile: 'Fresh produce and grocery anchor', officialProfileUrl: 'https://www.mallatnewmarket.co.za/store/food-lovers-market' },
  { dossierId: 'NM-044', name: 'Makro', directoryCategory: 'Groceries & department stores', shopLabel: 'Not listed (Precinct)', publishedPhone: '010 593 7241', profile: 'Bulk retail and general merchandise; standalone precinct property', reconciliationNote: 'Standalone precinct destination outside indoor mall GLA.' },
  { dossierId: 'NM-045', name: 'Checkers Medirite', directoryCategory: 'Health, beauty & fitness', shopLabel: '11', publishedPhone: '011 724 9980', profile: 'Pharmacy service within Checkers Hyper', reconciliationNote: 'Co-located within Shop 11 (Checkers Hyper).' },
  { dossierId: 'NM-046', name: 'Dis-Chem', directoryCategory: 'Health, beauty & fitness', shopLabel: '9', publishedPhone: '010 003 9993 / 010 003 9994', profile: 'Pharmacy, health and beauty anchor', officialProfileUrl: 'https://www.mallatnewmarket.co.za/store/dis-chem' },
  { dossierId: 'NM-047', name: 'Icare Optometrist', directoryCategory: 'Health, beauty & fitness', shopLabel: '51', publishedPhone: '011 907 0202', profile: 'Optometry and eyewear' },
  { dossierId: 'NM-048', name: 'IV Bar', directoryCategory: 'Health, beauty & fitness', shopLabel: '24', publishedPhone: '010 443 3981', profile: 'IV wellness services' },
  { dossierId: 'NM-049', name: "Jamal's Moroccan Barber", directoryCategory: 'Health, beauty & fitness', shopLabel: '12', publishedPhone: '061 118 1248', profile: 'Barber and grooming services' },
  { dossierId: 'NM-050', name: "Osman's Optical", directoryCategory: 'Health, beauty & fitness', shopLabel: '31', publishedPhone: '084 451 1912', profile: 'Optical and eyewear services' },
  { dossierId: 'NM-051', name: 'Popsicle Nail Bar', directoryCategory: 'Health, beauty & fitness', shopLabel: 'Not listed', publishedPhone: '078 307 9193', profile: 'Nail and beauty services' },
  { dossierId: 'NM-052', name: 'Virgin Active', directoryCategory: 'Health, beauty & fitness', shopLabel: '1', publishedPhone: '011 869 1515', profile: 'Fitness club anchor', officialProfileUrl: 'https://www.mallatnewmarket.co.za/store/virgin-active' },
  { dossierId: 'NM-053', name: 'Builders Warehouse', directoryCategory: 'Hardware & DIY', shopLabel: '2', publishedPhone: '010 594 2012', profile: 'Building materials, home improvement and DIY anchor', officialProfileUrl: 'https://www.mallatnewmarket.co.za/store/builders-warehouse' },
  { dossierId: 'NM-054', name: 'Plumblink Plus', directoryCategory: 'Hardware & DIY', shopLabel: '59A (Map legend)', publishedPhone: '087 285 0365', profile: 'Plumbing products and supplies' },
  { dossierId: 'NM-055', name: 'Mr Price Home', directoryCategory: 'Home & furniture', shopLabel: '59', publishedPhone: '087 754 2892', profile: 'Homeware, furnishings and décor flagship (2,036 m²)', officialProfileUrl: 'https://www.mallatnewmarket.co.za/store/mr-price-mrp-home', reconciliationNote: '2026 Moolman Waterpas reports relocation to former Decathlon Shop 59.' },
  { dossierId: 'NM-056', name: 'Rochester', directoryCategory: 'Home & furniture', shopLabel: '4', publishedPhone: '010 133 0955 / 010 133 0956', profile: 'Furniture and home furnishings' },
  { dossierId: 'NM-057', name: 'Sheet Street', directoryCategory: 'Home & furniture', shopLabel: '34A', publishedPhone: '087 754 1643', profile: 'Bedding, textiles and homeware' },
  { dossierId: 'NM-058', name: 'Volpes', directoryCategory: 'Home & furniture', shopLabel: '56', publishedPhone: '010 730 0256', profile: 'Bedding, linen and curtains' },
  { dossierId: 'NM-059', name: 'Checkers Liquor', directoryCategory: 'Liquor', shopLabel: '21', publishedPhone: '011 724 9970', profile: 'Age-restricted beverage retail' },
  { dossierId: 'NM-060', name: 'Bay Wash', directoryCategory: 'Services', shopLabel: 'Dedicated Wash Bay', publishedPhone: '071 479 5697', profile: 'Car wash and valet service' },
  { dossierId: 'NM-061', name: 'Cat Box Hyper', directoryCategory: 'Speciality', shopLabel: '52', publishedPhone: '011 869 1519', profile: 'Pet food and accessories' },
  { dossierId: 'NM-062', name: 'Goldrush Bingo', directoryCategory: 'Speciality', shopLabel: '26', publishedPhone: '011 017 0550', profile: 'Age-restricted gaming and entertainment' },
  { dossierId: 'NM-063', name: 'Q No More', directoryCategory: 'Speciality', shopLabel: 'Not listed', publishedPhone: '011 436 8013', profile: 'Service business (branch offering to confirm)' },
  { dossierId: 'NM-064', name: 'The Crazy Store', directoryCategory: 'Speciality', shopLabel: '19A', publishedPhone: '087 135 8953', profile: 'Value novelty, gifts and general goods' },
  { dossierId: 'NM-065', name: 'Verimark', directoryCategory: 'Speciality', shopLabel: '13', publishedPhone: '087 151 1547', profile: 'Household, fitness and lifestyle products', officialProfileUrl: 'https://www.verimark.co.za/store-locator/verimark-newmarket-mall/' },
  { dossierId: 'NM-066', name: 'Vuse', directoryCategory: 'Speciality', shopLabel: 'Kiosk', publishedPhone: '081 758 6214', profile: 'Age-restricted nicotine product kiosk' },
  { dossierId: 'NM-067', name: 'Yuppiechef', directoryCategory: 'Speciality', shopLabel: '37', publishedPhone: '021 702 4969', profile: 'Kitchenware and homeware', officialProfileUrl: 'https://www.mallatnewmarket.co.za/store/yuppiechef' },
  { dossierId: 'NM-068', name: 'Absolutely Water', directoryCategory: 'Speciality food', shopLabel: '22', publishedPhone: '010 880 8675', profile: 'Drinking water and related products' },
  { dossierId: 'NM-069', name: 'Bruchs Biltong', directoryCategory: 'Speciality food', shopLabel: '31A', publishedPhone: '083 227 4842', profile: 'Biltong and dried meat snacks' },
  { dossierId: 'NM-070', name: 'Flour & Faith Home Industry', directoryCategory: 'Speciality food', shopLabel: '35', publishedPhone: '011 907 0088', profile: 'Home-industry baked goods and food products' },
  { dossierId: 'NM-071', name: 'Mr Price Sport', directoryCategory: 'Sports & outdoor', shopLabel: '38', publishedPhone: '087 754 2895', profile: 'Sports apparel and equipment', officialProfileUrl: 'https://www.mallatnewmarket.co.za/store/mr-price-sport' },
  { dossierId: 'NM-072', name: 'Outdoor Warehouse', directoryCategory: 'Sports & outdoor', shopLabel: '25', publishedPhone: '011 907 5511', profile: 'Camping and outdoor equipment', officialProfileUrl: 'https://www.outdoorwarehouse.co.za/store/outdoor-warehouse-alberton' },
];
