import type { AppState } from './types';

export const DEMO_STORAGE_KEY = 'newmarket_one_demo_state_v2';

/**
 * Clean service adapter boundary designed so the frontend prototype can later
 * swap from LocalDemoAdapter (versioned localStorage) to AwsCapeTownHttpAdapter
 * (API Gateway HTTP API in af-south-1 + Cognito PKCE + Cloudflare Workers static shell)
 * without rewriting UI components.
 */
export interface PlatformAdapter {
  readonly mode: 'demo-local' | 'aws-af-south-1';
  readonly regionLabel: string;
  loadState(fallbackFactory: () => AppState): AppState;
  saveState(state: AppState): void;
  resetState(fallbackFactory: () => AppState): AppState;
  exportDemoBundle(state: AppState): string;
}

export class LocalDemoAdapter implements PlatformAdapter {
  readonly mode = 'demo-local' as const;
  readonly regionLabel = 'Local Browser Sandbox (Simulated · No External Cloud Calls)';

  loadState(fallbackFactory: () => AppState): AppState {
    if (typeof window === 'undefined') {
      return fallbackFactory();
    }
    try {
      const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
      if (!raw) return fallbackFactory();
      const parsed = JSON.parse(raw) as AppState;
      if (!parsed || parsed.schemaVersion !== 2 || !Array.isArray(parsed.units)) {
        return fallbackFactory();
      }
      return parsed;
    } catch {
      return fallbackFactory();
    }
  }

  saveState(state: AppState): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors in sandboxed frames
    }
  }

  resetState(fallbackFactory: () => AppState): AppState {
    const fresh = fallbackFactory();
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(DEMO_STORAGE_KEY);
        window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(fresh));
      } catch {
        // Ignore
      }
    }
    return fresh;
  }

  exportDemoBundle(state: AppState): string {
    return JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        notice: 'SYNTHETIC DEMO DATA ONLY — NEWMARKET ONE / CARTER RETAIL OS',
        state,
      },
      null,
      2
    );
  }
}

export const SERVICE_INTEGRATION_BLUEPRINT = [
  {
    layer: 'Edge & App Shell',
    provider: 'Cloudflare Workers + Static Assets',
    endpointContract: 'https://app.newmarketone.example (Proxied)',
    status: 'Adapter Ready (Frontend Prototype Active)',
  },
  {
    layer: 'Identity & Auth',
    provider: 'Amazon Cognito (af-south-1)',
    endpointContract: 'OAuth 2.0 Authorization Code + PKCE (Invite-Only)',
    status: 'Simulated Role Switcher in Demo Mode',
  },
  {
    layer: 'Regional Business API',
    provider: 'AWS API Gateway HTTP API + Lambda (af-south-1)',
    endpointContract: 'https://api.newmarketone.example/v1/* (DNS-Only)',
    status: 'Typed Client Interfaces Ready',
  },
  {
    layer: 'Transactional Store',
    provider: 'Amazon RDS PostgreSQL (af-south-1)',
    endpointContract: 'Composite Scope Keys + Row-Level Security + Outbox',
    status: 'Versioned localStorage in Demo Mode',
  },
  {
    layer: 'Private Media & Quarantine',
    provider: 'Amazon S3 Private Buckets + Scan Pipeline',
    endpointContract: 'POST /v1/uploads/authorize → Signed PUT → Clean GET',
    status: 'Local Client Preview Only in Demo Mode',
  },
] as const;

export const demoPlatformAdapter = new LocalDemoAdapter();
