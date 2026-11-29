'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { toast } from 'sonner';
import { demoPlatformAdapter } from './adapters';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  type BlueprintModule,
} from './blueprint-constraints';
import {
  checkUnitOccupancyOverlap,
  computePropertyKPIs,
  hasBookingOverlap,
  type PropertyKPIs,
  validateTicketTransition,
} from './domain';
import {
  buildAutomatedSlaNotifications,
  DEFAULT_SLA_WARNING_HOURS,
  getScopedSlaAlerts,
  type SlaAlertSummaryItem,
} from './maintenance-alerts';
import { auth, googleProvider, testConnection } from './firebase';
import {
  ensureUserAndWorkspace,
  recordWorkspaceOperation,
  subscribeWorkspaceOperations,
  syncWorkspacePreferences,
  updateCloudOperationStatus,
  type CloudOperationSummary,
  type CloudUserProfile,
} from './firebase-sync';
import { createInitialDemoState, DEMO_USERS } from './seed-data';
import type {
  Announcement,
  AppState,
  AudienceType,
  BookingStatus,
  Campaign,
  ComplianceCertificate,
  DemoUser,
  DocumentItem,
  ExhibitionBooking,
  MaintenanceTicket,
  Occupancy,
  Property,
  RetailCategory,
  Retailer,
  SecurityIncident,
  TicketCategory,
  TicketPriority,
  TicketStatus,
} from './types';
import type { OnboardingMissionId } from './submission';

export type OnboardingTrackId =
  | 'welcome'
  | 'upload_sandbox'
  | 'fault_ticket'
  | 'store_submissions'
  | 'operations_bookings';

export type ThemeMode = 'dark' | 'light';
export type AuthMode = 'unauthenticated' | 'google' | 'demo';

export interface ActiveGoogleAccount {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string | null;
  isAdmin: boolean;
  assignedRole: DemoUser['role'];
}

