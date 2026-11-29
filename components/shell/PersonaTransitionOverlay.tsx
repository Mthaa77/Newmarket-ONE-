'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Building2, Store, Wrench, ShieldAlert, BarChart3, Briefcase, HardHat } from 'lucide-react';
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
  executive: Building2,
};

export function PersonaTransitionOverlay() {
  const [transitioning, setTransitioning] = useState(false);
  const [targetUser, setTargetUser] = useState<DemoUser | null>(null);

  useEffect(() => {
    const handleTransition = (e: Event) => {
      const customEvent = e as CustomEvent<DemoUser>;
      if (customEvent.detail) {
        setTargetUser(customEvent.detail);
        setTransitioning(true);
        const timer = window.setTimeout(() => {
          setTransitioning(false);
        }, 950);
        return () => window.clearTimeout(timer);
      }
    };

    window.addEventListener('newmarket:persona-transition', handleTransition);
    return () => window.removeEventListener('newmarket:persona-transition', handleTransition);
  }, []);

  if (!targetUser) return null;

  const Icon = ROLE_ICONS[targetUser.role] ?? Building2;

  return (
    <AnimatePresence>
      {transitioning && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#09121E]/95 backdrop-blur-2xl text-[#F7F0E5]"
        >
          <motion.div
            initial={{ scale: 0.9, y: 20, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 1.05, opacity: 0 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col items-center text-center max-w-md p-8 rounded-[24px] border border-[#D2B17C]/35 bg-gradient-to-br from-[#122236] via-[#0D1726] to-[#09121E] shadow-2xl relative overflow-hidden"
          >
            <div className="absolute inset-0 bg-radial from-[#D2B17C]/15 via-transparent to-transparent pointer-events-none" />
            <div className="relative z-10 flex flex-col items-center space-y-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#D2B17C]/20 border border-[#D2B17C]/40 text-[#D2B17C] shadow-lg">
                <Icon className="h-8 w-8 animate-pulse" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <div className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D2B17C]">
                  {targetUser.department} · NEWMARKET ONE
                </div>
                <h2 className="font-display text-2xl font-bold tracking-tight text-[#F7F0E5]">
                  {targetUser.name}
                </h2>
                <div className="text-sm font-medium text-[#E6C995]">
                  {targetUser.roleLabel}
                </div>
              </div>
              <p className="text-xs text-[#9CB0C6] leading-relaxed max-w-xs">
                {targetUser.scopeSummary}
              </p>
              <div className="pt-2 flex items-center gap-2 text-[11px] text-[#D2B17C]">
                <BrandLogoMark className="h-4 w-4" />
                <span>Loading scoped workspace view...</span>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
