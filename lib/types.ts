export type RoleId =
  | 'centre_manager'
  | 'store_manager'
  | 'marketing_lead'
  | 'facilities_lead'
  | 'contractor'
  | 'finance_reviewer'
  | 'leasing_officer'
  | 'security_officer'
  | 'executive';

export interface DemoUser {
  id: string;
  name: string;
  role: RoleId;
  roleLabel: string;
  title: string;
  email: string;
  phone?: string;
  organization?: string;
  isPublishedLeader?: boolean;
  sourceNote?: string;
  propertyIds: string[];
  occupancyId?: string;
  contractorId?: string;
  department: string;
  scopeSummary: string;
}

export interface Property {
  id: string;
  slug: string;
  name: string;
  suburb: string;
  city: string;
  timezone: 'Africa/Johannesburg';
  currency: 'ZAR';
  totalGlaSqm: number;
  isFlagshipDemo: boolean;
  description: string;
  address?: string;
  gps?: string;
  precinctSizeHa?: number;
  openedDate?: string;
  refurbishedDate?: string;
  parkingBays?: number;
  tradingHoursSummary?: string;
  receptionPhone?: string;
  websiteUrl?: string;
  managementSummary?: string;
}

export type UnitType = 'anchor' | 'line_shop' | 'dining' | 'service' | 'bank' | 'kiosk';
export type UnitStatus = 'operational' | 'under_fitout' | 'maintenance_hold';
export type MallZone = 'North Anchor Wing' | 'Central Atrium' | 'Fashion Promenade' | 'Dining Terrace' | 'Services & Banking' | 'South Anchor Wing';

export interface MapRect {
  x: number;
  y: number;
  w: number;
  h: number;
  wing: MallZone;
}

export interface Unit {
  id: string;
  propertyId: string;
  unitCode: string;
  zone: MallZone;
  floorLevel: 'Ground Level';
  areaSqm: number;
  unitType: UnitType;
  status: UnitStatus;
  mapRect: MapRect;
  rentable: boolean;
}

export type RetailCategory =
  | 'Grocery & Anchor'
  | 'Fashion & Apparel'
  | 'Dining & Coffee'
  | 'Health & Beauty'
  | 'Electronics & Tech'
  | 'Home & Lifestyle'
  | 'Banking & Services'
  | 'Specialty & Kiosk';

export interface RetailerContact {
  id: string;
  name: string;
  role: string;
  email: string;
  phoneMasked: string;
  isPrimary: boolean;
}

export interface Retailer {
  id: string;
  displayName: string;
  category: RetailCategory;
  monogram: string;
  accentHex: string;
  tagline: string;
  isFictionalDemo: boolean;
  dossierId?: string;
  publicUnitLabel?: string;
  publicPhone?: string;
  sharedBrands?: string[];
  officialProfileUrl?: string;
  reconciliationNote?: string;
}

export type OccupancyStatus = 'active' | 'ended' | 'pending_open';

export interface Occupancy {
  id: string;
  propertyId: string;
  unitId: string;
  retailerId: string;
  activeFrom: string; // YYYY-MM-DD
  activeTo: string;   // YYYY-MM-DD
  tradingStatus: OccupancyStatus;
  reportingRequired: boolean;
  leaseRefId: string;
  contacts: RetailerContact[];
  monthlyBaseRentEstimateCents: number; // demo synthetic reference only
  version: number;
}

export type TicketStatus =
  | 'submitted'
  | 'triaged'
  | 'assigned'
  | 'in_progress'
  | 'awaiting_verification'
  | 'resolved'
  | 'reopened'
  | 'cancelled';

export type TicketPriority = 'low' | 'medium' | 'high' | 'urgent';
export type TicketCategory = 'Plumbing' | 'Electrical' | 'HVAC' | 'Shopfront & Glazing' | 'Signage' | 'Cleaning & Common Area' | 'Fire & Safety';

export interface TicketEvent {
  id: string;
  occurredAt: string;
  actorName: string;
  actorRole: string;
  fromStatus: TicketStatus | null;
  toStatus: TicketStatus;
  note: string;
}