interface AppContextValue {
  state: AppState;
  hydrated: boolean;
  authReady: boolean;
  authMode: AuthMode;
  authLoading: boolean;
  authError: string | null;
  googleAccount: ActiveGoogleAccount | null;
  cloudOperations: CloudOperationSummary[];
  cloudSyncStatus: 'idle' | 'syncing' | 'connected' | 'error';
  signInWithGoogle: () => Promise<void>;
  enterDemoProfile: (userId?: string) => void;
  signOutWorkspace: () => Promise<void>;
  resolveCloudOperation: (opId: string, status: 'resolved' | 'archived') => Promise<void>;
  theme: ThemeMode;
  setTheme: (mode: ThemeMode) => void;
  toggleTheme: () => void;
  activeUser: DemoUser;
  activeProperty: Property;
  kpis: PropertyKPIs;
  unreadNotificationsCount: number;
  visibleNotifications: AppState['notifications'];
  slaAlertLeadHours: 4 | 8 | 12 | 24;
  setSlaAlertLeadHours: (hours: 4 | 8 | 12 | 24) => void;
  slaAlerts: SlaAlertSummaryItem[];
  dismissedSlaAlertIds: string[];
  dismissSlaAlert: (alertId: string) => void;
  resetDismissedSlaAlerts: () => void;
  advanceDemoClockHours: (hours: number) => void;
  resetDemoClock: () => void;
  runMaintenanceSlaSweep: (options?: { announceToast?: boolean }) => number;
  switchRole: (userId: string) => void;
  switchProperty: (propertyId: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  setGuidedStep: (step: number | null) => void;
  onboardingOpen: boolean;
  onboardingTrack: OnboardingTrackId;
  completedMissions: OnboardingMissionId[];
  openOnboarding: (track?: OnboardingTrackId) => void;
  closeOnboarding: () => void;
  markMissionComplete: (id: OnboardingMissionId) => void;
  resetOnboarding: () => void;
  resetDemoData: () => void;
  exportDemoJson: () => string;

  // Tenant & Occupancy actions
  addDemoOccupancy: (input: {
    unitId: string;
    retailerName: string;
    category: RetailCategory;
    tagline: string;
    contactName: string;
    contactEmail: string;
    activeFrom: string;
    activeTo: string;
    reportingRequired: boolean;
  }) => { ok: boolean; error?: string };
  updateDemoOccupancy: (
    occupancyId: string,
    patch: {
      retailerName: string;
      category: RetailCategory;
      contactName: string;
      contactEmail: string;
      activeTo: string;
      reportingRequired: boolean;
    }
  ) => { ok: boolean; error?: string };
  closeDemoOccupancy: (occupancyId: string) => void;

  // Maintenance actions
  createTicket: (input: {
    unitId: string | null;
    occupancyId: string | null;
    locationLabel: string;
    title: string;
    description: string;
    category: TicketCategory;
    priority: TicketPriority;
    slaHoursOverride?: number;
    photoPreviewUrl?: string;
  }) => MaintenanceTicket;
  transitionTicket: (
    ticketId: string,
    nextStatus: TicketStatus,
    options?: {
      contractorId?: string | null;
      priority?: TicketPriority;
      note?: string;
      completionNotes?: string;
      completionEvidenceUrl?: string;
    }
  ) => { ok: boolean; error?: string };

  // Campaign actions
  createCampaign: (input: {
    name: string;
    seasonTag: string;
    brief: string;
    startDate: string;
    endDate: string;
    submissionDeadline: string;
    channels: string[];
    invitedOccupancyIds: string[];
  }) => Campaign;
  respondCampaignInvite: (campaignId: string, occupancyId: string, response: 'accepted' | 'declined') => void;
  submitCampaignOffer: (input: {
    campaignId: string;
    occupancyId: string;
    offerHeadline: string;
    offerDetails: string;
    artworkLabel: string;
    artworkColor: string;
    channels: string[];
  }) => void;
  reviewCampaignSubmission: (
    campaignId: string,
    submissionId: string,
    decision: 'approved' | 'changes_requested',
    reviewerNote: string
  ) => void;
  publishCampaign: (campaignId: string) => void;

  // Communications actions
  publishAnnouncement: (input: {
    title: string;
    body: string;
    category: Announcement['category'];
    audienceType: AudienceType;
    selectedCategory?: RetailCategory;
    selectedOccupancyIds?: string[];
    requiresAcknowledgement: boolean;
    ackDeadline?: string;
    asDraft?: boolean;
  }) => void;
  acknowledgeAnnouncement: (announcementId: string, occupancyId: string) => void;

  // Exhibition actions
  createExhibitionBooking: (input: {
    spaceId: string;
    applicantCompany: string;
    contactName: string;
    contactEmail: string;
    activationTitle: string;
    startDate: string;
    endDate: string;
    notes: string;
  }) => { ok: boolean; error?: string };
  transitionExhibitionBooking: (bookingId: string, nextStatus: BookingStatus) => { ok: boolean; error?: string };

  // Reporting / Turnover actions
  submitSalesReturn: (input: {
    periodId: string;
    occupancyId: string;
    amountCents: number;
    vatBasis: 'excl_vat' | 'incl_vat';
  }) => { ok: boolean; error?: string };
  reviewSalesReturn: (
    returnId: string,
    decision: 'approved' | 'changes_requested',
    note: string
  ) => void;

  // Compliance, Security, Documents
  updateComplianceCertStatus: (certId: string, status: ComplianceCertificate['status']) => void;
  submitComplianceCertificate: (input: {
    occupancyId: string;
    docType: ComplianceCertificate['docType'];
    issuer: string;
    effectiveDate: string;
    expiryDate: string;
    fileName?: string;
  }) => { ok: boolean; error?: string };
  createSecurityIncident: (input: {
    title: string;
    zone: SecurityIncident['zone'];
    severity: SecurityIncident['severity'];
    summary: string;
  }) => void;
  reviewAccessRequest: (reqId: string, decision: 'approved' | 'denied') => void;
  addDemoDocument: (input: {
    title: string;
    category: DocumentItem['category'];
    fileName: string;
    mimeType: string;
    sizeBytes: number;
    visibility: DocumentItem['visibility'];
    previewDataUrl?: string;
  }) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const THEME_KEY = 'newmarket_one_theme_v1';
const ONBOARDING_KEY = 'newmarket_one_onboarding_v1';
const AUTH_MODE_KEY = 'newmarket_one_auth_mode_v1';
const SLA_SETTINGS_KEY = 'newmarket_one_sla_settings_v1';
const BASELINE_DEMO_CLOCK_ISO = '2026-11-26T09:15:00+02:00';

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(() => createInitialDemoState());
  const [hydrated, setHydrated] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>('unauthenticated');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [googleAccount, setGoogleAccount] = useState<ActiveGoogleAccount | null>(null);
  const [cloudOperations, setCloudOperations] = useState<CloudOperationSummary[]>([]);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<'idle' | 'syncing' | 'connected' | 'error'>('idle');
  const [theme, setThemeState] = useState<ThemeMode>('dark');
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [onboardingTrack, setOnboardingTrack] = useState<OnboardingTrackId>('welcome');
  const [completedMissions, setCompletedMissions] = useState<OnboardingMissionId[]>([]);
  const [slaAlertLeadHours, setSlaAlertLeadHoursState] = useState<4 | 8 | 12 | 24>(
    DEFAULT_SLA_WARNING_HOURS as 12
  );
  const [dismissedSlaAlertIds, setDismissedSlaAlertIds] = useState<string[]>([]);
  const themeRef = useRef<ThemeMode>('dark');
  const hasHydratedSlaRef = useRef(false);

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    void testConnection();
    queueMicrotask(() => {
      const loaded = demoPlatformAdapter.loadState(createInitialDemoState);
      let loadedLeadHours: 4 | 8 | 12 | 24 = 12;
      let loadedDismissed: string[] = [];
      try {
        const savedTheme = window.localStorage.getItem(THEME_KEY) as ThemeMode | null;
        if (savedTheme === 'light' || savedTheme === 'dark') {
          setThemeState(savedTheme);
          themeRef.current = savedTheme;
          document.documentElement.classList.toggle('dark', savedTheme === 'dark');
        } else {
          document.documentElement.classList.add('dark');
        }
        const savedMissions = window.localStorage.getItem(ONBOARDING_KEY);
        if (savedMissions) {
          const parsed = JSON.parse(savedMissions);
          if (Array.isArray(parsed)) setCompletedMissions(parsed);
        }
        const savedSla = window.localStorage.getItem(SLA_SETTINGS_KEY);
        if (savedSla) {
          const parsedSla = JSON.parse(savedSla) as {
            warningLeadHours?: number;
            dismissedAlertIds?: unknown;
          };
          if (
            parsedSla.warningLeadHours === 4 ||
            parsedSla.warningLeadHours === 8 ||
            parsedSla.warningLeadHours === 12 ||
            parsedSla.warningLeadHours === 24
          ) {
            loadedLeadHours = parsedSla.warningLeadHours;
          }
          if (Array.isArray(parsedSla.dismissedAlertIds)) {
            loadedDismissed = parsedSla.dismissedAlertIds.filter(
              (id): id is string => typeof id === 'string'
            );
          }
        }
        const params = new URLSearchParams(window.location.search);
        const autoStart = params.get('autostart') === '1';
        const savedMode = window.localStorage.getItem(AUTH_MODE_KEY);
        if (autoStart || savedMode === 'demo') {
          window.localStorage.setItem(AUTH_MODE_KEY, 'demo');
          setAuthMode((curr) => (curr === 'google' ? curr : 'demo'));
        }
      } catch {
        document.documentElement.classList.add('dark');
      }

      const reconciledUsers = DEMO_USERS;
      const validActiveUserId = reconciledUsers.some((u) => u.id === loaded.activeUserId)
        ? loaded.activeUserId
        : 'user-centre-mgr';

      const initialSweep = buildAutomatedSlaNotifications({
        tickets: loaded.tickets,
        existingNotifications: loaded.notifications,
        nowIso: loaded.demoClockIso,
        propertyId: loaded.activePropertyId,
        warningLeadHours: loadedLeadHours,
        dismissedAlertIds: loadedDismissed,
      });

      setSlaAlertLeadHoursState(loadedLeadHours);
      setDismissedSlaAlertIds(loadedDismissed);
      setState({
        ...loaded,
        users: reconciledUsers,
        activeUserId: validActiveUserId,
        notifications: initialSweep.notifications,
      });
      hasHydratedSlaRef.current = true;
      setHydrated(true);
    });
  }, []);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setGoogleAccount(null);
        setCloudOperations([]);
        setCloudSyncStatus('idle');
        setAuthMode((prev) => {
          try {
            const params = new URLSearchParams(window.location.search);
            const saved = window.localStorage.getItem(AUTH_MODE_KEY);
            if (params.get('autostart') === '1' || saved === 'demo') return 'demo';
          } catch {
            // Ignore
          }
          return prev === 'demo' ? 'demo' : 'unauthenticated';
        });
        setAuthReady(true);
        return;
      }

      setCloudSyncStatus('syncing');
      try {
        const { profile, workspace } = await ensureUserAndWorkspace(
          user,
          'prop-newmarket',
          themeRef.current
        );
        const isAdmin =
          (user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() &&
            user.emailVerified) ||
          profile.assignedRole === 'centre_manager';

        setGoogleAccount({
          uid: profile.uid,
          email: profile.email,
          displayName: profile.displayName,
          photoURL: profile.photoURL ?? user.photoURL ?? null,
          isAdmin,
          assignedRole: profile.assignedRole,
        });
        setAuthMode('google');
        setAuthError(null);
        setCloudSyncStatus('connected');

        try {
          window.localStorage.setItem(AUTH_MODE_KEY, 'google');
        } catch {
          // Ignore
        }

        // Apply saved cloud workspace preferences cleanly
        setState((prev) => {
          const matchingRoleUser =
            prev.users.find((u) => u.role === workspace.activeRoleId) ??
            prev.users.find((u) => u.role === profile.assignedRole);
          const next = {
            ...prev,
            activePropertyId: prev.properties.some((p) => p.id === workspace.activePropertyId)
              ? workspace.activePropertyId
              : prev.activePropertyId,
            activeUserId: matchingRoleUser ? matchingRoleUser.id : prev.activeUserId,
          };
          demoPlatformAdapter.saveState(next);
          return next;
        });
      } catch (error) {
        console.error('Failed to sync Google workspace profile:', error);
        setCloudSyncStatus('error');
        setAuthError(
          error instanceof Error
            ? 'Signed in with Google, but Firestore workspace sync failed.'
            : 'Workspace sync failed.'
        );
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsubscribeAuth();
  }, []);

  // Attach Firestore operations listener ONLY when authenticated and auth is ready
  const activeGoogleUid = authReady && authMode === 'google' ? googleAccount?.uid ?? null : null;
  useEffect(() => {
    if (!activeGoogleUid) return;
    const unsubscribeOps = subscribeWorkspaceOperations(
      activeGoogleUid,
      (ops) => {
        setCloudOperations(ops);
        setCloudSyncStatus('connected');
      },
      (err) => {
        console.error('Firestore listener error:', err);
        setCloudSyncStatus('error');
      }
    );
    return () => unsubscribeOps();
  }, [activeGoogleUid]);

  const persist = useCallback((updater: (prev: AppState) => AppState) => {
    setState((prev) => {
      const next = updater(prev);
      demoPlatformAdapter.saveState(next);
      return next;
    });
  }, []);

  const recordCloudActivity = useCallback(
    (input: {
      propertyId: string;
      module: BlueprintModule;
      actionType: string;
      title: string;
      summary: string;
      entityRef?: string;
      tags?: string[];
    }) => {
      if (!activeGoogleUid) return;
      void recordWorkspaceOperation(activeGoogleUid, input).catch((err) => {
        console.error('Cloud operation sync error:', err);
      });
    },
    [activeGoogleUid]
  );

  const setTheme = useCallback(
    (mode: ThemeMode) => {
      setThemeState(mode);
      themeRef.current = mode;
      document.documentElement.classList.toggle('dark', mode === 'dark');
      try {
        window.localStorage.setItem(THEME_KEY, mode);
      } catch {
        // Ignore
      }
      if (activeGoogleUid) {
        void syncWorkspacePreferences(activeGoogleUid, { themeMode: mode }).catch(() => {});
      }
    },
    [activeGoogleUid]
  );

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  }, [theme, setTheme]);

  const signInWithGoogle = useCallback(async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      toast.success('Signed in with Google · Cloud workspace active');
    } catch (error) {
      const code = (error as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError('Google sign-in popup was closed before completion.');
      } else if (code === 'auth/popup-blocked') {
        setAuthError('Browser blocked the Google sign-in popup. Allow popups or launch a Demo Profile.');
      } else {
        setAuthError(
          error instanceof Error ? error.message : 'Unable to complete Google sign-in.'
        );
      }
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const enterDemoProfile = useCallback(
    (userId?: string) => {
      setAuthError(null);
      if (userId) {
        const previousUser = state.users.find((u) => u.id === state.activeUserId) ?? null;
        const target = state.users.find((u) => u.id === userId);
        if (target) {
          persist((prev) => ({
            ...prev,
            activeUserId: target.id,
            activePropertyId: target.propertyIds.includes(prev.activePropertyId)
              ? prev.activePropertyId
              : target.propertyIds[0],
          }));
          window.dispatchEvent(
            new CustomEvent('newmarket:persona-transition', {
              detail: { targetUser: target, previousUser },
            })
          );
          toast.success(`Entered Demo Workspace as ${target.roleLabel}`, {
            description: `${target.name} · ${target.scopeSummary}`,
          });
        }
      }
      setAuthMode('demo');
      try {
        window.localStorage.setItem(AUTH_MODE_KEY, 'demo');
      } catch {
        // Ignore
      }
    },
    [state.users, state.activeUserId, persist]
  );

  const signOutWorkspace = useCallback(async () => {
    setAuthLoading(true);
    try {
      if (auth.currentUser) {
        await signOut(auth);
      }
      setGoogleAccount(null);
      setCloudOperations([]);
      setCloudSyncStatus('idle');
      setAuthMode('unauthenticated');
      try {
        window.localStorage.removeItem(AUTH_MODE_KEY);
      } catch {
        // Ignore
      }
      toast.info('Signed out of workspace');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Sign-out failed');
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const resolveCloudOperation = useCallback(
    async (opId: string, status: 'resolved' | 'archived') => {
      if (!activeGoogleUid) return;
      await updateCloudOperationStatus(activeGoogleUid, opId, status);
      toast.success(`Cloud operation marked ${status}`);
    },
    [activeGoogleUid]
  );

  const activeUser = useMemo(
    () => state.users.find((u) => u.id === state.activeUserId) ?? state.users[0],
    [state.users, state.activeUserId]
  );

  const activeProperty = useMemo(
    () => state.properties.find((p) => p.id === state.activePropertyId) ?? state.properties[0],
    [state.properties, state.activePropertyId]
  );

  const kpis = useMemo(
    () => computePropertyKPIs(state, activeProperty.id),
    [state, activeProperty.id]
  );

  const visibleNotifications = useMemo(() => {
    return state.notifications.filter((n) => {
      if (n.propertyId !== activeProperty.id) return false;
      if (!n.targetRoles.includes(activeUser.role)) return false;
      if (
        n.targetOccupancyId &&
        activeUser.role === 'store_manager' &&
        n.targetOccupancyId !== activeUser.occupancyId
      ) {
        return false;
      }
      if (
        n.targetContractorId &&
        activeUser.role === 'contractor' &&
        n.targetContractorId !== activeUser.contractorId
      ) {
        return false;
      }
      return true;
    });
  }, [state.notifications, activeProperty.id, activeUser]);

  const unreadNotificationsCount = useMemo(
    () => visibleNotifications.filter((n) => !n.read).length,
    [visibleNotifications]
  );

  const slaAlerts = useMemo(
    () =>
      getScopedSlaAlerts({
        user: activeUser,
        tickets: state.tickets,
        propertyId: activeProperty.id,
        nowIso: state.demoClockIso,
        warningLeadHours: slaAlertLeadHours,
        dismissedAlertIds: dismissedSlaAlertIds,
      }),
    [
      activeUser,
      state.tickets,
      activeProperty.id,
      state.demoClockIso,
      slaAlertLeadHours,
      dismissedSlaAlertIds,
    ]
  );

  const saveSlaSettings = useCallback(
    (leadHours: 4 | 8 | 12 | 24, dismissedIds: string[]) => {
      try {
        window.localStorage.setItem(
          SLA_SETTINGS_KEY,
          JSON.stringify({
            warningLeadHours: leadHours,
            dismissedAlertIds: dismissedIds,
          })
        );
      } catch {
        // Ignore storage errors
      }
    },
    []
  );

  const runMaintenanceSlaSweep = useCallback(
    (options?: {
      announceToast?: boolean;
      overrideLeadHours?: 4 | 8 | 12 | 24;
      overrideDismissed?: string[];
    }) => {
      const leadHours = options?.overrideLeadHours ?? slaAlertLeadHours;
      const dismissed = options?.overrideDismissed ?? dismissedSlaAlertIds;
      let triggeredCount = 0;
      let firstTriggeredLabel = '';

      setState((prev) => {
        const result = buildAutomatedSlaNotifications({
          tickets: prev.tickets,
          existingNotifications: prev.notifications,
          nowIso: prev.demoClockIso,
          propertyId: prev.activePropertyId,
          warningLeadHours: leadHours,
          dismissedAlertIds: dismissed,
        });

        const scopedNew = result.newlyTriggeredAlerts.filter((item) => {
          if (activeUser.role === 'store_manager') {
            return item.ticket.occupancyId === activeUser.occupancyId;
          }
          if (activeUser.role === 'contractor') {
            return item.ticket.assignedContractorId === activeUser.contractorId;
          }
          return true;
        });

        triggeredCount = result.activeAlerts.length;
        if (scopedNew.length > 0) {
          firstTriggeredLabel = `${scopedNew[0].ticket.ticketNumber} (${scopedNew[0].evaluation.countdownLabel})`;
        }

        const prevSig = prev.notifications
          .map((n) => `${n.id}:${n.read ? '1' : '0'}:${n.description}`)
          .join('|');
        const nextSig = result.notifications
          .map((n) => `${n.id}:${n.read ? '1' : '0'}:${n.description}`)
          .join('|');
        if (prevSig === nextSig) return prev;

        const next = { ...prev, notifications: result.notifications };
        demoPlatformAdapter.saveState(next);
        return next;
      });

      if (firstTriggeredLabel && hasHydratedSlaRef.current) {
        toast.warning(`Maintenance SLA Alert: ${firstTriggeredLabel}`, {
          description: 'Dashboard alert & notification drawer updated automatically.',
        });
      } else if (options?.announceToast) {
        toast.info(`SLA deadline sweep complete · ${triggeredCount} active alert(s)`);
      }

      return triggeredCount;
    },
    [slaAlertLeadHours, dismissedSlaAlertIds, activeUser.role, activeUser.occupancyId, activeUser.contractorId]
  );

  // Automatic SLA evaluation sweep whenever tickets, demo clock, property, or lead threshold changes
  useEffect(() => {
    if (!hydrated) return;
    queueMicrotask(() => {
      runMaintenanceSlaSweep();
    });
  }, [
    hydrated,
    state.tickets,
    state.demoClockIso,
    activeProperty.id,
    slaAlertLeadHours,
    dismissedSlaAlertIds,
    runMaintenanceSlaSweep,
  ]);

  // Periodic background SLA monitor tick (every 60s)
  useEffect(() => {
    if (!hydrated) return;
    const interval = window.setInterval(() => {
      runMaintenanceSlaSweep();
    }, 60_000);
    return () => window.clearInterval(interval);
  }, [hydrated, runMaintenanceSlaSweep]);

  const setSlaAlertLeadHours = useCallback(
    (hours: 4 | 8 | 12 | 24) => {
      setSlaAlertLeadHoursState(hours);
      saveSlaSettings(hours, dismissedSlaAlertIds);
      toast.info(`Automated SLA warning threshold updated to ${hours}h before due`);
    },
    [dismissedSlaAlertIds, saveSlaSettings]
  );

  const dismissSlaAlert = useCallback(
    (alertId: string) => {
      setDismissedSlaAlertIds((prev) => {
        if (prev.includes(alertId)) return prev;
        const next = [...prev, alertId];
        saveSlaSettings(slaAlertLeadHours, next);
        return next;
      });
      persist((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) =>
          n.id === alertId ? { ...n, read: true } : n
        ),
      }));
    },
    [slaAlertLeadHours, saveSlaSettings, persist]
  );

  const resetDismissedSlaAlerts = useCallback(() => {
    setDismissedSlaAlertIds([]);
    saveSlaSettings(slaAlertLeadHours, []);
    persist((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.autoSource === 'maintenance_sla' ? { ...n, read: false } : n
      ),
    }));
    toast.success('Restored dismissed maintenance SLA alerts');
  }, [slaAlertLeadHours, saveSlaSettings, persist]);

  const advanceDemoClockHours = useCallback(
    (hours: number) => {
      const nextMs = Date.parse(state.demoClockIso) + hours * 3600 * 1000;
      const offsetMinutes = 120; // SAST +02:00
      const sast = new Date(nextMs + offsetMinutes * 60 * 1000);
      const isoSast = `${sast.toISOString().slice(0, 19)}+02:00`;
      persist((prev) => ({
        ...prev,
        demoClockIso: isoSast,
      }));
      toast.info(`Simulated SAST clock advanced by +${hours}h`);
    },
    [state.demoClockIso, persist]
  );

  const resetDemoClock = useCallback(() => {
    persist((prev) => ({
      ...prev,
      demoClockIso: BASELINE_DEMO_CLOCK_ISO,
    }));
    toast.info('Simulated SAST clock reset to 26 Nov 2026 · 09:15');
  }, [persist]);

  const switchRole = useCallback(
    (userId: string) => {
      const previousUser = state.users.find((u) => u.id === state.activeUserId) ?? null;
      const target = state.users.find((u) => u.id === userId);
      if (!target || target.id === previousUser?.id) return;
      persist((prev) => ({
        ...prev,
        activeUserId: userId,
        activePropertyId: target.propertyIds.includes(prev.activePropertyId)
          ? prev.activePropertyId
          : target.propertyIds[0],
      }));
      window.dispatchEvent(
        new CustomEvent('newmarket:persona-transition', {
          detail: { targetUser: target, previousUser },
        })
      );
      if (activeGoogleUid) {
        void syncWorkspacePreferences(activeGoogleUid, {
          activeRoleId: target.role,
          activePropertyId: target.propertyIds[0],
        }).catch(() => {});
      }
      toast.info(`Switched simulated role to ${target.roleLabel}`, {
        description: `${target.name} · ${target.scopeSummary}`,
      });
    },
    [state.users, state.activeUserId, persist, activeGoogleUid]
  );

  const switchProperty = useCallback(
    (propertyId: string) => {
      const prop = state.properties.find((p) => p.id === propertyId);
      if (!prop) return;
      persist((prev) => ({ ...prev, activePropertyId: propertyId }));
      if (activeGoogleUid) {
        void syncWorkspacePreferences(activeGoogleUid, { activePropertyId: propertyId }).catch(() => {});
      }
      toast.info(`Active centre: ${prop.name}`);
    },
    [state.properties, persist, activeGoogleUid]
  );

  const markNotificationRead = useCallback(
    (id: string) => {
      const target = state.notifications.find((n) => n.id === id);
      if (target?.autoSource === 'maintenance_sla') {
        setDismissedSlaAlertIds((prev) => {
          if (prev.includes(id)) return prev;
          const next = [...prev, id];
          saveSlaSettings(slaAlertLeadHours, next);
          return next;
        });
      }
      persist((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
      }));
    },
    [state.notifications, slaAlertLeadHours, saveSlaSettings, persist]
  );

  const markAllNotificationsRead = useCallback(() => {
    const slaIds = state.notifications
      .filter((n) => n.autoSource === 'maintenance_sla' && n.targetRoles.includes(activeUser.role))
      .map((n) => n.id);
    if (slaIds.length > 0) {
      setDismissedSlaAlertIds((prev) => {
        const merged = Array.from(new Set([...prev, ...slaIds]));
        saveSlaSettings(slaAlertLeadHours, merged);
        return merged;
      });
    }
    persist((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.targetRoles.includes(activeUser.role) ? { ...n, read: true } : n
      ),
    }));
    toast.success('Notifications marked as read');
  }, [state.notifications, slaAlertLeadHours, saveSlaSettings, persist, activeUser.role]);

  const setGuidedStep = useCallback(
    (step: number | null) => {
      persist((prev) => ({ ...prev, guidedStep: step }));
    },
    [persist]
  );

  const openOnboarding = useCallback((track: OnboardingTrackId = 'welcome') => {
    setOnboardingTrack(track);
    setOnboardingOpen(true);
  }, []);

  const closeOnboarding = useCallback(() => {
    setOnboardingOpen(false);
  }, []);

  const markMissionComplete = useCallback((id: OnboardingMissionId) => {
    setCompletedMissions((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      try {
        window.localStorage.setItem(ONBOARDING_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  const resetOnboarding = useCallback(() => {
    setCompletedMissions([]);
    try {
      window.localStorage.removeItem(ONBOARDING_KEY);
    } catch {
      // Ignore
    }
    toast.info('Onboarding mission checklist reset');
  }, []);

  const resetDemoData = useCallback(() => {
    const fresh = demoPlatformAdapter.resetState(createInitialDemoState);
    setDismissedSlaAlertIds([]);
    setSlaAlertLeadHoursState(12);
    saveSlaSettings(12, []);
    const sweep = buildAutomatedSlaNotifications({
      tickets: fresh.tickets,
      existingNotifications: fresh.notifications,
      nowIso: fresh.demoClockIso,
      propertyId: fresh.activePropertyId,
      warningLeadHours: 12,
      dismissedAlertIds: [],
    });
    const nextState = { ...fresh, notifications: sweep.notifications };
    demoPlatformAdapter.saveState(nextState);
    setState(nextState);
    toast.success('Demo dataset reset to clean November 2026 baseline');
  }, [saveSlaSettings]);

  const exportDemoJson = useCallback(() => {
    return demoPlatformAdapter.exportDemoBundle(state);
  }, [state]);

  const addDemoOccupancy: AppContextValue['addDemoOccupancy'] = useCallback(
    (input) => {
      if (!input.retailerName.trim() || !input.contactName.trim() || !input.contactEmail.trim()) {
        return { ok: false, error: 'Retailer name, contact person, and email are required.' };
      }
      if (input.activeFrom > input.activeTo) {
        return { ok: false, error: 'Lease end date must be after start date.' };
      }
      const overlaps = checkUnitOccupancyOverlap(state.occupancies, input.unitId, input.activeFrom, input.activeTo);
      if (overlaps) {
        return { ok: false, error: 'This unit already has an active or overlapping occupancy for those dates.' };
      }
      const unit = state.units.find((u) => u.id === input.unitId);
      if (!unit) return { ok: false, error: 'Selected unit not found.' };

      const newRetId = `ret-custom-${Date.now()}`;
      const newOccId = `occ-custom-${Date.now()}`;
      const words = input.retailerName.trim().split(/\s+/);
      const monogram = words.length >= 2 ? `${words[0][0]}${words[1][0]}`.toUpperCase() : input.retailerName.slice(0, 2).toUpperCase();

      const newRetailer: Retailer = {
        id: newRetId,
        displayName: input.retailerName.trim(),
        category: input.category,
        monogram,
        accentHex: '#D2B17C',
        tagline: input.tagline.trim() || 'Newmarket ONE Demo Retailer',
        isFictionalDemo: true,
      };

      const newOcc: Occupancy = {
        id: newOccId,
        propertyId: unit.propertyId,
        unitId: unit.id,
        retailerId: newRetId,
        activeFrom: input.activeFrom,
        activeTo: input.activeTo,
        tradingStatus: 'active',
        reportingRequired: input.reportingRequired,
        leaseRefId: `MRI-DEMO-${Math.floor(4000 + Math.random() * 900)}`,
        contacts: [
          {
            id: `cnt-${Date.now()}`,
            name: input.contactName.trim(),
            role: 'Store Manager',
            email: input.contactEmail.trim(),
            phoneMasked: '+27 11 000 0999',
            isPrimary: true,
          },
        ],
        monthlyBaseRentEstimateCents: unit.areaSqm * 28000,
        version: 1,
      };

      persist((prev) => ({
        ...prev,
        retailers: [...prev.retailers, newRetailer],
        occupancies: [...prev.occupancies, newOcc],
        activities: [
          {
            id: `act-${Date.now()}`,
            propertyId: unit.propertyId,
            occurredAt: new Date().toISOString(),
            actorName: activeUser.name,
            actorRole: activeUser.roleLabel,
            module: 'tenants',
            summary: `Onboarded demo retailer ${newRetailer.displayName} into unit ${unit.unitCode}.`,
            entityRef: unit.unitCode,
          },
          ...prev.activities,
        ],
      }));
      recordCloudActivity({
        propertyId: unit.propertyId,
        module: 'tenants',
        actionType: 'tenant_onboarded',
        title: `Onboarded ${newRetailer.displayName}`,
        summary: `Assigned ${newRetailer.displayName} (${input.category}) to unit ${unit.unitCode}.`,
        entityRef: unit.unitCode,
        tags: [input.category],
      });
      toast.success(`${newRetailer.displayName} assigned to ${unit.unitCode}`);
      return { ok: true };
    },
    [state.occupancies, state.units, persist, activeUser, recordCloudActivity]
  );

  const updateDemoOccupancy: AppContextValue['updateDemoOccupancy'] = useCallback(
    (occupancyId, patch) => {
      if (!patch.retailerName.trim() || !patch.contactName.trim()) {
        return { ok: false, error: 'Retailer display name and primary contact are required.' };
      }
      const occ = state.occupancies.find((o) => o.id === occupancyId);
      if (!occ) return { ok: false, error: 'Occupancy record not found.' };

      persist((prev) => ({
        ...prev,
        retailers: prev.retailers.map((r) =>
          r.id === occ.retailerId
            ? { ...r, displayName: patch.retailerName.trim(), category: patch.category }
            : r
        ),
        occupancies: prev.occupancies.map((o) =>
          o.id === occupancyId
            ? {
                ...o,
                activeTo: patch.activeTo,
                reportingRequired: patch.reportingRequired,
                version: o.version + 1,
                contacts: o.contacts.map((c, idx) =>
                  idx === 0 ? { ...c, name: patch.contactName.trim(), email: patch.contactEmail.trim() } : c
                ),
              }
            : o
        ),
        activities: [
          {
            id: `act-${Date.now()}`,
            propertyId: occ.propertyId,
            occurredAt: new Date().toISOString(),
            actorName: activeUser.name,
            actorRole: activeUser.roleLabel,
            module: 'tenants',
            summary: `Updated store profile for ${patch.retailerName.trim()}.`,
          },
          ...prev.activities,
        ],
      }));
      toast.success('Tenant profile updated');
      return { ok: true };
    },
    [state.occupancies, persist, activeUser]
  );

  const closeDemoOccupancy = useCallback(
    (occupancyId: string) => {
      const occ = state.occupancies.find((o) => o.id === occupancyId);
      if (!occ) return;
      const unit = state.units.find((u) => u.id === occ.unitId);
      const ret = state.retailers.find((r) => r.id === occ.retailerId);

      persist((prev) => ({
        ...prev,
        occupancies: prev.occupancies.map((o) =>
          o.id === occupancyId
            ? { ...o, tradingStatus: 'ended', activeTo: '2026-11-26', version: o.version + 1 }
            : o
        ),
        activities: [
          {
            id: `act-${Date.now()}`,
            propertyId: occ.propertyId,
            occurredAt: new Date().toISOString(),
            actorName: activeUser.name,
            actorRole: activeUser.roleLabel,
            module: 'tenants',
            summary: `Closed occupancy for ${ret?.displayName ?? 'tenant'} in ${unit?.unitCode ?? 'unit'}. Historical records preserved.`,
            entityRef: unit?.unitCode,
          },
          ...prev.activities,
        ],
      }));
      toast.success(`Occupancy closed for ${unit?.unitCode}. Unit is now marked Vacant.`);
    },
    [state.occupancies, state.units, state.retailers, persist, activeUser]
  );

  const createTicket: AppContextValue['createTicket'] = useCallback(
    (input) => {
      const num = 415 + state.tickets.length;
      const ticketNumber = `NM-2026-0${num}`;
      const baseMs = Date.parse(state.demoClockIso) || Date.now();
      const now = state.demoClockIso;
      const hoursMap: Record<TicketPriority, number> = {
        urgent: 6,
        high: 24,
        medium: 48,
        low: 96,
      };
      const targetHours = input.slaHoursOverride ?? hoursMap[input.priority];
      const dueMs = baseMs + targetHours * 3600 * 1000;
      const dueSast = new Date(dueMs + 120 * 60 * 1000);
      const due = `${dueSast.toISOString().slice(0, 19)}+02:00`;

      const ticket: MaintenanceTicket = {
        id: `tkt-${Date.now()}`,
        ticketNumber,
        propertyId: activeProperty.id,
        unitId: input.unitId,
        occupancyId: input.occupancyId,
        locationLabel: input.locationLabel,
        title: input.title.trim(),
        description: input.description.trim(),
        category: input.category,
        priority: input.priority,
        status: 'submitted',
        reporterName: activeUser.name,
        reporterRole: activeUser.role,
        createdAt: now,
        updatedAt: now,
        slaDueAt: due,
        assignedContractorId: null,
        photoPreviewUrl: input.photoPreviewUrl,
        version: 1,
        events: [
          {
            id: `ev-${Date.now()}`,
            occurredAt: now,
            actorName: activeUser.name,
            actorRole: activeUser.roleLabel,
            fromStatus: null,
            toStatus: 'submitted',
            note: 'Fault submitted via Newmarket ONE.',
          },
        ],
      };

      persist((prev) => ({
        ...prev,
        tickets: [ticket, ...prev.tickets],
        notifications: [
          {
            id: `notif-${Date.now()}`,
            propertyId: activeProperty.id,
            title: `New Fault Logged: ${ticketNumber}`,
            description: `${input.locationLabel} — ${input.title.trim()}`,
            targetRoles: ['centre_manager', 'facilities_lead'],
            linkHref: '/maintenance',
            createdAt: now,
            read: false,
            severity: input.priority === 'urgent' ? 'urgent' : 'info',
          },
          ...prev.notifications,
        ],
        activities: [
          {
            id: `act-${Date.now()}`,
            propertyId: activeProperty.id,
            occurredAt: now,
            actorName: activeUser.name,
            actorRole: activeUser.roleLabel,
            module: 'maintenance',
            summary: `Created maintenance ticket ${ticketNumber} (${input.locationLabel}).`,
            entityRef: ticketNumber,
          },
          ...prev.activities,
        ],
      }));

      markMissionComplete('log_maintenance');
      recordCloudActivity({
        propertyId: activeProperty.id,
        module: 'maintenance',
        actionType: 'ticket_created',
        title: `${ticketNumber} · ${ticket.title}`,
        summary: `${input.locationLabel} (${input.category}, ${input.priority}): ${ticket.description}`,
        entityRef: ticketNumber,
        tags: [input.category, input.priority],
      });
      toast.success(`Maintenance request ${ticketNumber} submitted`);
      return ticket;
    },
    [state.tickets.length, state.demoClockIso, activeProperty.id, activeUser, persist, markMissionComplete, recordCloudActivity]
  );

  const transitionTicket: AppContextValue['transitionTicket'] = useCallback(
    (ticketId, nextStatus, options) => {
      const ticket = state.tickets.find((t) => t.id === ticketId);
      if (!ticket) return { ok: false, error: 'Ticket not found.' };
      const check = validateTicketTransition(ticket, nextStatus, activeUser, options);
      if (!check.ok) {
        toast.error(check.error);
        return check;
      }

      const now = new Date().toISOString();
      const contractor = options?.contractorId
        ? state.contractors.find((c) => c.id === options.contractorId)
        : state.contractors.find((c) => c.id === ticket.assignedContractorId);

      const note =
        options?.note?.trim() ||
        (nextStatus === 'assigned' && contractor
          ? `Assigned work order to ${contractor.companyName}.`
          : `Status updated to ${nextStatus.replace('_', ' ')}.`);

      persist((prev) => ({
        ...prev,
        tickets: prev.tickets.map((t) =>
          t.id === ticketId
            ? {
                ...t,
                status: nextStatus,
                priority: options?.priority ?? t.priority,
                assignedContractorId:
                  options?.contractorId !== undefined ? options.contractorId : t.assignedContractorId,
                completionNotes: options?.completionNotes ?? t.completionNotes,
                completionEvidenceUrl: options?.completionEvidenceUrl ?? t.completionEvidenceUrl,
                updatedAt: now,
                version: t.version + 1,
                events: [
                  ...t.events,
                  {
                    id: `ev-${Date.now()}`,
                    occurredAt: now,
                    actorName: activeUser.name,
                    actorRole: activeUser.roleLabel,
                    fromStatus: t.status,
                    toStatus: nextStatus,
                    note,
                  },
                ],
              }
            : t
        ),
        activities: [
          {
            id: `act-${Date.now()}`,
            propertyId: ticket.propertyId,
            occurredAt: now,
            actorName: activeUser.name,
            actorRole: activeUser.roleLabel,
            module: 'maintenance',
            summary: `${ticket.ticketNumber} moved to ${nextStatus.replace('_', ' ')}.`,
            entityRef: ticket.ticketNumber,
          },
          ...prev.activities,
        ],
      }));

      toast.success(`${ticket.ticketNumber} → ${nextStatus.replace('_', ' ')}`);
      return { ok: true };
    },
    [state.tickets, state.contractors, activeUser, persist]
  );

  const createCampaign: AppContextValue['createCampaign'] = useCallback(
    (input) => {
      const now = new Date().toISOString();
      const retMap = new Map(state.retailers.map((r) => [r.id, r]));
      const unitMap = new Map(state.units.map((u) => [u.id, u]));

      const invitations = input.invitedOccupancyIds
        .map((occId) => {
          const occ = state.occupancies.find((o) => o.id === occId);
          if (!occ) return null;
          return {
            occupancyId: occ.id,
            retailerName: retMap.get(occ.retailerId)?.displayName ?? 'Store',
            unitCode: unitMap.get(occ.unitId)?.unitCode ?? 'UNIT',
            response: 'invited' as const,
            invitedAt: now,
          };
        })
        .filter((x): x is NonNullable<typeof x> => Boolean(x));

      const campaign: Campaign = {
        id: `cmp-${Date.now()}`,
        propertyId: activeProperty.id,
        name: input.name.trim(),
        seasonTag: input.seasonTag.trim() || 'Seasonal',
        brief: input.brief.trim(),
        startDate: input.startDate,
        endDate: input.endDate,
        submissionDeadline: input.submissionDeadline,
        channels: input.channels,
        status: 'open',
        accentHex: '#D2B17C',
        invitations,
        submissions: [],
      };

      persist((prev) => ({
        ...prev,
        campaigns: [campaign, ...prev.campaigns],
        activities: [
          {
            id: `act-${Date.now()}`,
            propertyId: activeProperty.id,
            occurredAt: now,
            actorName: activeUser.name,
            actorRole: activeUser.roleLabel,
            module: 'campaigns',
            summary: `Launched campaign "${campaign.name}" with ${invitations.length} store invitations.`,
            entityRef: campaign.name,
          },
          ...prev.activities,
        ],
      }));
      markMissionComplete('submit_campaign_or_notice');
      toast.success(`Campaign "${campaign.name}" created (simulated invitations queued)`);
      return campaign;
    },
    [state.retailers, state.units, state.occupancies, activeProperty.id, activeUser, persist, markMissionComplete]
  );

  const respondCampaignInvite = useCallback(
    (campaignId: string, occupancyId: string, response: 'accepted' | 'declined') => {
      persist((prev) => ({
        ...prev,
        campaigns: prev.campaigns.map((c) =>
          c.id === campaignId
            ? {
                ...c,
                invitations: c.invitations.map((inv) =>
                  inv.occupancyId === occupancyId ? { ...inv, response } : inv
                ),
              }
            : c
        ),
      }));
      toast.success(`Campaign invitation ${response}`);
    },
    [persist]
  );

  const submitCampaignOffer: AppContextValue['submitCampaignOffer'] = useCallback(
    (input) => {
      const now = new Date().toISOString();
      const occ = state.occupancies.find((o) => o.id === input.occupancyId);
      const ret = occ ? state.retailers.find((r) => r.id === occ.retailerId) : null;
      const unit = occ ? state.units.find((u) => u.id === occ.unitId) : null;

      persist((prev) => ({
        ...prev,
        campaigns: prev.campaigns.map((c) => {
          if (c.id !== input.campaignId) return c;
          const existing = c.submissions.filter((s) => s.occupancyId === input.occupancyId);
          const nextRev = existing.length + 1;
          const newSub = {
            id: `sub-${Date.now()}`,
            campaignId: c.id,
            occupancyId: input.occupancyId,
            retailerName: ret?.displayName ?? 'Store',
            unitCode: unit?.unitCode ?? 'UNIT',
            revision: nextRev,
            offerHeadline: input.offerHeadline.trim(),
            offerDetails: input.offerDetails.trim(),
            artworkLabel: input.artworkLabel.trim() || 'Offer_Creative_v1.png',
            artworkColor: input.artworkColor,
            channels: input.channels,
            reviewStatus: 'submitted' as const,
            submittedAt: now,
          };
          return {
            ...c,
            invitations: c.invitations.map((inv) =>
              inv.occupancyId === input.occupancyId ? { ...inv, response: 'submitted' } : inv
            ),
            submissions: [newSub, ...c.submissions],
          };
        }),
        activities: [
          {
            id: `act-${Date.now()}`,
            propertyId: activeProperty.id,
            occurredAt: now,
            actorName: activeUser.name,
            actorRole: activeUser.roleLabel,
            module: 'campaigns',
            summary: `Submitted promotional offer "${input.offerHeadline.trim()}" for review.`,
            entityRef: unit?.unitCode,
          },
          ...prev.activities,
        ],
      }));
      markMissionComplete('submit_campaign_or_notice');
      toast.success('Campaign offer submitted for Marketing approval');
    },
    [state.occupancies, state.retailers, state.units, activeProperty.id, activeUser, persist, markMissionComplete]
  );

  const reviewCampaignSubmission = useCallback(
    (
      campaignId: string,
      submissionId: string,
      decision: 'approved' | 'changes_requested',
      reviewerNote: string
    ) => {
      const now = new Date().toISOString();
      persist((prev) => ({
        ...prev,
        campaigns: prev.campaigns.map((c) =>
          c.id === campaignId
            ? {
                ...c,
                submissions: c.submissions.map((s) =>
                  s.id === submissionId
                    ? { ...s, reviewStatus: decision, reviewerNote, reviewedAt: now }
                    : s
                ),
              }
            : c
        ),
        activities: [
          {
            id: `act-${Date.now()}`,
            propertyId: activeProperty.id,
            occurredAt: now,
            actorName: activeUser.name,
            actorRole: activeUser.roleLabel,
            module: 'campaigns',
            summary: `Marked campaign submission as ${decision.replace('_', ' ')}.`,
          },
          ...prev.activities,
        ],
      }));
      toast.success(`Submission ${decision === 'approved' ? 'approved' : 'returned for revisions'}`);
    },
    [activeProperty.id, activeUser, persist]
  );

  const publishCampaign = useCallback(
    (campaignId: string) => {
      const camp = state.campaigns.find((c) => c.id === campaignId);
      if (!camp) return;
      const approvedCount = camp.submissions.filter((s) => s.reviewStatus === 'approved').length;
      if (approvedCount === 0) {
        toast.error('Cannot publish campaign: at least one approved store submission is required.');
        return;
      }
      persist((prev) => ({
        ...prev,
        campaigns: prev.campaigns.map((c) => (c.id === campaignId ? { ...c, status: 'published' } : c)),
        activities: [
          {
            id: `act-${Date.now()}`,
            propertyId: camp.propertyId,
            occurredAt: new Date().toISOString(),
            actorName: activeUser.name,
            actorRole: activeUser.roleLabel,
            module: 'campaigns',
            summary: `Simulated publication of "${camp.name}" (${approvedCount} approved offers).`,
          },
          ...prev.activities,
        ],
      }));
      toast.success(`"${camp.name}" published (Simulation Mode — no external social posts sent)`);
    },
    [state.campaigns, activeUser, persist]
  );

  const publishAnnouncement: AppContextValue['publishAnnouncement'] = useCallback(
    (input) => {
      const now = new Date().toISOString();
      const retMap = new Map(state.retailers.map((r) => [r.id, r]));
      const unitMap = new Map(state.units.map((u) => [u.id, u]));

      const activeOccs = state.occupancies.filter(
        (o) => o.propertyId === activeProperty.id && o.tradingStatus === 'active'
      );

      let targeted = activeOccs;
      let audienceFilterLabel = `All Active Tenants (${activeOccs.length})`;
      if (input.audienceType === 'category' && input.selectedCategory) {
        targeted = activeOccs.filter((o) => retMap.get(o.retailerId)?.category === input.selectedCategory);
        audienceFilterLabel = `${input.selectedCategory} (${targeted.length})`;
      } else if (input.audienceType === 'selected_units' && input.selectedOccupancyIds?.length) {
        const set = new Set(input.selectedOccupancyIds);
        targeted = activeOccs.filter((o) => set.has(o.id));
        audienceFilterLabel = `Selected Units (${targeted.length})`;
      }

      const receipts = targeted.map((o) => ({
        occupancyId: o.id,
        retailerName: retMap.get(o.retailerId)?.displayName ?? 'Store',
        unitCode: unitMap.get(o.unitId)?.unitCode ?? 'UNIT',
        readAt: null,
        acknowledgedAt: null,
      }));

      const newAnn: Announcement = {
        id: `ann-${Date.now()}`,
        propertyId: activeProperty.id,
        title: input.title.trim(),
        body: input.body.trim(),
        category: input.category,
        audienceType: input.audienceType,
        audienceFilterLabel,
        requiresAcknowledgement: input.requiresAcknowledgement,
        ackDeadline: input.ackDeadline,
        status: input.asDraft ? 'draft' : 'published',
        publishedAt: input.asDraft ? undefined : now,
        authorName: activeUser.name,
        version: 1,
        receipts,
      };

      persist((prev) => ({
        ...prev,
        announcements: [newAnn, ...prev.announcements],
        activities: [
          {
            id: `act-${Date.now()}`,
            propertyId: activeProperty.id,
            occurredAt: now,
            actorName: activeUser.name,
            actorRole: activeUser.roleLabel,
            module: 'notices',
            summary: `${input.asDraft ? 'Saved draft notice' : 'Published notice'} "${newAnn.title}" to ${audienceFilterLabel}.`,
          },
          ...prev.activities,
        ],
      }));
      markMissionComplete('submit_campaign_or_notice');
      toast.success(input.asDraft ? 'Draft notice saved' : `Notice published to ${targeted.length} stores (simulated)`);
    },
    [state.retailers, state.units, state.occupancies, activeProperty.id, activeUser, persist, markMissionComplete]
  );

  const acknowledgeAnnouncement = useCallback(
    (announcementId: string, occupancyId: string) => {
      const now = new Date().toISOString();
      persist((prev) => ({
        ...prev,
        announcements: prev.announcements.map((a) =>
          a.id === announcementId
            ? {
                ...a,
                receipts: a.receipts.map((r) =>
                  r.occupancyId === occupancyId
                    ? { ...r, readAt: r.readAt ?? now, acknowledgedAt: now }
                    : r
                ),
              }
            : a
        ),
      }));
      toast.success('Notice receipt acknowledged');
    },
    [persist]
  );

  const createExhibitionBooking: AppContextValue['createExhibitionBooking'] = useCallback(
    (input) => {
      if (!input.applicantCompany.trim() || !input.activationTitle.trim()) {
        return { ok: false, error: 'Exhibitor company and activation title are required.' };
      }
      if (!input.startDate || !input.endDate || input.startDate > input.endDate) {
        return { ok: false, error: 'End date must be on or after start date.' };
      }
      const conflict = hasBookingOverlap(
        state.exhibitionBookings,
        input.spaceId,
        input.startDate,
        input.endDate
      );
      if (conflict) {
        return {
          ok: false,
          error: `Date conflict with existing booking "${conflict.activationTitle}" (${conflict.startDate} to ${conflict.endDate}, status: ${conflict.status.replace('_', ' ')}).`,
        };
      }
      const space = state.exhibitionSpaces.find((s) => s.id === input.spaceId);
      const startMs = new Date(`${input.startDate}T00:00:00Z`).getTime();
      const endMs = new Date(`${input.endDate}T00:00:00Z`).getTime();
      const days = Math.max(1, Math.round((endMs - startMs) / (1000 * 3600 * 24)) + 1);
      const quoteAmountCents = (space?.indicativeDailyRateCents ?? 250000) * days;

      const booking: ExhibitionBooking = {
        id: `bkg-${Date.now()}`,
        propertyId: activeProperty.id,
        spaceId: input.spaceId,
        applicantCompany: input.applicantCompany.trim(),
        contactName: input.contactName.trim(),
        contactEmail: input.contactEmail.trim() || 'exhibitor@example.com',
        activationTitle: input.activationTitle.trim(),
        startDate: input.startDate,
        endDate: input.endDate,
        status: 'provisional_hold',
        quoteAmountCents,
        paymentRefStatus: 'pending',
        notes: input.notes.trim(),
        createdAt: new Date().toISOString(),
        version: 1,
      };

      persist((prev) => ({
        ...prev,
        exhibitionBookings: [booking, ...prev.exhibitionBookings],
        activities: [
          {
            id: `act-${Date.now()}`,
            propertyId: activeProperty.id,
            occurredAt: new Date().toISOString(),
            actorName: activeUser.name,
            actorRole: activeUser.roleLabel,
            module: 'exhibitions',
            summary: `Placed provisional hold on ${space?.code ?? 'court'} for ${booking.activationTitle} (${booking.startDate}–${booking.endDate}).`,
            entityRef: space?.code,
          },
          ...prev.activities,
        ],
      }));
      markMissionComplete('book_exhibition_or_compliance');
      recordCloudActivity({
        propertyId: activeProperty.id,
        module: 'exhibitions',
        actionType: 'exhibition_hold',
        title: booking.activationTitle,
        summary: `${space?.name ?? 'Court'} hold for ${booking.applicantCompany} (${booking.startDate} to ${booking.endDate}).`,
        entityRef: space?.code,
        tags: ['provisional_hold'],
      });
      toast.success(`Provisional hold placed for ${space?.name}`);
      return { ok: true };
    },
    [state.exhibitionBookings, state.exhibitionSpaces, activeProperty.id, activeUser, persist, markMissionComplete, recordCloudActivity]
  );

  const transitionExhibitionBooking: AppContextValue['transitionExhibitionBooking'] = useCallback(
    (bookingId, nextStatus) => {
      const booking = state.exhibitionBookings.find((b) => b.id === bookingId);
      if (!booking) return { ok: false, error: 'Booking not found.' };

      if (nextStatus === 'approved' || nextStatus === 'confirmed') {
        const conflict = hasBookingOverlap(
          state.exhibitionBookings,
          booking.spaceId,
          booking.startDate,
          booking.endDate,
          booking.id
        );
        if (conflict) {
          return {
            ok: false,
            error: `Cannot confirm: overlaps with ${conflict.activationTitle}.`,
          };
        }
      }

      persist((prev) => ({
        ...prev,
        exhibitionBookings: prev.exhibitionBookings.map((b) =>
          b.id === bookingId
            ? {
                ...b,
                status: nextStatus,
                paymentRefStatus: nextStatus === 'confirmed' ? 'paid_manual_ref' : nextStatus === 'approved' ? 'invoiced' : b.paymentRefStatus,
                version: b.version + 1,
              }
            : b
        ),
      }));
      toast.success(`Booking status updated to ${nextStatus.replace('_', ' ')}`);
      return { ok: true };
    },
    [state.exhibitionBookings, persist]
  );

  const submitSalesReturn: AppContextValue['submitSalesReturn'] = useCallback(
    (input) => {
      if (Number.isNaN(input.amountCents) || input.amountCents < 0) {
        return { ok: false, error: 'Reported ZAR turnover must be zero or positive.' };
      }
      const now = new Date().toISOString();
      persist((prev) => ({
        ...prev,
        salesReturns: prev.salesReturns.map((r) =>
          r.periodId === input.periodId && r.occupancyId === input.occupancyId
            ? {
                ...r,
                amountCents: input.amountCents,
                vatBasis: input.vatBasis,
                status: 'submitted',
                revision: r.revision + 1,
                submittedAt: now,
                version: r.version + 1,
              }
            : r
        ),
        activities: [
          {
            id: `act-${Date.now()}`,
            propertyId: activeProperty.id,
            occurredAt: now,
            actorName: activeUser.name,
            actorRole: activeUser.roleLabel,
            module: 'reporting',
            summary: `Submitted monthly turnover return for Finance review (confidential figure redacted from feed).`,
            restricted: true,
          },
          ...prev.activities,
        ],
      }));
      markMissionComplete('submit_turnover');
      toast.success('Turnover return submitted for Finance verification');
      return { ok: true };
    },
    [activeProperty.id, activeUser, persist, markMissionComplete]
  );

  const reviewSalesReturn = useCallback(
    (returnId: string, decision: 'approved' | 'changes_requested', note: string) => {
      const now = new Date().toISOString();
      persist((prev) => ({
        ...prev,
        salesReturns: prev.salesReturns.map((r) =>
          r.id === returnId
            ? {
                ...r,
                status: decision,
                reviewerNote: note.trim() || undefined,
                reviewedAt: now,
                version: r.version + 1,
              }
            : r
        ),
        activities: [
          {
            id: `act-${Date.now()}`,
            propertyId: activeProperty.id,
            occurredAt: now,
            actorName: activeUser.name,
            actorRole: activeUser.roleLabel,
            module: 'reporting',
            summary: `Finance review completed: marked return as ${decision.replace('_', ' ')}.`,
            restricted: true,
          },
          ...prev.activities,
        ],
      }));
      toast.success(`Sales return ${decision === 'approved' ? 'approved' : 'returned for correction'}`);
    },
    [activeProperty.id, activeUser, persist]
  );

  const updateComplianceCertStatus = useCallback(
    (certId: string, status: ComplianceCertificate['status']) => {
      persist((prev) => ({
        ...prev,
        complianceCerts: prev.complianceCerts.map((c) =>
          c.id === certId ? { ...c, status, lastReviewedBy: activeUser.name } : c
        ),
      }));
      toast.success(`Certificate status updated to ${status.replace('_', ' ')}`);
    },
    [activeUser.name, persist]
  );

  const submitComplianceCertificate: AppContextValue['submitComplianceCertificate'] = useCallback(
    (input) => {
      if (!input.issuer.trim()) {
        return { ok: false, error: 'Issuing authority or underwriter name is required.' };
      }
      if (!input.effectiveDate || !input.expiryDate || input.expiryDate <= input.effectiveDate) {
        return { ok: false, error: 'Expiry date must be after the effective date.' };
      }
      const occ = state.occupancies.find((o) => o.id === input.occupancyId);
      if (!occ) return { ok: false, error: 'Target store occupancy not found.' };
      const ret = state.retailers.find((r) => r.id === occ.retailerId);
      const unit = state.units.find((u) => u.id === occ.unitId);

      const newCert: ComplianceCertificate = {
        id: `cert-${Date.now()}`,
        propertyId: occ.propertyId,
        occupancyId: occ.id,
        retailerName: ret?.displayName ?? 'Store',
        unitCode: unit?.unitCode ?? 'UNIT',
        docType: input.docType,
        issuer: input.issuer.trim(),
        effectiveDate: input.effectiveDate,
        expiryDate: input.expiryDate,
        status: 'pending_review',
        lastReviewedBy: activeUser.name,
      };

      persist((prev) => ({
        ...prev,
        complianceCerts: [newCert, ...prev.complianceCerts],
        activities: [
          {
            id: `act-${Date.now()}`,
            propertyId: occ.propertyId,
            occurredAt: new Date().toISOString(),
            actorName: activeUser.name,
            actorRole: activeUser.roleLabel,
            module: 'compliance',
            summary: `Submitted ${input.docType} certificate for ${newCert.unitCode} (${newCert.retailerName})${input.fileName ? ` · ${input.fileName}` : ''}.`,
            entityRef: newCert.unitCode,
          },
          ...prev.activities,
        ],
      }));
      markMissionComplete('book_exhibition_or_compliance');
      toast.success(`${input.docType} submitted for compliance review`);
      return { ok: true };
    },
    [state.occupancies, state.retailers, state.units, activeUser, persist, markMissionComplete]
  );

  const createSecurityIncident = useCallback(
    (input: {
      title: string;
      zone: SecurityIncident['zone'];
      severity: SecurityIncident['severity'];
      summary: string;
    }) => {
      const inc: SecurityIncident = {
        id: `inc-${Date.now()}`,
        propertyId: activeProperty.id,
        referenceCode: `SEC-2026-${121 + state.securityIncidents.length}`,
        title: input.title.trim(),
        zone: input.zone,
        severity: input.severity,
        status: 'logged',
        occurredAt: new Date().toISOString(),
        summary: input.summary.trim(),
        reportedBy: activeUser.name,
      };
      persist((prev) => ({
        ...prev,
        securityIncidents: [inc, ...prev.securityIncidents],
      }));
      toast.success(`Incident ${inc.referenceCode} logged`);
    },
    [activeProperty.id, state.securityIncidents.length, activeUser.name, persist]
  );

  const reviewAccessRequest = useCallback(
    (reqId: string, decision: 'approved' | 'denied') => {
      persist((prev) => ({
        ...prev,
        accessRequests: prev.accessRequests.map((r) =>
          r.id === reqId ? { ...r, status: decision, reviewedBy: activeUser.name } : r
        ),
      }));
      toast.success(`Contractor access request ${decision}`);
    },
    [activeUser.name, persist]
  );

  const addDemoDocument: AppContextValue['addDemoDocument'] = useCallback(
    (input) => {
      const doc: DocumentItem = {
        id: `doc-${Date.now()}`,
        propertyId: activeProperty.id,
        title: input.title.trim(),
        category: input.category,
        fileName: input.fileName,
        mimeType: input.mimeType,
        sizeBytes: input.sizeBytes,
        scanStatus: 'clean',
        uploadedBy: activeUser.name,
        uploadedAt: new Date().toISOString(),
        visibility: input.visibility,
        previewDataUrl: input.previewDataUrl,
      };
      persist((prev) => ({
        ...prev,
        documents: [doc, ...prev.documents],
        activities: [
          {
            id: `act-${Date.now()}`,
            propertyId: activeProperty.id,
            occurredAt: doc.uploadedAt,
            actorName: activeUser.name,
            actorRole: activeUser.roleLabel,
            module: 'documents',
            summary: `Uploaded demo document preview "${doc.title}" (${doc.fileName}).`,
          },
          ...prev.activities,
        ],
      }));
      markMissionComplete('upload_document');
      recordCloudActivity({
        propertyId: activeProperty.id,
        module: 'documents',
        actionType: 'document_uploaded',
        title: doc.title,
        summary: `Added "${doc.fileName}" under ${doc.category} (${doc.visibility}).`,
        tags: [doc.category],
      });
      toast.success(`Added "${doc.title}" to scoped demo library`);
    },
    [activeProperty.id, activeUser, persist, markMissionComplete, recordCloudActivity]
  );

  const value: AppContextValue = {
    state,
    hydrated,
    authReady,
    authMode,
    authLoading,
    authError,
    googleAccount,
    cloudOperations,
    cloudSyncStatus,
    signInWithGoogle,
    enterDemoProfile,
    signOutWorkspace,
    resolveCloudOperation,
    theme,
    setTheme,
    toggleTheme,
    activeUser,
    activeProperty,
    kpis,
    unreadNotificationsCount,
    visibleNotifications,
    slaAlertLeadHours,
    setSlaAlertLeadHours,
    slaAlerts,
    dismissedSlaAlertIds,
    dismissSlaAlert,
    resetDismissedSlaAlerts,
    advanceDemoClockHours,
    resetDemoClock,
    runMaintenanceSlaSweep,
    switchRole,
    switchProperty,
    markNotificationRead,
    markAllNotificationsRead,
    setGuidedStep,
    onboardingOpen,
    onboardingTrack,
    completedMissions,
    openOnboarding,
    closeOnboarding,
    markMissionComplete,
    resetOnboarding,
    resetDemoData,
    exportDemoJson,
    addDemoOccupancy,
    updateDemoOccupancy,
    closeDemoOccupancy,
    createTicket,
    transitionTicket,
    createCampaign,
    respondCampaignInvite,
    submitCampaignOffer,
    reviewCampaignSubmission,
    publishCampaign,
    publishAnnouncement,
    acknowledgeAnnouncement,
    createExhibitionBooking,
    transitionExhibitionBooking,
    submitSalesReturn,
    reviewSalesReturn,
    updateComplianceCertStatus,
    submitComplianceCertificate,
    createSecurityIncident,
    reviewAccessRequest,
    addDemoDocument,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppStore() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppStore must be used inside AppProvider');
  return ctx;
}
