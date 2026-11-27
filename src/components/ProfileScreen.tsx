import React, { useState } from 'react';
import { ScreenName, UserProfile } from '../types/axion';
import { ThemeSwitch } from './ThemeSwitch';

interface ProfileScreenProps {
  user: UserProfile;
  logoUrl: string;
  previousScreen: Exclude<ScreenName, 'auth' | 'profile'>;
  onBack: () => void;
  onOpenIde: () => void;
  onOpenAdmin: () => void;
  onUpdateProfile: (updates: Partial<UserProfile>) => void;
  onSignOut: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}

type ProfileTab = 'overview' | 'devices' | 'security';

interface PairedDevice {
  id: string;
  name: string;
  platform: string;
  icon: string;
  meshNode: string;
  rtt: string;
  lastSync: string;
  status: 'Online' | 'Standby';
}

interface AccessToken {
  id: string;
  label: string;
  prefix: string;
  scope: string;
  created: string;
  expires: string;
}

const INITIAL_DEVICES: PairedDevice[] = [
  {
    id: 'dev-mbp',
    name: 'MacBook Pro 16"',
    platform: 'macOS 15.2 · Primary Host',
    icon: 'laptop_mac',
    meshNode: 'mesh-us-e1',
    rtt: '12ms',
    lastSync: 'Active now',
    status: 'Online',
  },
  {
    id: 'dev-iphone',
    name: 'iPhone 15 Pro',
    platform: 'iOS 18.3 · Mobile Companion',
    icon: 'smartphone',
    meshNode: 'mesh-us-e1',
    rtt: '18ms',
    lastSync: '2m ago',
    status: 'Online',
  },
  {
    id: 'dev-linux',
    name: 'Linux Headless Runner',
    platform: 'Ubuntu 24.04 LTS · CI Relay',
    icon: 'dns',
    meshNode: 'mesh-eu-w1',
    rtt: '41ms',
    lastSync: '19m ago',
    status: 'Standby',
  },
];

const INITIAL_TOKENS: AccessToken[] = [
  {
    id: 'tok-1',
    label: 'Mesh CLI & AST Daemon',
    prefix: 'axn_live_84f9••••c12a',
    scope: 'repo:write, mesh:relay',
    created: '2026-10-14',
    expires: '2027-01-14',
  },
  {
    id: 'tok-2',
    label: 'Mobile Companion Handoff',
    prefix: 'axn_mob_39d1••••7b04',
    scope: 'handoff:sync, ast:patch',
    created: '2026-11-02',
    expires: '2027-02-02',
  },
];

function computeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AX';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  user,
  logoUrl,
  previousScreen,
  onBack,
  onOpenIde,
  onOpenAdmin,
  onUpdateProfile,
  onSignOut,
  theme,
  onToggleTheme,
}) => {
  const [activeTab, setActiveTab] = useState<ProfileTab>('overview');
  const [nameInput, setNameInput] = useState(user.name);
  const [emailInput, setEmailInput] = useState(user.email);
  const [roleInput, setRoleInput] = useState(user.role);
  const [deviceInput, setDeviceInput] = useState(user.device);
  const [githubHandle, setGithubHandle] = useState('@julian-vance');
  const [bioInput, setBioInput] = useState(
    'Building deterministic AST diffing, zero-downtime WebRTC mesh relays, and multi-device developer workflows.'
  );
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const [devices, setDevices] = useState<PairedDevice[]>(INITIAL_DEVICES);
  const [pingingDeviceId, setPingingDeviceId] = useState<string | null>(null);

  const [tokens, setTokens] = useState<AccessToken[]>(INITIAL_TOKENS);
  const [newTokenLabel, setNewTokenLabel] = useState('');
  const [copiedTokenId, setCopiedTokenId] = useState<string | null>(null);
  const [mfaEnabled, setMfaEnabled] = useState(true);
  const [hardwareKeyEnabled, setHardwareKeyEnabled] = useState(true);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = nameInput.trim() || user.name;
    const trimmedEmail = emailInput.trim() || user.email;
    const trimmedRole = roleInput.trim() || user.role;
    const trimmedDevice = deviceInput.trim() || user.device;

    onUpdateProfile({
      name: trimmedName,
      initials: computeInitials(trimmedName),
      email: trimmedEmail,
      role: trimmedRole,
      device: trimmedDevice,
    });
    setSavedNotice('Profile changes saved to local workspace session.');
    window.setTimeout(() => setSavedNotice(null), 3000);
  };

  const handlePingDevice = (id: string) => {
    setPingingDeviceId(id);
    window.setTimeout(() => {
      setDevices((prev) =>
        prev.map((d) => (d.id === id ? { ...d, lastSync: 'Just now', status: 'Online' } : d))
      );
      setPingingDeviceId(null);
    }, 550);
  };

  const handleUnpairDevice = (id: string) => {
    setDevices((prev) => prev.filter((d) => d.id !== id));
  };

  const handleCreateToken = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newTokenLabel.trim();
    if (!label) return;
    const randomHex = Math.random().toString(16).slice(2, 6);
    const createdToken: AccessToken = {
      id: `tok-${Date.now()}`,
      label,
      prefix: `axn_live_${randomHex}••••9f2e`,
      scope: 'repo:read, mesh:relay',
      created: '2026-11-27',
      expires: '2027-02-27',
    };
    setTokens((prev) => [createdToken, ...prev]);
    setNewTokenLabel('');
  };

  const handleCopyToken = (token: AccessToken) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(token.prefix).catch(() => {});
    }
    setCopiedTokenId(token.id);
    window.setTimeout(() => setCopiedTokenId(null), 1500);
  };

  return (
    <div className="min-h-screen bg-surface text-on-surface font-sans flex flex-col">
      {/* TOP NAVIGATION HEADER */}
      <header className="sticky top-0 z-40 h-14 bg-surface-container-low/95 backdrop-blur-md border-b border-outline-variant px-4 lg:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-surface-container hover:bg-surface-container-high border border-outline-variant text-xs font-medium text-on-surface transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">arrow_back</span>
            <span>Back to {previousScreen === 'admin' ? 'Admin' : 'IDE'}</span>
          </button>

          <div className="h-5 w-px bg-outline-variant hidden sm:block" />

          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={logoUrl}
              alt="Axion"
              className="w-7 h-7 rounded-md object-cover border border-outline-variant shrink-0"
            />
            <div className="min-w-0">
              <div className="text-sm font-semibold text-on-surface leading-tight truncate">
                Developer Profile
              </div>
              <div className="text-[11px] font-mono text-outline truncate">
                {user.email}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <ThemeSwitch theme={theme} onToggle={onToggleTheme} compact />

          <button
            type="button"
            onClick={onOpenIde}
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface-container hover:bg-surface-container-high border border-outline-variant text-xs font-medium text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px] text-primary">code</span>
            <span>IDE Workspace</span>
          </button>

          <button
            type="button"
            onClick={onOpenAdmin}
            className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface-container hover:bg-surface-container-high border border-outline-variant text-xs font-medium text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px] text-tertiary">
              admin_panel_settings
            </span>
            <span>Admin Console</span>
          </button>

          <button
            type="button"
            onClick={onSignOut}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-error-container/30 hover:bg-error-container/50 border border-error/30 text-xs font-medium text-error transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">logout</span>
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 lg:px-6 py-8 pb-20 space-y-6">
        {/* PROFILE HERO CARD */}
        <section className="rounded-xl bg-surface-container border border-outline-variant p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-sm">
          <div className="flex items-center gap-5 min-w-0">
            <div className="relative shrink-0">
              <img
                src={user.avatarUrl}
                alt={user.name}
                referrerPolicy="no-referrer"
                className="w-20 h-20 rounded-full object-cover ring-2 ring-primary/50"
              />
              <span
                title="Mesh Relay Online"
                className="absolute bottom-1 right-1 w-4 h-4 rounded-full bg-tertiary ring-2 ring-surface-container"
              />
            </div>

            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl font-bold text-on-surface tracking-tight truncate">
                  {user.name}
                </h1>
                <span className="px-2 py-0.5 rounded-full bg-primary-container/15 border border-primary/30 text-primary text-[11px] font-medium">
                  {user.role}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-tertiary-container/15 border border-tertiary/30 text-tertiary text-[11px] font-mono">
                  Verified · mTLS
                </span>
              </div>
              <p className="text-xs font-mono text-on-surface-variant truncate">
                {user.email} · {githubHandle} · Primary Host: {user.device}
              </p>
              <p className="text-xs text-outline max-w-2xl line-clamp-2">{bioInput}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0 self-start md:self-center">
            <div className="px-3 py-2 rounded-lg bg-surface-container-low border border-outline-variant text-center">
              <div className="text-base font-bold text-on-surface tabular-nums">
                {devices.length}
              </div>
              <div className="text-[10px] uppercase tracking-wider text-outline">
                Paired Devices
              </div>
            </div>
            <div className="px-3 py-2 rounded-lg bg-surface-container-low border border-outline-variant text-center">
              <div className="text-base font-bold text-tertiary tabular-nums">14ms</div>
              <div className="text-[10px] uppercase tracking-wider text-outline">Mesh RTT</div>
            </div>
          </div>
        </section>

        {/* SECTION TABS */}
        <div className="flex items-center gap-1 border-b border-outline-variant">
          {(
            [
              { id: 'overview', label: 'Account & Identity', icon: 'person' },
              { id: 'devices', label: 'Paired Devices', icon: 'devices' },
              { id: 'security', label: 'Security & Tokens', icon: 'shield_lock' },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2.5 text-xs font-medium border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-primary text-primary'
                    : 'border-transparent text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-[17px]">{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {savedNotice && (
          <div
            role="status"
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-tertiary-container/15 border border-tertiary/40 text-tertiary text-xs font-medium"
          >
            <span className="material-symbols-outlined text-[18px]">check_circle</span>
            <span>{savedNotice}</span>
          </div>
        )}

        {/* TAB 1: ACCOUNT & IDENTITY */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <form
              onSubmit={handleSaveProfile}
              className="lg:col-span-2 rounded-xl bg-surface-container border border-outline-variant p-5 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-outline-variant pb-3">
                <div>
                  <h2 className="text-sm font-semibold text-on-surface">Profile Details</h2>
                  <p className="text-xs text-outline">
                    Updates apply across your IDE workspace, commit attribution, and admin header.
                  </p>
                </div>
                <span className="font-mono text-[11px] text-outline">ID: usr_01</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1.5">
                  <span className="block text-xs font-medium text-on-surface-variant">
                    Full Name
                  </span>
                  <input
                    type="text"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-md bg-surface-container-low border border-outline-variant text-xs text-on-surface focus:outline-none focus:border-primary"
                  />
                </label>

                <label className="space-y-1.5">
                  <span className="block text-xs font-medium text-on-surface-variant">
                    Work Email
                  </span>
                  <input
                    type="email"
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-md bg-surface-container-low border border-outline-variant text-xs font-mono text-on-surface focus:outline-none focus:border-primary"
                  />
                </label>

                <label className="space-y-1.5">
                  <span className="block text-xs font-medium text-on-surface-variant">
                    Role &amp; Access Tier
                  </span>
                  <input
                    type="text"
                    value={roleInput}
                    onChange={(e) => setRoleInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-md bg-surface-container-low border border-outline-variant text-xs text-on-surface focus:outline-none focus:border-primary"
                  />
                </label>

                <label className="space-y-1.5">
                  <span className="block text-xs font-medium text-on-surface-variant">
                    Primary Workstation
                  </span>
                  <input
                    type="text"
                    value={deviceInput}
                    onChange={(e) => setDeviceInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-md bg-surface-container-low border border-outline-variant text-xs text-on-surface focus:outline-none focus:border-primary"
                  />
                </label>
              </div>

              <label className="block space-y-1.5">
                <span className="block text-xs font-medium text-on-surface-variant">
                  GitHub Handle
                </span>
                <input
                  type="text"
                  value={githubHandle}
                  onChange={(e) => setGithubHandle(e.target.value)}
                  className="w-full px-3 py-2 rounded-md bg-surface-container-low border border-outline-variant text-xs font-mono text-on-surface focus:outline-none focus:border-primary"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="block text-xs font-medium text-on-surface-variant">
                  Engineering Bio
                </span>
                <textarea
                  rows={3}
                  value={bioInput}
                  onChange={(e) => setBioInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-md bg-surface-container-low border border-outline-variant text-xs text-on-surface focus:outline-none focus:border-primary resize-none"
                />
              </label>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setNameInput(user.name);
                    setEmailInput(user.email);
                    setRoleInput(user.role);
                    setDeviceInput(user.device);
                  }}
                  className="px-3.5 py-2 rounded-md bg-surface-container-low hover:bg-surface-container-high border border-outline-variant text-xs font-medium text-on-surface-variant transition-colors cursor-pointer"
                >
                  Reset
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-md bg-primary-container hover:bg-secondary-container text-on-primary-container text-xs font-medium transition-colors cursor-pointer"
                >
                  Save Profile
                </button>
              </div>
            </form>

            {/* SIDEBAR SUMMARY */}
            <div className="space-y-4">
              <div className="rounded-xl bg-surface-container border border-outline-variant p-5 space-y-3">
                <h3 className="text-sm font-semibold text-on-surface">Git Commit Attribution</h3>
                <div className="p-3 rounded-lg bg-surface-container-low border border-outline-variant font-mono text-[11px] text-on-surface-variant space-y-1">
                  <div>
                    <span className="text-outline">author:</span> {nameInput || user.name}
                  </div>
                  <div className="truncate">
                    <span className="text-outline">email:</span> {emailInput || user.email}
                  </div>
                  <div>
                    <span className="text-outline">gpg:</span>{' '}
                    <span className="text-tertiary">ED25519 · Verified</span>
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-surface-container border border-outline-variant p-5 space-y-3">
                <h3 className="text-sm font-semibold text-on-surface">Quick Navigation</h3>
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={onOpenIde}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-surface-container-low hover:bg-surface-container-high border border-outline-variant text-xs text-on-surface transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[16px] text-primary">
                        terminal
                      </span>
                      Return to IDE Workspace
                    </span>
                    <span className="material-symbols-outlined text-[15px] text-outline">
                      chevron_right
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenAdmin}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-surface-container-low hover:bg-surface-container-high border border-outline-variant text-xs text-on-surface transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[16px] text-tertiary">
                        monitoring
                      </span>
                      Open Admin Control Center
                    </span>
                    <span className="material-symbols-outlined text-[15px] text-outline">
                      chevron_right
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-surface-container-low hover:bg-error-container/25 border border-outline-variant text-xs text-error transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[16px]">
                        switch_account
                      </span>
                      Switch Account / Sign Out
                    </span>
                    <span className="material-symbols-outlined text-[15px]">chevron_right</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: PAIRED DEVICES */}
        {activeTab === 'devices' && (
          <section className="rounded-xl bg-surface-container border border-outline-variant p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-outline-variant pb-3">
              <div>
                <h2 className="text-sm font-semibold text-on-surface">
                  Cross-Device Mesh Relays
                </h2>
                <p className="text-xs text-outline">
                  Devices authorized to stream AST patches and workspace state for {user.email}.
                </p>
              </div>
              <span className="text-[11px] font-mono text-tertiary">WebRTC · E2EE</span>
            </div>

            {devices.length === 0 ? (
              <div className="py-8 text-center text-xs text-outline">
                No paired devices remaining in this session.
              </div>
            ) : (
              <div className="divide-y divide-outline-variant">
                {devices.map((dev) => (
                  <div
                    key={dev.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-surface-container-low border border-outline-variant flex items-center justify-center text-primary">
                        <span className="material-symbols-outlined text-[20px]">{dev.icon}</span>
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-on-surface">{dev.name}</span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${
                              dev.status === 'Online'
                                ? 'bg-tertiary-container/20 text-tertiary'
                                : 'bg-surface-container-high text-outline'
                            }`}
                          >
                            {dev.status}
                          </span>
                        </div>
                        <div className="text-[11px] text-outline">
                          {dev.platform} · {dev.meshNode} · RTT {dev.rtt} · {dev.lastSync}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center">
                      <button
                        type="button"
                        onClick={() => handlePingDevice(dev.id)}
                        disabled={pingingDeviceId === dev.id}
                        className="px-2.5 py-1.5 rounded bg-surface-container-low hover:bg-surface-container-high border border-outline-variant text-[11px] font-medium text-on-surface transition-colors cursor-pointer disabled:opacity-60"
                      >
                        {pingingDeviceId === dev.id ? 'Pinging...' : 'Ping Relay'}
                      </button>
                      {dev.id !== 'dev-mbp' && (
                        <button
                          type="button"
                          onClick={() => handleUnpairDevice(dev.id)}
                          className="px-2.5 py-1.5 rounded bg-error-container/20 hover:bg-error-container/40 border border-error/30 text-[11px] font-medium text-error transition-colors cursor-pointer"
                        >
                          Revoke
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* TAB 3: SECURITY & TOKENS */}
        {activeTab === 'security' && (
          <div className="space-y-6">
            <section className="rounded-xl bg-surface-container border border-outline-variant p-5 space-y-4">
              <h2 className="text-sm font-semibold text-on-surface border-b border-outline-variant pb-3">
                Authentication &amp; Multi-Factor Protection
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-lg bg-surface-container-low border border-outline-variant flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-on-surface">
                      TOTP Authenticator (2FA)
                    </div>
                    <div className="text-[11px] text-outline">
                      Required for admin telemetry and token issuance
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMfaEnabled((v) => !v)}
                    className={`px-3 py-1 rounded-full text-[11px] font-medium border transition-colors cursor-pointer ${
                      mfaEnabled
                        ? 'bg-tertiary-container/20 border-tertiary/40 text-tertiary'
                        : 'bg-surface-container-high border-outline-variant text-outline'
                    }`}
                  >
                    {mfaEnabled ? 'Enabled' : 'Disabled'}
                  </button>
                </div>

                <div className="p-4 rounded-lg bg-surface-container-low border border-outline-variant flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-on-surface">
                      WebAuthn Passkey / YubiKey
                    </div>
                    <div className="text-[11px] text-outline">
                      Hardware-backed signing for mTLS cert #0044
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setHardwareKeyEnabled((v) => !v)}
                    className={`px-3 py-1 rounded-full text-[11px] font-medium border transition-colors cursor-pointer ${
                      hardwareKeyEnabled
                        ? 'bg-tertiary-container/20 border-tertiary/40 text-tertiary'
                        : 'bg-surface-container-high border-outline-variant text-outline'
                    }`}
                  >
                    {hardwareKeyEnabled ? 'Verified' : 'Unlinked'}
                  </button>
                </div>
              </div>
            </section>

            <section className="rounded-xl bg-surface-container border border-outline-variant p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-outline-variant pb-3">
                <div>
                  <h2 className="text-sm font-semibold text-on-surface">Personal Access Tokens</h2>
                  <p className="text-xs text-outline">
                    Scoped API keys for Axion CLI, headless runners, and mobile relay handoff.
                  </p>
                </div>

                <form onSubmit={handleCreateToken} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newTokenLabel}
                    onChange={(e) => setNewTokenLabel(e.target.value)}
                    placeholder="New token label..."
                    className="px-2.5 py-1.5 rounded bg-surface-container-low border border-outline-variant text-xs text-on-surface focus:outline-none focus:border-primary"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded bg-primary-container hover:bg-secondary-container text-on-primary-container text-xs font-medium whitespace-nowrap transition-colors cursor-pointer"
                  >
                    Generate
                  </button>
                </form>
              </div>

              <div className="divide-y divide-outline-variant">
                {tokens.map((tok) => (
                  <div
                    key={tok.id}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5">
                      <div className="text-xs font-semibold text-on-surface">{tok.label}</div>
                      <div className="font-mono text-[11px] text-on-surface-variant">
                        {tok.prefix} · <span className="text-outline">{tok.scope}</span>
                      </div>
                      <div className="text-[10px] text-outline">
                        Created {tok.created} · Expires {tok.expires}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center">
                      <button
                        type="button"
                        onClick={() => handleCopyToken(tok)}
                        className="px-2.5 py-1.5 rounded bg-surface-container-low hover:bg-surface-container-high border border-outline-variant text-[11px] font-medium text-on-surface transition-colors cursor-pointer"
                      >
                        {copiedTokenId === tok.id ? 'Copied' : 'Copy'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setTokens((prev) => prev.filter((t) => t.id !== tok.id))}
                        className="px-2.5 py-1.5 rounded bg-error-container/20 hover:bg-error-container/40 border border-error/30 text-[11px] font-medium text-error transition-colors cursor-pointer"
                      >
                        Revoke
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
};
