'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Compass,
  Map as MapIcon,
  Megaphone,
  Search,
  Store,
  SunMoon,
  Wrench,
  X,
} from 'lucide-react';
import { can } from '@/lib/domain';
import { useAppStore } from '@/lib/store';
import { cn } from '@/lib/utils';

export interface PaletteItem {
  id: string;
  section: string;
  title: string;
  meta: string;
  icon: React.ComponentType<{ className?: string }>;
  onSelect: () => void;
}

export function CommandPalette({
  open,
  onClose,
  navLinks,
}: {
  open: boolean;
  onClose: () => void;
  navLinks: Array<{ href: string; label: string; icon: React.ComponentType<{ className?: string }> }>;
}) {
  const router = useRouter();
  const { state, activeUser, activeProperty, toggleTheme, setGuidedStep } = useAppStore();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  const isStoreMgr = activeUser.role === 'store_manager';
  const isContractor = activeUser.role === 'contractor';
  const propertyId = activeProperty.id;

  const items: PaletteItem[] = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list: PaletteItem[] = [];

    // 1. Navigation shortcuts
    for (const nav of navLinks) {
      if (!q || nav.label.toLowerCase().includes(q) || 'workspace navigate'.includes(q)) {
        list.push({
          id: `nav-${nav.href}`,
          section: 'Workspaces',
          title: nav.label,
          meta: `Open ${nav.label} workspace`,
          icon: nav.icon,
          onSelect: () => {
            router.push(nav.href);
            onClose();
          },
        });
      }
    }

    // 2. Scoped Units & Retailers
    const unitMap = new Map(state.units.map((u) => [u.id, u]));
    const retMap = new Map(state.retailers.map((r) => [r.id, r]));
    const visibleOccs = state.occupancies.filter((o) => {
      if (o.propertyId !== propertyId || o.tradingStatus === 'ended') return false;
      if (isStoreMgr) return o.id === activeUser.occupancyId;
      return can(activeUser, 'view:tenants_all') || can(activeUser, 'view:map');
    });

    if (q.length >= 1) {
      let unitHits = 0;
      for (const occ of visibleOccs) {
        const unit = unitMap.get(occ.unitId);
        const ret = retMap.get(occ.retailerId);
        if (!unit || !ret) continue;
        if (
          ret.displayName.toLowerCase().includes(q) ||
          unit.unitCode.toLowerCase().includes(q) ||
          ret.category.toLowerCase().includes(q) ||
          unit.zone.toLowerCase().includes(q)
        ) {
          list.push({
            id: `occ-${occ.id}`,
            section: 'Units & Retailers',
            title: `${ret.displayName} (${unit.unitCode})`,
            meta: `${unit.zone} · ${ret.category} · ${unit.areaSqm} m²`,
            icon: Store,
            onSelect: () => {
              router.push(isStoreMgr ? `/map?unit=${unit.unitCode}` : `/tenants?unit=${unit.unitCode}`);
              onClose();
            },
          });
          unitHits++;
          if (unitHits >= 6) break;
        }
      }

      // 3. Maintenance tickets
      const visibleTickets = state.tickets.filter((t) => {
        if (t.propertyId !== propertyId) return false;
        if (isStoreMgr) return t.occupancyId === activeUser.occupancyId;
        if (isContractor) return t.assignedContractorId === activeUser.contractorId;
        return true;
      });
      let tktHits = 0;
      for (const tkt of visibleTickets) {
        if (
          tkt.ticketNumber.toLowerCase().includes(q) ||
          tkt.title.toLowerCase().includes(q) ||
          tkt.locationLabel.toLowerCase().includes(q)
        ) {
          list.push({
            id: `tkt-${tkt.id}`,
            section: 'Maintenance',
            title: `${tkt.ticketNumber} · ${tkt.title}`,
            meta: `${tkt.locationLabel} · ${tkt.status.replace('_', ' ')}`,
            icon: Wrench,
            onSelect: () => {
              router.push(`/maintenance?ticket=${tkt.id}`);
              onClose();
            },
          });
          tktHits++;
          if (tktHits >= 5) break;
        }
      }

      // 4. Campaigns
      if (!isContractor) {
        for (const cmp of state.campaigns.filter((c) => c.propertyId === propertyId)) {
          if (cmp.name.toLowerCase().includes(q) || cmp.seasonTag.toLowerCase().includes(q)) {
            list.push({
              id: `cmp-${cmp.id}`,
              section: 'Campaigns',
              title: cmp.name,
              meta: `${cmp.seasonTag} · ${cmp.status}`,
              icon: Megaphone,
              onSelect: () => {
                router.push('/campaigns');
                onClose();
              },
            });
          }
        }
      }

      // 5. Stakeholder Profiles & Leadership
      for (const user of state.users) {
        if (
          user.name.toLowerCase().includes(q) ||
          user.roleLabel.toLowerCase().includes(q) ||
          (user.organization ?? '').toLowerCase().includes(q)
        ) {
          list.push({
            id: `usr-${user.id}`,
            section: 'Leadership & Profiles',
            title: `${user.name} · ${user.roleLabel}`,
            meta: `${user.organization ?? user.department}${user.phone ? ` · ${user.phone}` : ''}`,
            icon: Compass,
            onSelect: () => {
              router.push('/profiles');
              onClose();
            },
          });
        }
      }
    }

    // 6. Quick Actions
    const actions: PaletteItem[] = [
      {
        id: 'act-profiles',
        section: 'Quick Actions',
        title: 'Inspect Mall Leadership & Profiles',
        meta: 'View real Newmarket leaders & RBAC permission matrix',
        icon: Compass,
        onSelect: () => {
          router.push('/profiles');
          onClose();
        },
      },
      {
        id: 'act-map-3d',
        section: 'Quick Actions',
        title: 'Inspect Mall Map & 3D Twin',
        meta: 'Open spatial floorplan & architectural 3D scene',
        icon: MapIcon,
        onSelect: () => {
          router.push('/map');
          onClose();
        },
      },
      {
        id: 'act-theme',
        section: 'Quick Actions',
        title: 'Toggle Light / Dark Appearance',
        meta: 'Switch between deep navy and daylight stone theme',
        icon: SunMoon,
        onSelect: () => {
          toggleTheme();
          onClose();
        },
      },
      {
        id: 'act-tour',
        section: 'Quick Actions',
        title: 'Launch Leadership Guided Showcase',
        meta: 'Step-by-step product walkthrough for stakeholders',
        icon: Compass,
        onSelect: () => {
          setGuidedStep(0);
          onClose();
        },
      },
    ];

    for (const act of actions) {
      if (!q || act.title.toLowerCase().includes(q) || act.meta.toLowerCase().includes(q)) {
        list.push(act);
      }
    }

    return list.slice(0, 12);
  }, [
    query,
    navLinks,
    state,
    propertyId,
    activeUser,
    isStoreMgr,
    isContractor,
    router,
    onClose,
    toggleTheme,
    setGuidedStep,
  ]);

  const safeIndex = items.length > 0 ? Math.min(activeIndex, items.length - 1) : 0;

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (items.length > 0 ? (prev + 1) % items.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) => (items.length > 0 ? (prev - 1 + items.length) % items.length : 0));
      } else if (e.key === 'Enter' && items[safeIndex]) {
        e.preventDefault();
        items[safeIndex].onSelect();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, items, safeIndex, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-[#060C16]/75"
      role="dialog"
      aria-modal="true"
      aria-label="Global Command Palette"
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 w-full max-w-xl rounded-[22px] border border-[#DAE2EB] dark:border-[#2A4059] bg-white dark:bg-[#101C2C] shadow-2xl overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#DAE2EB] dark:border-[#22344A]">
          <Search className="h-4 w-4 text-[#9E7438] dark:text-[#D2B17C] shrink-0" aria-hidden="true" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder="Jump to workspace, unit code (e.g. NM-035), ticket, or action..."
            aria-label="Command palette search"
            className="flex-1 bg-transparent text-sm text-[#102033] dark:text-[#F7F0E5] placeholder:text-[#64748B] dark:placeholder:text-[#7E92AA] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="rounded-lg p-1.5 text-[#4A5B6E] dark:text-[#9CB0C6] hover:bg-[#EAEFF5] dark:hover:bg-[#1C2D42] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[380px] overflow-y-auto p-2">
          {items.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#4A5B6E] dark:text-[#9CB0C6]">
              No permitted records or commands match &ldquo;{query}&rdquo;.
            </div>
          ) : (
            <ul className="space-y-0.5" role="listbox">
              {items.map((item, idx) => {
                const Icon = item.icon;
                const active = idx === safeIndex;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={item.onSelect}
                      className={cn(
                        'w-full flex items-center justify-between gap-3 rounded-[12px] px-3 py-2.5 text-left transition-colors cursor-pointer',
                        active
                          ? 'bg-[#EAEFF5] dark:bg-[#192A3F]'
                          : 'hover:bg-[#F4F6F9] dark:hover:bg-[#152437]'
                      )}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="h-8 w-8 rounded-[9px] border border-[#DAE2EB] dark:border-[#2A4059] bg-white dark:bg-[#101C2C] flex items-center justify-center shrink-0">
                          <Icon className="h-4 w-4 text-[#9E7438] dark:text-[#D2B17C]" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#102033] dark:text-[#F7F0E5] truncate">
                            {item.title}
                          </div>
                          <div className="text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6] truncate">
                            {item.section} · {item.meta}
                          </div>
                        </div>
                      </div>
                      <ArrowRight
                        className={cn(
                          'h-3.5 w-3.5 shrink-0 transition-opacity',
                          active ? 'opacity-100 text-[#9E7438] dark:text-[#D2B17C]' : 'opacity-0'
                        )}
                        aria-hidden="true"
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="px-4 py-2.5 border-t border-[#DAE2EB] dark:border-[#22344A] flex items-center justify-between text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6] bg-[#F4F6F9]/60 dark:bg-[#0D1725]">
          <span>Use ↑ ↓ arrows to select · Enter to open</span>
          <span className="font-mono">Esc to close</span>
        </div>
      </div>
    </div>
  );
}
