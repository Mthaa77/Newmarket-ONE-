'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  Briefcase,
  Building2,
  HardHat,
  Loader2,
  Lock,
  Moon,
  Search,
  ShieldAlert,
  Sparkles,
  Store,
  Sun,
  UserCheck,
  Wrench,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { DemoUser, RoleId } from '@/lib/types';
import { cn } from '@/lib/utils';
import { BrandLogoMark } from '@/components/ui/primitives';

const ROLE_ICON_MAP: Record<RoleId, React.ComponentType<{ className?: string }>> = {
  centre_manager: Building2,
  store_manager: Store,
  marketing_lead: Sparkles,
  facilities_lead: Wrench,
  contractor: HardHat,
  finance_reviewer: BarChart3,
  leasing_officer: Briefcase,
  security_officer: ShieldAlert,
  executive: UserCheck,
};

interface SignInModalProps {
  open: boolean;
  onClose: () => void;
  users: DemoUser[];
  authLoading: boolean;
  authError: string | null;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onGoogleSignIn: () => Promise<void>;
  onSelectDemoUser: (userId: string) => void;
}

export function SignInModal({
  open,
  onClose,
  users,
  authLoading,
  authError,
  theme,
  onToggleTheme,
  onGoogleSignIn,
  onSelectDemoUser,
}: SignInModalProps) {
  const prefersReducedMotion = useReducedMotion();
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const filteredUsers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.roleLabel.toLowerCase().includes(q) ||
        u.department.toLowerCase().includes(q)
    );
  }, [users, query]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="signin-modal-title"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#050A12]/75 backdrop-blur-md"
          />

          {/* Modal Surface */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.97, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-3xl rounded-[24px] border border-[#D5E0EC] dark:border-[#263C56] bg-white/96 dark:bg-[#0D1624]/96 backdrop-blur-2xl shadow-[0_32px_90px_-24px_rgba(0,0,0,0.65)] overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-4 px-6 py-5 border-b border-[#D5E0EC]/80 dark:border-[#203248]">
              <div className="flex items-center gap-3">
                <BrandLogoMark className="h-9 w-9" />
                <div>
                  <h2
                    id="signin-modal-title"
                    className="font-display text-lg font-semibold text-[#102033] dark:text-[#F7F0E5]"
                  >
                    Access NEWMARKET ONE
                  </h2>
                  <p className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6]">
                    Mall at Newmarket · Cloud SSO or instant role-scoped preview
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onToggleTheme}
                  aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#D5E0EC] dark:border-[#243952] text-[#4A5B6E] dark:text-[#9CB0C6] hover:text-[#102033] dark:hover:text-[#F7F0E5] hover:border-[#9E7438]/60 dark:hover:border-[#D2B17C]/60 transition-colors cursor-pointer"
                >
                  {theme === 'dark' ? (
                    <Sun className="h-4 w-4 text-[#D2B17C]" aria-hidden="true" />
                  ) : (
                    <Moon className="h-4 w-4 text-[#8C6730]" aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close sign-in dialog"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#D5E0EC] dark:border-[#243952] text-[#4A5B6E] dark:text-[#9CB0C6] hover:text-[#102033] dark:hover:text-[#F7F0E5] transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
              {authError && (
                <div
                  role="alert"
                  className="rounded-[12px] border border-rose-500/35 bg-rose-500/10 px-4 py-3 flex items-start gap-2.5 text-xs text-rose-700 dark:text-rose-200"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{authError}</span>
                </div>
              )}

              {/* Google SSO Primary Action */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8C6730] dark:text-[#D2B17C]">
                  <span>Cloud Workspace Authentication</span>
                  <span className="font-mono font-normal normal-case text-[#64748B] dark:text-[#8DA2BA]">
                    Firestore Sync · europe-west2
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => void onGoogleSignIn()}
                  disabled={authLoading}
                  className={cn(
                    'group w-full flex items-center justify-between gap-3 rounded-[14px] px-5 py-3.5 text-sm font-semibold transition-all duration-150 cursor-pointer',
                    'bg-gradient-to-b from-[#172B44] to-[#0E1E32] text-[#F7F0E5] hover:from-[#1E3756] hover:to-[#132842]',
                    'dark:from-[#E4C795] dark:to-[#C6A065] dark:text-[#09121E] dark:hover:from-[#EDD5AB] dark:hover:to-[#D2B17C]',
                    'shadow-[0_10px_28px_-8px_rgba(16,32,51,0.35)] dark:shadow-[0_10px_28px_-8px_rgba(210,177,124,0.4)]',
                    'disabled:opacity-60 disabled:pointer-events-none'
                  )}
                >
                  <span className="flex items-center gap-3">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-white text-[#102033] font-display text-sm font-bold shadow-xs">
                      G
                    </span>
                    <span>Continue with Google Workspace</span>
                  </span>
                  {authLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
                  ) : (
                    <ArrowRight
                      className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  )}
                </button>
              </div>

              {/* Divider */}
              <div className="relative flex items-center">
                <div className="flex-grow border-t border-[#D5E0EC] dark:border-[#203248]" />
                <span className="mx-3 text-[11px] font-medium text-[#64748B] dark:text-[#8DA2BA]">
                  or launch instant stakeholder demo
                </span>
                <div className="flex-grow border-t border-[#D5E0EC] dark:border-[#203248]" />
              </div>

              {/* Role Selector */}
              <div className="space-y-3">
                <div className="relative">
                  <Search
                    className="h-3.5 w-3.5 text-[#64748B] dark:text-[#8DA2BA] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search role or stakeholder name..."
                    aria-label="Search demo profiles"
                    className="w-full rounded-[11px] border border-[#D5E0EC] dark:border-[#243952] bg-[#F6F8FC] dark:bg-[#09121E] pl-9 pr-3.5 py-2 text-xs text-[#102033] dark:text-[#F7F0E5] placeholder:text-[#64748B]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {filteredUsers.map((user) => {
                    const RoleIcon = ROLE_ICON_MAP[user.role] ?? Building2;
                    const isPrimary = user.role === 'centre_manager';
                    return (
                      <button
                        key={user.id}
                        type="button"
                        onClick={() => {
                          onSelectDemoUser(user.id);
                          onClose();
                        }}
                        className={cn(
                          'group text-left rounded-[14px] border p-3.5 transition-all duration-150 cursor-pointer flex items-start gap-2.5',
                          isPrimary
                            ? 'border-[#9E7438]/60 dark:border-[#D2B17C]/60 bg-[#FBF7EF] dark:bg-[#152438]'
                            : 'border-[#D5E0EC] dark:border-[#203248] bg-white dark:bg-[#101C2C] hover:border-[#9E7438]/55 dark:hover:border-[#D2B17C]/55'
                        )}
                      >
                        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-[#9E7438]/12 dark:bg-[#D2B17C]/15 text-[#8C6730] dark:text-[#D2B17C]">
                          <RoleIcon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold text-[#8C6730] dark:text-[#D2B17C] truncate">
                              {user.roleLabel}
                            </span>
                            <ArrowRight
                              className="h-3 w-3 text-[#64748B] dark:text-[#8DA2BA] opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                              aria-hidden="true"
                            />
                          </div>
                          <div className="text-[13px] font-semibold text-[#102033] dark:text-[#F7F0E5] truncate">
                            {user.name}
                          </div>
                          <div className="text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6] truncate mt-0.5 tabular-nums">
                            {user.organization ?? user.department}
                            {user.phone ? ` · ${user.phone}` : ''}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                  {filteredUsers.length === 0 && (
                    <div className="col-span-full rounded-[14px] border border-dashed border-[#D5E0EC] dark:border-[#203248] px-4 py-6 text-center text-xs text-[#64748B] dark:text-[#8DA2BA]">
                      No stakeholder portals match &ldquo;{query}&rdquo;.
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="px-6 py-3.5 border-t border-[#D5E0EC]/80 dark:border-[#203248] bg-[#F6F8FC]/80 dark:bg-[#09121E]/80 flex items-center justify-between text-[11px] text-[#64748B] dark:text-[#8DA2BA]">
              <span className="inline-flex items-center gap-1.5">
                <Lock className="h-3 w-3 text-[#8C6730] dark:text-[#D2B17C]" aria-hidden="true" />
                <span>POPIA-aligned role isolation active</span>
              </span>
              <span>No sign-up required for demo roles</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
