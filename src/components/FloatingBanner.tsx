import React from 'react';
import { ScreenName } from '../types/axion';

interface FloatingBannerProps {
  screen: ScreenName;
  visible: boolean;
  onDismiss: () => void;
  onPrimaryAction: () => void;
}

const BANNER_CONFIG: Record<
  ScreenName,
  {
    icon: string;
    title: string;
    subtitle: string;
    actionLabel: string;
  }
> = {
  auth: {
    icon: 'sync_alt',
    title: 'Cross-Device Handoff Ready',
    subtitle: 'iPhone 15 Pro companion is holding 3 staged AST micro-diffs (#b82a7f).',
    actionLabel: 'Resume IDE',
  },
  ide: {
    icon: 'hub',
    title: 'Live Mesh Relay · 14ms RTT',
    subtitle: 'Connected to mesh-us-e1 · Forge Agent has 1 pending AST patch ready.',
    actionLabel: 'Admin Console',
  },
  admin: {
    icon: 'verified',
    title: 'Mesh Cluster Operating at 99.98% SLA',
    subtitle: 'All 4 inference routes healthy · Zero unrecoverable DAG deadlocks in 14d.',
    actionLabel: 'Open IDE',
  },
  profile: {
    icon: 'badge',
    title: 'Developer Profile & Relay Credentials',
    subtitle: 'Manage workspace identity, paired devices, and personal access tokens.',
    actionLabel: 'Back to IDE',
  },
};

export const FloatingBanner: React.FC<FloatingBannerProps> = ({
  screen,
  visible,
  onDismiss,
  onPrimaryAction,
}) => {
  if (!visible) return null;

  const cfg = BANNER_CONFIG[screen];
  const positionClass =
    screen === 'ide'
      ? 'bottom-9 left-16'
      : screen === 'admin'
      ? 'bottom-4 left-72'
      : 'bottom-4 left-4';

  return (
    <aside
      role="status"
      aria-label={cfg.title}
      className={`fixed ${positionClass} z-40 hidden sm:flex items-center gap-3 px-3.5 py-2.5 rounded-lg bg-surface-container/95 border border-primary-container/40 shadow-2xl backdrop-blur-md text-on-surface max-w-md transition-transform duration-200`}
    >
      <div className="w-8 h-8 rounded-md bg-primary-container/15 border border-primary-container/35 flex items-center justify-center text-primary shrink-0">
        <span className="material-symbols-outlined text-[18px]">{cfg.icon}</span>
      </div>

      <div className="min-w-0 flex-1">
        <div className="font-sans text-xs font-semibold text-on-surface truncate">
          {cfg.title}
        </div>
        <div className="font-mono text-[11px] text-on-surface-variant truncate">
          {cfg.subtitle}
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onPrimaryAction}
          className="px-2.5 py-1.5 rounded bg-primary-container hover:bg-secondary-container text-on-primary-container font-sans text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer"
        >
          {cfg.actionLabel}
        </button>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss floating banner"
          title="Dismiss"
          className="w-7 h-7 flex items-center justify-center rounded text-outline hover:text-on-surface hover:bg-surface-container-high transition-colors cursor-pointer"
        >
          <span className="material-symbols-outlined text-[16px]">close</span>
        </button>
      </div>
    </aside>
  );
};
