import { can, formatSqm, formatZAR, type PropertyKPIs } from './domain';
import { NEWMARKET_MANAGEMENT_CONTACTS, NEWMARKET_PROPERTY_FACTS, type DossierContact } from './newmarket-dossier';
import type { DemoUser, RoleId } from './types';

export type AccessLevel = 'full' | 'scoped' | 'read_only' | 'restricted';

export interface CapabilityRow {
  id: string;
  domain: string;
  level: AccessLevel;
  levelLabel: string;
  detail: string;
}

export interface RoleDashboardMetric {
  label: string;
  value: string;
}

export interface RoleDashboardDescriptor {
  kicker: string;
  greetingPrefix: string;
  headlineName: string;
  summary: string;
  primaryCtaLabel: string;
  primaryCtaHref: string;
  secondaryCtaLabel: string;
  secondaryCtaHref: string;
  benchmarks: [RoleDashboardMetric, RoleDashboardMetric, RoleDashboardMetric];
  escalationNote: string;
}

export function partitionUsersByProvenance(users: DemoUser[]): {
  publishedLeadership: DemoUser[];
  operationalSandbox: DemoUser[];
} {
  return {
    publishedLeadership: users.filter((u) => u.isPublishedLeader === true),
    operationalSandbox: users.filter((u) => u.isPublishedLeader !== true),
  };
}

