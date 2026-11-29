'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Compass,
  Download,
  Edit3,
  ExternalLink,
  FileText,
  Grid,
  Hammer,
  History,
  Image as ImageIcon,
  Info,
  Landmark,
  List,
  MapPin,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  Store,
  UserX,
  Wrench,
} from 'lucide-react';
import {
  buildCsvString,
  can,
  formatDateZA,
  formatSqm,
  formatZAR,
  getUnitOccupancyMap,
} from '@/lib/domain';
import {
  NEWMARKET_HISTORICAL_MILESTONES,
  NEWMARKET_HISTORIC_ABSENT_BRANDS,
  NEWMARKET_MANAGEMENT_CONTACTS,
  NEWMARKET_MAP_ACCESS_CODES,
  NEWMARKET_PRECINCT_DESTINATIONS,
  NEWMARKET_PRIORITY_ANCHORS_8,
  NEWMARKET_PROPERTY_FACTS,
  NEWMARKET_PUBLIC_DIRECTORY_72,
  NEWMARKET_RECONCILIATION_LOG,
  NEWMARKET_VALIDATION_CHECKLIST,
  NEWMARKET_VISUAL_REFERENCES,
  computeDirectoryCategoryBreakdown,
  findAnchorProfileByDossierId,
  findDossierEntryById,
} from '@/lib/newmarket-dossier';
import { useAppStore } from '@/lib/store';
import type { Occupancy, RetailCategory } from '@/lib/types';
import {
  DangerButton,
  DemoBannerNote,
  Drawer,
  EmptyState,
  KpiStatCard,
  Modal,
  PrimaryButton,
  SecondaryButton,
  SegmentedControl,
  StatusLabel,
  SurfaceCard,
} from '@/components/ui/primitives';
import { FeatureHero } from '@/components/ui/FeatureHero';
import {
  SubmissionReviewCard,
  SubmissionStepBar,
  SubmissionSuccessPanel,
} from '@/components/ui/SubmissionPrimitives';

const CATEGORIES: RetailCategory[] = [
  'Grocery & Anchor',
  'Fashion & Apparel',
  'Dining & Coffee',
  'Health & Beauty',
  'Electronics & Tech',
  'Home & Lifestyle',
  'Banking & Services',
  'Specialty & Kiosk',
];

type TenantsViewTab = 'mapped' | 'dossier' | 'anchors' | 'precinct';
type DossierSubsetFilter = 'all' | 'official' | 'age_restricted' | 'flagged';

function resolveInitialTab(rawParam: string | null): TenantsViewTab {
  if (rawParam === 'dossier' || rawParam === 'directory') return 'dossier';
  if (rawParam === 'anchors' || rawParam === 'reconciliation') return 'anchors';
  if (rawParam === 'precinct' || rawParam === 'governance') return 'precinct';
  return 'mapped';
}

const SEVERITY_LABEL: Record<string, { label: string; colorClass: string }> = {
  conflict: { label: 'Shop / Unit Conflict', colorClass: 'text-amber-700 dark:text-amber-300' },
  co_location: { label: 'Co-Located / Shared Line', colorClass: 'text-sky-700 dark:text-sky-300' },
  historical: { label: 'Historical Transition', colorClass: 'text-[#8C6730] dark:text-[#D2B17C]' },
  governance: { label: 'Boundary / Governance', colorClass: 'text-rose-700 dark:text-rose-300' },
};

