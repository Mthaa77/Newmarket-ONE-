'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  Building2,
  Check,
  HardHat,
  Lock,
  ShieldAlert,
  Sparkles,
  Store,
  UserCheck,
  Wrench,
} from 'lucide-react';
import { BrandLogoMark } from '@/components/ui/primitives';
import type { DemoUser, RoleId } from '@/lib/types';

const ROLE_ICONS: Record<RoleId, React.ComponentType<{ className?: string }>> = {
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

const ROLE_ACCENTS: Record<RoleId, { hex: string; glow: string; tag: string }> = {
  centre_manager: { hex: '#D2B17C', glow: 'rgba(210,177,124,0.28)', tag: 'Centre Command' },
  executive: { hex: '#E4C795', glow: 'rgba(228,199,149,0.28)', tag: 'Portfolio Board' },
  facilities_lead: { hex: '#F59E0B', glow: 'rgba(245,158,11,0.26)', tag: 'Technical & SLA' },
  marketing_lead: { hex: '#EC4899', glow: 'rgba(236,72,153,0.24)', tag: 'Marketing & Atrium' },
  finance_reviewer: { hex: '#10B981', glow: 'rgba(16,185,129,0.24)', tag: 'Commercial Finance' },
  leasing_officer: { hex: '#38BDF8', glow: 'rgba(56,189,248,0.24)', tag: 'Leasing & GLA' },
  security_officer: { hex: '#F87171', glow: 'rgba(248,113,113,0.24)', tag: 'Security & Gates' },
  store_manager: { hex: '#2E8B6E', glow: 'rgba(46,139,110,0.26)', tag: 'Store Portal' },
  contractor: { hex: '#FB923C', glow: 'rgba(251,146,60,0.24)', tag: 'Field Dispatch' },
};

interface TransitionPayload {
  targetUser: DemoUser;
  previousUser: DemoUser | null;
}

export function PersonaTransitionOverlay() {
  const prefersReducedMotion = useReducedMotion();
  const [transitioning, setTransitioning] = useState(false);
  const [payload, setPayload] = useState<TransitionPayload | null>(null);
  const [activeStage, setActiveStage] = useState<0 | 1 | 2>(0);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    const clearAllTimers = () => {
      for (const id of timersRef.current) {
        window.clearTimeout(id);
      }
      timersRef.current = [];
    };

    const handleTransition = (e: Event) => {
      const detail = (e as CustomEvent<TransitionPayload | DemoUser>).detail;
      if (!detail) return;

      const resolved: TransitionPayload =
        'targetUser' in detail
          ? detail
          : { targetUser: detail, previousUser: null };

      clearAllTimers();
      setPayload(resolved);
      setActiveStage(0);
      setTransitioning(true);

      const stage1Timer = window.setTimeout(() => setActiveStage(1), 340);
      const stage2Timer = window.setTimeout(() => setActiveStage(2), 760);
      const doneTimer = window.setTimeout(
        () => setTransitioning(false),
        prefersReducedMotion ? 500 : 1480
      );

      timersRef.current = [stage1Timer, stage2Timer, doneTimer];
    };

    window.addEventListener('newmarket:persona-transition', handleTransition);
    return () => {
      clearAllTimers();
      window.removeEventListener('newmarket:persona-transition', handleTransition);
    };
  }, [prefersReducedMotion]);

  if (!payload) return null;

  const { targetUser, previousUser } = payload;
  const Icon = ROLE_ICONS[targetUser.role] ?? Building2;
  const accent = ROLE_ACCENTS[targetUser.role] ?? ROLE_ACCENTS.centre_manager;

  const checklist = [
    'Verifying stakeholder permissions',
    'Enforcing POPIA & role data boundaries',
    `Mounting ${targetUser.roleLabel} interface`,
  ];

  return (
    <AnimatePresence>
      {transitioning && (
        <motion.div
          role="status"
          aria-live="polite"
          data-testid="persona-transition-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-[#060C16]/94 backdrop-blur-2xl text-[#F7F0E5] overflow-hidden"
        >
          {/* Subtle Architectural Blueprint Grid */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(210,177,124,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(210,177,124,0.16) 1px, transparent 1px)',
              backgroundSize: '48px 48px',
            }}
          />

          {/* Role-Specific Radial Spotlight */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute h-[540px] w-[540px] rounded-full blur-3xl opacity-50"
            style={{
              background: `radial-gradient(circle, ${accent.glow} 0%, transparent 68%)`,
            }}
          />

          {/* Architectural Card Frame */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 1.03, y: -6 }}
            transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-lg rounded-[26px] border border-[#2B415C] bg-gradient-to-b from-[#0E1929]/96 to-[#08101C]/98 p-7 sm:p-8 shadow-[0_40px_100px_-20px_rgba(0,0,0,0.85)]"
          >
            {/* Top Brand & Handoff Trail */}
            <div className="flex items-center justify-between gap-3 pb-5 border-b border-[#1E3046]">
              <div className="flex items-center gap-2.5">
                <BrandLogoMark className="h-7 w-7" />
                <span className="font-display text-xs font-bold tracking-wider uppercase text-[#F7F0E5]">
                  NEWMARKET ONE
                </span>
              </div>

              <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#9CB0C6]">
                <Lock className="h-3 w-3 text-[#D2B17C]" aria-hidden="true" />
                <span>
                  {targetUser.isPublishedLeader ? 'Published Leadership' : 'Operational Sandbox'} · {accent.tag}
                </span>
              </div>
            </div>

            {/* Central Orbital Crest + Role Title */}
            <div className="py-6 flex flex-col items-center text-center space-y-4">
              {previousUser && previousUser.id !== targetUser.id && (
                <div className="inline-flex items-center gap-2 text-[11px] font-medium text-[#9CB0C6]">
                  <span>{previousUser.name}</span>
                  <ArrowRight className="h-3 w-3 text-[#D2B17C]" aria-hidden="true" />
                  <span style={{ color: accent.hex }}>{targetUser.name}</span>
                </div>
              )}

              <div className="relative flex items-center justify-center h-24 w-24">
                {/* Rotating Architectural Compass Ring */}
                {!prefersReducedMotion && (
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
                    className="absolute inset-0 rounded-full border border-dashed"
                    style={{ borderColor: accent.hex, opacity: 0.45 }}
                    aria-hidden="true"
                  />
                )}
                <div
                  className="absolute inset-2 rounded-full border"
                  style={{ borderColor: accent.hex, opacity: 0.25 }}
                  aria-hidden="true"
                />
                <div
                  className="relative flex h-16 w-16 items-center justify-center rounded-2xl border shadow-lg"
                  style={{
                    backgroundColor: 'rgba(18, 32, 51, 0.92)',
                    borderColor: accent.hex,
                    color: accent.hex,
                  }}
                >
                  <Icon className="h-7 w-7" aria-hidden="true" />
                </div>
              </div>

              <div className="space-y-1">
                <div
                  className="text-xs font-semibold uppercase tracking-[0.16em]"
                  style={{ color: accent.hex }}
                >
                  {targetUser.organization ?? targetUser.department} · {targetUser.roleLabel}
                </div>
                <h2 className="font-display text-2xl sm:text-[28px] font-bold tracking-tight text-[#F7F0E5]">
                  {targetUser.name}
                </h2>
                <p className="text-xs sm:text-sm font-medium text-[#C5D3E2]">
                  {targetUser.title}
                </p>
                {(targetUser.phone || targetUser.email) && (
                  <p className="text-[11px] font-mono tabular-nums text-[#8DA2BA]">
                    {targetUser.phone ? `${targetUser.phone} · ` : ''}{targetUser.email}
                  </p>
                )}
              </div>

              <p className="text-xs text-[#9CB0C6] leading-relaxed max-w-md">
                {targetUser.scopeSummary}
              </p>
            </div>

            {/* Staggered Verification Steps + Smooth Compositor Progress Bar */}
            <div className="space-y-4 pt-4 border-t border-[#1E3046]">
              <div className="space-y-2">
                {checklist.map((step, idx) => {
                  const completed = activeStage > idx;
                  const current = activeStage === idx;
                  return (
                    <div
                      key={step}
                      className="flex items-center justify-between gap-3 text-xs"
                    >
                      <span
                        className={
                          completed || current ? 'text-[#F7F0E5] font-medium' : 'text-[#64748B]'
                        }
                      >
                        {step}
                      </span>
                      <span className="shrink-0 font-mono text-[11px]">
                        {completed ? (
                          <span className="inline-flex items-center gap-1 text-emerald-400">
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Ready</span>
                          </span>
                        ) : current ? (
                          <span style={{ color: accent.hex }}>Loading…</span>
                        ) : (
                          <span className="text-[#475569]">Queued</span>
                        )}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#132236]">
                <motion.div
                  initial={{ scaleX: 0.12 }}
                  animate={{ scaleX: 1 }}
                  transition={{
                    duration: prefersReducedMotion ? 0.25 : 1.28,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  style={{
                    transformOrigin: 'left center',
                    backgroundColor: accent.hex,
                  }}
                  className="h-full w-full rounded-full"
                />
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