export interface Contractor {
  id: string;
  companyName: string;
  trade: string;
  leadName: string;
  email: string;
  status: 'approved' | 'standby';
}

export interface MaintenanceTicket {
  id: string;
  ticketNumber: string;
  propertyId: string;
  unitId: string | null;
  occupancyId: string | null;
  locationLabel: string;
  title: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  reporterName: string;
  reporterRole: RoleId;
  createdAt: string;
  updatedAt: string;
  slaDueAt: string;
  assignedContractorId: string | null;
  photoPreviewUrl?: string;
  completionNotes?: string;
  completionEvidenceUrl?: string;
  version: number;
  events: TicketEvent[];
}

export type CampaignStatus = 'draft' | 'open' | 'review' | 'ready' | 'published' | 'completed';
export type InvitationResponse = 'invited' | 'accepted' | 'declined' | 'submitted';
export type SubmissionReviewStatus = 'draft' | 'submitted' | 'changes_requested' | 'approved' | 'rejected';

export interface CampaignSubmission {
  id: string;
  campaignId: string;
  occupancyId: string;
  retailerName: string;
  unitCode: string;
  revision: number;
  offerHeadline: string;
  offerDetails: string;
  artworkLabel: string;
  artworkColor: string;
  channels: string[];
  reviewStatus: SubmissionReviewStatus;
  reviewerNote?: string;
  submittedAt: string;
  reviewedAt?: string;
}

export interface CampaignInvitation {
  occupancyId: string;
  retailerName: string;
  unitCode: string;
  response: InvitationResponse;
  invitedAt: string;
}

export interface Campaign {
  id: string;
  propertyId: string;
  name: string;
  seasonTag: string;
  brief: string;
  startDate: string;
  endDate: string;
  submissionDeadline: string;
  channels: string[];
  status: CampaignStatus;
  accentHex: string;
  invitations: CampaignInvitation[];
  submissions: CampaignSubmission[];
}

export type AudienceType = 'all_tenants' | 'category' | 'selected_units';

export interface AnnouncementReceipt {
  occupancyId: string;
  retailerName: string;
  unitCode: string;
  readAt: string | null;
  acknowledgedAt: string | null;
}

export interface Announcement {
  id: string;
  propertyId: string;
  title: string;
  body: string;
  category: 'Operations' | 'Trading Hours' | 'Marketing' | 'Facilities Shutdown' | 'Compliance';
  audienceType: AudienceType;
  audienceFilterLabel: string;
  requiresAcknowledgement: boolean;
  ackDeadline?: string;
  status: 'draft' | 'published';
  publishedAt?: string;
  authorName: string;
  version: number;
  receipts: AnnouncementReceipt[];
}

export interface ExhibitionSpace {
  id: string;
  propertyId: string;
  code: string;
  name: string;
  zone: MallZone;
  dimensionsM: string;
  areaSqm: number;
  powerSupply: string;
  permittedUses: string[];
  indicativeDailyRateCents: number;
  mapRect: { x: number; y: number; w: number; h: number };
}

export type BookingStatus = 'requested' | 'provisional_hold' | 'approved' | 'confirmed' | 'completed' | 'rejected' | 'cancelled';

export interface ExhibitionBooking {
  id: string;
  propertyId: string;
  spaceId: string;
  applicantCompany: string;
  contactName: string;
  contactEmail: string;
  activationTitle: string;
  startDate: string; // YYYY-MM-DD inclusive
  endDate: string;   // YYYY-MM-DD exclusive or inclusive business day (we treat [startDate, endDate] inclusive for daily court bookings)
  status: BookingStatus;
  quoteAmountCents: number;
  paymentRefStatus: 'pending' | 'invoiced' | 'paid_manual_ref';
  notes: string;
  createdAt: string;
  version: number;
}

export type SalesReturnStatus = 'missing' | 'draft' | 'submitted' | 'changes_requested' | 'approved' | 'rejected';

