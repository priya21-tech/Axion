import React, { useMemo, useState } from 'react';
import {
  ADMIN_MODELS,
  ADMIN_USERS,
  AUDIT_LOGS,
  CONCURRENCY_POINTS,
  DAG_AUDIT_DAYS,
  SYNC_EVENTS,
} from '../data/adminData';
import { AdminSection, UserProfile } from '../types/axion';
import { NetworkIssueLoader } from './NetworkIssueLoader';
import { ThemeSwitch } from './ThemeSwitch';

interface AdminControlScreenProps {
  user: UserProfile;
  onBackToIde: () => void;
  onOpenProfile: () => void;
  onLogout: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}

export const AdminControlScreen: React.FC<AdminControlScreenProps> = ({
  user,
  onBackToIde,
  onOpenProfile,
  onLogout,
  theme,
  onToggleTheme,
}) => {
  const [activeSection, setActiveSection] = useState<AdminSection>('overview');
  const [clusterEnv, setClusterEnv] = useState<
    'Production (us-east-1)' | 'Staging (eu-west-1)' | 'Edge Canary (ap-northeast-1)'
  >('Production (us-east-1)');
  const [showClusterMenu, setShowClusterMenu] = useState(false);

  const [timeRange, setTimeRange] = useState<'Past 24 Hours' | 'Past 7 Days' | 'Past 30 Days'>(
    'Past 30 Days'
  );
  const [showTimeMenu, setShowTimeMenu] = useState(false);

  const [globalSearch, setGlobalSearch] = useState('');
  const [syncStatusFilter, setSyncStatusFilter] = useState<
    'All' | 'Synced' | 'Reconciled' | 'Auto-Rolled'
  >('All');
  const [showSyncFilterMenu, setShowSyncFilterMenu] = useState(false);

  const [hoveredPointIdx, setHoveredPointIdx] = useState<number | null>(8);
  const [hoveredDagIdx, setHoveredDagIdx] = useState<number | null>(null);

  const [showNotifications, setShowNotifications] = useState(false);
  const [showToastBanner, setShowToastBanner] = useState(true);
  const [lastSnapshotTime, setLastSnapshotTime] = useState<string>('Live');
  const [snapshotBump, setSnapshotBump] = useState(0);
  const [isSyncingSnapshot, setIsSyncingSnapshot] = useState(false);

  // Settings view state
  const [anomalyCeiling, setAnomalyCeiling] = useState(2.5);
  const [autoRollbackEnabled, setAutoRollbackEnabled] = useState(true);
  const [settingsSaved, setSettingsSaved] = useState(false);

  const filteredSyncEvents = useMemo(() => {
    return SYNC_EVENTS.filter((row) => {
      const matchesStatus = syncStatusFilter === 'All' || row.status === syncStatusFilter;
      const q = globalSearch.trim().toLowerCase();
      const matchesQuery =
        !q ||
        row.repo.toLowerCase().includes(q) ||
        row.commit.toLowerCase().includes(q) ||
        row.client.toLowerCase().includes(q) ||
        row.branch.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [syncStatusFilter, globalSearch]);

  const filteredUsers = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return ADMIN_USERS;
    return ADMIN_USERS.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
    );
  }, [globalSearch]);

  const handleExportTelemetry = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      cluster: clusterEnv,
      timeRange,
      kpis: {
        registeredUsers: 24892 + snapshotBump,
        activeUsers24h: 6420 + snapshotBump,
        connectedGithubAccounts: 19410,
        totalProjects: 42150,
        aiRequests24h: '1.48M',
        agentSuccessRate: '98.4%',
        failedAgentTasks: '1.6%',
        apiUsage: '42.8M',
      },
      syncEvents: filteredSyncEvents,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `axion-telemetry-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSyncSnapshot = () => {
    if (isSyncingSnapshot) return;
    setIsSyncingSnapshot(true);
    window.setTimeout(() => {
      setSnapshotBump((b) => b + 1);
      setLastSnapshotTime(new Date().toTimeString().slice(0, 8));
      setIsSyncingSnapshot(false);
    }, 850);
  };

  const navItems: {
    id: AdminSection;
    label: string;
    icon: string;
    badge?: string;
    badgeTone?: 'primary' | 'neutral' | 'secondary';
    dot?: boolean;
    rightText?: string;
    section?: 'main' | 'infra';
  }[] = [
    { id: 'overview', label: 'Overview', icon: 'dashboard', badge: 'Live', badgeTone: 'primary', section: 'main' },
    { id: 'users-management', label: 'Users Management', icon: 'manage_accounts', badge: '1.2k', badgeTone: 'neutral', section: 'main' },
    { id: 'projects-workspaces', label: 'Projects & Workspaces', icon: 'workspaces', section: 'main' },
    { id: 'ai-models-routing', label: 'AI Models & Routing', icon: 'neurology', dot: true, section: 'main' },
    { id: 'api-token-usage', label: 'API & Token Usage', icon: 'toll', section: 'main' },
    { id: 'agent-tasks', label: 'Agent Tasks', icon: 'smart_toy', badge: '18 Run', badgeTone: 'secondary', section: 'main' },
    { id: 'github-integrations', label: 'GitHub Integrations', icon: 'code', section: 'main' },
    { id: 'synchronisation-logs', label: 'Synchronisation Logs', icon: 'sync_alt', section: 'main' },
    { id: 'system-health-infra', label: 'System Health & Infra', icon: 'monitoring', rightText: '99.98%', section: 'infra' },
    { id: 'security-audit-logs', label: 'Security & Audit Logs', icon: 'shield', section: 'infra' },
    { id: 'settings', label: 'Settings', icon: 'settings', section: 'infra' },
  ];

  const activePoint =
    hoveredPointIdx !== null ? CONCURRENCY_POINTS[hoveredPointIdx] : CONCURRENCY_POINTS[8];

  const chartGridColor = theme === 'dark' ? '#2a2a2a' : '#e2e8f0';
  const chartAxisTextColor = theme === 'dark' ? '#8a919d' : '#64748b';
  const chartHighlightColor = theme === 'dark' ? '#9fcaff' : '#0369a1';

  return (
    <div className="min-h-screen bg-surface text-on-surface font-sans text-xs antialiased selection:bg-primary-container selection:text-on-primary-container">
      {/* ==================== FIXED LEFT SIDEBAR ==================== */}
      <aside className="fixed left-0 top-0 h-screen w-64 bg-surface-container-low z-50 flex flex-col border-r border-outline-variant select-none">
        {/* Brand Header — clicking returns to Desktop IDE Workspace per prompt.txt XPath */}
        <div className="h-14 px-3 flex items-center justify-between border-b border-outline-variant bg-surface-container-lowest">
          <div
            role="button"
            tabIndex={0}
            onClick={onBackToIde}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') onBackToIde();
            }}
            title="Return to Axion Desktop IDE Workspace"
            className="flex items-center gap-2 cursor-pointer group"
          >
            <div className="w-7 h-7 rounded-lg bg-primary-container group-hover:bg-secondary-container flex items-center justify-center text-on-primary-container shadow-sm transition-colors">
              <span className="material-symbols-outlined text-[18px]">terminal</span>
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-1">
                <span className="font-sans text-sm font-semibold tracking-tight text-on-surface group-hover:text-primary transition-colors">
                  Axion
                </span>
              </div>
              <span className="font-sans text-[10px] text-outline uppercase tracking-wider">
                Developer Platform
              </span>
            </div>
          </div>
          <span className="px-1.5 py-0.5 rounded text-[10px] font-sans font-semibold uppercase tracking-wider bg-surface-container-highest text-secondary border border-outline-variant">
            Core
          </span>
        </div>

        {/* Section Label + Quick IDE Return */}
        <div className="px-2.5 py-2 border-b border-outline-variant bg-surface-container-low flex items-center justify-between">
          <span className="font-sans text-[10px] font-medium uppercase tracking-wider text-outline">
            Workspaces &amp; Control
          </span>
          <button
            type="button"
            onClick={onBackToIde}
            title="Switch to Desktop IDE"
            className="flex items-center gap-1 text-[10px] font-mono text-primary hover:text-on-surface cursor-pointer"
          >
            <span>IDE</span>
            <span className="material-symbols-outlined text-[14px]">open_in_new</span>
          </button>
        </div>

        {/* Navigation List */}
        <nav className="flex-1 overflow-y-auto px-1.5 py-2 space-y-0.5">
          {navItems
            .filter((i) => i.section === 'main')
            .map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  data-path={item.id}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    setActiveSection(item.id);
                  }}
                  className={`group flex items-center justify-between px-2.5 py-1.5 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-surface-container-high text-on-surface border-l-2 border-primary-container font-semibold'
                      : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`material-symbols-outlined text-[18px] ${
                        isActive ? 'text-primary' : 'text-outline group-hover:text-on-surface'
                      }`}
                    >
                      {item.icon}
                    </span>
                    <span className="text-xs truncate">{item.label}</span>
                  </div>
                  {item.badge && (
                    <span
                      className={`font-mono text-[10px] px-1.5 py-0.5 rounded font-medium tabular-nums ${
                        item.badgeTone === 'primary'
                          ? 'bg-primary-container text-on-primary-container'
                          : item.badgeTone === 'secondary'
                          ? 'bg-surface-container-highest text-secondary'
                          : 'bg-surface-container-highest text-on-surface-variant'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                  {item.dot && <span className="w-2 h-2 rounded-full bg-tertiary" />}
                </a>
              );
            })}

          <div className="pt-3 pb-1 px-2.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-outline">
              Infrastructure
            </span>
          </div>

          {navItems
            .filter((i) => i.section === 'infra')
            .map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  data-path={item.id}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    setActiveSection(item.id);
                  }}
                  className={`group flex items-center justify-between px-2.5 py-1.5 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-surface-container-high text-on-surface border-l-2 border-primary-container font-semibold'
                      : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`material-symbols-outlined text-[18px] ${
                        isActive ? 'text-primary' : 'text-outline group-hover:text-on-surface'
                      }`}
                    >
                      {item.icon}
                    </span>
                    <span className="text-xs truncate">{item.label}</span>
                  </div>
                  {item.rightText && (
                    <span className="font-mono text-[11px] text-tertiary tabular-nums">
                      {item.rightText}
                    </span>
                  )}
                </a>
              );
            })}
        </nav>

        {/* Bottom Cluster Status Widget */}
        <div className="p-2.5 border-t border-outline-variant bg-surface-container-lowest">
          <div className="rounded border border-outline-variant bg-surface-container-low p-2 space-y-1.5">
            <div className="flex items-center justify-between text-on-surface-variant">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-outline">
                Cluster Status
              </span>
              <span className="inline-flex items-center gap-1 font-mono text-[11px] text-tertiary">
                <span className="w-1.5 h-1.5 rounded-full bg-tertiary" />
                Cluster Active
              </span>
            </div>
            <div className="space-y-1.5 pt-1">
              <div className="space-y-0.5">
                <div className="flex justify-between font-mono text-[11px]">
                  <span className="text-outline">CPU</span>
                  <span className="text-on-surface font-medium tabular-nums">38%</span>
                </div>
                <div className="w-full h-1 bg-surface-container-highest rounded-full overflow-hidden">
                  <div className="bg-primary-container h-full rounded-full" style={{ width: '38%' }} />
                </div>
              </div>
              <div className="space-y-0.5">
                <div className="flex justify-between font-mono text-[11px]">
                  <span className="text-outline">Memory</span>
                  <span className="text-on-surface font-medium tabular-nums">62%</span>
                </div>
                <div className="w-full h-1 bg-surface-container-highest rounded-full overflow-hidden">
                  <div className="bg-secondary h-full rounded-full" style={{ width: '62%' }} />
                </div>
              </div>
            </div>
            <div className="pt-1 border-t border-outline-variant flex items-center justify-between font-mono text-[11px]">
              <span className="text-outline">Gateway</span>
              <span className="text-secondary">mesh-us-e1</span>
            </div>
          </div>
        </div>
      </aside>

      {/* ==================== MAIN CONTENT WRAPPER ==================== */}
      <div className="pl-64">
        {/* Top Navigation Bar */}
        <header className="fixed top-0 left-64 right-0 h-14 bg-surface-container-lowest/95 backdrop-blur border-b border-outline-variant z-40 px-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="flex items-center gap-2 shrink-0">
              <span className="font-sans text-base font-semibold tracking-tight text-on-surface">
                Axion
              </span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-error-container text-on-error-container border border-error/30">
                Superadmin Console
              </span>
            </div>
            <div className="h-4 w-px bg-outline-variant shrink-0" />

            {/* Environment Cluster Selector */}
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => setShowClusterMenu((s) => !s)}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-surface-container border border-outline-variant cursor-pointer hover:bg-surface-container-high transition-colors"
              >
                <span className="w-2 h-2 rounded-full bg-tertiary" />
                <span className="font-mono text-xs text-on-surface font-medium">
                  {clusterEnv.split(' ')[0]}
                </span>
                <span className="text-outline font-mono text-xs">
                  {clusterEnv.slice(clusterEnv.indexOf('('))}
                </span>
                <span className="material-symbols-outlined text-[16px] text-outline">
                  arrow_drop_down
                </span>
              </button>
              {showClusterMenu && (
                <div className="absolute left-0 top-full mt-1 w-60 bg-surface-container-low border border-outline-variant rounded shadow-xl py-1 z-50">
                  {(
                    [
                      'Production (us-east-1)',
                      'Staging (eu-west-1)',
                      'Edge Canary (ap-northeast-1)',
                    ] as const
                  ).map((env) => (
                    <button
                      key={env}
                      type="button"
                      onClick={() => {
                        setClusterEnv(env);
                        setShowClusterMenu(false);
                      }}
                      className="w-full text-left px-3 py-1.5 text-xs font-mono hover:bg-surface-container-high text-on-surface"
                    >
                      {env}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="hidden xl:flex items-center gap-1.5 text-on-surface-variant shrink-0">
              <span className="material-symbols-outlined text-[16px] text-tertiary">
                check_circle
              </span>
              <span className="text-[11px] text-outline">
                Operational{' '}
                <span className="font-mono text-xs text-tertiary font-medium tabular-nums">
                  99.99%
                </span>
              </span>
            </div>

            {/* Global Search Bar */}
            <div className="relative flex-1 max-w-md">
              <div className="flex items-center w-full h-8 px-2.5 rounded bg-surface-container border border-outline-variant text-on-surface-variant focus-within:border-primary-container transition-colors">
                <span className="material-symbols-outlined text-[18px] text-outline mr-2">
                  search
                </span>
                <input
                  type="text"
                  value={globalSearch}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  placeholder="Search users, tasks, repos, audit logs..."
                  className="w-full bg-transparent border-0 p-0 text-on-surface text-xs placeholder:text-outline focus:outline-none"
                />
                <kbd className="font-mono px-1.5 py-0.5 rounded bg-surface-container-highest border border-outline-variant text-outline text-[10px]">
                  ⌘K
                </kbd>
              </div>
            </div>
          </div>

          {/* Right Header Actions & Admin Profile */}
          <div className="flex items-center gap-2.5 shrink-0">
            <ThemeSwitch theme={theme} onToggle={onToggleTheme} compact />

            <div className="relative">
              <button
                type="button"
                onClick={() => setShowNotifications((s) => !s)}
                title="System Notifications"
                className="relative p-1.5 rounded hover:bg-surface-container-high text-outline hover:text-on-surface transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">notifications</span>
                <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-error-container text-on-error-container text-[10px] font-bold flex items-center justify-center leading-none border border-surface-container-lowest tabular-nums">
                  3
                </span>
              </button>
              {showNotifications && (
                <div className="absolute right-0 top-full mt-1 w-72 bg-surface-container-low border border-outline-variant rounded-lg shadow-2xl p-3 z-50 space-y-2">
                  <div className="font-semibold text-on-surface">System Alerts (3)</div>
                  <div className="p-2 rounded bg-surface-container border border-outline-variant text-[11px]">
                    eu-west-1 webhook latency spike (280ms) — fallback active
                  </div>
                  <div className="p-2 rounded bg-surface-container border border-outline-variant text-[11px]">
                    418 GitHub OAuth tokens expiring in &lt;7d
                  </div>
                  <div className="p-2 rounded bg-surface-container border border-outline-variant text-[11px]">
                    Auto-rollback completed for mobile-patch-12
                  </div>
                </div>
              )}
            </div>

            <div className="h-4 w-px bg-outline-variant" />

            {/* Admin Profile with Dropdown Menu */}
            <div className="relative group">
              <div
                role="button"
                tabIndex={0}
                onClick={onOpenProfile}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') onOpenProfile();
                }}
                title="Open Profile Page"
                className="flex items-center gap-2 pl-1 pr-1.5 py-1 rounded hover:bg-surface-container-high transition-colors cursor-pointer"
              >
                <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center font-bold text-on-primary text-xs">
                  {user.initials}
                </div>
                <div className="flex flex-col text-left">
                  <div className="flex items-center gap-1">
                    <span className="text-xs font-semibold text-on-surface leading-tight">
                      {user.name}
                    </span>
                    <span className="material-symbols-outlined text-[14px] text-outline group-hover:rotate-180 transition-transform">
                      expand_more
                    </span>
                  </div>
                  <span className="text-[10px] text-outline leading-tight">
                    {user.role}
                  </span>
                </div>
              </div>

              {/* Hover Dropdown */}
              <div className="absolute right-0 top-full mt-1 w-56 bg-surface-container-low border border-outline-variant rounded-lg shadow-2xl py-1 hidden group-hover:block hover:block z-50">
                <div className="px-3 py-2 border-b border-outline-variant">
                  <p className="text-xs text-on-surface font-semibold">{user.name}</p>
                  <p className="font-mono text-[11px] text-outline truncate">
                    {user.email}
                  </p>
                </div>
                <a
                  href="#profile"
                  onClick={(e) => {
                    e.preventDefault();
                    onOpenProfile();
                  }}
                  className="flex items-center gap-2 px-3 py-2 text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors text-xs"
                >
                  <span className="material-symbols-outlined text-[16px] text-primary">
                    account_circle
                  </span>
                  <span>My Profile</span>
                </a>
                <a
                  href="#settings"
                  onClick={(e) => {
                    e.preventDefault();
                    setActiveSection('settings');
                  }}
                  className="flex items-center gap-2 px-3 py-2 text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors text-xs"
                >
                  <span className="material-symbols-outlined text-[16px] text-outline">
                    manage_accounts
                  </span>
                  <span>Account Settings</span>
                </a>
                <a
                  href="#security"
                  onClick={(e) => {
                    e.preventDefault();
                    setActiveSection('security-audit-logs');
                  }}
                  className="flex items-center gap-2 px-3 py-2 text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors text-xs"
                >
                  <span className="material-symbols-outlined text-[16px] text-tertiary">
                    verified_user
                  </span>
                  <span>Security &amp; 2FA</span>
                </a>
                <a
                  href="#audit"
                  onClick={(e) => {
                    e.preventDefault();
                    setActiveSection('security-audit-logs');
                  }}
                  className="flex items-center gap-2 px-3 py-2 text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors text-xs"
                >
                  <span className="material-symbols-outlined text-[16px] text-outline">
                    history
                  </span>
                  <span>Audit Log</span>
                </a>
                <div className="border-t border-outline-variant my-1" />
                <a
                  href="#logout"
                  onClick={(e) => {
                    e.preventDefault();
                    onLogout();
                  }}
                  className="flex items-center gap-2 px-3 py-2 text-error hover:bg-error-container/30 transition-colors text-xs"
                >
                  <span className="material-symbols-outlined text-[16px]">logout</span>
                  <span>Logout</span>
                </a>
              </div>
            </div>
          </div>
        </header>

        {/* MAIN DASHBOARD VIEWPORT */}
        <main className="relative pt-14 bg-surface min-h-screen text-on-surface pb-16">
          {activeSection === 'overview' ? (
            <div className="flex flex-col w-full">
              {/* Top Command & Status Ribbon + 8 KPIs */}
              <section className="bg-surface-container-low px-4 py-3 border-b border-outline-variant">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="text-base text-on-surface font-semibold">
                        Overview &amp; Telemetry Dashboard
                      </span>
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-surface-container-highest text-tertiary font-mono text-[11px] font-medium">
                        <span className="w-1.5 h-1.5 rounded-full bg-tertiary" />
                        LIVE TELEMETRY STREAM
                      </span>
                      <span className="text-outline font-mono text-[11px]">
                        · Snapshot: {lastSnapshotTime}
                      </span>
                    </div>
                    <p className="text-xs text-on-surface-variant mt-0.5">
                      Centralized real-time observability across user traffic, AI model inference,
                      agent runners, and git synchronisations.
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setShowTimeMenu((s) => !s)}
                        className="h-8 px-3 rounded bg-surface-container hover:bg-surface-container-high text-on-surface text-xs flex items-center gap-1.5 border border-outline-variant transition-colors cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[16px] text-tertiary">
                          date_range
                        </span>
                        <span>{timeRange}</span>
                      </button>
                      {showTimeMenu && (
                        <div className="absolute right-0 top-full mt-1 w-40 bg-surface-container-low border border-outline-variant rounded shadow-xl py-1 z-30">
                          {(['Past 24 Hours', 'Past 7 Days', 'Past 30 Days'] as const).map((r) => (
                            <button
                              key={r}
                              type="button"
                              onClick={() => {
                                setTimeRange(r);
                                setShowTimeMenu(false);
                              }}
                              className="w-full text-left px-3 py-1.5 text-xs hover:bg-surface-container-high text-on-surface"
                            >
                              {r}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={handleExportTelemetry}
                      className="h-8 px-3 rounded bg-surface-container hover:bg-surface-container-high text-on-surface text-xs flex items-center gap-1.5 border border-outline-variant transition-colors cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[16px] text-outline">
                        download
                      </span>
                      <span>Export Telemetry</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleSyncSnapshot}
                      className="h-8 px-3 rounded bg-primary-container text-on-primary-container text-xs font-medium hover:bg-secondary-container flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[16px]">refresh</span>
                      <span>Sync Node Snapshot</span>
                    </button>
                  </div>
                </div>

                {/* 8-KPI METRICS GRID */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 mt-3">
                  {/* 1 */}
                  <div className="bg-surface-container p-3 rounded border border-outline-variant">
                    <div className="flex items-center justify-between text-outline">
                      <span className="text-[10px] uppercase tracking-wider font-semibold">
                        Total Registered Users
                      </span>
                      <span className="material-symbols-outlined text-[18px] text-primary">
                        groups
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between mt-1">
                      <span className="text-xl font-bold text-on-surface font-mono tabular-nums">
                        {(24892 + snapshotBump).toLocaleString()}
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-tertiary font-mono text-xs font-medium">
                        <span className="material-symbols-outlined text-[14px]">arrow_upward</span>
                        +14.2% MoM
                      </span>
                    </div>
                    <div className="mt-2 h-7 w-full">
                      <svg
                        className="w-full h-full text-primary"
                        fill="none"
                        preserveAspectRatio="none"
                        viewBox="0 0 100 24"
                      >
                        <path
                          d="M0 20 L15 17 L30 19 L45 13 L60 14 L75 8 L90 10 L100 2"
                          stroke="currentColor"
                          strokeLinecap="round"
                          strokeWidth="2"
                        />
                        <path
                          d="M0 20 L15 17 L30 19 L45 13 L60 14 L75 8 L90 10 L100 2 L100 24 L0 24 Z"
                          fill="currentColor"
                          fillOpacity="0.1"
                        />
                      </svg>
                    </div>
                    <div className="flex items-center justify-between pt-1.5 border-t border-outline-variant/60 font-mono text-[11px] text-outline mt-1 tabular-nums">
                      <span>
                        Enterprise: <span className="text-on-surface">3,420</span>
                      </span>
                      <span>
                        Community: <span className="text-on-surface">21,472</span>
                      </span>
                    </div>
                  </div>

                  {/* 2 */}
                  <div className="bg-surface-container p-3 rounded border border-outline-variant">
                    <div className="flex items-center justify-between text-outline">
                      <span className="text-[10px] uppercase tracking-wider font-semibold">
                        Active Users (24h)
                      </span>
                      <span className="material-symbols-outlined text-[18px] text-secondary">
                        sensors
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between mt-1">
                      <span className="text-xl font-bold text-on-surface font-mono tabular-nums">
                        {(6420 + snapshotBump).toLocaleString()}
                      </span>
                      <span className="font-mono text-xs text-secondary tabular-nums">
                        25.8% DAU
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-surface-container-highest rounded-full mt-3 overflow-hidden">
                      <div className="h-full bg-secondary rounded-full" style={{ width: '49.5%' }} />
                    </div>
                    <div className="flex items-center justify-between pt-2.5 font-mono text-[11px] text-outline tabular-nums">
                      <span className="flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-tertiary" />
                        <span className="text-on-surface">3,180</span> active WS streams
                      </span>
                      <span>Peak: 8,914</span>
                    </div>
                  </div>

                  {/* 3 */}
                  <div className="bg-surface-container p-3 rounded border border-outline-variant">
                    <div className="flex items-center justify-between text-outline">
                      <span className="text-[10px] uppercase tracking-wider font-semibold">
                        Connected GitHub Accounts
                      </span>
                      <span className="material-symbols-outlined text-[18px] text-tertiary">
                        hub
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between mt-1">
                      <span className="text-xl font-bold text-tertiary font-mono tabular-nums">
                        19,410
                      </span>
                      <span className="font-mono text-xs text-tertiary font-semibold tabular-nums">
                        94.2% sync rate
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-surface-container-highest rounded-full mt-3 overflow-hidden">
                      <div className="h-full bg-tertiary rounded-full" style={{ width: '94.2%' }} />
                    </div>
                    <div className="flex items-center justify-between pt-2.5 font-mono text-[11px] text-outline tabular-nums">
                      <span>Valid OAuth tokens active</span>
                      <span className="text-tertiary">418 expiring &lt;7d</span>
                    </div>
                  </div>

                  {/* 4 */}
                  <div className="bg-surface-container p-3 rounded border border-outline-variant">
                    <div className="flex items-center justify-between text-outline">
                      <span className="text-[10px] uppercase tracking-wider font-semibold">
                        Total Projects
                      </span>
                      <span className="material-symbols-outlined text-[18px] text-primary">
                        folder_open
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between mt-1">
                      <span className="text-xl font-bold text-on-surface font-mono tabular-nums">
                        42,150
                      </span>
                      <span className="font-mono text-xs text-outline">active repos</span>
                    </div>
                    <div className="flex items-center gap-1 mt-3">
                      <div className="h-1.5 bg-primary-container rounded-l-full" style={{ width: '62%' }} />
                      <div className="h-1.5 bg-tertiary" style={{ width: '24%' }} />
                      <div className="h-1.5 bg-secondary rounded-r-full" style={{ width: '14%' }} />
                    </div>
                    <div className="flex items-center justify-between pt-2.5 font-mono text-[11px] text-outline tabular-nums">
                      <span>TS: 62% · Rust: 24% · Py: 14%</span>
                      <span className="text-primary">+318 this wk</span>
                    </div>
                  </div>

                  {/* 5 */}
                  <div className="bg-surface-container p-3 rounded border border-outline-variant">
                    <div className="flex items-center justify-between text-outline">
                      <span className="text-[10px] uppercase tracking-wider font-semibold">
                        AI Requests (24h)
                      </span>
                      <span className="material-symbols-outlined text-[18px] text-secondary">
                        neurology
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between mt-1">
                      <span className="text-xl font-bold text-secondary font-mono tabular-nums">
                        1.48M
                      </span>
                      <span className="font-mono text-xs text-outline tabular-nums">
                        tokens / 184.2k queries
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-surface-container-highest rounded-full mt-3 overflow-hidden">
                      <div
                        className="h-full bg-secondary-container rounded-full"
                        style={{ width: '68%' }}
                      />
                    </div>
                    <div className="flex items-center justify-between pt-2.5 font-mono text-[11px] text-outline tabular-nums">
                      <span>
                        Throughput: <span className="text-on-surface">12.4 req/s</span>
                      </span>
                      <span className="text-secondary">Cache Hit: 88.3%</span>
                    </div>
                  </div>

                  {/* 6 */}
                  <div className="bg-surface-container p-3 rounded border border-outline-variant">
                    <div className="flex items-center justify-between text-outline">
                      <span className="text-[10px] uppercase tracking-wider font-semibold">
                        Agent Success Rate
                      </span>
                      <span className="material-symbols-outlined text-[18px] text-tertiary">
                        check_circle
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between mt-1">
                      <span className="text-xl font-bold text-tertiary font-mono tabular-nums">
                        98.4%
                      </span>
                      <span className="font-mono text-xs text-tertiary tabular-nums">
                        41,200 runs ok
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-surface-container-highest rounded-full mt-3 overflow-hidden">
                      <div
                        className="h-full bg-tertiary-container rounded-full"
                        style={{ width: '98.4%' }}
                      />
                    </div>
                    <div className="flex items-center justify-between pt-2.5 font-mono text-[11px] text-outline tabular-nums">
                      <span>
                        AST Pass: <span className="text-tertiary">99.2%</span>
                      </span>
                      <span>Rollback auto-clean</span>
                    </div>
                  </div>

                  {/* 7 */}
                  <div className="bg-surface-container p-3 rounded border border-outline-variant">
                    <div className="flex items-center justify-between text-outline">
                      <span className="text-[10px] uppercase tracking-wider font-semibold">
                        Failed Agent Tasks
                      </span>
                      <span className="material-symbols-outlined text-[18px] text-error">
                        error
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between mt-1">
                      <span className="text-xl font-bold text-error font-mono tabular-nums">
                        1.6%
                      </span>
                      <span className="font-mono text-xs text-error tabular-nums">672 tasks</span>
                    </div>
                    <div className="w-full h-1.5 bg-surface-container-highest rounded-full mt-3 overflow-hidden">
                      <div className="h-full bg-error rounded-full" style={{ width: '16%' }} />
                    </div>
                    <div className="flex items-center justify-between pt-2.5 font-mono text-[11px] text-outline tabular-nums">
                      <span>Degraded / auto-rolled</span>
                      <span>max retry: x3</span>
                    </div>
                  </div>

                  {/* 8 */}
                  <div className="bg-surface-container p-3 rounded border border-outline-variant">
                    <div className="flex items-center justify-between text-outline">
                      <span className="text-[10px] uppercase tracking-wider font-semibold">
                        API Usage &amp; Latency
                      </span>
                      <span className="material-symbols-outlined text-[18px] text-primary">
                        speed
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between mt-1">
                      <span className="text-xl font-bold text-on-surface font-mono tabular-nums">
                        42.8M
                      </span>
                      <span className="font-mono text-xs text-tertiary font-medium tabular-nums">
                        P95: 142ms
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-surface-container-highest rounded-full mt-3 overflow-hidden">
                      <div
                        className="h-full bg-primary-container rounded-full"
                        style={{ width: '82%' }}
                      />
                    </div>
                    <div className="flex items-center justify-between pt-2.5 font-mono text-[11px] text-outline tabular-nums">
                      <span>
                        P50: <span className="text-on-surface">38ms</span> · P99:{' '}
                        <span className="text-on-surface">298ms</span>
                      </span>
                      <span className="text-tertiary">0.002% err</span>
                    </div>
                  </div>
                </div>
              </section>

              {/* ANALYTICS CHARTS & TABLES */}
              <div className="p-4 space-y-3">
                {/* Row 1: Concurrency Trend + AI Model Routing */}
                <div className="grid grid-cols-1 xl:grid-cols-3 gap-3">
                  {/* Chart 1 */}
                  <div className="xl:col-span-2 bg-surface-container-low rounded border border-outline-variant p-3 flex flex-col justify-between">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-outline-variant pb-2.5">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-on-surface">
                            User Registration &amp; Active Concurrency Trend
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-surface-container-highest text-secondary font-mono text-[10px]">
                            30-DAY TRACE
                          </span>
                        </div>
                        <p className="text-[11px] text-outline mt-0.5">
                          Telemetry comparing Web IDE Core sessions vs Mobile Sync Companion streams
                          (Hover points to inspect).
                        </p>
                      </div>
                      <div className="flex items-center gap-3 font-mono text-[11px]">
                        <div className="flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full bg-primary-container" />
                          <span className="text-on-surface-variant">
                            Web IDE ({activePoint.web.toLocaleString()})
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full bg-tertiary" />
                          <span className="text-on-surface-variant">
                            Mobile ({activePoint.mobile.toLocaleString()})
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="relative h-64 w-full mt-3">
                      <svg
                        className="w-full h-full"
                        preserveAspectRatio="none"
                        viewBox="0 0 800 220"
                      >
                        <defs>
                          <linearGradient id="primaryGrad" x1="0" x2="0" y1="0" y2="1">
                            <stop offset="0%" stopColor="#007acc" stopOpacity="0.35" />
                            <stop offset="100%" stopColor="#007acc" stopOpacity="0.0" />
                          </linearGradient>
                          <linearGradient id="tertiaryGrad" x1="0" x2="0" y1="0" y2="1">
                            <stop offset="0%" stopColor="#0d9488" stopOpacity="0.28" />
                            <stop offset="100%" stopColor="#0d9488" stopOpacity="0.0" />
                          </linearGradient>
                        </defs>
                        {[30, 80, 130, 180].map((y) => (
                          <line
                            key={y}
                            stroke={chartGridColor}
                            strokeDasharray="3 3"
                            strokeWidth="1"
                            x1="0"
                            x2="800"
                            y1={y}
                            y2={y}
                          />
                        ))}
                        <text
                          fill={chartAxisTextColor}
                          fontFamily="Fira Code"
                          fontSize="10"
                          x="10"
                          y="26"
                        >
                          8,000 req/s
                        </text>
                        <text
                          fill={chartAxisTextColor}
                          fontFamily="Fira Code"
                          fontSize="10"
                          x="10"
                          y="76"
                        >
                          6,000 req/s
                        </text>
                        <text
                          fill={chartAxisTextColor}
                          fontFamily="Fira Code"
                          fontSize="10"
                          x="10"
                          y="126"
                        >
                          4,000 req/s
                        </text>
                        <text
                          fill={chartAxisTextColor}
                          fontFamily="Fira Code"
                          fontSize="10"
                          x="10"
                          y="176"
                        >
                          2,000 req/s
                        </text>

                        <path
                          d="M 0,160 Q 40,140 80,145 T 160,110 T 240,125 T 320,80 T 400,95 T 480,50 T 560,70 T 640,40 T 720,55 T 800,32 L 800,210 L 0,210 Z"
                          fill="url(#primaryGrad)"
                        />
                        <path
                          d="M 0,160 Q 40,140 80,145 T 160,110 T 240,125 T 320,80 T 400,95 T 480,50 T 560,70 T 640,40 T 720,55 T 800,32"
                          fill="none"
                          stroke="#007acc"
                          strokeWidth="2.5"
                        />
                        <path
                          d="M 0,185 Q 40,175 80,180 T 160,160 T 240,150 T 320,135 T 400,120 T 480,110 T 560,95 T 640,85 T 720,70 T 800,60 L 800,210 L 0,210 Z"
                          fill="url(#tertiaryGrad)"
                        />
                        <path
                          d="M 0,185 Q 40,175 80,180 T 160,160 T 240,150 T 320,135 T 400,120 T 480,110 T 560,95 T 640,85 T 720,70 T 800,60"
                          fill="none"
                          stroke={theme === 'dark' ? '#61dac1' : '#0f766e'}
                          strokeWidth="2"
                        />

                        {/* Active Hover Crosshair */}
                        <line
                          stroke={chartHighlightColor}
                          strokeDasharray="2 2"
                          strokeWidth="1"
                          x1={activePoint.x}
                          x2={activePoint.x}
                          y1={activePoint.yWeb}
                          y2="210"
                        />
                        <circle
                          cx={activePoint.x}
                          cy={activePoint.yWeb}
                          fill={chartHighlightColor}
                          r="4"
                          stroke="#003258"
                          strokeWidth="2"
                        />
                        <text
                          fill={chartHighlightColor}
                          fontFamily="Fira Code"
                          fontSize="10"
                          fontWeight="bold"
                          x={Math.min(640, activePoint.x + 8)}
                          y={Math.max(18, activePoint.yWeb - 6)}
                        >
                          {activePoint.label}: {activePoint.web.toLocaleString()} usr
                        </text>

                        {CONCURRENCY_POINTS.map((pt, idx) => (
                          <rect
                            key={pt.label}
                            x={Math.max(0, pt.x - 30)}
                            y={0}
                            width={65}
                            height={220}
                            fill="transparent"
                            className="cursor-crosshair"
                            onMouseEnter={() => setHoveredPointIdx(idx)}
                          />
                        ))}
                      </svg>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-outline-variant font-mono text-[11px] text-outline tabular-nums">
                      <span>Day -30 (02/12)</span>
                      <span>Day -20 (02/22)</span>
                      <span>Day -10 (03/04)</span>
                      <span>Day -5 (03/09)</span>
                      <span className="text-tertiary">Live Today (03/14)</span>
                    </div>
                  </div>

                  {/* Chart 2: AI Model Routing */}
                  <div className="bg-surface-container-low rounded border border-outline-variant p-3 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between border-b border-outline-variant pb-2.5">
                        <div>
                          <span className="text-sm font-semibold text-on-surface">
                            AI Model Routing
                          </span>
                          <p className="text-[11px] text-outline mt-0.5">
                            Inference traffic breakdown &amp; SLA compliance
                          </p>
                        </div>
                        <span className="px-1.5 py-0.5 rounded bg-surface-container-highest text-tertiary font-mono text-[11px] tabular-nums">
                          99.98% SLA
                        </span>
                      </div>

                      <div className="flex items-center justify-center my-4">
                        <div className="relative w-44 h-44 flex items-center justify-center">
                          <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                            <path
                              className="text-surface-container-highest"
                              d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="4"
                            />
                            <path
                              className="text-primary-container"
                              d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                              fill="none"
                              stroke="currentColor"
                              strokeDasharray="58, 100"
                              strokeLinecap="round"
                              strokeWidth="4"
                            />
                            <path
                              className="text-secondary"
                              d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                              fill="none"
                              stroke="currentColor"
                              strokeDasharray="26, 100"
                              strokeDashoffset="-58"
                              strokeLinecap="round"
                              strokeWidth="4"
                            />
                            <path
                              className="text-tertiary"
                              d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                              fill="none"
                              stroke="currentColor"
                              strokeDasharray="12, 100"
                              strokeDashoffset="-84"
                              strokeLinecap="round"
                              strokeWidth="4"
                            />
                            <path
                              className="text-outline"
                              d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                              fill="none"
                              stroke="currentColor"
                              strokeDasharray="4, 100"
                              strokeDashoffset="-96"
                              strokeLinecap="round"
                              strokeWidth="4"
                            />
                          </svg>
                          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
                            <span className="text-base font-bold text-on-surface font-mono tabular-nums">
                              1.48M
                            </span>
                            <span className="text-[10px] text-outline uppercase tracking-wider">
                              tokens / 24h
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1.5 pt-1 font-mono text-xs tabular-nums">
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-1.5 font-sans text-on-surface">
                            <span className="w-2.5 h-2.5 rounded-full bg-primary-container" />
                            Claude 3.5 Sonnet
                          </span>
                          <span>
                            58% <span className="text-outline">(858k)</span>
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-1.5 font-sans text-on-surface">
                            <span className="w-2.5 h-2.5 rounded-full bg-secondary" />
                            OpenAI GPT-4o
                          </span>
                          <span>
                            26% <span className="text-outline">(384k)</span>
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-1.5 font-sans text-on-surface">
                            <span className="w-2.5 h-2.5 rounded-full bg-tertiary" />
                            DeepSeek-Coder v2.5
                          </span>
                          <span>
                            12% <span className="text-outline">(177k)</span>
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-1.5 font-sans text-outline">
                            <span className="w-2.5 h-2.5 rounded-full bg-outline" />
                            Self-Hosted vLLM (H100)
                          </span>
                          <span className="text-outline">
                            4% <span className="opacity-70">(59k)</span>
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 pt-2 border-t border-outline-variant flex items-center justify-between font-mono text-[11px]">
                      <span className="text-outline">
                        Routing fallback rate: <span className="text-tertiary">0.04%</span>
                      </span>
                      <span className="text-tertiary font-medium">All Models Healthy</span>
                    </div>
                  </div>
                </div>

                {/* Row 2: Agent Execution & Error Ceiling + Git Sync Pulse */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                  {/* Chart 3 */}
                  <div className="bg-surface-container-low rounded border border-outline-variant p-3 flex flex-col justify-between">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline-variant pb-2.5">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-on-surface">
                            Agent Execution &amp; Error Ceiling
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-surface-container-highest text-tertiary font-mono text-[10px]">
                            14-DAY DAG AUDIT
                          </span>
                        </div>
                        <p className="text-[11px] text-outline mt-0.5">
                          Daily task volume with {anomalyCeiling}% anomaly safety ceiling (Current
                          1.6% fault rate).
                        </p>
                      </div>
                      <div className="flex items-center gap-3 font-mono text-[11px]">
                        <span className="flex items-center gap-1">
                          <span className="w-2 h-2 rounded bg-tertiary" />
                          Completed
                        </span>
                        <span className="flex items-center gap-1">
                          <span className="w-2 h-2 rounded bg-error" />
                          Failed/Retry
                        </span>
                      </div>
                    </div>

                    <div className="relative h-44 w-full mt-3 flex items-end justify-between gap-1 pt-6 pb-4">
                      <div className="absolute left-0 right-0 top-10 border-t border-dashed border-error z-10 flex items-center justify-end pr-2 pointer-events-none">
                        <span className="bg-surface-container-low text-error text-[10px] font-mono px-1 font-bold">
                          {anomalyCeiling}% Anomaly Guardrail
                        </span>
                      </div>
                      {DAG_AUDIT_DAYS.map((d, idx) => (
                        <div
                          key={d.day}
                          onMouseEnter={() => setHoveredDagIdx(idx)}
                          onMouseLeave={() => setHoveredDagIdx(null)}
                          className="flex-1 flex flex-col items-center gap-1 h-full justify-end relative cursor-pointer"
                        >
                          {hoveredDagIdx === idx && (
                            <div className="absolute -top-2 z-20 bg-surface-container-lowest border border-outline-variant px-1.5 py-0.5 rounded text-[9px] font-mono whitespace-nowrap text-on-surface shadow">
                              {d.runs} runs · {d.failPct}% fail
                            </div>
                          )}
                          <div
                            className={`w-full max-w-[20px] bg-surface-container-highest rounded-t flex flex-col justify-end overflow-hidden ${
                              d.day === 'Today' ? 'border border-tertiary' : ''
                            }`}
                            style={{ height: `${d.totalPct}%` }}
                          >
                            <div className="bg-error w-full" style={{ height: `${d.failPct * 2}%` }} />
                            <div className="bg-tertiary w-full flex-1" />
                          </div>
                          <span
                            className={`font-mono text-[9px] tabular-nums ${
                              d.day === 'Today' ? 'text-tertiary font-bold' : 'text-outline'
                            }`}
                          >
                            {d.day}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="pt-2 border-t border-outline-variant flex items-center justify-between font-mono text-[11px] text-outline">
                      <span>
                        Avg duration: <span className="text-on-surface">14.8s</span>
                      </span>
                      <span className="text-tertiary">
                        Zero unrecoverable DAG deadlocks in 14d
                      </span>
                    </div>
                  </div>

                  {/* Chart 4 */}
                  <div className="bg-surface-container-low rounded border border-outline-variant p-3 flex flex-col justify-between">
                    <div className="flex items-center justify-between border-b border-outline-variant pb-2.5">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-on-surface">
                            Git Sync &amp; Mobile Handoff Pulse
                          </span>
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-tertiary/10 text-tertiary font-mono text-[10px] tabular-nums">
                            <span className="w-1.5 h-1.5 rounded-full bg-tertiary" />
                            2,419 syncs/h
                          </span>
                        </div>
                        <p className="text-[11px] text-outline mt-0.5">
                          Real-time push events, cross-device commit states, and webhook
                          reconciliations (0.12s loop).
                        </p>
                      </div>
                      <span className="text-secondary font-mono text-xs tabular-nums">
                        P99: 120ms
                      </span>
                    </div>

                    <div className="relative h-44 w-full mt-3">
                      <svg
                        className="w-full h-full"
                        preserveAspectRatio="none"
                        viewBox="0 0 500 160"
                      >
                        <defs>
                          <linearGradient id="stepGrad" x1="0" x2="0" y1="0" y2="1">
                            <stop offset="0%" stopColor="#0284c7" stopOpacity="0.25" />
                            <stop offset="100%" stopColor="#0284c7" stopOpacity="0.0" />
                          </linearGradient>
                        </defs>
                        {[40, 80, 120].map((y) => (
                          <line
                            key={y}
                            stroke={chartGridColor}
                            strokeWidth="1"
                            x1="0"
                            x2="500"
                            y1={y}
                            y2={y}
                          />
                        ))}
                        <path
                          d="M 0,130 L 30,130 L 30,95 L 60,95 L 60,110 L 90,110 L 90,60 L 120,60 L 120,90 L 150,90 L 150,45 L 180,45 L 180,75 L 210,75 L 210,30 L 240,30 L 240,85 L 270,85 L 270,50 L 300,50 L 300,65 L 330,65 L 330,25 L 360,25 L 360,70 L 390,70 L 390,40 L 420,40 L 420,95 L 450,95 L 450,35 L 480,35 L 480,20 L 500,20 L 500,160 L 0,160 Z"
                          fill="url(#stepGrad)"
                        />
                        <path
                          d="M 0,130 L 30,130 L 30,95 L 60,95 L 60,110 L 90,110 L 90,60 L 120,60 L 120,90 L 150,90 L 150,45 L 180,45 L 180,75 L 210,75 L 210,30 L 240,30 L 240,85 L 270,85 L 270,50 L 300,50 L 300,65 L 330,65 L 330,25 L 360,25 L 360,70 L 390,70 L 390,40 L 420,40 L 420,95 L 450,95 L 450,35 L 480,35 L 480,20 L 500,20"
                          fill="none"
                          stroke={theme === 'dark' ? '#99cbff' : '#0284c7'}
                          strokeWidth="2"
                        />
                        <circle
                          cx="500"
                          cy="20"
                          fill={theme === 'dark' ? '#99cbff' : '#0284c7'}
                          r="4"
                        />
                      </svg>
                    </div>

                    <div className="pt-2 border-t border-outline-variant grid grid-cols-3 gap-2 font-mono text-[11px] text-outline text-center tabular-nums">
                      <div>
                        Webhooks: <span className="text-on-surface font-medium">99.9% ack</span>
                      </div>
                      <div>
                        Diff Compression: <span className="text-tertiary font-medium">84.2%</span>
                      </div>
                      <div>
                        Sync Lag: <span className="text-secondary font-medium">18ms</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Row 3: Sync Events Table + Service Diagnostics */}
                <div className="grid grid-cols-1 xl:grid-cols-3 gap-3">
                  {/* Sync Table */}
                  <div className="xl:col-span-2 bg-surface-container-low rounded border border-outline-variant overflow-hidden flex flex-col">
                    <div className="px-3 py-2.5 bg-surface-container-lowest border-b border-outline-variant flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-[18px] text-tertiary">
                          sync
                        </span>
                        <span className="text-sm font-semibold text-on-surface">
                          Recent Cross-Device Sync Events
                        </span>
                        <span className="w-1.5 h-1.5 rounded-full bg-tertiary" />
                      </div>
                      <div className="flex items-center gap-2 relative">
                        <span className="font-mono text-[11px] text-outline tabular-nums">
                          showing {filteredSyncEvents.length} events ({syncStatusFilter})
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowSyncFilterMenu((s) => !s)}
                          title="Filter Sync Table"
                          className="text-outline hover:text-on-surface transition-colors cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[16px]">filter_list</span>
                        </button>
                        {showSyncFilterMenu && (
                          <div className="absolute right-0 top-full mt-1 w-36 bg-surface-container-low border border-outline-variant rounded shadow-xl py-1 z-30">
                            {(['All', 'Synced', 'Reconciled', 'Auto-Rolled'] as const).map(
                              (st) => (
                                <button
                                  key={st}
                                  type="button"
                                  onClick={() => {
                                    setSyncStatusFilter(st);
                                    setShowSyncFilterMenu(false);
                                  }}
                                  className="w-full text-left px-3 py-1.5 text-xs hover:bg-surface-container-high text-on-surface"
                                >
                                  {st}
                                </button>
                              )
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="overflow-x-auto flex-1">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-surface-container text-outline text-[10px] uppercase tracking-wider border-b border-outline-variant">
                            <th className="py-2 px-3 font-medium w-28">Commit</th>
                            <th className="py-2 px-3 font-medium">Repository</th>
                            <th className="py-2 px-3 font-medium">Handoff Client</th>
                            <th className="py-2 px-3 font-medium">Branch</th>
                            <th className="py-2 px-3 font-medium w-28 text-right">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-outline-variant/40 font-mono text-xs text-on-surface">
                          {filteredSyncEvents.map((row) => (
                            <tr
                              key={row.commit}
                              className="hover:bg-surface-container/70 transition-colors"
                            >
                              <td className="py-2.5 px-3 font-medium text-primary">
                                <span className="px-1.5 py-0.5 rounded bg-surface-container-high border border-outline-variant">
                                  {row.commit}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 font-sans font-medium">{row.repo}</td>
                              <td className="py-2.5 px-3 font-sans">
                                <div className="flex items-center gap-1.5 text-on-surface-variant">
                                  <span
                                    className={`material-symbols-outlined text-[16px] ${
                                      row.clientIcon === 'smartphone'
                                        ? 'text-primary'
                                        : row.clientIcon === 'laptop_mac'
                                        ? 'text-secondary'
                                        : 'text-outline'
                                    }`}
                                  >
                                    {row.clientIcon}
                                  </span>
                                  <span>{row.client}</span>
                                </div>
                              </td>
                              <td className="py-2.5 px-3 text-outline text-[11px]">{row.branch}</td>
                              <td className="py-2.5 px-3 text-right font-sans">
                                <span
                                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-medium ${
                                    row.status === 'Synced'
                                      ? 'bg-tertiary/10 text-tertiary'
                                      : row.status === 'Reconciled'
                                      ? 'bg-secondary/10 text-secondary'
                                      : 'bg-surface-container text-outline'
                                  }`}
                                >
                                  {row.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Service Diagnostics */}
                  <div className="bg-surface-container-low rounded border border-outline-variant p-3 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between border-b border-outline-variant pb-2.5">
                        <div className="flex items-center gap-2">
                          <span className="material-symbols-outlined text-[18px] text-primary">
                            health_and_safety
                          </span>
                          <span className="text-sm font-semibold text-on-surface">
                            Service Diagnostics
                          </span>
                        </div>
                        <span className="px-1.5 py-0.5 rounded bg-tertiary/10 text-tertiary font-mono text-[10px]">
                          ALL GREEN
                        </span>
                      </div>

                      <div className="space-y-2.5 pt-3">
                        <div className="p-2.5 rounded bg-surface-container border border-outline-variant flex items-center justify-between">
                          <div className="flex items-center gap-2.5">
                            <span className="w-2.5 h-2.5 rounded-full bg-tertiary" />
                            <div>
                              <p className="text-xs font-medium text-on-surface">
                                Model Gateway Mesh
                              </p>
                              <p className="font-mono text-[11px] text-outline">
                                HTTP/2 Envoy Ingress Proxy
                              </p>
                            </div>
                          </div>
                          <div className="text-right font-mono tabular-nums">
                            <span className="text-xs text-tertiary font-medium">Healthy</span>
                            <p className="text-[11px] text-outline">42ms</p>
                          </div>
                        </div>

                        <div className="p-2.5 rounded bg-surface-container border border-outline-variant flex items-center justify-between">
                          <div className="flex items-center gap-2.5">
                            <span className="w-2.5 h-2.5 rounded-full bg-tertiary" />
                            <div>
                              <p className="text-xs font-medium text-on-surface">
                                WebSocket Daemon
                              </p>
                              <p className="font-mono text-[11px] text-outline">
                                Async Socket Broadcast Pool
                              </p>
                            </div>
                          </div>
                          <div className="text-right font-mono tabular-nums">
                            <span className="text-xs text-tertiary font-medium">Healthy</span>
                            <p className="text-[11px] text-secondary">14,200 conns</p>
                          </div>
                        </div>

                        <div className="p-2.5 rounded bg-surface-container border border-outline-variant flex items-center justify-between">
                          <div className="flex items-center gap-2.5">
                            <span className="w-2.5 h-2.5 rounded-full bg-tertiary" />
                            <div>
                              <p className="text-xs font-medium text-on-surface">
                                Redis Sync Memory Pool
                              </p>
                              <p className="font-mono text-[11px] text-outline">
                                Cluster 6-shard in-memory
                              </p>
                            </div>
                          </div>
                          <div className="text-right font-mono tabular-nums">
                            <span className="text-xs text-tertiary font-medium">99.99%</span>
                            <p className="text-[11px] text-outline">0 dropped</p>
                          </div>
                        </div>

                        <div className="p-2.5 rounded bg-surface-container-high border border-outline-variant flex items-start gap-2.5">
                          <span className="material-symbols-outlined text-[18px] text-secondary mt-0.5">
                            info
                          </span>
                          <div>
                            <p className="text-xs font-semibold text-on-surface">
                              Active Incident Advisory
                            </p>
                            <p className="text-[11px] text-on-surface-variant mt-0.5 leading-relaxed">
                              No Sev-1/2 incidents declared. Scheduled database partition
                              re-indexing planned for Sunday 02:00 UTC (zero downtime).
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 mt-3 border-t border-outline-variant flex items-center justify-between text-outline font-mono text-[11px]">
                      <span>
                        Telemetry cycle: <span className="text-on-surface">500ms</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveSection('system-health-infra')}
                        className="text-primary hover:underline flex items-center gap-0.5 cursor-pointer"
                      >
                        <span>Full Infra Topology</span>
                        <span className="material-symbols-outlined text-[12px]">chevron_right</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* SUB-SECTION VIEWS FOR ALL SIDEBAR LINKS */
            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-outline-variant pb-4">
                <div>
                  <h2 className="text-lg font-semibold text-on-surface capitalize">
                    {activeSection.replace(/-/g, ' ')}
                  </h2>
                  <p className="text-xs text-outline mt-0.5">
                    Cluster: {clusterEnv} · Real-time superadmin management view
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSection('overview')}
                  className="px-3 py-1.5 rounded bg-surface-container hover:bg-surface-container-high border border-outline-variant text-xs text-primary cursor-pointer"
                >
                  Back to Overview
                </button>
              </div>

              {(activeSection === 'users-management' ||
                activeSection === 'projects-workspaces') && (
                <div className="bg-surface-container-low border border-outline-variant rounded overflow-hidden">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-surface-container text-outline text-[10px] uppercase tracking-wider border-b border-outline-variant">
                        <th className="py-2.5 px-4">Developer</th>
                        <th className="py-2.5 px-4">Role</th>
                        <th className="py-2.5 px-4">Tier</th>
                        <th className="py-2.5 px-4">Linked Devices</th>
                        <th className="py-2.5 px-4 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant/40 text-xs">
                      {filteredUsers.map((u) => (
                        <tr key={u.id} className="hover:bg-surface-container/60">
                          <td className="py-2.5 px-4">
                            <div className="font-semibold text-on-surface">{u.name}</div>
                            <div className="font-mono text-[11px] text-outline">{u.email}</div>
                          </td>
                          <td className="py-2.5 px-4 text-on-surface-variant">{u.role}</td>
                          <td className="py-2.5 px-4 font-mono text-primary">{u.tier}</td>
                          <td className="py-2.5 px-4 font-mono tabular-nums">{u.devices}</td>
                          <td className="py-2.5 px-4 text-right font-mono text-tertiary">
                            {u.status} · {u.lastSeen}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {(activeSection === 'ai-models-routing' ||
                activeSection === 'api-token-usage' ||
                activeSection === 'agent-tasks') && (
                <div className="bg-surface-container-low border border-outline-variant rounded overflow-hidden">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-surface-container text-outline text-[10px] uppercase tracking-wider border-b border-outline-variant">
                        <th className="py-2.5 px-4">Model Route</th>
                        <th className="py-2.5 px-4">Provider</th>
                        <th className="py-2.5 px-4">Traffic Share</th>
                        <th className="py-2.5 px-4">24h Volume</th>
                        <th className="py-2.5 px-4">P95 Latency</th>
                        <th className="py-2.5 px-4 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant/40 text-xs font-mono tabular-nums">
                      {ADMIN_MODELS.map((m) => (
                        <tr key={m.name} className="hover:bg-surface-container/60">
                          <td className="py-2.5 px-4 font-sans font-semibold text-on-surface">
                            {m.name}
                          </td>
                          <td className="py-2.5 px-4 font-sans text-on-surface-variant">
                            {m.provider}
                          </td>
                          <td className="py-2.5 px-4 text-primary">{m.share}</td>
                          <td className="py-2.5 px-4">{m.tokens24h}</td>
                          <td className="py-2.5 px-4">{m.p95}</td>
                          <td className="py-2.5 px-4 text-right text-tertiary">{m.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {(activeSection === 'github-integrations' ||
                activeSection === 'synchronisation-logs' ||
                activeSection === 'system-health-infra' ||
                activeSection === 'security-audit-logs') && (
                <div className="bg-surface-container-low border border-outline-variant rounded overflow-hidden">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-surface-container text-outline text-[10px] uppercase tracking-wider border-b border-outline-variant">
                        <th className="py-2.5 px-4">Timestamp</th>
                        <th className="py-2.5 px-4">Actor</th>
                        <th className="py-2.5 px-4">Action</th>
                        <th className="py-2.5 px-4">Target</th>
                        <th className="py-2.5 px-4 text-right">Severity</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant/40 text-xs font-mono">
                      {AUDIT_LOGS.map((log, i) => (
                        <tr key={i} className="hover:bg-surface-container/60">
                          <td className="py-2.5 px-4 text-outline tabular-nums">{log.time}</td>
                          <td className="py-2.5 px-4 text-primary">{log.actor}</td>
                          <td className="py-2.5 px-4 font-sans text-on-surface">{log.action}</td>
                          <td className="py-2.5 px-4 text-on-surface-variant">{log.target}</td>
                          <td
                            className={`py-2.5 px-4 text-right ${
                              log.severity === 'Warning' ? 'text-error' : 'text-tertiary'
                            }`}
                          >
                            {log.severity}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {activeSection === 'settings' && (
                <div className="max-w-xl bg-surface-container-low border border-outline-variant rounded p-5 space-y-5">
                  <div className="flex items-center justify-between pb-4 border-b border-outline-variant/60">
                    <div>
                      <div className="text-xs font-semibold text-on-surface">
                        Console Appearance
                      </div>
                      <div className="text-[11px] font-mono text-outline mt-0.5">
                        Active theme: {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
                      </div>
                    </div>
                    <ThemeSwitch theme={theme} onToggle={onToggleTheme} />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-on-surface mb-1">
                      Agent Anomaly Guardrail Ceiling ({anomalyCeiling}%)
                    </label>
                    <input
                      type="range"
                      min="1"
                      max="5"
                      step="0.5"
                      value={anomalyCeiling}
                      onChange={(e) => setAnomalyCeiling(parseFloat(e.target.value))}
                      className="w-full accent-[#007acc]"
                    />
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoRollbackEnabled}
                      onChange={(e) => setAutoRollbackEnabled(e.target.checked)}
                      className="accent-[#007acc]"
                    />
                    <span className="text-xs text-on-surface">
                      Enable automatic AST rollback on branch divergence fault
                    </span>
                  </label>
                  <div className="flex items-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSettingsSaved(true);
                        window.setTimeout(() => setSettingsSaved(false), 2500);
                      }}
                      className="px-4 py-2 rounded bg-primary-container hover:bg-secondary-container text-on-primary-container text-xs font-medium cursor-pointer"
                    >
                      Save Cluster Policy
                    </button>
                    {settingsSaved && (
                      <span className="text-xs font-mono text-tertiary">
                        Policy synced to {clusterEnv}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* FLOATING NOTIFICATION BANNER / TOAST */}
          {showToastBanner && (
            <div
              id="toast-banner"
              className="fixed bottom-4 right-4 z-50 flex items-center gap-3 px-3.5 py-2.5 rounded-lg bg-surface-container-high border border-outline-variant shadow-2xl text-on-surface max-w-md"
            >
              <div className="w-2 h-2 rounded-full bg-secondary shrink-0" />
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-medium text-on-surface truncate">
                  eu-west-1: Webhook latency spike (280ms)
                </span>
                <span className="font-mono text-[11px] text-secondary">
                  Fallback queue active — zero lost payload
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0 ml-2">
                <button
                  type="button"
                  onClick={() => {
                    setActiveSection('system-health-infra');
                    setShowToastBanner(false);
                  }}
                  className="px-2.5 py-1 rounded bg-primary-container text-on-primary-container text-[10px] font-semibold hover:bg-secondary-container transition-colors cursor-pointer"
                >
                  Investigate
                </button>
                <button
                  type="button"
                  onClick={() => setShowToastBanner(false)}
                  title="Dismiss"
                  className="p-1 rounded text-outline hover:text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">close</span>
                </button>
              </div>
            </div>
          )}
          {isSyncingSnapshot && (
            <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-surface-container border border-outline-variant rounded-lg shadow-2xl p-6 max-w-xs w-full">
                <NetworkIssueLoader
                  title="Syncing Cluster Snapshot"
                  subtitle={`Fetching live telemetry from ${clusterEnv}...`}
                />
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
