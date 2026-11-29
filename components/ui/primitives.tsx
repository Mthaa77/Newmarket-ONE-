'use client';

import React, { useEffect, useId, useRef } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Info,
  X,
  XCircle,
} from 'lucide-react';
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
} from 'motion/react';
import { cn } from '@/lib/utils';

export function BrandLogoMark({ className }: { className?: string }) {
  const gradId = useId();
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className={cn('h-8 w-8 shrink-0', className)}
    >
      <defs>
        <linearGradient id={gradId} x1="6" y1="6" x2="30" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E6CC9F" />
          <stop offset="100%" stopColor="#B89055" />
        </linearGradient>
      </defs>
      <rect
        x="1.75"
        y="1.75"
        width="32.5"
        height="32.5"
        rx="9.5"
        className="fill-[#101C2C] dark:fill-[#152437]"
        stroke={`url(#${gradId})`}
        strokeOpacity="0.65"
        strokeWidth="1.25"
      />
      <path
        d="M10.5 26V10H13.7L22.3 21.6V10H25.5V26H22.3L13.7 14.4V26H10.5Z"
        fill={`url(#${gradId})`}
      />
      <path
        d="M10.5 26L25.5 10"
        stroke="#F7F0E5"
        strokeOpacity="0.24"
        strokeWidth="1"
      />
    </svg>
  );
}

function formatAnimatedNumber(
  num: number,
  decimals: number,
  prefix = '',
  suffix = ''
): string {
  const factor = Math.pow(10, decimals);
  const rounded = decimals > 0 ? Math.round(num * factor) / factor : Math.round(num);
  const formatted = new Intl.NumberFormat('en-ZA', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(rounded);
  return `${prefix}${formatted}${suffix}`;
}

export function AnimatedCounter({
  value,
  decimals = 0,
  prefix = '',
  suffix = '',
  duration = 0.85,
  className,
}: {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
  className?: string;
}) {
  const prefersReducedMotion = useReducedMotion();
  const spanRef = useRef<HTMLSpanElement | null>(null);
  const motionVal = useMotionValue(0);
  const hasMountedRef = useRef(false);

  const formattedTarget = formatAnimatedNumber(value, decimals, prefix, suffix);

  useEffect(() => {
    const el = spanRef.current;
    if (!el) return;

    if (prefersReducedMotion) {
      motionVal.set(value);
      el.textContent = formatAnimatedNumber(value, decimals, prefix, suffix);
      hasMountedRef.current = true;
      return;
    }

    const from = hasMountedRef.current ? motionVal.get() : 0;
    motionVal.set(from);
    hasMountedRef.current = true;

    const controls = animate(motionVal, value, {
      duration: from === 0 ? duration : Math.min(0.6, duration),
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (latest) => {
        if (spanRef.current) {
          spanRef.current.textContent = formatAnimatedNumber(latest, decimals, prefix, suffix);
        }
      },
    });

    return () => controls.stop();
  }, [value, decimals, prefix, suffix, duration, prefersReducedMotion, motionVal]);

  return (
    <span ref={spanRef} className={cn('tabular-nums', className)}>
      {formattedTarget}
    </span>
  );
}

export type SemanticTone = 'emerald' | 'amber' | 'coral' | 'slate' | 'gold' | 'blue';

const TONE_MAP: Record<SemanticTone, { text: string; Icon: React.ComponentType<{ className?: string }> }> = {
  emerald: { text: 'text-emerald-700 dark:text-emerald-300', Icon: CheckCircle2 },
  amber: { text: 'text-amber-700 dark:text-amber-300', Icon: Clock },
  coral: { text: 'text-rose-700 dark:text-rose-300', Icon: AlertTriangle },
  slate: { text: 'text-slate-600 dark:text-slate-300', Icon: Info },
  gold: { text: 'text-[#8C6730] dark:text-[#D2B17C]', Icon: CheckCircle2 },
  blue: { text: 'text-sky-700 dark:text-sky-300', Icon: Info },
};

/**
 * Accessible semantic indicator with icon + explicit text label (no static pill capsules).
 */
export function StatusLabel({
  tone,
  label,
  className,
}: {
  tone: SemanticTone;
  label: string;
  className?: string;
}) {
  const { text, Icon } = TONE_MAP[tone];
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0', text, className)}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function SurfaceCard({
  children,
  className,
  onClick,
  glass = false,
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  glass?: boolean;
}) {
  const base = cn(
    'relative rounded-[20px] border transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]',
    glass
      ? 'border-white/80 dark:border-[#2B415C]/85 bg-white/74 dark:bg-[#101C2C]/72 backdrop-blur-xl shadow-[0_12px_32px_-16px_rgba(16,32,51,0.16),inset_0_1px_0_0_rgba(255,255,255,0.85)] dark:shadow-[0_14px_34px_-14px_rgba(0,0,0,0.55),inset_0_1px_0_0_rgba(247,240,229,0.08)]'
      : 'border-[#D5E0EC]/90 dark:border-[#22344A] bg-white/88 dark:bg-[#101C2C]/88 backdrop-blur-md shadow-[0_2px_10px_-4px_rgba(16,32,51,0.06)] dark:shadow-[inset_0_1px_0_0_rgba(247,240,229,0.05),0_8px_24px_-12px_rgba(0,0,0,0.45)]'
  );

  const glassSheen = glass ? (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 rounded-[inherit] bg-gradient-to-br from-white/65 via-white/10 to-[#E8D4B0]/14 dark:from-[#F7F0E5]/[0.06] dark:via-[#D2B17C]/[0.02] dark:to-transparent"
    />
  ) : null;

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={cn(
          base,
          'group text-left w-full hover:-translate-y-0.5 hover:border-[#9E7438]/60 dark:hover:border-[#D2B17C]/60 hover:shadow-[0_16px_36px_-16px_rgba(16,32,51,0.2)] dark:hover:shadow-[0_16px_36px_-14px_rgba(0,0,0,0.65)] active:translate-y-0 cursor-pointer',
          className
        )}
      >
        {glassSheen}
        <div className="relative z-10 flex flex-col justify-between gap-3 w-full h-full">
          {children}
        </div>
      </button>
    );
  }
  return (
    <div className={cn(base, className)}>
      {glassSheen}
      {glass ? <div className="relative z-10 h-full">{children}</div> : children}
    </div>
  );
}