export interface SalesReturn {
  id: string;
  propertyId: string;
  periodId: string;
  occupancyId: string;
  retailerName: string;
  unitCode: string;
  category: RetailCategory;
  areaSqm: number;
  revision: number;
  amountCents: number | null; // null when missing; 0 when explicitly reported zero!
  vatBasis: 'excl_vat' | 'incl_vat';
  status: SalesReturnStatus;
  submittedAt?: string;
  reviewedAt?: string;
  reviewerNote?: string;
  version: number;
}

export interface ReportingPeriod {
  id: string;
  propertyId: string;
  monthKey: string; // YYYY-MM
  label: string;    // November 2026
  deadline: string;
  status: 'open' | 'closed';
  footfallTotal: number;
  footfallCoveragePct: number;
}

export interface ComplianceCertificate {
  id: string;
  propertyId: string;
  occupancyId: string;
  retailerName: string;
  unitCode: string;
  docType: 'Public Liability Insurance' | 'Electrical COC' | 'Food Hygiene Certificate' | 'Fire Safety Clearance' | 'Gas Compliance';
  issuer: string;
  effectiveDate: string;
  expiryDate: string;
  status: 'valid' | 'expiring_soon' | 'expired' | 'pending_review';
  lastReviewedBy?: string;
}

export interface SecurityIncident {
  id: string;
  propertyId: string;
  referenceCode: string;
  title: string;
  zone: MallZone;
  severity: 'low' | 'medium' | 'elevated';
  status: 'logged' | 'under_review' | 'escalated_external' | 'closed';
  occurredAt: string;
  summary: string;
  reportedBy: string;
}

export interface ContractorAccessRequest {
  id: string;
  propertyId: string;
  contractorCompany: string;
  linkedTicketNumber?: string;
  workZone: string;
  requestedDate: string;
  windowHours: string;
  status: 'pending' | 'approved' | 'denied';
  reviewedBy?: string;
}

export interface DocumentItem {
  id: string;
  propertyId: string;
  title: string;
  category: 'Operations Manuals' | 'Tenant Policies' | 'Compliance Templates' | 'Campaign Kits' | 'Lease References';
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  scanStatus: 'clean' | 'quarantined' | 'pending_scan';
  uploadedBy: string;
  uploadedAt: string;
  visibility: 'all_tenants' | 'management_only' | 'finance_leasing';
  previewDataUrl?: string;
}

export interface NotificationItem {
  id: string;
  propertyId: string;
  title: string;
  description: string;
  targetRoles: RoleId[];
  targetOccupancyId?: string;
  targetContractorId?: string;
  autoSource?: 'maintenance_sla';
  ticketId?: string;
  slaBucket?: 'overdue' | 'critical_soon' | 'warning_soon';
  linkHref: string;
  createdAt: string;
  read: boolean;
  severity: 'info' | 'warning' | 'urgent';
}

export interface ActivityEvent {
  id: string;
  propertyId: string;
  occurredAt: string;
  actorName: string;
  actorRole: string;
  module: 'maintenance' | 'tenants' | 'campaigns' | 'notices' | 'exhibitions' | 'reporting' | 'compliance' | 'security' | 'documents';
  summary: string;
  entityRef?: string;
  restricted?: boolean;
}

export interface AppState {
  schemaVersion: number;
  demoClockIso: string; // 2026-11-26T09:15:00+02:00
  activePropertyId: string;
  activeUserId: string;
  guidedStep: number | null;
  properties: Property[];
  users: DemoUser[];
  units: Unit[];
  retailers: Retailer[];
  occupancies: Occupancy[];
  contractors: Contractor[];
  tickets: MaintenanceTicket[];
  campaigns: Campaign[];
  announcements: Announcement[];
  exhibitionSpaces: ExhibitionSpace[];
  exhibitionBookings: ExhibitionBooking[];
  reportingPeriods: ReportingPeriod[];
  salesReturns: SalesReturn[];
  complianceCerts: ComplianceCertificate[];
  securityIncidents: SecurityIncident[];
  accessRequests: ContractorAccessRequest[];
  documents: DocumentItem[];
  notifications: NotificationItem[];
  activities: ActivityEvent[];
}
