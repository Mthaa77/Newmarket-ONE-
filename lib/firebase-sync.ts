'use client';

import {
  collection,
  doc,
  getDoc,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import {
  BLUEPRINT_LIMITS,
  clampText,
  resolveInitialRoleForEmail,
  sanitizeId,
  sanitizeTags,
  type BlueprintModule,
} from './blueprint-constraints';
import { db, handleFirestoreError, OperationType } from './firebase';
import type { RoleId } from './types';

export interface CloudUserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  assignedRole: RoleId;
  preferredPropertyId: string;
}

export interface CloudWorkspaceSummary {
  id: string;
  ownerId: string;
  ownerEmail: string;
  activePropertyId: string;
  activeRoleId: RoleId;
  themeMode: 'dark' | 'light';
  status: 'active' | 'archived';
  operationsCount: number;
}

export interface CloudOperationSummary {
  id: string;
  workspaceId: string;
  ownerId: string;
  propertyId: string;
  module: BlueprintModule;
  actionType: string;
  title: string;
  summary: string;
  entityRef?: string;
  status: 'active' | 'resolved' | 'archived';
  tags?: string[];
  createdAtIso?: string;
}

export async function ensureUserAndWorkspace(
  user: User,
  preferredPropertyId: string,
  themeMode: 'dark' | 'light'
): Promise<{
  profile: CloudUserProfile;
  workspace: CloudWorkspaceSummary;
}> {
  const uid = sanitizeId(user.uid, BLUEPRINT_LIMITS.idMax);
  const email = clampText(user.email || 'user@example.com', BLUEPRINT_LIMITS.emailMax);
  const displayName = clampText(
    user.displayName || email.split('@')[0] || 'Newmarket User',
    BLUEPRINT_LIMITS.displayNameMax
  );
  const propId = sanitizeId(preferredPropertyId, BLUEPRINT_LIMITS.propertyIdMax);
  const initialRole = resolveInitialRoleForEmail(email);

  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);

  let profile: CloudUserProfile;
  try {
    const userSnap = await getDoc(userRef);
    if (userSnap.exists()) {
      const data = userSnap.data();
      profile = {
        uid,
        email: String(data.email || email),
        displayName: String(data.displayName || displayName),
        photoURL: typeof data.photoURL === 'string' ? data.photoURL : undefined,
        assignedRole: (data.assignedRole as RoleId) || initialRole,
        preferredPropertyId: String(data.preferredPropertyId || propId),
      };
    } else {
      const payload: Record<string, unknown> = {
        uid,
        email,
        displayName,
        assignedRole: initialRole,
        preferredPropertyId: propId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (user.photoURL) {
        payload.photoURL = clampText(user.photoURL, BLUEPRINT_LIMITS.photoUrlMax);
      }
      await setDoc(userRef, payload);
      profile = {
        uid,
        email,
        displayName,
        photoURL: typeof payload.photoURL === 'string' ? payload.photoURL : undefined,
        assignedRole: initialRole,
        preferredPropertyId: propId,
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }

  const workspacePath = `workspaces/${uid}`;
  const workspaceRef = doc(db, 'workspaces', uid);

  let workspace: CloudWorkspaceSummary;
  try {
    const wsSnap = await getDoc(workspaceRef);
    if (wsSnap.exists()) {
      const data = wsSnap.data();
      workspace = {
        id: uid,
        ownerId: String(data.ownerId || uid),
        ownerEmail: String(data.ownerEmail || email),
        activePropertyId: String(data.activePropertyId || profile.preferredPropertyId),
        activeRoleId: (data.activeRoleId as RoleId) || profile.assignedRole,
        themeMode: data.themeMode === 'light' ? 'light' : 'dark',
        status: data.status === 'archived' ? 'archived' : 'active',
        operationsCount: typeof data.operationsCount === 'number' ? data.operationsCount : 0,
      };
    } else {
      const wsPayload = {
        id: uid,
        ownerId: uid,
        ownerEmail: email,
        activePropertyId: profile.preferredPropertyId,
        activeRoleId: profile.assignedRole,
        themeMode,
        status: 'active',
        operationsCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(workspaceRef, wsPayload);
      workspace = {
        id: uid,
        ownerId: uid,
        ownerEmail: email,
        activePropertyId: profile.preferredPropertyId,
        activeRoleId: profile.assignedRole,
        themeMode,
        status: 'active',
        operationsCount: 0,
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, workspacePath);
  }

  return { profile, workspace };
}

export async function syncWorkspacePreferences(
  uid: string,
  patch: {
    activePropertyId?: string;
    activeRoleId?: RoleId;
    themeMode?: 'dark' | 'light';
  }
): Promise<void> {
  const safeUid = sanitizeId(uid, BLUEPRINT_LIMITS.idMax);
  const path = `workspaces/${safeUid}`;
  const updatePayload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (patch.activePropertyId) {
    updatePayload.activePropertyId = sanitizeId(patch.activePropertyId, BLUEPRINT_LIMITS.propertyIdMax);
  }
  if (patch.activeRoleId) {
    updatePayload.activeRoleId = patch.activeRoleId;
  }
  if (patch.themeMode) {
    updatePayload.themeMode = patch.themeMode;
  }

  try {
    await updateDoc(doc(db, 'workspaces', safeUid), updatePayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function recordWorkspaceOperation(
  uid: string,
  input: {
    propertyId: string;
    module: BlueprintModule;
    actionType: string;
    title: string;
    summary: string;
    entityRef?: string;
    tags?: string[];
  }
): Promise<void> {
  const safeUid = sanitizeId(uid, BLUEPRINT_LIMITS.idMax);
  const opId = sanitizeId(`op_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`, BLUEPRINT_LIMITS.idMax);
  const path = `workspaces/${safeUid}/operations/${opId}`;

  const opRef = doc(db, 'workspaces', safeUid, 'operations', opId);
  const wsRef = doc(db, 'workspaces', safeUid);

  const payload: Record<string, unknown> = {
    id: opId,
    workspaceId: safeUid,
    ownerId: safeUid,
    propertyId: sanitizeId(input.propertyId, BLUEPRINT_LIMITS.propertyIdMax),
    module: input.module,
    actionType: sanitizeId(input.actionType, BLUEPRINT_LIMITS.actionTypeMax),
    title: clampText(input.title, BLUEPRINT_LIMITS.titleMax) || 'Workspace Action',
    summary: clampText(input.summary, BLUEPRINT_LIMITS.summaryMax) || 'Recorded operation',
    status: 'active',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (input.entityRef && input.entityRef.trim()) {
    payload.entityRef = clampText(input.entityRef, BLUEPRINT_LIMITS.entityRefMax);
  }
  const cleanTags = sanitizeTags(input.tags);
  if (cleanTags.length > 0) {
    payload.tags = cleanTags;
  }

  try {
    const batch = writeBatch(db);
    batch.set(opRef, payload);
    batch.update(wsRef, {
      operationsCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateCloudOperationStatus(
  uid: string,
  opId: string,
  status: 'resolved' | 'archived'
): Promise<void> {
  const safeUid = sanitizeId(uid, BLUEPRINT_LIMITS.idMax);
  const safeOpId = sanitizeId(opId, BLUEPRINT_LIMITS.idMax);
  const path = `workspaces/${safeUid}/operations/${safeOpId}`;
  try {
    await updateDoc(doc(db, 'workspaces', safeUid, 'operations', safeOpId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeWorkspaceOperations(
  uid: string,
  onData: (items: CloudOperationSummary[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const safeUid = sanitizeId(uid, BLUEPRINT_LIMITS.idMax);
  const path = `workspaces/${safeUid}/operations`;
  const q = query(
    collection(db, 'workspaces', safeUid, 'operations'),
    where('ownerId', '==', safeUid),
    orderBy('createdAt', 'desc'),
    limit(25)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: CloudOperationSummary[] = snapshot.docs.map((d) => {
        const data = d.data();
        const ts = data.createdAt as { toDate?: () => Date } | undefined;
        return {
          id: String(data.id || d.id),
          workspaceId: String(data.workspaceId || safeUid),
          ownerId: String(data.ownerId || safeUid),
          propertyId: String(data.propertyId || 'prop-newmarket'),
          module: (data.module as BlueprintModule) || 'maintenance',
          actionType: String(data.actionType || 'operation'),
          title: String(data.title || 'Workspace Event'),
          summary: String(data.summary || ''),
          entityRef: typeof data.entityRef === 'string' ? data.entityRef : undefined,
          status:
            data.status === 'resolved' || data.status === 'archived'
              ? data.status
              : 'active',
          tags: Array.isArray(data.tags) ? data.tags.map(String) : undefined,
          createdAtIso: ts?.toDate ? ts.toDate().toISOString() : undefined,
        };
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}
