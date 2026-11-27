'use client';

import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { BrandLogoMark, PrimaryButton, SecondaryButton } from './primitives';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  isQuotaError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = {
      hasError: false,
      message: '',
      isQuotaError: false,
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let message = error.message || 'An unexpected error occurred in the workspace.';
    let isQuotaError = false;

    try {
      const parsed = JSON.parse(error.message) as {
        error?: string;
        operationType?: string;
        path?: string | null;
      };
      if (parsed && parsed.error) {
        isQuotaError = /Quota exceeded/i.test(parsed.error);
        message = isQuotaError
          ? 'Daily Firestore free-tier quota has been reached. Quota resets automatically tomorrow, or you can switch to local Demo Mode.'
          : `Database access error during ${parsed.operationType ?? 'operation'}${
              parsed.path ? ` (${parsed.path})` : ''
            }: ${parsed.error}`;
      }
    } catch {
      isQuotaError = /Quota exceeded/i.test(message);
    }

    return {
      hasError: true,
      message,
      isQuotaError,
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Newmarket ONE ErrorBoundary caught error:', error, info);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#09121E] text-[#F7F0E5]">
        <div className="max-w-lg w-full rounded-[22px] border border-[#2A4059] bg-[#101C2C]/95 p-7 shadow-2xl space-y-5">
          <div className="flex items-center gap-3">
            <BrandLogoMark />
            <div>
              <div className="font-display text-base font-bold tracking-tight">NEWMARKET ONE</div>
              <div className="text-xs text-[#D2B17C]">Workspace Recovery</div>
            </div>
          </div>

          <div className="rounded-[14px] border border-rose-500/30 bg-rose-500/10 p-4 flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-rose-300 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-[#F7F0E5]">
                {this.state.isQuotaError ? 'Firestore Usage Limit Reached' : 'Workspace Session Interrupted'}
              </h2>
              <p className="text-xs text-[#CBD5E1] leading-relaxed break-words">
                {this.state.message}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5">
            <SecondaryButton
              type="button"
              onClick={() => {
                try {
                  window.localStorage.setItem('newmarket_one_auth_mode_v1', 'demo');
                } catch {
                  // Ignore
                }
                window.location.href = '/?autostart=1';
              }}
            >
              Continue in Local Demo Mode
            </SecondaryButton>
            <PrimaryButton
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '', isQuotaError: false });
                window.location.reload();
              }}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Reload Workspace</span>
            </PrimaryButton>
          </div>
        </div>
      </div>
    );
  }
}