export function TenantsDirectory() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialUnitFilter = searchParams.get('unit') ?? '';
  const initialTab = resolveInitialTab(searchParams.get('view') ?? searchParams.get('tab'));

  const {
    state,
    activeUser,
    activeProperty,
    kpis,
    addDemoOccupancy,
    updateDemoOccupancy,
    closeDemoOccupancy,
  } = useAppStore();

  const [query, setQuery] = useState(initialUnitFilter);
  const [directoryTab, setDirectoryTab] = useState<TenantsViewTab>(initialTab);
  const [dossierCategory, setDossierCategory] = useState<string>('all');
  const [dossierSubset, setDossierSubset] = useState<DossierSubsetFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'occupied' | 'vacant' | 'fitout'>('all');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');

  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(null);
  const [profileTab, setProfileTab] = useState<'overview' | 'contacts' | 'lease' | 'documents' | 'work_orders' | 'history'>('overview');

  const [addOpen, setAddOpen] = useState(false);
  const [addStep, setAddStep] = useState(0);
  const [addConfirmedName, setAddConfirmedName] = useState<string | null>(null);
  const [editOcc, setEditOcc] = useState<Occupancy | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Add/Edit form fields
  const [formUnitId, setFormUnitId] = useState('');
  const [formRetailerName, setFormRetailerName] = useState('');
  const [formCategory, setFormCategory] = useState<RetailCategory>('Fashion & Apparel');
  const [formTagline, setFormTagline] = useState('');
  const [formContactName, setFormContactName] = useState('');
  const [formContactEmail, setFormContactEmail] = useState('');
  const [formActiveFrom, setFormActiveFrom] = useState('2026-12-01');
  const [formActiveTo, setFormActiveTo] = useState('2029-11-30');
  const [formReporting, setFormReporting] = useState(true);

  const canEdit = can(activeUser, 'edit:tenants');
  const canSeeTurnover = can(activeUser, 'view:confidential_turnover');

  const propUnits = useMemo(
    () => state.units.filter((u) => u.propertyId === activeProperty.id),
    [state.units, activeProperty.id]
  );

  const activeOccByUnit = useMemo(
    () => getUnitOccupancyMap(state.occupancies, activeProperty.id),
    [state.occupancies, activeProperty.id]
  );

  const pendingOccByUnit = useMemo(() => {
    const m = new Map<string, Occupancy>();
    for (const o of state.occupancies) {
      if (o.propertyId === activeProperty.id && o.tradingStatus === 'pending_open') {
        m.set(o.unitId, o);
      }
    }
    return m;
  }, [state.occupancies, activeProperty.id]);

  const retailersById = useMemo(
    () => new Map(state.retailers.map((r) => [r.id, r])),
    [state.retailers]
  );

  const rows = useMemo(() => {
    return propUnits.map((unit) => {
      const activeOcc = activeOccByUnit.get(unit.id);
      const pendingOcc = pendingOccByUnit.get(unit.id);
      const occ = activeOcc ?? pendingOcc ?? null;
      const retailer = occ ? retailersById.get(occ.retailerId) ?? null : null;
      const occupancyState: 'occupied' | 'fitout' | 'vacant' = activeOcc
        ? 'occupied'
        : pendingOcc
        ? 'fitout'
        : 'vacant';
      const openTicketsCount = state.tickets.filter(
        (t) => t.unitId === unit.id && t.status !== 'resolved' && t.status !== 'cancelled'
      ).length;
      return { unit, occ, retailer, occupancyState, openTicketsCount };
    });
  }, [propUnits, activeOccByUnit, pendingOccByUnit, retailersById, state.tickets]);

  const unitIdByDossierId = useMemo(() => {
    const map = new Map<string, string>();
    for (const r of rows) {
      if (r.retailer?.dossierId) {
        map.set(r.retailer.dossierId, r.unit.id);
      }
    }
    return map;
  }, [rows]);

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (statusFilter !== 'all' && row.occupancyState !== statusFilter) return false;
      if (categoryFilter !== 'all') {
        if (!row.retailer || row.retailer.category !== categoryFilter) return false;
      }
      if (q) {
        const hay = [
          row.unit.unitCode,
          row.unit.zone,
          row.retailer?.displayName ?? 'vacant',
          row.retailer?.category ?? '',
          row.retailer?.publicUnitLabel ?? '',
          row.retailer?.publicPhone ?? '',
          row.retailer?.dossierId ?? '',
          row.retailer?.sharedBrands?.join(' ') ?? '',
          row.occ?.contacts[0]?.name ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [rows, statusFilter, categoryFilter, query]);

  const directoryBreakdown = useMemo(() => computeDirectoryCategoryBreakdown(), []);

  const dossierCategories = useMemo(
    () => Array.from(new Set(NEWMARKET_PUBLIC_DIRECTORY_72.map((entry) => entry.directoryCategory))).sort(),
    []
  );

  const filteredDossierEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return NEWMARKET_PUBLIC_DIRECTORY_72.filter((entry) => {
      if (dossierCategory !== 'all' && entry.directoryCategory !== dossierCategory) return false;
      if (dossierSubset === 'official' && !entry.officialProfileUrl) return false;
      if (dossierSubset === 'age_restricted' && !entry.ageRestricted) return false;
      if (dossierSubset === 'flagged' && !entry.reconciliationNote && !entry.formatNote && !entry.isStandalonePrecinct) return false;
      if (!q) return true;
      return (
        entry.name.toLowerCase().includes(q) ||
        entry.shopLabel.toLowerCase().includes(q) ||
        entry.directoryCategory.toLowerCase().includes(q) ||
        entry.publishedPhone.toLowerCase().includes(q) ||
        entry.dossierId.toLowerCase().includes(q) ||
        entry.profile.toLowerCase().includes(q) ||
        (entry.reconciliationNote?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [query, dossierCategory, dossierSubset]);

  const vacantUnits = useMemo(
    () => rows.filter((r) => r.occupancyState === 'vacant').map((r) => r.unit),
    [rows]
  );

  const selectedRow = useMemo(
    () => rows.find((r) => r.unit.id === selectedUnitId) ?? null,
    [rows, selectedUnitId]
  );

  const selectedDossierEntry = useMemo(
    () => findDossierEntryById(selectedRow?.retailer?.dossierId),
    [selectedRow]
  );

  const selectedAnchorProfile = useMemo(
    () => findAnchorProfileByDossierId(selectedRow?.retailer?.dossierId),
    [selectedRow]
  );

  const selectedUnitHistory = useMemo(() => {
    if (!selectedRow) return [];
    return state.occupancies
      .filter((o) => o.unitId === selectedRow.unit.id)
      .sort((a, b) => b.activeFrom.localeCompare(a.activeFrom));
  }, [selectedRow, state.occupancies]);

  const selectedUnitTickets = useMemo(() => {
    if (!selectedRow) return [];
    return state.tickets.filter((t) => t.unitId === selectedRow.unit.id);
  }, [selectedRow, state.tickets]);

  const selectedUnitCerts = useMemo(() => {
    if (!selectedRow?.occ) return [];
    return state.complianceCerts.filter((c) => c.occupancyId === selectedRow.occ!.id);
  }, [selectedRow, state.complianceCerts]);

  const openUnitDrawer = (unitId: string) => {
    setSelectedUnitId(unitId);
    setProfileTab('overview');
  };

  const openAddModal = () => {
    setFormError(null);
    setAddStep(0);
    setAddConfirmedName(null);
    setFormUnitId(vacantUnits[0]?.id ?? propUnits[0]?.id ?? '');
    setFormRetailerName('');
    setFormCategory('Fashion & Apparel');
    setFormTagline('');
    setFormContactName('');
    setFormContactEmail('');
    setFormActiveFrom('2026-12-01');
    setFormActiveTo('2029-11-30');
    setFormReporting(true);
    setAddOpen(true);
  };

  const openEditModal = (occ: Occupancy) => {
    const ret = retailersById.get(occ.retailerId);
    setFormError(null);
    setEditOcc(occ);
    setFormRetailerName(ret?.displayName ?? '');
    setFormCategory(ret?.category ?? 'Fashion & Apparel');
    setFormContactName(occ.contacts[0]?.name ?? '');
    setFormContactEmail(occ.contacts[0]?.email ?? '');
    setFormActiveTo(occ.activeTo);
    setFormReporting(occ.reportingRequired);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = addDemoOccupancy({
      unitId: formUnitId,
      retailerName: formRetailerName,
      category: formCategory,
      tagline: formTagline,
      contactName: formContactName,
      contactEmail: formContactEmail,
      activeFrom: formActiveFrom,
      activeTo: formActiveTo,
      reportingRequired: formReporting,
    });
    if (!res.ok) {
      setFormError(res.error ?? 'Validation error');
      return;
    }
    const unit = propUnits.find((u) => u.id === formUnitId);
    setAddConfirmedName(`${formRetailerName.trim()} (${unit?.unitCode ?? 'UNIT'})`);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editOcc) return;
    const res = updateDemoOccupancy(editOcc.id, {
      retailerName: formRetailerName,
      category: formCategory,
      contactName: formContactName,
      contactEmail: formContactEmail,
      activeTo: formActiveTo,
      reportingRequired: formReporting,
    });
    if (!res.ok) {
      setFormError(res.error ?? 'Validation error');
      return;
    }
    setEditOcc(null);
  };

  const handleExportCsv = () => {
    const csv = buildCsvString(
      [
        'Unit Code',
        'Dossier ID',
        'Published Shop',
        'Zone',
        'Area (m2)',
        'Status',
        'Retailer',
        'Public Phone',
        'Category',
        'Lease Ref (Demo)',
        'Lease End (Demo)',
        'Reconciliation Note',
      ],
      filteredRows.map((r) => [
        r.unit.unitCode,
        r.retailer?.dossierId ?? '—',
        r.retailer?.publicUnitLabel ?? '—',
        r.unit.zone,
        r.unit.areaSqm,
        r.occupancyState,
        r.retailer?.displayName ?? 'VACANT',
        r.retailer?.publicPhone ?? '—',
        r.retailer?.category ?? '—',
        r.occ?.leaseRefId ?? '—',
        r.occ?.activeTo ?? '—',
        r.retailer?.reconciliationNote ?? '—',
      ])
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeProperty.slug}-tenants-dossier-v1.1.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <FeatureHero
        kicker={`${activeProperty.name} · ${NEWMARKET_PROPERTY_FACTS.dossierVersion}`}
        title="Tenants, Directory & Precinct Governance"
        description="Verified public Mall at Newmarket directory intelligence (72 store listings across 16 categories, 8 priority anchors, and 12 source reconciliation decisions) mapped cleanly onto 66 operational digital-twin units."
        illustration="tenants"
        onboardingTrack="welcome"
        highlights={[
          { label: 'Mapped Twin Bays', numericValue: kpis.totalRentableUnits },
          { label: 'Public Directory', numericValue: NEWMARKET_PROPERTY_FACTS.directoryEntriesCount },
          { label: 'Official Categories', numericValue: directoryBreakdown.length },
          { label: 'Unit Occupancy', numericValue: kpis.unitOccupancyPct ?? 0, decimals: 1, suffix: '%' },
        ]}
        actions={
          <>
            <SecondaryButton type="button" onClick={handleExportCsv}>
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Export CSV</span>
            </SecondaryButton>
            {canEdit && (
              <PrimaryButton type="button" onClick={openAddModal}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Assign Tenant to Unit</span>
              </PrimaryButton>
            )}
          </>
        }
      />

      <DemoBannerNote text="Provenance Guarantee: Store names, shop numbers, 72 directory entries, published phone numbers, priority anchor roles, reconciliation variances, and precinct boundaries come directly from the Mall at Newmarket Master Research Dossier v1.1 (27 Nov 2026). Lease expiries, base rents, and @example.com branch contacts remain synthetic demonstration records." />

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiStatCard
          label="Mapped Physical Bays"
          value={rows.length}
          meta={`${formatSqm(kpis.totalRentableSqm)} twin GLA · ${NEWMARKET_PROPERTY_FACTS.publishedGlaSqm.toLocaleString('en-ZA')} m² brochure`}
          icon={Building2}
          progressPct={100}
          tone="gold"
          onClick={() => setDirectoryTab('mapped')}
        />
        <KpiStatCard
          label="Occupied Trading"
          value={rows.filter((r) => r.occupancyState === 'occupied').length}
          meta={`${kpis.unitOccupancyPct ?? 0}% unit occupancy`}
          icon={CheckCircle2}
          progressPct={kpis.unitOccupancyPct}
          tone="emerald"
          onClick={() => {
            setDirectoryTab('mapped');
            setStatusFilter('occupied');
          }}
        />
        <KpiStatCard
          label="Under Fit-Out"
          value={rows.filter((r) => r.occupancyState === 'fitout').length}
          meta="Pending store opening"
          icon={Hammer}
          progressPct={
            rows.length > 0
              ? Math.round((rows.filter((r) => r.occupancyState === 'fitout').length / rows.length) * 100)
              : 0
          }
          tone="amber"
          onClick={() => {
            setDirectoryTab('mapped');
            setStatusFilter('fitout');
          }}
        />
        <KpiStatCard
          label="Vacant Bays"
          value={vacantUnits.length}
          meta={`${formatSqm(vacantUnits.reduce((s, u) => s + u.areaSqm, 0))} available GLA`}
          icon={Store}
          progressPct={
            rows.length > 0 ? Math.round((vacantUnits.length / rows.length) * 100) : 0
          }
          tone={vacantUnits.length > 0 ? 'coral' : 'emerald'}
          onClick={() => {
            setDirectoryTab('mapped');
            setStatusFilter('vacant');
          }}
        />
      </div>

      {/* Suite Mode Navigation & Search Toolbar */}
      <SurfaceCard className="p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-col gap-2.5 pb-3.5 border-b border-[#DCE4EC] dark:border-[#24364C] 2xl:flex-row 2xl:items-center 2xl:justify-between">
          <SegmentedControl<TenantsViewTab>
            ariaLabel="Tenants and dossier navigation views"
            value={directoryTab}
            onChange={setDirectoryTab}
            options={[
              { value: 'mapped', label: '66 Mapped Bays', icon: Building2 },
              { value: 'dossier', label: '72 Public Directory', icon: List },
              { value: 'anchors', label: 'Anchors & Conflicts', icon: AlertTriangle },
              { value: 'precinct', label: 'Precinct & Governance', icon: Landmark },
            ]}
          />
          <div className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6] tabular-nums">
            {directoryTab === 'mapped' &&
              `${formatSqm(NEWMARKET_PROPERTY_FACTS.websiteGlaSqm)} web · ${formatSqm(NEWMARKET_PROPERTY_FACTS.moolmanPortfolioGlaSqm)} portfolio · ${formatSqm(NEWMARKET_PROPERTY_FACTS.publishedGlaSqm)} brochure`}
            {directoryTab === 'dossier' &&
              `72 public listings · ${directoryBreakdown.length} official categories · verified Nov 2026`}
            {directoryTab === 'anchors' &&
              `${NEWMARKET_PRIORITY_ANCHORS_8.length} priority anchors · ${NEWMARKET_RECONCILIATION_LOG.length} reconciliation checks · ${NEWMARKET_HISTORIC_ABSENT_BRANDS.length} archival brands`}
            {directoryTab === 'precinct' &&
              `${NEWMARKET_PROPERTY_FACTS.precinctLandHa} ha Newmarket Park node · ${NEWMARKET_MANAGEMENT_CONTACTS.length} contacts · ${NEWMARKET_VALIDATION_CHECKLIST.length} P0–P2 items`}
          </div>
        </div>

        {(directoryTab === 'mapped' || directoryTab === 'dossier') && (
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <div className="relative flex-1 min-w-[220px] max-w-sm">
                <Search
                  className="h-4 w-4 text-[#4A5B6E] dark:text-[#9CB0C6] absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={
                    directoryTab === 'mapped'
                      ? 'Filter by unit, shop #, retailer, phone...'
                      : 'Search 72 directory brands, shop #, phone, note...'
                  }
                  aria-label="Filter tenants and units"
                  className="w-full rounded-[11px] border border-[#DAE2EB] dark:border-[#2A4059] bg-[#F4F6F9] dark:bg-[#142234] pl-9 pr-3 py-2 text-xs"
                />
              </div>

              {directoryTab === 'mapped' ? (
                <>
                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    aria-label="Filter by category"
                    className="rounded-[11px] border border-[#DAE2EB] dark:border-[#2A4059] bg-[#F4F6F9] dark:bg-[#142234] px-3 py-2 text-xs cursor-pointer"
                  >
                    <option value="all">All Categories</option>
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>

                  <SegmentedControl<'all' | 'occupied' | 'vacant' | 'fitout'>
                    ariaLabel="Filter units by occupancy status"
                    value={statusFilter}
                    onChange={setStatusFilter}
                    options={[
                      { value: 'all', label: 'All' },
                      { value: 'occupied', label: 'Occupied' },
                      { value: 'vacant', label: 'Vacant' },
                      { value: 'fitout', label: 'Fit-Out' },
                    ]}
                  />
                </>
              ) : (
                <>
                  <select
                    value={dossierCategory}
                    onChange={(e) => setDossierCategory(e.target.value)}
                    aria-label="Filter directory entries by official category"
                    className="rounded-[11px] border border-[#DAE2EB] dark:border-[#2A4059] bg-[#F4F6F9] dark:bg-[#142234] px-3 py-2 text-xs cursor-pointer"
                  >
                    <option value="all">All Directory Categories (72)</option>
                    {dossierCategories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>

                  <SegmentedControl<DossierSubsetFilter>
                    ariaLabel="Filter directory subsets"
                    value={dossierSubset}
                    onChange={setDossierSubset}
                    options={[
                      { value: 'all', label: 'All 72' },
                      { value: 'official', label: 'Official Profiles' },
                      { value: 'age_restricted', label: '18+ Restricted' },
                      { value: 'flagged', label: 'Reconciliation Notes' },
                    ]}
                  />
                </>
              )}
            </div>

            <div className="flex items-center justify-between lg:justify-end gap-3 shrink-0">
              <span className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6] tabular-nums">
                {directoryTab === 'mapped'
                  ? `Showing ${filteredRows.length} of ${rows.length} bays`
                  : `Showing ${filteredDossierEntries.length} of ${NEWMARKET_PUBLIC_DIRECTORY_72.length} listings`}
              </span>
              {directoryTab === 'mapped' && (
                <SegmentedControl<'table' | 'grid'>
                  ariaLabel="Tenants display layout"
                  value={viewMode}
                  onChange={setViewMode}
                  options={[
                    { value: 'table', label: 'Table', icon: List },
                    { value: 'grid', label: 'Grid', icon: Grid },
                  ]}
                />
              )}
            </div>
          </div>
        )}
      </SurfaceCard>

      {/* VIEW 1: 66 MAPPED BAYS */}
      {directoryTab === 'mapped' && (
        <>
          {filteredRows.length === 0 ? (
            <EmptyState
              title="No matching units or tenants"
              description="Adjust your search query, category, or occupancy status filter."
              action={
                <SecondaryButton
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setCategoryFilter('all');
                    setStatusFilter('all');
                  }}
                >
                  Clear Filters
                </SecondaryButton>
              }
            />
          ) : viewMode === 'table' ? (
            <SurfaceCard className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 z-10 bg-[#F4F6F9] dark:bg-[#152336] border-b border-[#DAE2EB] dark:border-[#22344A] text-[#4A5B6E] dark:text-[#9CB0C6]">
                    <tr>
                      <th className="py-3.5 px-4 font-medium">Unit &amp; Shop</th>
                      <th className="py-3.5 px-4 font-medium">Retailer &amp; Public Phone</th>
                      <th className="py-3.5 px-4 font-medium">Zone &amp; Category</th>
                      <th className="py-3.5 px-4 font-medium text-right">Area</th>
                      <th className="py-3.5 px-4 font-medium">Status</th>
                      <th className="py-3.5 px-4 font-medium">Lease Expiry (Demo)</th>
                      <th className="py-3.5 px-4 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DAE2EB] dark:divide-[#22344A]">
                    {filteredRows.map(({ unit, occ, retailer, occupancyState, openTicketsCount }) => {
                      const dEntry = findDossierEntryById(retailer?.dossierId);
                      return (
                        <tr
                          key={unit.id}
                          className="hover:bg-[#F5F7FA]/80 dark:hover:bg-[#162537] transition-colors"
                        >
                          <td className="py-3 px-4 whitespace-nowrap">
                            <div className="font-mono-tabular font-medium text-[#8C6730] dark:text-[#D2B17C]">
                              {unit.unitCode}
                            </div>
                            {retailer?.publicUnitLabel && (
                              <div className="text-[11px] text-[#475569] dark:text-[#9FB0C4] tabular-nums">
                                {retailer.publicUnitLabel}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            {retailer ? (
                              <div className="flex items-center gap-2.5">
                                <span
                                  className="h-7 w-7 rounded-lg text-[11px] font-bold text-white flex items-center justify-center shrink-0"
                                  style={{ backgroundColor: retailer.accentHex }}
                                  aria-hidden="true"
                                >
                                  {retailer.monogram}
                                </span>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5 font-medium text-[#14283C] dark:text-[#F7F0E5]">
                                    <span className="truncate">{retailer.displayName}</span>
                                    {dEntry?.ageRestricted && (
                                      <span className="text-[10px] font-mono font-semibold text-rose-600 dark:text-rose-300 shrink-0">
                                        18+
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[11px] text-[#475569] dark:text-[#9FB0C4] truncate tabular-nums">
                                    {retailer.publicPhone ?? occ?.contacts[0]?.name ?? 'Centre directory'}
                                    {retailer.sharedBrands?.length ? ` · Shares w/ ${retailer.sharedBrands.join(', ')}` : ''}
                                  </div>
                                </div>
                              </div>
                            ) : (
                              <span className="text-[#475569] dark:text-[#9FB0C4] italic">
                                Available Bay — No Active Tenant
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-[#475569] dark:text-[#9FB0C4]">
                            <div>{unit.zone}</div>
                            <div className="text-[11px] opacity-80">
                              {retailer?.category ?? unit.unitType.replace('_', ' ')}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums whitespace-nowrap">
                            {formatSqm(unit.areaSqm)}
                          </td>
                          <td className="py-3 px-4">
                            <StatusLabel
                              tone={
                                occupancyState === 'occupied'
                                  ? 'emerald'
                                  : occupancyState === 'fitout'
                                  ? 'amber'
                                  : 'slate'
                              }
                              label={
                                occupancyState === 'occupied'
                                  ? openTicketsCount > 0
                                    ? `Trading (${openTicketsCount} open)`
                                    : 'Trading'
                                  : occupancyState === 'fitout'
                                  ? 'Under Fit-Out'
                                  : 'Vacant'
                              }
                            />
                          </td>
                          <td className="py-3 px-4 tabular-nums whitespace-nowrap text-[#475569] dark:text-[#9FB0C4]">
                            {occ ? formatDateZA(occ.activeTo) : '—'}
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => openUnitDrawer(unit.id)}
                              className="text-xs font-medium text-[#8C6730] dark:text-[#D2B17C] hover:underline cursor-pointer"
                            >
                              Inspect →
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </SurfaceCard>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredRows.map(({ unit, retailer, occupancyState }) => (
                <SurfaceCard
                  key={unit.id}
                  onClick={() => openUnitDrawer(unit.id)}
                  className="p-4 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="h-9 w-9 rounded-[10px] text-xs font-bold text-white flex items-center justify-center shrink-0"
                        style={{ backgroundColor: retailer?.accentHex ?? '#475569' }}
                        aria-hidden="true"
                      >
                        {retailer?.monogram ?? 'VA'}
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold truncate">
                          {retailer?.displayName ?? `Vacant Unit ${unit.unitCode}`}
                        </div>
                        <div className="text-xs text-[#475569] dark:text-[#9FB0C4] truncate tabular-nums">
                          {unit.unitCode}
                          {retailer?.publicUnitLabel ? ` · ${retailer.publicUnitLabel}` : ''}
                          {` · ${unit.zone}`}
                        </div>
                      </div>
                    </div>
                    <StatusLabel
                      tone={occupancyState === 'occupied' ? 'emerald' : occupancyState === 'fitout' ? 'amber' : 'slate'}
                      label={occupancyState === 'occupied' ? 'Active' : occupancyState === 'fitout' ? 'Fit-Out' : 'Vacant'}
                    />
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-[#DCE4EC] dark:border-[#24364C] text-xs text-[#475569] dark:text-[#9FB0C4] tabular-nums">
                    <span className="truncate">{retailer?.publicPhone ?? retailer?.category ?? 'Available space'}</span>
                    <span className="shrink-0">{formatSqm(unit.areaSqm)}</span>
                  </div>
                </SurfaceCard>
              ))}
            </div>
          )}
        </>
      )}

      {/* VIEW 2: 72 PUBLIC DIRECTORY REGISTER + 16-CATEGORY MIX */}
      {directoryTab === 'dossier' && (
        <div className="space-y-6">
          {/* Interactive 16-Category Directory Mix Breakdown */}
          <SurfaceCard className="p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#DCE4EC] dark:border-[#24364C]">
              <div>
                <h2 className="font-display text-base font-semibold text-[#14283C] dark:text-[#F7F0E5]">
                  Published Directory Tenant Mix (16 Categories · 72 Entries)
                </h2>
                <p className="text-xs text-[#475569] dark:text-[#9FB0C4]">
                  Click any category to filter the directory table below — reflects current official Mall at Newmarket store taxonomy.
                </p>
              </div>
              {dossierCategory !== 'all' && (
                <button
                  type="button"
                  onClick={() => setDossierCategory('all')}
                  className="text-xs font-medium text-[#8C6730] dark:text-[#D2B17C] hover:underline shrink-0 cursor-pointer"
                >
                  Clear Category ({dossierCategory})
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-3">
              {directoryBreakdown.map((item) => {
                const isSelected = dossierCategory === item.category;
                const widthPct = Math.max(8, Math.round((item.count / 14) * 100));
                return (
                  <button
                    key={item.category}
                    type="button"
                    onClick={() =>
                      setDossierCategory(isSelected ? 'all' : item.category)
                    }
                    className={`text-left space-y-1.5 py-1.5 px-2 -mx-2 rounded-[10px] transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#D2B17C]/15'
                        : 'hover:bg-[#F5F7FA] dark:hover:bg-[#162537]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span
                        className={`truncate font-medium ${
                          isSelected
                            ? 'text-[#8C6730] dark:text-[#D2B17C]'
                            : 'text-[#14283C] dark:text-[#F7F0E5]'
                        }`}
                      >
                        {item.category}
                      </span>
                      <span className="font-mono-tabular text-[11px] text-[#475569] dark:text-[#9FB0C4] shrink-0">
                        {item.count} ({item.sharePct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#EAEFF6] dark:bg-[#18273A] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          isSelected
                            ? 'bg-[#8C6730] dark:bg-[#D2B17C]'
                            : 'bg-[#172B44]/65 dark:bg-[#D2B17C]/65'
                        }`}
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </SurfaceCard>

          {filteredDossierEntries.length === 0 ? (
            <EmptyState
              title="No matching public directory entries"
              description="Clear your search text, subset toggle, or category filter."
              action={
                <SecondaryButton
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setDossierCategory('all');
                    setDossierSubset('all');
                  }}
                >
                  Reset Directory Filters
                </SecondaryButton>
              }
            />
          ) : (
            <SurfaceCard className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 z-10 bg-[#F4F6F9] dark:bg-[#152336] border-b border-[#DAE2EB] dark:border-[#22344A] text-[#4A5B6E] dark:text-[#9CB0C6]">
                    <tr>
                      <th className="py-3.5 px-4 font-medium">Dossier ID</th>
                      <th className="py-3.5 px-4 font-medium">Published Brand</th>
                      <th className="py-3.5 px-4 font-medium">Official Category</th>
                      <th className="py-3.5 px-4 font-medium">Shop / Location</th>
                      <th className="py-3.5 px-4 font-medium">Published Phone</th>
                      <th className="py-3.5 px-4 font-medium">Store Offering &amp; Reconciliation</th>
                      <th className="py-3.5 px-4 font-medium text-right">Twin Link</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DAE2EB] dark:divide-[#22344A]">
                    {filteredDossierEntries.map((entry) => {
                      const mappedUnitId = unitIdByDossierId.get(entry.dossierId);
                      return (
                        <tr
                          key={entry.dossierId}
                          className="hover:bg-[#F5F7FA]/80 dark:hover:bg-[#162537] transition-colors"
                        >
                          <td className="py-3 px-4 font-mono-tabular font-medium text-[#8C6730] dark:text-[#D2B17C] whitespace-nowrap">
                            {entry.dossierId}
                          </td>
                          <td className="py-3 px-4 font-semibold text-[#14283C] dark:text-[#F7F0E5] whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              {entry.officialProfileUrl ? (
                                <a
                                  href={entry.officialProfileUrl}
                                  target="_blank"
                                  rel="noreferrer noopener"
                                  className="inline-flex items-center gap-1 hover:text-[#8C6730] dark:hover:text-[#D2B17C] hover:underline"
                                >
                                  <span>{entry.name}</span>
                                  <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
                                </a>
                              ) : (
                                <span>{entry.name}</span>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-[#475569] dark:text-[#9FB0C4] whitespace-nowrap">
                            {entry.directoryCategory}
                          </td>
                          <td className="py-3 px-4 font-mono-tabular text-[#14283C] dark:text-[#F7F0E5] whitespace-nowrap">
                            {entry.shopLabel}
                          </td>
                          <td className="py-3 px-4 tabular-nums text-[#475569] dark:text-[#9FB0C4] whitespace-nowrap">
                            {entry.publishedPhone}
                          </td>
                          <td className="py-3 px-4 text-[#475569] dark:text-[#9FB0C4]">
                            <div className="leading-relaxed">
                              {entry.profile}
                              {entry.formatNote && (
                                <span className="ml-2 text-[11px] font-semibold text-[#8C6730] dark:text-[#D2B17C]">
                                  · {entry.formatNote}
                                </span>
                              )}
                              {entry.ageRestricted && (
                                <span className="ml-2 text-[11px] font-semibold text-rose-600 dark:text-rose-300">
                                  · 18+ Restricted
                                </span>
                              )}
                              {entry.isStandalonePrecinct && (
                                <span className="ml-2 text-[11px] font-semibold text-sky-700 dark:text-sky-300">
                                  · Standalone Precinct
                                </span>
                              )}
                            </div>
                            {entry.reconciliationNote && (
                              <div className="text-[11px] text-[#8C6730] dark:text-[#D2B17C] mt-0.5">
                                {entry.reconciliationNote}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            {mappedUnitId ? (
                              <button
                                type="button"
                                onClick={() => openUnitDrawer(mappedUnitId)}
                                className="text-xs font-medium text-[#8C6730] dark:text-[#D2B17C] hover:underline cursor-pointer"
                              >
                                Inspect Bay →
                              </button>
                            ) : (
                              <span className="text-[11px] text-[#64748B] dark:text-[#7E92AA]">
                                {entry.isStandalonePrecinct ? 'External' : 'Co-located / TBC'}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </SurfaceCard>
          )}
        </div>
      )}

      {/* VIEW 3: 8 PRIORITY ANCHORS & 12-ITEM RECONCILIATION */}
      {directoryTab === 'anchors' && (
        <div className="space-y-6">
          {/* Multi-Source Property Measurements Comparison Strip */}
          <SurfaceCard className="p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#DCE4EC] dark:border-[#24364C]">
              <div>
                <h2 className="font-display text-base font-semibold text-[#14283C] dark:text-[#F7F0E5]">
                  Multi-Source Property Measurement Provenance (Dossier §1 &amp; §6)
                </h2>
                <p className="text-xs text-[#475569] dark:text-[#9FB0C4]">
                  Three distinct published GLA and store counts exist across public website, Moolman portfolio, and August 2024 brochure materials.
                </p>
              </div>
              <span className="text-[11px] font-mono font-semibold text-[#8C6730] dark:text-[#D2B17C] shrink-0">
                P0 Rent-Roll Sign-Off Pending
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#DCE4EC] dark:divide-[#24364C] pt-4">
              <div className="py-2 sm:pr-5">
                <div className="text-[11px] text-[#475569] dark:text-[#9FB0C4]">Mall Website GLA</div>
                <div className="font-display text-xl font-semibold text-[#14283C] dark:text-[#F7F0E5] tabular-nums mt-0.5">
                  {formatSqm(NEWMARKET_PROPERTY_FACTS.websiteGlaSqm)}
                </div>
                <div className="text-[11px] text-[#475569] dark:text-[#9FB0C4] mt-0.5">
                  72 public store listings (incl. Makro &amp; shared pads)
                </div>
              </div>
              <div className="py-2 sm:px-5">
                <div className="text-[11px] text-[#475569] dark:text-[#9FB0C4]">Moolman Portfolio GLA</div>
                <div className="font-display text-xl font-semibold text-[#14283C] dark:text-[#F7F0E5] tabular-nums mt-0.5">
                  {formatSqm(NEWMARKET_PROPERTY_FACTS.moolmanPortfolioGlaSqm)}
                </div>
                <div className="text-[11px] text-[#475569] dark:text-[#9FB0C4] mt-0.5">
                  66 stores aligned with physical twin bay count
                </div>
              </div>
              <div className="py-2 sm:px-5">
                <div className="text-[11px] text-[#475569] dark:text-[#9FB0C4]">Aug 2024 Brochure GLA</div>
                <div className="font-display text-xl font-semibold text-[#14283C] dark:text-[#F7F0E5] tabular-nums mt-0.5">
                  {formatSqm(NEWMARKET_PROPERTY_FACTS.publishedGlaSqm)}
                </div>
                <div className="text-[11px] text-[#475569] dark:text-[#9FB0C4] mt-0.5">
                  69 stores · Post-2023 +2,000 m² refurbishment
                </div>
              </div>
              <div className="py-2 sm:pl-5">
                <div className="text-[11px] text-[#475569] dark:text-[#9FB0C4]">Wider Precinct Footprint</div>
                <div className="font-display text-xl font-semibold text-[#8C6730] dark:text-[#D2B17C] tabular-nums mt-0.5">
                  {NEWMARKET_PROPERTY_FACTS.precinctLandHa} ha
                </div>
                <div className="text-[11px] text-[#475569] dark:text-[#9FB0C4] mt-0.5">
                  {NEWMARKET_PROPERTY_FACTS.freeParkingBays.toLocaleString('en-ZA')} free mall parking bays
                </div>
              </div>
            </div>
          </SurfaceCard>

          {/* 8 Priority Anchors Showcase */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#14283C] dark:text-[#F7F0E5]">
                  Priority Anchor Destinations (8 Anchors · Dossier §5.2)
                </h2>
                <p className="text-xs text-[#475569] dark:text-[#9FB0C4]">
                  Verified centre anchors with shopper roles, digital product integration plans, and format/unit caveats.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
              {NEWMARKET_PRIORITY_ANCHORS_8.map((anchor) => {
                const mappedUnitId = unitIdByDossierId.get(anchor.dossierId);
                return (
                  <SurfaceCard key={anchor.dossierId} className="overflow-hidden flex flex-col justify-between">
                    <div>
                      <div className="relative h-32 w-full bg-[#102033]">
                        <Image
                          src={anchor.previewAssetPath}
                          alt={`${anchor.name} architectural preview`}
                          fill
                          sizes="(max-width: 768px) 100vw, 25vw"
                          className="object-cover opacity-85"
                          referrerPolicy="no-referrer"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#0A1422]/90 via-[#0A1422]/35 to-transparent" />
                        <div className="absolute bottom-2.5 left-3.5 right-3.5 flex items-end justify-between gap-2">
                          <div>
                            <div className="font-mono text-[10.5px] font-semibold text-[#E8D4B0]">
                              {anchor.dossierId} · {anchor.shopLabel}
                            </div>
                            <h3 className="font-display text-base font-semibold text-white leading-tight">
                              {anchor.name}
                            </h3>
                          </div>
                        </div>
                      </div>

                      <div className="p-4 space-y-2.5 text-xs">
                        <div className="text-[11px] font-medium text-[#8C6730] dark:text-[#D2B17C]">
                          {anchor.category}
                        </div>
                        <p className="text-[#14283C] dark:text-[#F7F0E5] leading-relaxed">
                          {anchor.shopperRole}
                        </p>
                        <p className="text-[11px] text-[#475569] dark:text-[#9FB0C4] leading-relaxed">
                          <strong className="text-[#14283C] dark:text-[#F7F0E5]">Digital Role:</strong>{' '}
                          {anchor.digitalProposal}
                        </p>
                        {anchor.operationalNote && (
                          <div className="text-[11px] text-amber-700 dark:text-amber-300 pt-1">
                            Note: {anchor.operationalNote}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="px-4 py-3 border-t border-[#DCE4EC] dark:border-[#24364C] flex items-center justify-between gap-2 text-xs">
                      {mappedUnitId ? (
                        <button
                          type="button"
                          onClick={() => openUnitDrawer(mappedUnitId)}
                          className="font-medium text-[#8C6730] dark:text-[#D2B17C] hover:underline cursor-pointer"
                        >
                          Inspect Bay →
                        </button>
                      ) : (
                        <span className="text-[11px] text-[#64748B] dark:text-[#7E92AA]">
                          Standalone Precinct
                        </span>
                      )}
                      {anchor.officialProfileUrl && (
                        <a
                          href={anchor.officialProfileUrl}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#475569] dark:text-[#9FB0C4] hover:text-[#14283C] dark:hover:text-[#F7F0E5] hover:underline"
                        >
                          <span>Official Profile</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </SurfaceCard>
                );
              })}
            </div>
          </div>

          {/* 12-Item Reconciliation & Data Governance Ledger */}
          <SurfaceCard className="overflow-hidden">
            <div className="px-5 py-4 border-b border-[#DCE4EC] dark:border-[#24364C] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-semibold text-[#14283C] dark:text-[#F7F0E5]">
                  Data Discrepancies &amp; Reconciliation Ledger (12 Rules · Dossier §6.1)
                </h2>
                <p className="text-xs text-[#475569] dark:text-[#9FB0C4]">
                  Audited variances between current directory, 2024 brochure, 2026 Moolman report, and legacy floorplans.
                </p>
              </div>
              <span className="text-[11px] font-mono font-semibold text-[#8C6730] dark:text-[#D2B17C]">
                REC-01 → REC-12
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F4F6F9] dark:bg-[#152336] border-b border-[#DAE2EB] dark:border-[#22344A] text-[#4A5B6E] dark:text-[#9CB0C6]">
                  <tr>
                    <th className="py-3 px-4 font-medium whitespace-nowrap">Ref</th>
                    <th className="py-3 px-4 font-medium">Discrepancy Subject</th>
                    <th className="py-3 px-4 font-medium">Classification</th>
                    <th className="py-3 px-4 font-medium">Cross-Source Evidence</th>
                    <th className="py-3 px-4 font-medium">Required Management Decision</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DAE2EB] dark:divide-[#22344A]">
                  {NEWMARKET_RECONCILIATION_LOG.map((rec) => {
                    const sev = SEVERITY_LABEL[rec.severity];
                    return (
                      <tr key={rec.id}>
                        <td className="py-3 px-4 font-mono-tabular font-semibold text-[#8C6730] dark:text-[#D2B17C] whitespace-nowrap align-top">
                          {rec.id}
                        </td>
                        <td className="py-3 px-4 font-semibold text-[#14283C] dark:text-[#F7F0E5] align-top min-w-[180px]">
                          {rec.subject}
                        </td>
                        <td className={`py-3 px-4 font-medium whitespace-nowrap align-top ${sev.colorClass}`}>
                          {sev.label}
                        </td>
                        <td className="py-3 px-4 text-[#475569] dark:text-[#9FB0C4] align-top leading-relaxed">
                          {rec.evidence}
                        </td>
                        <td className="py-3 px-4 text-[#14283C] dark:text-[#F7F0E5] align-top leading-relaxed">
                          {rec.requiredDecision}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </SurfaceCard>

          {/* 10 Historic Absent Brand Names */}
          <SurfaceCard className="p-5 sm:p-6 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#DCE4EC] dark:border-[#24364C]">
              <div>
                <h2 className="font-display text-base font-semibold text-[#14283C] dark:text-[#F7F0E5]">
                  Archival Map &amp; Brochure Tenants Absent from Current Directory (10 Names)
                </h2>
                <p className="text-xs text-[#475569] dark:text-[#9FB0C4]">
                  Retention rule: Never label an archival tenant &ldquo;closed&rdquo; automatically — absence may represent rebranding (e.g. Decathlon → Mr Price Home) or directory omissions.
                </p>
              </div>
              <span className="text-[11px] font-medium text-[#8C6730] dark:text-[#D2B17C] shrink-0">
                Historical Archive Only
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-x-4 gap-y-2.5 pt-1 text-xs">
              {NEWMARKET_HISTORIC_ABSENT_BRANDS.map((brand) => (
                <div
                  key={brand}
                  className="py-1.5 border-b border-[#DCE4EC]/70 dark:border-[#24364C] font-medium text-[#14283C] dark:text-[#F7F0E5]"
                >
                  {brand}
                </div>
              ))}
            </div>
          </SurfaceCard>
        </div>
      )}

      {/* VIEW 4: PRECINCT, TIMELINE, CONTACTS, ASSETS & VALIDATION */}
      {directoryTab === 'precinct' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Historical Development Timeline */}
            <SurfaceCard className="lg:col-span-5 p-5 sm:p-6 space-y-4">
              <div className="pb-3 border-b border-[#DCE4EC] dark:border-[#24364C]">
                <h2 className="font-display text-base font-semibold text-[#14283C] dark:text-[#F7F0E5]">
                  Centre Development Milestones (Pre-2015 – 2026)
                </h2>
                <p className="text-xs text-[#475569] dark:text-[#9FB0C4]">
                  Verified chronology from Dossier §3 &amp; §12 sources.
                </p>
              </div>
              <ol className="divide-y divide-[#DCE4EC] dark:divide-[#24364C]">
                {NEWMARKET_HISTORICAL_MILESTONES.map((item) => (
                  <li key={item.period} className="py-3 first:pt-0 last:pb-0 text-xs space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-semibold text-[#8C6730] dark:text-[#D2B17C]">
                        {item.period}
                      </span>
                      <span className="text-[11px] text-[#64748B] dark:text-[#7E92AA]">
                        {item.evidenceRef}
                      </span>
                    </div>
                    <p className="text-[#14283C] dark:text-[#F7F0E5] leading-relaxed">
                      {item.event}
                    </p>
                  </li>
                ))}
              </ol>
            </SurfaceCard>

            {/* 7 Published Management & Precinct Contacts */}
            <SurfaceCard className="lg:col-span-7 p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#DCE4EC] dark:border-[#24364C]">
                <div>
                  <h2 className="font-display text-base font-semibold text-[#14283C] dark:text-[#F7F0E5]">
                    Published Management, Leasing &amp; Precinct Contacts (7 Contacts · Dossier §4)
                  </h2>
                  <p className="text-xs text-[#475569] dark:text-[#9FB0C4]">
                    Operational, marketing, exhibition, Moolman leasing, and Rejem-Linton wider precinct contacts.
                  </p>
                </div>
              </div>
              <div className="divide-y divide-[#DCE4EC] dark:divide-[#24364C]">
                {NEWMARKET_MANAGEMENT_CONTACTS.map((contact) => (
                  <div
                    key={`${contact.role}-${contact.email}`}
                    className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[#14283C] dark:text-[#F7F0E5]">
                          {contact.name}
                        </span>
                        <span className="text-[#8C6730] dark:text-[#D2B17C] font-medium">
                          · {contact.role}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#475569] dark:text-[#9FB0C4]">
                        {contact.scope}
                      </div>
                      {contact.sourceNote && (
                        <div className="text-[11px] text-amber-700 dark:text-amber-300">
                          {contact.sourceNote}
                        </div>
                      )}
                    </div>
                    <div className="sm:text-right tabular-nums shrink-0">
                      <div className="font-medium text-[#14283C] dark:text-[#F7F0E5]">
                        {contact.phone}
                      </div>
                      <div className="text-[11px] text-[#475569] dark:text-[#9FB0C4]">
                        {contact.email}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </SurfaceCard>
          </div>

          {/* Broader 77.3 ha Precinct Destinations */}
          <SurfaceCard className="p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#DCE4EC] dark:border-[#24364C]">
              <div>
                <h2 className="font-display text-base font-semibold text-[#14283C] dark:text-[#F7F0E5]">
                  Broader {NEWMARKET_PROPERTY_FACTS.precinctLandHa} ha Newmarket Park Precinct (9 Nodes · Non-Mall GLA Separation)
                </h2>
                <p className="text-xs text-[#475569] dark:text-[#9FB0C4]">
                  Neighbouring commercial, lifestyle, healthcare, and big-box sites remain cleanly isolated from Mall at Newmarket&apos;s {formatSqm(NEWMARKET_PROPERTY_FACTS.publishedGlaSqm)} GLA.
                </p>
              </div>
              <a
                href={NEWMARKET_PROPERTY_FACTS.precinctUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#8C6730] dark:text-[#D2B17C] hover:underline shrink-0"
              >
                <span>newmarket.co.za</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-x-6 divide-y md:divide-y-0 divide-[#DCE4EC] dark:divide-[#24364C]">
              {NEWMARKET_PRECINCT_DESTINATIONS.map((dest) => (
                <div
                  key={dest.name}
                  className="py-3 border-b border-[#DCE4EC]/80 dark:border-[#24364C] text-xs space-y-1"
                >
                  <div className="font-semibold text-[#14283C] dark:text-[#F7F0E5]">{dest.name}</div>
                  <div className="text-[#8C6730] dark:text-[#D2B17C]">{dest.role}</div>
                  <div className="text-[11px] text-[#475569] dark:text-[#9FB0C4] leading-relaxed">
                    {dest.separationNote}
                  </div>
                </div>
              ))}
            </div>
          </SurfaceCard>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Map Entrance Codes A-G & Visual Asset Provenance */}
            <SurfaceCard className="lg:col-span-7 p-5 sm:p-6 space-y-5">
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Compass className="h-4 w-4 text-[#8C6730] dark:text-[#D2B17C]" aria-hidden="true" />
                  <h2 className="font-display text-base font-semibold text-[#14283C] dark:text-[#F7F0E5]">
                    Map Access Codes (A–G) &amp; Visual Asset Register (Dossier §9)
                  </h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs pt-1 pb-3 border-b border-[#DCE4EC] dark:border-[#24364C]">
                  {NEWMARKET_MAP_ACCESS_CODES.map((code) => (
                    <div key={code.code} className="flex items-baseline gap-2 py-0.5">
                      <span className="font-mono font-semibold text-[#8C6730] dark:text-[#D2B17C] shrink-0">
                        Gate {code.code}
                      </span>
                      <span className="text-[#475569] dark:text-[#9FB0C4]">{code.label}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#14283C] dark:text-[#F7F0E5] inline-flex items-center gap-1.5">
                    <ImageIcon className="h-3.5 w-3.5 text-[#8C6730] dark:text-[#D2B17C]" aria-hidden="true" />
                    <span>Commissioned Photography &amp; Brand Naming Rules (`NM-XXX-logo.svg`)</span>
                  </span>
                  <span className="text-[11px] text-[#64748B] dark:text-[#7E92AA]">
                    Local previews rendered offline
                  </span>
                </div>
                <div className="divide-y divide-[#DCE4EC] dark:divide-[#24364C]">
                  {NEWMARKET_VISUAL_REFERENCES.map((asset) => (
                    <div key={asset.assetId} className="py-3 first:pt-0 last:pb-0 flex items-start gap-3 text-xs">
                      <div className="relative h-12 w-20 rounded-[8px] overflow-hidden shrink-0 bg-[#102033]">
                        <Image
                          src={asset.localPreviewPath}
                          alt={asset.subject}
                          fill
                          sizes="80px"
                          className="object-cover"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-[#14283C] dark:text-[#F7F0E5]">
                            <span className="font-mono text-[#8C6730] dark:text-[#D2B17C] mr-1.5">
                              {asset.assetId}
                            </span>
                            {asset.subject}
                          </span>
                          <span className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
                            {asset.rightsStatus === 'approval_required'
                              ? 'Management Approval Required'
                              : 'Editorial Permission Required'}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#475569] dark:text-[#9FB0C4]">
                          {asset.suggestedUse} · {asset.verificationNote}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </SurfaceCard>

            {/* P0-P2 Validation Checklist */}
            <SurfaceCard className="lg:col-span-5 p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-[#DCE4EC] dark:border-[#24364C]">
                <ShieldCheck className="h-4 w-4 text-[#8C6730] dark:text-[#D2B17C]" aria-hidden="true" />
                <div>
                  <h2 className="font-display text-base font-semibold text-[#14283C] dark:text-[#F7F0E5]">
                    P0–P2 Validation Checklist (Dossier §11)
                  </h2>
                  <p className="text-xs text-[#475569] dark:text-[#9FB0C4]">
                    Required management sign-off items prior to production launch.
                  </p>
                </div>
              </div>
              <div className="divide-y divide-[#DCE4EC] dark:divide-[#24364C]">
                {NEWMARKET_VALIDATION_CHECKLIST.map((item) => (
                  <div key={item.requirement} className="py-3 first:pt-0 last:pb-0 text-xs space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`font-mono font-semibold ${
                          item.priority === 'P0'
                            ? 'text-rose-600 dark:text-rose-300'
                            : item.priority === 'P1'
                            ? 'text-amber-700 dark:text-amber-300'
                            : 'text-[#8C6730] dark:text-[#D2B17C]'
                        }`}
                      >
                        {item.priority}
                      </span>
                      <span className="text-[11px] text-[#475569] dark:text-[#9FB0C4]">
                        {item.owner}
                      </span>
                    </div>
                    <p className="text-[#14283C] dark:text-[#F7F0E5] leading-relaxed">
                      {item.requirement}
                    </p>
                  </div>
                ))}
              </div>
            </SurfaceCard>
          </div>
        </div>
      )}

      {/* Tenant & Unit Profile Drawer */}
      <Drawer
        open={Boolean(selectedRow)}
        onClose={() => setSelectedUnitId(null)}
        title={
          selectedRow?.retailer
            ? `${selectedRow.retailer.displayName} (${selectedRow.unit.unitCode})`
            : `Unit ${selectedRow?.unit.unitCode ?? ''} (Vacant)`
        }
        subtitle={`${selectedRow?.unit.zone ?? ''} · ${selectedRow ? formatSqm(selectedRow.unit.areaSqm) : ''}`}
      >
        {selectedRow && (
          <div className="space-y-5">
            {/* Profile Tabs */}
            <div className="flex flex-wrap items-center gap-0.5 rounded-[12px] bg-[#EDF2F7] dark:bg-[#19283D] p-1 text-[11.5px]">
              {(
                [
                  ['overview', 'Overview'],
                  ['contacts', 'Contacts'],
                  ['lease', 'Lease'],
                  ['documents', 'Compliance'],
                  ['work_orders', 'Work Orders'],
                  ['history', 'History'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setProfileTab(id)}
                  className={`px-2 py-1.5 rounded-[8px] font-medium whitespace-nowrap cursor-pointer ${
                    profileTab === id
                      ? 'bg-white dark:bg-[#121E2D] text-[#14283C] dark:text-[#F7F0E5]'
                      : 'text-[#475569] dark:text-[#9FB0C4]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {profileTab === 'overview' && (
              <div className="space-y-4">
                {selectedAnchorProfile && (
                  <div className="relative h-28 w-full rounded-[14px] overflow-hidden bg-[#102033]">
                    <Image
                      src={selectedAnchorProfile.previewAssetPath}
                      alt={selectedAnchorProfile.name}
                      fill
                      sizes="420px"
                      className="object-cover opacity-75"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#060E18]/95 via-[#060E18]/65 to-[#060E18]/20" />
                    <div className="absolute bottom-3 left-3.5 right-3.5 text-white">
                      <div className="font-mono text-[10px] font-semibold text-[#F1DCB4]">
                        Priority Anchor · {selectedAnchorProfile.dossierId}
                      </div>
                      <div className="text-xs font-medium leading-snug mt-0.5">
                        {selectedAnchorProfile.shopperRole}
                      </div>
                    </div>
                  </div>
                )}

                <div className="rounded-[16px] border border-[#DCE4EC] dark:border-[#24364C] p-4 space-y-3 text-xs">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <div className="text-[#475569] dark:text-[#9FB0C4]">Physical Unit</div>
                      <div className="font-mono-tabular font-semibold mt-0.5">{selectedRow.unit.unitCode}</div>
                    </div>
                    <div>
                      <div className="text-[#475569] dark:text-[#9FB0C4]">Published Shop Ref</div>
                      <div className="font-mono-tabular font-semibold mt-0.5">
                        {selectedRow.retailer?.publicUnitLabel ?? selectedDossierEntry?.shopLabel ?? '—'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#475569] dark:text-[#9FB0C4]">Floor Area</div>
                      <div className="font-semibold tabular-nums mt-0.5">{formatSqm(selectedRow.unit.areaSqm)}</div>
                    </div>
                    <div>
                      <div className="text-[#475569] dark:text-[#9FB0C4]">Occupancy State</div>
                      <div className="mt-0.5">
                        <StatusLabel
                          tone={selectedRow.occupancyState === 'occupied' ? 'emerald' : selectedRow.occupancyState === 'fitout' ? 'amber' : 'slate'}
                          label={selectedRow.occupancyState}
                        />
                      </div>
                    </div>
                    {(selectedRow.retailer?.publicPhone || selectedDossierEntry?.publishedPhone) && (
                      <div>
                        <div className="text-[#475569] dark:text-[#9FB0C4]">Public Store Phone</div>
                        <div className="font-semibold tabular-nums mt-0.5 flex items-center gap-1.5">
                          <Phone className="h-3.5 w-3.5 text-[#8C6730] dark:text-[#D2B17C]" aria-hidden="true" />
                          <span>{selectedRow.retailer?.publicPhone ?? selectedDossierEntry?.publishedPhone}</span>
                        </div>
                      </div>
                    )}
                    {selectedRow.retailer?.dossierId && (
                      <div>
                        <div className="text-[#475569] dark:text-[#9FB0C4]">Directory Dossier ID</div>
                        <div className="font-mono-tabular font-semibold mt-0.5">
                          {selectedRow.retailer.dossierId}
                          {selectedDossierEntry?.formatNote ? ` · ${selectedDossierEntry.formatNote}` : ''}
                        </div>
                      </div>
                    )}
                  </div>

                  {(selectedRow.retailer?.tagline || selectedDossierEntry?.profile) && (
                    <div className="pt-3 border-t border-[#DCE4EC] dark:border-[#24364C] text-[#475569] dark:text-[#9FB0C4] space-y-1">
                      <div>{selectedDossierEntry?.profile ?? selectedRow.retailer?.tagline}</div>
                      {selectedDossierEntry?.ageRestricted && (
                        <div className="text-[11px] font-semibold text-rose-600 dark:text-rose-300">
                          Age-restricted retail classification (18+ governance applies)
                        </div>
                      )}
                    </div>
                  )}

                  {(selectedRow.retailer?.sharedBrands?.length ||
                    selectedRow.retailer?.reconciliationNote ||
                    selectedDossierEntry?.reconciliationNote ||
                    selectedAnchorProfile?.digitalProposal) && (
                    <div className="pt-3 border-t border-[#DCE4EC] dark:border-[#24364C] flex items-start gap-2 text-[11px] text-[#8C6730] dark:text-[#D2B17C]">
                      <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                      <div className="space-y-1 leading-relaxed">
                        {selectedRow.retailer?.sharedBrands?.length ? (
                          <div>Shared bay brands: {selectedRow.retailer.sharedBrands.join(', ')}</div>
                        ) : null}
                        {(selectedDossierEntry?.reconciliationNote || selectedRow.retailer?.reconciliationNote) && (
                          <div>{selectedDossierEntry?.reconciliationNote ?? selectedRow.retailer?.reconciliationNote}</div>
                        )}
                        {selectedAnchorProfile?.digitalProposal && (
                          <div className="text-[#475569] dark:text-[#9FB0C4]">
                            Digital Plan: {selectedAnchorProfile.digitalProposal}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {(selectedRow.retailer?.officialProfileUrl || selectedDossierEntry?.officialProfileUrl) && (
                    <div className="pt-2">
                      <a
                        href={selectedDossierEntry?.officialProfileUrl ?? selectedRow.retailer?.officialProfileUrl}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="inline-flex items-center gap-1.5 font-semibold text-[#8C6730] dark:text-[#D2B17C] hover:underline"
                      >
                        <span>Official Mall at Newmarket Store Profile</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  <SecondaryButton
                    type="button"
                    onClick={() => router.push(`/map?unit=${selectedRow.unit.unitCode}`)}
                    className="text-xs"
                  >
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Locate on Mall Map</span>
                  </SecondaryButton>
                  <SecondaryButton
                    type="button"
                    onClick={() => router.push('/maintenance')}
                    className="text-xs"
                  >
                    <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Maintenance ({selectedUnitTickets.length})</span>
                  </SecondaryButton>
                  {canEdit && selectedRow.occ && (
                    <SecondaryButton
                      type="button"
                      onClick={() => openEditModal(selectedRow.occ!)}
                      className="text-xs"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Edit Store</span>
                    </SecondaryButton>
                  )}
                  {canEdit && selectedRow.occ && (
                    <DangerButton
                      type="button"
                      onClick={() => closeDemoOccupancy(selectedRow.occ!.id)}
                      className="text-xs"
                    >
                      <UserX className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Close Occupancy</span>
                    </DangerButton>
                  )}
                </div>
              </div>
            )}

            {profileTab === 'contacts' && (
              <div className="divide-y divide-[#DCE4EC] dark:divide-[#24364C] border-y border-[#DCE4EC] dark:border-[#24364C]">
                {selectedRow.occ?.contacts.length ? (
                  selectedRow.occ.contacts.map((c) => (
                    <div key={c.id} className="py-3.5 text-xs space-y-1">
                      <div className="font-semibold text-sm">{c.name}</div>
                      <div className="text-[#8C6730] dark:text-[#D2B17C]">{c.role}</div>
                      <div className="text-[#475569] dark:text-[#9FB0C4]">{c.email} · {c.phoneMasked}</div>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-[#475569] dark:text-[#9FB0C4] py-4">No active tenant contacts for this vacant unit.</p>
                )}
              </div>
            )}

            {profileTab === 'lease' && (
              <div className="rounded-[14px] border border-[#DCE4EC] dark:border-[#24364C] p-4 text-xs space-y-2.5">
                {selectedRow.occ ? (
                  <>
                    <div className="flex justify-between">
                      <span className="text-[#475569] dark:text-[#9FB0C4]">External Lease Ref</span>
                      <span className="font-mono-tabular font-medium">{selectedRow.occ.leaseRefId}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#475569] dark:text-[#9FB0C4]">Active Term</span>
                      <span className="tabular-nums">{formatDateZA(selectedRow.occ.activeFrom)} — {formatDateZA(selectedRow.occ.activeTo)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#475569] dark:text-[#9FB0C4]">Turnover Reporting Obligation</span>
                      <span>{selectedRow.occ.reportingRequired ? 'Required Monthly' : 'Exempt'}</span>
                    </div>
                    {canSeeTurnover && (
                      <div className="flex justify-between">
                        <span className="text-[#475569] dark:text-[#9FB0C4]">Demo Base Rent Ref</span>
                        <span className="tabular-nums">{formatZAR(selectedRow.occ.monthlyBaseRentEstimateCents)}</span>
                      </div>
                    )}
                    <p className="text-[11px] text-[#64748B] pt-2 border-t border-[#DCE4EC] dark:border-[#24364C]">
                      Reference only — existing property accounting/MRI system remains legal source of truth.
                    </p>
                  </>
                ) : (
                  <p className="text-[#475569] dark:text-[#9FB0C4]">Unit is currently available for leasing.</p>
                )}
              </div>
            )}

            {profileTab === 'documents' && (
              <div className="divide-y divide-[#DCE4EC] dark:divide-[#24364C]">
                {selectedUnitCerts.length === 0 ? (
                  <div className="text-xs text-[#475569] dark:text-[#9FB0C4] flex items-center gap-2 py-4">
                    <FileText className="h-4 w-4" />
                    <span>No store-specific compliance certificates flagged for this unit in demo seed.</span>
                  </div>
                ) : (
                  selectedUnitCerts.map((cert) => (
                    <div key={cert.id} className="py-3 text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold">{cert.docType}</span>
                        <StatusLabel
                          tone={cert.status === 'valid' ? 'emerald' : cert.status === 'expired' ? 'coral' : 'amber'}
                          label={cert.status.replace('_', ' ')}
                        />
                      </div>
                      <div className="text-[#475569] dark:text-[#9FB0C4]">
                        Expires {formatDateZA(cert.expiryDate)} · {cert.issuer}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {profileTab === 'work_orders' && (
              <div className="divide-y divide-[#DCE4EC] dark:divide-[#24364C]">
                {selectedUnitTickets.length === 0 ? (
                  <p className="text-xs text-[#475569] dark:text-[#9FB0C4] py-4">No maintenance tickets logged for {selectedRow.unit.unitCode}.</p>
                ) : (
                  selectedUnitTickets.map((t) => (
                    <div key={t.id} className="py-3 text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-mono-tabular font-medium text-[#8C6730] dark:text-[#D2B17C]">{t.ticketNumber}</span>
                        <StatusLabel tone={t.status === 'resolved' ? 'emerald' : 'amber'} label={t.status.replace('_', ' ')} />
                      </div>
                      <div className="font-medium text-sm">{t.title}</div>
                      <div className="text-[#475569] dark:text-[#9FB0C4]">Reported by {t.reporterName}</div>
                    </div>
                  ))
                )}
              </div>
            )}

            {profileTab === 'history' && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs text-[#475569] dark:text-[#9FB0C4]">
                  <History className="h-4 w-4" aria-hidden="true" />
                  <span>Occupancy lifecycle for physical unit {selectedRow.unit.unitCode}</span>
                </div>
                {selectedUnitHistory.length === 0 ? (
                  <p className="text-xs text-[#475569] dark:text-[#9FB0C4]">No prior occupancy history seeded.</p>
                ) : (
                  <div className="divide-y divide-[#DCE4EC] dark:divide-[#24364C] border-y border-[#DCE4EC] dark:border-[#24364C]">
                    {selectedUnitHistory.map((h) => {
                      const ret = retailersById.get(h.retailerId);
                      return (
                        <div key={h.id} className="py-3 text-xs space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold">{ret?.displayName ?? 'Historical Tenant'}</span>
                            <StatusLabel
                              tone={h.tradingStatus === 'active' ? 'emerald' : 'slate'}
                              label={h.tradingStatus}
                            />
                          </div>
                          <div className="text-[#475569] dark:text-[#9FB0C4] tabular-nums">
                            {formatDateZA(h.activeFrom)} — {formatDateZA(h.activeTo)} · Ref {h.leaseRefId}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </Drawer>

      {/* Assign Store Modal (3-Step Guided Wizard) */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Assign Retailer to Vacant Unit"
        subtitle="Guided 3-step demo onboarding — updates centre occupancy and GLA metrics immediately"
      >
        {addConfirmedName ? (
          <SubmissionSuccessPanel
            title="Store Assigned (Demo State)"
            referenceCode={addConfirmedName}
            summary="The physical unit is now marked active in the registry and all Command Centre occupancy KPIs have recalculated."
            primaryLabel="Done"
            onPrimary={() => setAddOpen(false)}
            secondaryLabel="Assign Another Store"
            onSecondary={openAddModal}
          />
        ) : (
          <form onSubmit={handleCreateSubmit} className="space-y-4 text-xs">
            <SubmissionStepBar
              steps={[
                { id: 'unit', label: 'Unit & Brand' },
                { id: 'lease', label: 'Lease & Contact' },
                { id: 'review', label: 'Review & Activate' },
              ]}
              currentStep={addStep}
              onStepSelect={(idx) => {
                setFormError(null);
                setAddStep(idx);
              }}
            />

            {formError && (
              <div className="rounded-lg bg-rose-500/15 border border-rose-500/30 px-3 py-2 text-rose-600 dark:text-rose-300">
                {formError}
              </div>
            )}

            {addStep === 0 && (
              <div className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="add-unit" className="block font-medium mb-1">
                      Target Physical Unit
                    </label>
                    <select
                      id="add-unit"
                      value={formUnitId}
                      onChange={(e) => setFormUnitId(e.target.value)}
                      className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2"
                    >
                      {propUnits.map((u) => {
                        const occ = activeOccByUnit.get(u.id);
                        return (
                          <option key={u.id} value={u.id}>
                            {u.unitCode} · {u.areaSqm} m² ({occ ? 'Occupied' : 'Vacant'})
                          </option>
                        );
                      })}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="add-cat" className="block font-medium mb-1">
                      Retail Category
                    </label>
                    <select
                      id="add-cat"
                      value={formCategory}
                      onChange={(e) => setFormCategory(e.target.value as RetailCategory)}
                      className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="add-name" className="block font-medium mb-1">
                    Retailer / Brand Name *
                  </label>
                  <input
                    id="add-name"
                    type="text"
                    value={formRetailerName}
                    onChange={(e) => setFormRetailerName(e.target.value)}
                    placeholder="e.g. Yuppiechef / New Concept Store"
                    className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2"
                  />
                </div>

                <div>
                  <label htmlFor="add-tagline" className="block font-medium mb-1">
                    Store Offering Note (Optional)
                  </label>
                  <input
                    id="add-tagline"
                    type="text"
                    value={formTagline}
                    onChange={(e) => setFormTagline(e.target.value)}
                    placeholder="e.g. Speciality retail or food concept"
                    className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <SecondaryButton type="button" onClick={() => setAddOpen(false)}>
                    Cancel
                  </SecondaryButton>
                  <PrimaryButton
                    type="button"
                    onClick={() => {
                      if (!formRetailerName.trim()) {
                        setFormError('Please enter a store brand name to proceed.');
                        return;
                      }
                      if (activeOccByUnit.has(formUnitId)) {
                        setFormError('Selected unit already has an active occupancy. Choose a Vacant unit.');
                        return;
                      }
                      setFormError(null);
                      setAddStep(1);
                    }}
                  >
                    Continue to Lease &amp; Contact →
                  </PrimaryButton>
                </div>
              </div>
            )}

            {addStep === 1 && (
              <div className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="add-contact" className="block font-medium mb-1">
                      Store Manager Name *
                    </label>
                    <input
                      id="add-contact"
                      type="text"
                      value={formContactName}
                      onChange={(e) => setFormContactName(e.target.value)}
                      placeholder="e.g. Tshepo Maseko"
                      className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2"
                    />
                  </div>
                  <div>
                    <label htmlFor="add-email" className="block font-medium mb-1">
                      Demo Email (@example.com) *
                    </label>
                    <input
                      id="add-email"
                      type="email"
                      value={formContactEmail}
                      onChange={(e) => setFormContactEmail(e.target.value)}
                      placeholder="manager@example.com"
                      className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="add-from" className="block font-medium mb-1">
                      Occupancy Start
                    </label>
                    <input
                      id="add-from"
                      type="date"
                      value={formActiveFrom}
                      onChange={(e) => setFormActiveFrom(e.target.value)}
                      className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2"
                    />
                  </div>
                  <div>
                    <label htmlFor="add-to" className="block font-medium mb-1">
                      Occupancy End
                    </label>
                    <input
                      id="add-to"
                      type="date"
                      value={formActiveTo}
                      onChange={(e) => setFormActiveTo(e.target.value)}
                      className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formReporting}
                    onChange={(e) => setFormReporting(e.target.checked)}
                  />
                  <span>Requires monthly ZAR turnover submission</span>
                </label>

                <div className="flex justify-between gap-2 pt-2">
                  <SecondaryButton type="button" onClick={() => setAddStep(0)}>
                    ← Back
                  </SecondaryButton>
                  <PrimaryButton
                    type="button"
                    onClick={() => {
                      if (!formContactName.trim() || !formContactEmail.trim()) {
                        setFormError('Store Manager name and demo email are required.');
                        return;
                      }
                      if (formActiveFrom > formActiveTo) {
                        setFormError('Lease end date must be after the start date.');
                        return;
                      }
                      setFormError(null);
                      setAddStep(2);
                    }}
                  >
                    Review Activation →
                  </PrimaryButton>
                </div>
              </div>
            )}

            {addStep === 2 && (
              <div className="space-y-4">
                <SubmissionReviewCard
                  heading="Confirm Store Onboarding"
                  rows={[
                    {
                      label: 'Physical Unit',
                      value: (() => {
                        const u = propUnits.find((x) => x.id === formUnitId);
                        return u ? `${u.unitCode} · ${u.areaSqm} m² (${u.zone})` : formUnitId;
                      })(),
                    },
                    { label: 'Retailer & Category', value: `${formRetailerName} · ${formCategory}` },
                    { label: 'Primary Contact', value: `${formContactName} (${formContactEmail})` },
                    {
                      label: 'Lease Term',
                      value: `${formatDateZA(formActiveFrom)} — ${formatDateZA(formActiveTo)}`,
                    },
                  ]}
                />
                <div className="flex justify-between gap-2 pt-1">
                  <SecondaryButton type="button" onClick={() => setAddStep(1)}>
                    ← Back
                  </SecondaryButton>
                  <PrimaryButton type="submit">Activate Demo Store</PrimaryButton>
                </div>
              </div>
            )}
          </form>
        )}
      </Modal>

      {/* Edit Store Modal */}
      <Modal
        open={Boolean(editOcc)}
        onClose={() => setEditOcc(null)}
        title="Edit Demo Store Profile"
      >
        <form onSubmit={handleEditSubmit} className="space-y-4 text-xs">
          {formError && (
            <div className="rounded-lg bg-rose-500/15 border border-rose-500/30 px-3 py-2 text-rose-600 dark:text-rose-300">
              {formError}
            </div>
          )}
          <div>
            <label className="block font-medium mb-1">Store Display Name *</label>
            <input
              type="text"
              required
              value={formRetailerName}
              onChange={(e) => setFormRetailerName(e.target.value)}
              className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Category</label>
              <select
                value={formCategory}
                onChange={(e) => setFormCategory(e.target.value as RetailCategory)}
                className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Lease End Date</label>
              <input
                type="date"
                value={formActiveTo}
                onChange={(e) => setFormActiveTo(e.target.value)}
                className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Primary Contact *</label>
              <input
                type="text"
                required
                value={formContactName}
                onChange={(e) => setFormContactName(e.target.value)}
                className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Email</label>
              <input
                type="email"
                required
                value={formContactEmail}
                onChange={(e) => setFormContactEmail(e.target.value)}
                className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <SecondaryButton type="button" onClick={() => setEditOcc(null)}>Cancel</SecondaryButton>
            <PrimaryButton type="submit">Update Profile</PrimaryButton>
          </div>
        </form>
      </Modal>
    </div>
  );
}