export function getUserCapabilitiesMatrix(user: DemoUser): CapabilityRow[] {
  const isStoreMgr = user.role === 'store_manager';
  const isContractor = user.role === 'contractor';

  const matrix: CapabilityRow[] = [
    {
      id: 'cap-command',
      domain: 'Command Centre & Live KPIs',
      level: can(user, 'view:command_centre') ? (can(user, 'view:portfolio') ? 'full' : 'full') : 'scoped',
      levelLabel: can(user, 'view:portfolio')
        ? 'Multi-Centre Executive'
        : can(user, 'view:command_centre')
        ? 'Centre Operational'
        : isStoreMgr
        ? 'Own Unit Only'
        : 'Assigned Jobs Only',
      detail: can(user, 'view:portfolio')
        ? 'Mall at Newmarket + portfolio rollup benchmarks'
        : can(user, 'view:command_centre')
        ? 'Mall at Newmarket (66 physical bays)'
        : 'Isolated portal home without peer KPIs',
    },
    {
      id: 'cap-tenants',
      domain: '66-Bay Registry & Map',
      level: can(user, 'edit:tenants')
        ? 'full'
        : can(user, 'view:tenants_all')
        ? 'read_only'
        : can(user, 'view:map')
        ? 'scoped'
        : 'restricted',
      levelLabel: can(user, 'edit:tenants')
        ? 'Read & Edit Registry'
        : can(user, 'view:tenants_all')
        ? 'Directory Read-Only'
        : can(user, 'view:map')
        ? 'Floorplan View Only'
        : 'Hidden (POPIA)',
      detail: can(user, 'edit:tenants')
        ? 'Assign units, edit leases, and close historical occupancies'
        : can(user, 'view:tenants_all')
        ? 'View store registry and floorplan without lease edits'
        : can(user, 'view:map')
        ? 'Locate unit footprint without peer tenant contacts'
        : 'No centre directory access',
    },
    {
      id: 'cap-maintenance',
      domain: 'Maintenance & SLA Workflow',
      level: can(user, 'verify:ticket')
        ? 'full'
        : can(user, 'work:ticket') || isStoreMgr || can(user, 'create:ticket')
        ? 'scoped'
        : 'restricted',
      levelLabel: can(user, 'verify:ticket')
        ? 'Triage, Assign & Verify'
        : can(user, 'work:ticket')
        ? 'Execute Assigned Orders'
        : can(user, 'create:ticket')
        ? isStoreMgr
          ? 'Log Own Unit Faults'
          : 'Report Site Faults'
        : 'Read-Only / Hidden',
      detail: can(user, 'verify:ticket')
        ? 'Full dispatch authority and post-repair sign-off'
        : can(user, 'work:ticket')
        ? 'Cannot reassign peers or verify own completion'
        : isStoreMgr
        ? 'Restricted strictly to unit NM-035 (Mugg & Bean)'
        : 'Site reporting only',
    },
    {
      id: 'cap-marketing',
      domain: 'Campaigns & Atrium Courts 1–4',
      level: can(user, 'manage:exhibitions') || can(user, 'create:campaign')
        ? 'full'
        : can(user, 'submit:campaign')
        ? 'scoped'
        : 'restricted',
      levelLabel: can(user, 'manage:exhibitions') && can(user, 'create:campaign')
        ? 'Full Studio & Courts'
        : can(user, 'manage:exhibitions')
        ? 'Courts 1–4 Approvals'
        : can(user, 'submit:campaign')
        ? 'Submit Store Offers'
        : user.role === 'executive'
        ? 'Executive Visibility'
        : 'No Studio Access',
      detail: can(user, 'manage:exhibitions')
        ? 'Approve promotional bookings EX-01 to EX-04 and artwork'
        : can(user, 'submit:campaign')
        ? 'Respond to Mall invitations and upload store specials'
        : 'Excluded from promotional creative workflows',
    },
    {
      id: 'cap-turnover',
      domain: 'Ex-VAT ZAR Turnover',
      level: can(user, 'review:turnover') || can(user, 'export:turnover')
        ? 'full'
        : can(user, 'view:confidential_turnover')
        ? 'read_only'
        : can(user, 'submit:turnover')
        ? 'scoped'
        : 'restricted',
      levelLabel: can(user, 'review:turnover')
        ? 'Audit, Approve & Export'
        : can(user, 'view:confidential_turnover')
        ? 'Executive Totals'
        : can(user, 'submit:turnover')
        ? 'Submit Own Monthly Return'
        : 'Strictly Hidden (POPIA)',
      detail: can(user, 'review:turnover')
        ? 'Audit missing vs R0 returns, request revisions, export ZAR CSV/PDF'
        : can(user, 'view:confidential_turnover')
        ? 'Authorised centre-level turnover visibility'
        : can(user, 'submit:turnover')
        ? 'Store-isolated monthly filing (peer store sales hidden)'
        : 'Raw tenant revenue figures masked across UI',
    },
    {
      id: 'cap-leasing',
      domain: 'Leasing & Statutory Compliance',
      level: can(user, 'view:leasing') && can(user, 'manage:compliance')
        ? 'full'
        : can(user, 'view:leasing')
        ? 'read_only'
        : isStoreMgr
        ? 'scoped'
        : 'restricted',
      levelLabel: can(user, 'manage:compliance')
        ? 'Full Lease & COC Governance'
        : can(user, 'view:leasing')
        ? 'Pipeline Read-Only'
        : isStoreMgr
        ? 'Upload Own Certificates'
        : 'Hidden',
      detail: can(user, 'manage:compliance')
        ? 'Review Insurance, Electrical COC, Fire & Hygiene renewals'
        : can(user, 'view:leasing')
        ? 'View expiry pipeline and vacancies'
        : isStoreMgr
        ? 'Submit own shop compliance renewals'
        : 'Restricted to Leasing & Centre Management',
    },
    {
      id: 'cap-security',
      domain: 'Security & Contractor Gate Clearances',
      level: can(user, 'manage:security')
        ? 'full'
        : can(user, 'view:security')
        ? 'read_only'
        : 'restricted',
      levelLabel: can(user, 'manage:security')
        ? 'Approve Gates & Incidents'
        : can(user, 'view:security')
        ? 'View Gate Queue'
        : 'Hidden',
      detail: can(user, 'manage:security')
        ? 'Clear service-yard contractor access and log incidents'
        : can(user, 'view:security')
        ? 'Monitor open clearances alongside facilities work'
        : 'Restricted to Security, Facilities & GM',
    },
  ];

  return matrix;
}