export function KpiStatCard({
  label,
  value,
  numericValue,
  decimals = 0,
  prefix = '',
  suffix = '',
  meta,
  icon: Icon,
  progressPct,
  tone = 'gold',
  glass = true,
  onClick,
}: {
  label: string;
  value?: string | number;
  numericValue?: number | null;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  meta: React.ReactNode;
  icon: React.ComponentType<{ className?: string }>;
  progressPct?: number | null;
  tone?: 'gold' | 'emerald' | 'amber' | 'coral';
  glass?: boolean;
  onClick?: () => void;
}) {
  const barGradient =
    tone === 'emerald'
      ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
      : tone === 'amber'
      ? 'bg-gradient-to-r from-amber-500 to-amber-400'
      : tone === 'coral'
      ? 'bg-gradient-to-r from-rose-500 to-orange-400'
      : 'bg-gradient-to-r from-[#B88D48] via-[#D2B17C] to-[#E6CC9F]';

  const iconBg =
    tone === 'emerald'
      ? 'bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/12 dark:text-emerald-300'
      : tone === 'amber'
      ? 'bg-amber-500/10 text-amber-700 dark:bg-amber-400/12 dark:text-amber-300'
      : tone === 'coral'
      ? 'bg-rose-500/10 text-rose-700 dark:bg-rose-400/12 dark:text-rose-300'
      : 'bg-[#9E7438]/12 text-[#8C6730] dark:bg-[#D2B17C]/14 dark:text-[#D2B17C]';

  const normalizedProgress =
    typeof progressPct === 'number' && Number.isFinite(progressPct)
      ? Math.max(4, Math.min(100, progressPct))
      : null;

  const resolvedNumeric =
    typeof numericValue === 'number' && Number.isFinite(numericValue)
      ? numericValue
      : typeof value === 'number' && Number.isFinite(value)
      ? value
      : null;

  return (
    <SurfaceCard glass={glass} onClick={onClick} className="p-5 flex flex-col justify-between gap-3">
      <div className="flex items-center justify-between gap-2 w-full">
        <span className="text-xs font-medium text-[#4A5B6E] dark:text-[#9CB0C6]">{label}</span>
        <div className="flex items-center gap-1.5">
          <span className={cn('inline-flex h-7 w-7 items-center justify-center rounded-[10px] transition-transform duration-200 group-hover:scale-105', iconBg)}>
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          {onClick && (
            <ArrowUpRight
              className="h-3.5 w-3.5 text-[#9CB0C6] opacity-0 -translate-x-1 group-hover:translate-x-0 group-hover:opacity-100 transition-all duration-150"
              aria-hidden="true"
            />
          )}
        </div>
      </div>

      <div className="w-full">
        <div className="font-display text-3xl sm:text-[32px] leading-none font-semibold tabular-nums text-[#102033] dark:text-[#F7F0E5]">
          {resolvedNumeric !== null ? (
            <AnimatedCounter
              value={resolvedNumeric}
              decimals={decimals}
              prefix={prefix}
              suffix={suffix}
            />
          ) : (
            value
          )}
        </div>
        <div className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6] mt-2 tabular-nums leading-snug">
          {meta}
        </div>
      </div>

      {normalizedProgress !== null && (
        <div className="h-1.5 w-full rounded-full bg-[#E6ECF4] dark:bg-[#17273C] overflow-hidden">
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: normalizedProgress / 100 }}
            transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
            style={{ transformOrigin: 'left' }}
            className={cn('h-full w-full rounded-full', barGradient)}
          />
        </div>
      )}
    </SurfaceCard>
  );
}

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className,
}: {
  options: ReadonlyArray<SegmentedOption<T>>;
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  className?: string;
}) {
  const groupId = useId();
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        'inline-flex max-w-full flex-wrap items-center rounded-[12px] border border-[#D5E0EC] dark:border-[#22344A] bg-[#EAEFF6]/80 dark:bg-[#0D1725]/90 backdrop-blur-sm p-1 gap-0.5',
        className
      )}
    >
      {options.map((opt) => {
        const active = value === opt.value;
        const Icon = opt.icon;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              'relative inline-flex items-center justify-center gap-1.5 rounded-[9px] px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer',
              active
                ? 'text-[#F7F0E5] dark:text-[#09121E]'
                : 'text-[#4A5B6E] dark:text-[#9CB0C6] hover:text-[#102033] dark:hover:text-[#F7F0E5]'
            )}
          >
            {active && (
              <motion.span
                layoutId={groupId}
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                className="absolute inset-0 rounded-[9px] bg-gradient-to-b from-[#172C46] to-[#0E1E32] dark:from-[#E4C795] dark:to-[#C6A065] shadow-xs"
                aria-hidden="true"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              {Icon && <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
              <span>{opt.label}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function PageHeader({
  kicker,
  title,
  description,
  actions,
}: {
  kicker?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-[#D5E0EC] dark:border-[#22344A] pb-5">
      <div className="space-y-1.5 min-w-0">
        {kicker && (
          <p className="text-xs font-medium text-[#9E7438] dark:text-[#D2B17C]">
            {kicker}
          </p>
        )}
        <h1 className="font-display text-2xl sm:text-[32px] leading-tight font-semibold text-[#102033] dark:text-[#F7F0E5]">
          {title}
        </h1>
        {description && (
          <p className="text-sm text-[#4A5B6E] dark:text-[#9CB0C6] max-w-2xl leading-relaxed">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
    </div>
  );
}

export function PrimaryButton({
  children,
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-[12px] px-4 py-2.5 text-sm font-medium whitespace-nowrap shrink-0 min-h-[40px]',
        'bg-gradient-to-b from-[#172B44] to-[#0E1E32] text-[#F7F0E5] hover:from-[#1E3756] hover:to-[#132842]',
        'dark:from-[#E4C795] dark:to-[#C6A065] dark:text-[#09121E] dark:hover:from-[#EDD5AB] dark:hover:to-[#D2B17C]',
        'shadow-[0_4px_14px_-4px_rgba(16,32,51,0.28)] dark:shadow-[0_4px_16px_-4px_rgba(210,177,124,0.32)]',
        'hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-45 disabled:pointer-events-none transition-all duration-150 cursor-pointer',
        className
      )}
    >
      {children}
    </button>
  );
}

export function SecondaryButton({
  children,
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-[12px] px-4 py-2.5 text-sm font-medium whitespace-nowrap shrink-0 min-h-[40px]',
        'border border-[#D5E0EC] dark:border-[#2A4059] bg-white/85 dark:bg-[#162538]/90 backdrop-blur-sm text-[#102033] dark:text-[#F7F0E5]',
        'hover:bg-[#EDF2F8] dark:hover:bg-[#1F324B] hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-45 disabled:pointer-events-none transition-all duration-150 cursor-pointer',
        className
      )}
    >
      {children}
    </button>
  );
}

export function DangerButton({
  children,
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-[12px] px-4 py-2.5 text-sm font-medium whitespace-nowrap shrink-0 min-h-[40px]',
        'border border-rose-500/30 bg-rose-600/10 text-rose-700 dark:text-rose-300 hover:bg-rose-600/20',
        'disabled:opacity-45 disabled:cursor-not-allowed transition-all duration-150 cursor-pointer',
        className
      )}
    >
      {children}
    </button>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 'max-w-xl',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#060C16]/70 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className={cn(
              'relative z-10 w-full rounded-[22px] border border-[#D5E0EC] dark:border-[#2A4059] bg-white/95 dark:bg-[#101C2C]/95 backdrop-blur-xl shadow-2xl max-h-[90vh] flex flex-col overflow-hidden',
              maxWidth
            )}
          >
            <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#D5E0EC] dark:border-[#22344A]">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#102033] dark:text-[#F7F0E5]">
                  {title}
                </h2>
                {subtitle && (
                  <p className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6] mt-0.5">{subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={`Close ${title}`}
                className="rounded-lg p-1.5 text-[#4A5B6E] dark:text-[#9CB0C6] hover:bg-[#EAEFF5] dark:hover:bg-[#1C2D42] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="overflow-y-auto px-6 py-5">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Drawer({
  open,
  onClose,
  title,
  subtitle,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex justify-end bg-[#060C16]/65 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-lg h-full bg-white/95 dark:bg-[#101C2C]/95 backdrop-blur-xl border-l border-[#D5E0EC] dark:border-[#2A4059] shadow-2xl flex flex-col"
          >
            <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#D5E0EC] dark:border-[#22344A]">
              <div className="min-w-0">
                <h2 className="font-display text-lg font-semibold text-[#102033] dark:text-[#F7F0E5] truncate">
                  {title}
                </h2>
                {subtitle && (
                  <p className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6] mt-0.5 truncate">
                    {subtitle}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={`Close ${title}`}
                className="rounded-lg p-1.5 text-[#4A5B6E] dark:text-[#9CB0C6] hover:bg-[#EAEFF5] dark:hover:bg-[#1C2D42] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon: Icon = XCircle,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
  icon?: React.ComponentType<{ className?: string }>;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6 rounded-[18px] border border-dashed border-[#D5E0EC] dark:border-[#2A4059] bg-white/50 dark:bg-[#101C2C]/50 backdrop-blur-sm">
      <Icon className="h-9 w-9 text-[#9E7438] dark:text-[#D2B17C] mb-3 opacity-85" aria-hidden="true" />
      <h3 className="font-display text-base font-semibold text-[#102033] dark:text-[#F7F0E5]">
        {title}
      </h3>
      <p className="text-sm text-[#4A5B6E] dark:text-[#9CB0C6] mt-1 max-w-md">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function DemoBannerNote({ text }: { text: string }) {
  return (
    <div className="flex items-start gap-2.5 rounded-[14px] border border-[#9E7438]/25 dark:border-[#D2B17C]/25 bg-gradient-to-r from-[#9E7438]/10 via-[#D2B17C]/6 to-transparent px-4 py-3 text-xs text-[#102033] dark:text-[#F7F0E5] backdrop-blur-sm">
      <Info className="h-4 w-4 shrink-0 text-[#9E7438] dark:text-[#D2B17C] mt-0.5" aria-hidden="true" />
      <span className="leading-relaxed">{text}</span>
    </div>
  );
}