export function getRoleDashboardDescriptor(
  user: DemoUser,
  kpis: PropertyKPIs,
  slaCount: number
): RoleDashboardDescriptor {
  const firstName = user.name.split(' ')[0] ?? user.name;

  if (user.id === 'user-exhibitions') {
    return {
      kicker: 'Atrium Courts & Exhibitions Desk · Mall at Newmarket',
      greetingPrefix: 'Good morning,',
      headlineName: user.name,
      summary:
        'Coordinate Promotional Courts 1–4 (EX-01 to EX-04), verify exhibitor contracts, and align after-hours staging with mall trading hours.',
      primaryCtaLabel: 'Open Courts Calendar',
      primaryCtaHref: '/exhibitions',
      secondaryCtaLabel: 'Stakeholder Profiles',
      secondaryCtaHref: '/profiles',
      benchmarks: [
        { label: 'Atrium Courts', value: 'EX-01 to EX-04' },
        { label: 'Active Tenants', value: `${kpis.occupiedUnits} / ${kpis.totalRentableUnits}` },
        { label: 'Free Parking', value: `${NEWMARKET_PROPERTY_FACTS.freeParkingBays.toLocaleString('en-ZA')} bays` },
      ],
      escalationNote: `Reception & Exhibitions Desk: ${user.phone ?? '011 907 1000'} · ${user.email}`,
    };
  }

  if (user.id === 'user-precinct-liaison') {
    return {
      kicker: 'Wider 77.3 ha Precinct Liaison · Jonker Evolution',
      greetingPrefix: 'Good morning,',
      headlineName: user.name,
      summary:
        'Align wider Newmarket node stakeholders, partner store onboarding, and occupancy coordination across Mall at Newmarket bays.',
      primaryCtaLabel: 'Open Tenant Registry',
      primaryCtaHref: '/tenants',
      secondaryCtaLabel: 'Leasing & Compliance',
      secondaryCtaHref: '/leasing',
      benchmarks: [
        { label: 'Precinct Footprint', value: `${NEWMARKET_PROPERTY_FACTS.precinctLandHa} ha` },
        { label: 'Mall Unit Occupancy', value: `${kpis.unitOccupancyPct ?? 0}%` },
        { label: 'Vacant / Fit-Out', value: `${kpis.vacantUnits} bays` },
      ],
      escalationNote: `Direct Liaison: ${user.phone ?? '083 679 2009'} · ${user.email}`,
    };
  }

  switch (user.role) {
    case 'marketing_lead':
      return {
        kicker: 'Centre Marketing & Communications · Mall at Newmarket',
        greetingPrefix: 'Good morning,',
        headlineName: user.name,
        summary:
          'Manage seasonal retail campaigns, approve tenant promotional offers, and issue tracked read-receipt centre bulletins.',
        primaryCtaLabel: 'Open Marketing Studio',
        primaryCtaHref: '/campaigns',
        secondaryCtaLabel: 'Publish Tenant Notice',
        secondaryCtaHref: '/notices',
        benchmarks: [
          { label: 'Active Campaigns', value: `${kpis.activeCampaignsCount}` },
          { label: 'Participation Rate', value: `${kpis.campaignParticipationPct ?? 0}%` },
          { label: 'Directory Listings', value: `${NEWMARKET_PROPERTY_FACTS.directoryEntriesCount} stores` },
        ],
        escalationNote: `Direct Marketing Line: ${user.phone ?? '079 695 1055'} · ${user.email}`,
      };

    case 'leasing_officer':
      return {
        kicker: 'Commercial Leasing & GLA · Moolman Group',
        greetingPrefix: 'Good morning,',
        headlineName: user.name,
        summary:
          'Oversee Mall at Newmarket bay occupancy, Moolman Group lease renewals, vacant GLA pipeline, and statutory compliance certificates.',
        primaryCtaLabel: 'Leasing & Compliance',
        primaryCtaHref: '/leasing',
        secondaryCtaLabel: 'Inspect Vacant Bays',
        secondaryCtaHref: '/map',
        benchmarks: [
          { label: 'Unit Occupancy', value: `${kpis.unitOccupancyPct ?? 0}%` },
          { label: 'Area Occupancy', value: `${kpis.areaOccupancyPct ?? 0}%` },
          { label: 'Expiring Certs', value: `${kpis.expiringCertsCount}` },
        ],
        escalationNote: `Moolman Group Leasing: ${user.phone ?? '083 534 1253'} · ${user.email}`,
      };

    case 'executive':
      return {
        kicker: 'Wider Precinct Executive · Rejem-Linton JV',
        greetingPrefix: 'Good morning,',
        headlineName: user.name,
        summary:
          'Monitor aggregated portfolio performance across Mall at Newmarket and Alberton Crossing alongside wider 77.3 ha precinct benchmarks.',
        primaryCtaLabel: 'Retail Intelligence',
        primaryCtaHref: '/reporting',
        secondaryCtaLabel: 'Leadership Profiles',
        secondaryCtaHref: '/profiles',
        benchmarks: [
          { label: 'Published Mall GLA', value: formatSqm(NEWMARKET_PROPERTY_FACTS.publishedGlaSqm) },
          { label: 'Approved Turnover', value: formatZAR(kpis.approvedTurnoverCents) },
          { label: 'Reporting Verified', value: `${kpis.reportingCompletionPct ?? 0}%` },
        ],
        escalationNote: `Precinct Development: ${user.phone ?? '082 444 7894'} · ${user.email}`,
      };

    case 'facilities_lead':
      return {
        kicker: 'Facilities & Technical SLA Desk · Mall at Newmarket',
        greetingPrefix: 'Good morning,',
        headlineName: user.name,
        summary:
          'Triage active building faults, assign trade contractors across North, Atrium, Dining & South wings, and verify completed repairs.',
        primaryCtaLabel: 'Open SLA Dispatch',
        primaryCtaHref: '/maintenance',
        secondaryCtaLabel: 'Inspect Floorplan',
        secondaryCtaHref: '/map',
        benchmarks: [
          { label: 'Open Work Orders', value: `${kpis.openTicketsCount}` },
          { label: 'SLA Alerts Active', value: `${slaCount}` },
          { label: 'Awaiting Verification', value: `${kpis.awaitingVerificationCount}` },
        ],
        escalationNote: `Operational Sandbox · Escalate Centre outages to GM ${NEWMARKET_MANAGEMENT_CONTACTS[0].phone}`,
      };

    case 'finance_reviewer':
      return {
        kicker: 'Commercial Finance & Ex-VAT Audit · Mall at Newmarket',
        greetingPrefix: 'Good morning,',
        headlineName: user.name,
        summary:
          'Audit November 2026 ZAR ex-VAT turnover filings, isolate missing returns from R0 declarations, and export compliant summaries.',
        primaryCtaLabel: 'Audit Turnover Returns',
        primaryCtaHref: '/reporting',
        secondaryCtaLabel: 'Lease Schedule',
        secondaryCtaHref: '/leasing',
        benchmarks: [
          { label: 'Approved Turnover', value: formatZAR(kpis.approvedTurnoverCents) },
          { label: 'Returns Verified', value: `${kpis.reportingCompletionPct ?? 0}%` },
          { label: 'Missing / Queried', value: `${kpis.reportingMissingCount + kpis.reportingChangesRequestedCount}` },
        ],
        escalationNote: 'POPIA Finance Isolation Active · Non-finance roles cannot access store turnover.',
      };

    case 'security_officer':
      return {
        kicker: 'Site Security & Service-Yard Access · Entrances A–H',
        greetingPrefix: 'Good morning,',
        headlineName: user.name,
        summary:
          'Approve after-hours contractor gate clearances, log non-emergency precinct incidents, and monitor entrance coverage.',
        primaryCtaLabel: 'Security & Gate Log',
        primaryCtaHref: '/security',
        secondaryCtaLabel: 'Precinct Map',
        secondaryCtaHref: '/map',
        benchmarks: [
          { label: 'Mapped Bays', value: `${kpis.totalRentableUnits}` },
          { label: 'Parking Bays', value: NEWMARKET_PROPERTY_FACTS.freeParkingBays.toLocaleString('en-ZA') },
          { label: 'Open Faults', value: `${kpis.openTicketsCount}` },
        ],
        escalationNote: `Control Room & Reception Switchboard: ${NEWMARKET_PROPERTY_FACTS.receptionPhone}`,
      };

    case 'centre_manager':
    default:
      return {
        kicker: 'Centre General Management · Mall at Newmarket',
        greetingPrefix: 'Good morning,',
        headlineName: `${firstName} (${user.name})`,
        summary:
          'Full operational command across 66 mapped retail bays, 72 storefront listings, automated maintenance SLAs, Atrium exhibitions, and tenant compliance.',
        primaryCtaLabel: 'Log Maintenance Fault',
        primaryCtaHref: '/maintenance',
        secondaryCtaLabel: 'Leadership & Profiles',
        secondaryCtaHref: '/profiles',
        benchmarks: [
          { label: 'Mapped Bays', value: `${kpis.totalRentableUnits}` },
          { label: 'Published GLA', value: formatSqm(NEWMARKET_PROPERTY_FACTS.publishedGlaSqm) },
          { label: 'Free Parking', value: `${NEWMARKET_PROPERTY_FACTS.freeParkingBays.toLocaleString('en-ZA')} bays` },
        ],
        escalationNote: `General Manager Desk: ${user.phone ?? '011 907 1000'} · ${user.email}`,
      };
  }
}

export function getEscalationContactsForRole(role: RoleId): DossierContact[] {
  if (role === 'store_manager') {
    // General Manager, Marketing Manager, Exhibitions Manager, Property & Leasing
    return NEWMARKET_MANAGEMENT_CONTACTS.filter((c) =>
      ['General Manager', 'Marketing Manager', 'Exhibitions Manager', 'Property & Leasing'].includes(c.role)
    );
  }
  if (role === 'contractor') {
    // General Manager, Exhibitions Manager (after-hours staging), Mall Reception
    return NEWMARKET_MANAGEMENT_CONTACTS.filter((c) =>
      ['General Manager', 'Exhibitions Manager', 'Mall Reception'].includes(c.role)
    );
  }
  return NEWMARKET_MANAGEMENT_CONTACTS.filter((c) => c.role !== 'Mall Reception');
}
