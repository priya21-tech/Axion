import React, { useEffect, useState } from 'react';
import { AuthViewState, UserProfile } from '../types/axion';
import {
  detectDefaultIdePlatform,
  IDE_DOWNLOAD_SPECS,
  IDE_VERSION,
  IdePlatform,
  triggerIdeDownload,
} from '../utils/downloadIde';
import { NetworkIssueLoader } from './NetworkIssueLoader';
import { ThemeSwitch } from './ThemeSwitch';

interface SignInScreenProps {
  onLaunchWorkspace: (userOverride?: Partial<UserProfile> & { remember?: boolean }) => void;
  logoUrl: string;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}

type TopologyNodeKey = 'desktop' | 'relay' | 'mobile';

const TOPOLOGY_LOGS: Record<TopologyNodeKey, { commit: string; message: string }> = {
  desktop: {
    commit: 'commit c8f10b7',
    message: '> [OK] Desktop M3 Max :9443 • Tree-Sitter AST index hot (14 files, 0 dirty locks)',
  },
  relay: {
    commit: 'commit b82a7f8',
    message: '> [OK] Dispatched 3 AST micro-diffs • Delta buffer: 1.4 KB • Zero working tree loss',
  },
  mobile: {
    commit: 'commit 9f8a3c1',
    message: '> [OK] iPhone 15 Pro (iOS 17.5) • WebRTC P2P tunnel steady at 14ms RTT',
  },
};

export const SignInScreen: React.FC<SignInScreenProps> = ({
  onLaunchWorkspace,
  logoUrl,
  theme,
  onToggleTheme,
}) => {
  const [authView, setAuthView] = useState<AuthViewState>('default');
  const [selectedNode, setSelectedNode] = useState<TopologyNodeKey>('relay');

  // Default form state
  const [email, setEmail] = useState('julian@axion.dev');
  const [password, setPassword] = useState('SuperSecureToken#2024!');
  const [rememberDevice, setRememberDevice] = useState(true);
  const [showDefaultPwd, setShowDefaultPwd] = useState(false);

  // Error form state
  const [errorEmail, setErrorEmail] = useState('alexander.dev@axion.internal');
  const [errorPwd, setErrorPwd] = useState('IncorrectPass123!');
  const [showErrorPwd, setShowErrorPwd] = useState(false);

  // Register form state
  const [regName, setRegName] = useState('Julian Reynolds');
  const [regEmail, setRegEmail] = useState('julian@axion.dev');
  const [regPwd, setRegPwd] = useState('v9$DeltaK88_Mesh!');
  const [regConfirmPwd, setRegConfirmPwd] = useState('v9$DeltaK88_Mesh!');
  const [showRegPwd, setShowRegPwd] = useState(false);
  const [regError, setRegError] = useState<string | null>(null);

  // Forgot form state
  const [forgotEmail, setForgotEmail] = useState('julian@axion.dev');
  const [forgotSent, setForgotSent] = useState(false);

  // Success countdown
  const [redirectCountdown, setRedirectCountdown] = useState(2);
  const [showSyncPill, setShowSyncPill] = useState(true);

  // Desktop IDE Download state
  const [selectedPlatform, setSelectedPlatform] = useState<IdePlatform>(() =>
    detectDefaultIdePlatform()
  );
  const [downloadedNotice, setDownloadedNotice] = useState<string | null>(null);

  const handleDownloadIde = (platform: IdePlatform = selectedPlatform) => {
    const spec = triggerIdeDownload(platform);
    setDownloadedNotice(`Downloading ${spec.filename} (${spec.size})...`);
  };

  useEffect(() => {
    if (!downloadedNotice) return;
    const timer = window.setTimeout(() => setDownloadedNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [downloadedNotice]);

  const switchState = (next: AuthViewState) => {
    setAuthView(next);
    if (next === 'forgot') {
      setForgotSent(false);
    }
    if (next === 'success') {
      setRedirectCountdown(2);
    }
  };

  useEffect(() => {
    if (authView !== 'loading') return;
    const timer = window.setTimeout(() => {
      setAuthView('success');
      setRedirectCountdown(2);
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [authView]);

  useEffect(() => {
    if (authView !== 'success' || redirectCountdown <= 0) return;
    const timer = window.setTimeout(() => {
      setRedirectCountdown((c) => Math.max(0, c - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [authView, redirectCountdown]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'g' && authView === 'default') {
        e.preventDefault();
        switchState('github');
      } else if (e.key === 'Enter' && authView === 'success') {
        e.preventDefault();
        onLaunchWorkspace({ email });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [authView, email, onLaunchWorkspace]);

  const getPasswordStrength = (val: string) => {
    let score = 0;
    if (val.length >= 8) score++;
    if (/[A-Z]/.test(val) && /[a-z]/.test(val)) score++;
    if (/\d/.test(val)) score++;
    if (/[^A-Za-z0-9]/.test(val)) score++;
    const labels = ['Weak', 'Fair', 'Good', 'Strong • Entropy OK'];
    return {
      score: Math.max(1, score),
      label: score >= 4 ? labels[3] : labels[Math.max(0, score - 1)],
    };
  };

  const strength = getPasswordStrength(regPwd);

  const handleDefaultSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      switchState('error');
      return;
    }
    onLaunchWorkspace({
      email: email.trim(),
      name: email.includes('julian') ? 'Julian Vance' : regName,
      remember: rememberDevice,
    });
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (regPwd !== regConfirmPwd) {
      setRegError('Passwords do not match.');
      return;
    }
    setRegError(null);
    setEmail(regEmail);
    switchState('success');
  };

  const tabs: { id: AuthViewState; label: string }[] = [
    { id: 'default', label: 'Default' },
    { id: 'error', label: 'Error' },
    { id: 'loading', label: 'Loading' },
    { id: 'success', label: 'Success' },
    { id: 'github', label: 'GitHub' },
    { id: 'register', label: 'Register' },
    { id: 'forgot', label: 'Forgot' },
  ];

  return (
    <div className="min-h-screen bg-surface text-on-surface font-mono select-none">
      {/* Top Gateway Window Bar */}
      <header className="fixed top-0 left-0 right-0 z-50 h-11 bg-surface-container-low flex items-center justify-between px-3 sm:px-5 border-b border-outline-variant/60">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 mr-2">
            <span className="w-2.5 h-2.5 rounded-full bg-error inline-block" />
            <span className="w-2.5 h-2.5 rounded-full bg-surface-bright inline-block" />
            <span className="w-2.5 h-2.5 rounded-full bg-tertiary-container inline-block" />
          </div>
          <div className="flex items-center gap-1.5 text-on-surface-variant text-[11px] font-sans tracking-wider">
            <span className="material-symbols-outlined text-[14px] text-primary">terminal</span>
            <span className="text-on-surface font-semibold">Axion</span>
            <span className="text-outline">/</span>
            <span className="text-on-surface-variant text-[10px] uppercase">auth-gateway</span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-1.5 bg-surface-container px-2.5 py-0.5 rounded-full border border-outline-variant/60">
            <span className="w-1.5 h-1.5 rounded-full bg-tertiary inline-block" />
            <span className="text-[10px] font-sans text-on-surface-variant uppercase tracking-wide">
              v2.4-sync:online
            </span>
          </div>
          <div className="hidden sm:flex w-5 h-5 rounded-full bg-surface-container-high items-center justify-center">
            <span className="material-symbols-outlined text-[12px] text-outline">lock</span>
          </div>
          <div className="hidden sm:block h-4 w-px bg-outline-variant/60" />
          <div className="flex items-center gap-2" title="Appearance Theme">
            <span className="hidden md:inline font-sans text-[11px] font-medium text-on-surface-variant">
              {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
            </span>
            <ThemeSwitch theme={theme} onToggle={onToggleTheme} compact />
          </div>
        </div>
      </header>

      <main className="w-full pt-11 min-h-screen bg-surface">
        <div className="w-full min-h-[calc(100vh-2.75rem)] flex flex-col xl:flex-row bg-surface text-on-surface">
          {/* LEFT PANEL: Brand Architecture & Secure Fabric Topology */}
          <section className="w-full xl:w-1/2 p-6 lg:p-10 flex flex-col justify-between relative overflow-hidden bg-gradient-to-b from-surface-container-low via-surface to-surface border-b xl:border-b-0 xl:border-r border-outline-variant/60">
            <div
              className="absolute inset-0 opacity-[0.04] pointer-events-none"
              style={{
                backgroundImage: 'radial-gradient(currentColor 1px, transparent 1px)',
                backgroundSize: '24px 24px',
              }}
            />

            <div className="relative z-10 flex flex-col gap-6">
              {/* Brand Strip */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded bg-primary-container/15 flex items-center justify-center border border-primary-container/30 overflow-hidden">
                    <img
                      src={logoUrl}
                      alt="Axion Emblem"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex items-baseline gap-2 font-sans">
                    <span className="text-base font-semibold tracking-tight text-on-surface">
                      Axion
                    </span>
                    <span className="text-xs font-mono text-outline">IDE</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-surface-container text-tertiary border border-outline-variant flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-tertiary" />
                    v2.4.9-core
                  </span>
                </div>
              </div>

              {/* Hero Copy */}
              <div>
                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded bg-surface-container border border-outline-variant text-[11px] font-sans text-primary mb-3">
                  <span className="material-symbols-outlined text-[14px]">sync_alt</span>
                  CONTINUOUS COMPANION FABRIC
                </div>
                <h1 className="font-sans text-3xl lg:text-[2.1rem] font-bold text-on-surface tracking-tight leading-snug [text-wrap:balance]">
                  Your Code. Your AI. <br className="hidden sm:inline" />
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#007acc] via-[#0d9488] to-[#0284c7] dark:from-[#9fcaff] dark:via-[#61dac1] dark:to-[#cfe5ff]">
                    Anywhere.
                  </span>
                </h1>
              </div>

              {/* Download Axion Desktop IDE Card */}
              <div className="p-4 rounded-md bg-surface-container border border-outline-variant flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-[18px] text-primary">
                      desktop_mac
                    </span>
                    <div>
                      <div className="font-sans text-xs font-semibold text-on-surface">
                        Axion Desktop IDE
                      </div>
                      <div className="font-mono text-[10px] text-outline">
                        Release v{IDE_VERSION} · {IDE_DOWNLOAD_SPECS[selectedPlatform].arch}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 bg-surface-container-low p-0.5 rounded border border-outline-variant/70">
                    {(['macos', 'windows', 'linux'] as IdePlatform[]).map((os) => {
                      const active = selectedPlatform === os;
                      return (
                        <button
                          key={os}
                          type="button"
                          onClick={() => setSelectedPlatform(os)}
                          className={`px-2 py-1 rounded text-[10px] font-sans font-medium transition-colors cursor-pointer ${
                            active
                              ? 'bg-primary-container text-on-primary-container shadow-sm'
                              : 'text-outline hover:text-on-surface'
                          }`}
                        >
                          {IDE_DOWNLOAD_SPECS[os].label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
                  <div className="font-mono text-[11px] text-on-surface-variant truncate">
                    {IDE_DOWNLOAD_SPECS[selectedPlatform].filename}
                    <span className="text-outline ml-2">
                      ({IDE_DOWNLOAD_SPECS[selectedPlatform].size})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDownloadIde(selectedPlatform)}
                    className="bg-primary-container hover:bg-secondary-container text-on-primary-container py-2 px-3.5 rounded text-xs font-sans font-medium flex items-center justify-center gap-1.5 transition-colors shadow-sm shrink-0 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[16px]">download</span>
                    <span>Download IDE</span>
                  </button>
                </div>

                {downloadedNotice && (
                  <div className="px-2.5 py-1.5 rounded bg-tertiary/10 border border-tertiary/30 text-[11px] font-mono text-tertiary flex items-center gap-2">
                    <span className="material-symbols-outlined text-[14px]">check_circle</span>
                    <span>{downloadedNotice}</span>
                  </div>
                )}
              </div>

              {/* Interactive Fabric Topology Diagram */}
              <div className="p-4 rounded-md bg-surface-container-low border border-outline-variant relative flex flex-col gap-4">
                <div className="flex items-center justify-between pb-2 border-b border-outline-variant/60">
                  <div className="flex items-center gap-2 text-xs font-sans text-on-surface-variant">
                    <span className="material-symbols-outlined text-[15px] text-tertiary">
                      device_hub
                    </span>
                    <span>SECURE FABRIC TOPOLOGY</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] font-mono text-primary bg-primary-container/10 px-2 py-0.5 rounded border border-primary-container/25">
                    <span>WSS TUNNEL ACTIVE</span>
                    <span className="w-1.5 h-1.5 rounded-full bg-primary-container" />
                  </div>
                </div>

                {/* 3 Clickable Nodes */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 relative py-1">
                  <button
                    type="button"
                    onClick={() => setSelectedNode('desktop')}
                    className={`text-left p-3 rounded flex flex-col justify-between transition-colors border cursor-pointer ${
                      selectedNode === 'desktop'
                        ? 'bg-surface-container border-primary-container'
                        : 'bg-surface-container/70 border-outline-variant hover:border-primary-container/60'
                    }`}
                  >
                    <div className="flex items-start justify-between w-full">
                      <span className="material-symbols-outlined text-primary text-lg">
                        laptop_mac
                      </span>
                      <span className="text-[9px] font-mono text-tertiary bg-tertiary/10 px-1.5 py-0.5 rounded">
                        ORIGIN
                      </span>
                    </div>
                    <div className="mt-2">
                      <div className="font-sans text-xs text-on-surface font-medium">
                        Desktop Node
                      </div>
                      <div className="font-mono text-[11px] text-outline">macOS Sonoma 14.4</div>
                      <div className="font-mono text-[10px] text-primary mt-1">
                        Apple M3 Max • :9443
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedNode('relay')}
                    className={`text-left p-3 rounded flex flex-col justify-between transition-colors border cursor-pointer ${
                      selectedNode === 'relay'
                        ? 'bg-surface-container border-primary-container'
                        : 'bg-surface-container/70 border-outline-variant hover:border-primary-container'
                    }`}
                  >
                    <div className="flex items-start justify-between w-full">
                      <span className="material-symbols-outlined text-tertiary text-lg">
                        deployed_code
                      </span>
                      <span className="text-[9px] font-mono text-amber-600 dark:text-[#DCDCAA] bg-amber-500/10 px-1.5 py-0.5 rounded">
                        RELAY MESH
                      </span>
                    </div>
                    <div className="mt-2">
                      <div className="font-sans text-xs text-on-surface font-medium">
                        RelayHub Transit
                      </div>
                      <div className="font-mono text-[11px] text-outline">SHA-256 Validated</div>
                      <div className="font-mono text-[10px] text-tertiary mt-1 flex items-center gap-1">
                        <span className="inline-block w-1.5 h-1.5 rounded-full bg-tertiary" />
                        e2ee ast-pipeline
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedNode('mobile')}
                    className={`text-left p-3 rounded flex flex-col justify-between transition-colors border cursor-pointer ${
                      selectedNode === 'mobile'
                        ? 'bg-surface-container border-primary-container'
                        : 'bg-surface-container/70 border-outline-variant hover:border-primary-container/60'
                    }`}
                  >
                    <div className="flex items-start justify-between w-full">
                      <span className="material-symbols-outlined text-primary text-lg">
                        smartphone
                      </span>
                      <span className="text-[9px] font-mono text-primary bg-primary-container/15 px-1.5 py-0.5 rounded">
                        COMPANION
                      </span>
                    </div>
                    <div className="mt-2">
                      <div className="font-sans text-xs text-on-surface font-medium">
                        Field Companion
                      </div>
                      <div className="font-mono text-[11px] text-outline">iPhone 15 Pro • 5G</div>
                      <div className="font-mono text-[10px] text-outline mt-1 tabular-nums">
                        Sync Latency: ~14ms
                      </div>
                    </div>
                  </button>
                </div>

                {/* Live Telemetry Stream Line */}
                <div className="bg-surface-container-lowest p-2.5 rounded font-mono text-[11px] flex flex-col gap-1 border border-outline-variant/60">
                  <div className="flex items-center justify-between text-outline">
                    <span className="flex items-center gap-1.5 text-on-surface">
                      <span className="material-symbols-outlined text-[13px] text-primary-container">
                        terminal
                      </span>
                      mesh_daemon.stream
                    </span>
                    <span className="text-amber-600 dark:text-[#DCDCAA]">
                      {TOPOLOGY_LOGS[selectedNode].commit}
                    </span>
                  </div>
                  <div className="text-on-surface-variant truncate">
                    <span className="text-tertiary font-semibold">
                      {TOPOLOGY_LOGS[selectedNode].message.slice(0, 6)}
                    </span>
                    {TOPOLOGY_LOGS[selectedNode].message.slice(6)}
                  </div>
                </div>

                {/* Security Highlights */}
                <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] font-mono text-on-surface-variant">
                  <span className="flex items-center gap-1">
                    <span className="material-symbols-outlined text-[13px] text-tertiary">
                      lock
                    </span>
                    Zero-Knowledge E2EE
                  </span>
                  <span className="text-outline-variant" aria-hidden="true">
                    ·
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="material-symbols-outlined text-[13px] text-primary">
                      alt_route
                    </span>
                    P2P WebRTC Fallback
                  </span>
                  <span className="text-outline-variant" aria-hidden="true">
                    ·
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="material-symbols-outlined text-[13px] text-amber-600 dark:text-[#DCDCAA]">
                      verified_user
                    </span>
                    Local-First Invariant
                  </span>
                </div>
              </div>
            </div>

            {/* Bottom Tech Stack Strip */}
            <div className="relative z-10 pt-6 mt-6 border-t border-outline-variant/60 flex flex-wrap items-center justify-between gap-3 text-xs font-mono text-outline">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-tertiary" />
                <span>
                  AST Engine:{' '}
                  <strong className="text-on-surface font-normal">
                    Active (Tree-Sitter v0.22)
                  </strong>
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span>GitHub OAuth v2</span>
                <span aria-hidden="true">·</span>
                <span>SOC2 Type II</span>
                <span aria-hidden="true">·</span>
                <span className="text-primary">TLS 1.3 Strict</span>
              </div>
            </div>
          </section>

          {/* RIGHT PANEL: Interactive Multi-State Authentication Card */}
          <section className="w-full xl:w-1/2 p-4 sm:p-8 lg:p-10 flex flex-col justify-center items-center bg-surface-container-lowest relative">
            {/* UI State Emulator (Auto-Moving Left-to-Right Strip) */}
            <div className="w-full max-w-lg mb-4 flex flex-col gap-2">
              <div className="flex items-center justify-between text-[11px] font-sans text-outline">
                <span className="uppercase tracking-wider flex items-center gap-1">
                  <span className="material-symbols-outlined text-[12px] text-primary">
                    developer_mode
                  </span>
                  UI State Emulator
                </span>
                <span className="font-mono text-[10px] text-outline">
                  Interactive Evaluation Mode
                </span>
              </div>
              <div
                className="rf-marquee-viewport relative overflow-hidden p-1 bg-surface-container border border-outline-variant rounded text-[11px] font-sans"
                style={{
                  maskImage:
                    'linear-gradient(to right, transparent 0%, black 6%, black 94%, transparent 100%)',
                  WebkitMaskImage:
                    'linear-gradient(to right, transparent 0%, black 6%, black 94%, transparent 100%)',
                }}
              >
                <div className="rf-marquee-track">
                  {[0, 1].map((copyIdx) => (
                    <div
                      key={copyIdx}
                      aria-hidden={copyIdx === 1}
                      className="flex items-center gap-1.5 pr-1.5 shrink-0"
                    >
                      {tabs.map((tab) => {
                        const active = authView === tab.id;
                        return (
                          <button
                            key={`${copyIdx}-${tab.id}`}
                            id={copyIdx === 0 ? `btn-tab-${tab.id}` : undefined}
                            type="button"
                            tabIndex={copyIdx === 1 ? -1 : undefined}
                            onClick={() => switchState(tab.id)}
                            className={`state-tab py-1.5 px-4 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                              active
                                ? 'bg-primary-container text-on-primary-container font-medium shadow-sm'
                                : 'text-outline hover:text-on-surface hover:bg-surface-container-high'
                            }`}
                          >
                            {tab.label}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Core Auth Card */}
            <div className="w-full max-w-lg bg-surface-container border border-outline-variant rounded-md shadow-xl p-6 sm:p-8 relative min-h-[540px] flex flex-col justify-between">
              {/* Card Header */}
              <div className="flex items-center justify-between pb-4 border-b border-outline-variant/60 mb-5">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-outline-variant" />
                  <span className="text-xs font-mono text-outline">
                    auth-daemon : 0.0.0.0:9443
                  </span>
                </div>
                <div className="flex items-center gap-2 text-outline">
                  <span className="text-[11px] font-mono bg-surface-container-low px-2 py-0.5 rounded border border-outline-variant">
                    US-EAST
                  </span>
                  <span className="material-symbols-outlined text-[16px]">
                    signal_cellular_alt
                  </span>
                </div>
              </div>

              {/* 1. DEFAULT VIEW */}
              {authView === 'default' && (
                <div className="auth-view flex-1 flex flex-col justify-between" id="view-default">
                  <div>
                    <div className="mb-5">
                      <h2 className="text-xl font-sans font-semibold text-on-surface tracking-tight">
                        Welcome back
                      </h2>
                      <p className="text-xs font-sans text-on-surface-variant mt-1">
                        Sign in to initialize your Axion session and cloud daemon.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => switchState('github')}
                      className="w-full bg-surface-container-low hover:bg-surface-container-high border border-outline-variant text-on-surface py-2.5 px-4 rounded text-xs font-sans font-medium flex items-center justify-between transition-colors shadow-sm mb-4 group cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                          <path
                            fillRule="evenodd"
                            clipRule="evenodd"
                            d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
                          />
                        </svg>
                        <span>Continue with GitHub</span>
                      </div>
                      <span className="font-mono text-[11px] text-outline bg-surface-container px-1.5 py-0.5 rounded border border-outline-variant group-hover:text-on-surface">
                        ⌘G
                      </span>
                    </button>

                    <div className="relative flex py-2 items-center mb-4">
                      <div className="flex-grow border-t border-outline-variant/60" />
                      <span className="flex-shrink mx-3 text-[10px] font-sans text-outline uppercase tracking-wider">
                        OR CONTINUE WITH EMAIL
                      </span>
                      <div className="flex-grow border-t border-outline-variant/60" />
                    </div>

                    <form className="flex flex-col gap-3.5" onSubmit={handleDefaultSubmit}>
                      <div>
                        <label
                          htmlFor="input-default-email"
                          className="block text-xs font-sans text-on-surface mb-1.5"
                        >
                          Work Email
                        </label>
                        <div className="relative">
                          <input
                            id="input-default-email"
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="developer@company.com"
                            className="w-full bg-surface-container-low border border-outline-variant focus:border-primary-container focus:outline-none rounded px-3 py-2 text-xs font-mono text-on-surface placeholder-outline transition-colors"
                          />
                          <span className="material-symbols-outlined absolute right-2.5 top-2 text-outline text-base pointer-events-none">
                            mail
                          </span>
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between items-center mb-1.5">
                          <label
                            htmlFor="input-default-pwd"
                            className="block text-xs font-sans text-on-surface"
                          >
                            Master Password
                          </label>
                          <button
                            type="button"
                            onClick={() => switchState('forgot')}
                            className="text-[11px] font-sans text-primary hover:underline cursor-pointer"
                          >
                            Forgot password?
                          </button>
                        </div>
                        <div className="relative">
                          <input
                            id="input-default-pwd"
                            type={showDefaultPwd ? 'text' : 'password'}
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="••••••••••••"
                            className="w-full bg-surface-container-low border border-outline-variant focus:border-primary-container focus:outline-none rounded px-3 py-2 text-xs font-mono text-on-surface placeholder-outline transition-colors pr-9"
                          />
                          <button
                            type="button"
                            onClick={() => setShowDefaultPwd((s) => !s)}
                            aria-label={showDefaultPwd ? 'Hide password' : 'Show password'}
                            className="absolute right-2.5 top-2 text-outline hover:text-on-surface cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-base">
                              {showDefaultPwd ? 'visibility_off' : 'visibility'}
                            </span>
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <label className="flex items-center gap-2 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={rememberDevice}
                            onChange={(e) => setRememberDevice(e.target.checked)}
                            className="w-3.5 h-3.5 rounded bg-surface-container-low border border-outline-variant accent-[#007acc] cursor-pointer"
                          />
                          <span className="text-xs font-sans text-on-surface-variant">
                            Remember this device for 30 days
                          </span>
                        </label>
                      </div>

                      <button
                        type="submit"
                        className="mt-2 w-full bg-primary-container hover:bg-secondary-container text-on-primary-container py-2.5 px-4 rounded text-xs font-sans font-medium flex items-center justify-center gap-2 transition-colors shadow-sm cursor-pointer"
                      >
                        <span>Sign In to Axion</span>
                        <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
                      </button>
                    </form>
                  </div>

                  <div className="pt-5 mt-4 border-t border-outline-variant/60 flex flex-col gap-2 text-center">
                    <p className="text-xs font-sans text-on-surface-variant">
                      Don&apos;t have an account?
                      <button
                        type="button"
                        onClick={() => switchState('register')}
                        className="text-primary hover:underline font-medium ml-1 cursor-pointer"
                      >
                        Create an account
                      </button>
                    </p>
                    <p className="text-[11px] font-sans text-outline">
                      By signing in, you agree to the{' '}
                      <button
                        type="button"
                        onClick={() => switchState('github')}
                        className="hover:underline text-on-surface-variant"
                      >
                        Terms of Service
                      </button>{' '}
                      ·{' '}
                      <button
                        type="button"
                        onClick={() => switchState('forgot')}
                        className="hover:underline text-on-surface-variant"
                      >
                        Security Policy
                      </button>
                    </p>
                  </div>
                </div>
              )}

              {/* 2. ERROR VIEW */}
              {authView === 'error' && (
                <div className="auth-view flex-1 flex flex-col justify-between" id="view-error">
                  <div>
                    <div className="mb-4">
                      <h2 className="text-xl font-sans font-semibold text-on-surface tracking-tight">
                        Authentication Check
                      </h2>
                      <p className="text-xs font-sans text-on-surface-variant mt-1">
                        Credentials verification failed on endpoint auth-east-1.
                      </p>
                    </div>

                    <div className="p-3 bg-error-container/40 border border-error/40 rounded mb-4 text-xs font-mono text-on-error-container flex items-start gap-2.5">
                      <span className="material-symbols-outlined text-error text-[18px] mt-0.5">
                        error
                      </span>
                      <div>
                        <strong className="font-medium block">
                          ERR_AUTH_INVALID_TOKEN_OR_HASH
                        </strong>
                        <span className="text-[11px] opacity-90">
                          Authentication rejected: Hash verification mismatch on password challenge.
                        </span>
                      </div>
                    </div>

                    <form
                      className="flex flex-col gap-3.5"
                      onSubmit={(e) => {
                        e.preventDefault();
                        switchState('loading');
                      }}
                    >
                      <div>
                        <label className="block text-xs font-sans text-on-surface mb-1.5">
                          Work Email
                        </label>
                        <input
                          type="email"
                          value={errorEmail}
                          onChange={(e) => setErrorEmail(e.target.value)}
                          className="w-full bg-surface-container-low border border-error focus:outline-none rounded px-3 py-2 text-xs font-mono text-on-surface"
                        />
                        <span className="text-[11px] font-sans text-error mt-1 flex items-center gap-1">
                          <span className="material-symbols-outlined text-[13px]">warning</span>
                          Account not found or flagged for directory reset
                        </span>
                      </div>

                      <div>
                        <label className="block text-xs font-sans text-on-surface mb-1.5">
                          Master Password
                        </label>
                        <div className="relative">
                          <input
                            id="input-error-pwd"
                            type={showErrorPwd ? 'text' : 'password'}
                            value={errorPwd}
                            onChange={(e) => setErrorPwd(e.target.value)}
                            className="w-full bg-surface-container-low border border-error focus:outline-none rounded px-3 py-2 text-xs font-mono text-on-surface pr-9"
                          />
                          <button
                            type="button"
                            onClick={() => setShowErrorPwd((s) => !s)}
                            className="absolute right-2.5 top-2 text-outline hover:text-on-surface"
                          >
                            <span className="material-symbols-outlined text-base">
                              {showErrorPwd ? 'visibility_off' : 'visibility'}
                            </span>
                          </button>
                        </div>
                        <div className="flex items-center justify-between text-[11px] font-sans text-error mt-1">
                          <span>Password mismatch. 2 attempts remaining before rate-limit.</span>
                          <button
                            type="button"
                            onClick={() => switchState('forgot')}
                            className="text-primary hover:underline shrink-0 ml-2"
                          >
                            Reset Token
                          </button>
                        </div>
                      </div>

                      <div className="pt-2">
                        <button
                          type="submit"
                          className="w-full bg-primary-container hover:bg-secondary-container text-on-primary-container py-2.5 px-4 rounded text-xs font-sans font-medium flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <span>Retry Authentication</span>
                          <span className="material-symbols-outlined text-[15px]">refresh</span>
                        </button>
                      </div>
                    </form>
                  </div>

                  <div className="pt-4 border-t border-outline-variant/60 text-center">
                    <button
                      type="button"
                      onClick={() => switchState('default')}
                      className="text-xs font-sans text-primary hover:underline flex items-center justify-center gap-1 mx-auto cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[14px]">arrow_back</span>
                      Back to regular sign-in
                    </button>
                  </div>
                </div>
              )}

              {/* 3. LOADING VIEW */}
              {authView === 'loading' && (
                <div className="auth-view flex-1 flex flex-col justify-between" id="view-loading">
                  <div className="py-4">
                    <div className="text-center mb-6">
                      <div className="mb-4">
                        <NetworkIssueLoader />
                      </div>
                      <h2 className="text-base font-sans font-semibold text-on-surface">
                        Verifying Credentials
                      </h2>
                      <p className="text-xs font-sans text-on-surface-variant mt-1">
                        Establishing zero-trust mutual TLS tunnel with relay fabric...
                      </p>
                    </div>

                    <div className="w-full bg-surface-container-low h-1.5 rounded-full overflow-hidden mb-5">
                      <div className="bg-primary-container h-full w-2/3 animate-pulse" />
                    </div>

                    <div className="bg-surface-container-lowest border border-outline-variant rounded p-3 font-mono text-[11px] text-outline flex flex-col gap-1.5">
                      <div className="text-primary flex items-center gap-2">
                        <span className="material-symbols-outlined text-[14px] text-tertiary">
                          check_circle
                        </span>
                        <span>[1/3] Workstation certificate resolved (M3 Max #0044)</span>
                      </div>
                      <div className="text-amber-600 dark:text-[#DCDCAA] flex items-center gap-2">
                        <span className="material-symbols-outlined text-[14px] animate-spin">
                          sync
                        </span>
                        <span>[2/3] Exchange diff hashes with relay.axion.internal... 240ms</span>
                      </div>
                      <div className="text-outline flex items-center gap-2">
                        <span className="material-symbols-outlined text-[14px]">
                          radio_button_unchecked
                        </span>
                        <span>[3/3] Pull Companion app active WebSocket sessions</span>
                      </div>
                    </div>

                    <div className="mt-6">
                      <button
                        type="button"
                        disabled
                        className="w-full bg-primary-container/50 cursor-not-allowed text-white/80 py-2.5 px-4 rounded text-xs font-sans flex items-center justify-center gap-2"
                      >
                        <span className="material-symbols-outlined text-[16px] animate-spin">
                          refresh
                        </span>
                        <span>Signing into Axion...</span>
                      </button>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-outline-variant/60 text-center">
                    <button
                      type="button"
                      onClick={() => switchState('default')}
                      className="text-xs font-sans text-on-surface-variant hover:text-on-surface"
                    >
                      Cancel Handshake
                    </button>
                  </div>
                </div>
              )}

              {/* 4. SUCCESS VIEW */}
              {authView === 'success' && (
                <div className="auth-view flex-1 flex flex-col justify-between" id="view-success">
                  <div className="py-2">
                    <div className="p-3.5 bg-tertiary/10 border border-tertiary/40 rounded mb-5 flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full bg-tertiary/20 flex items-center justify-center text-tertiary shrink-0 mt-0.5">
                        <span className="material-symbols-outlined text-[18px]">verified</span>
                      </div>
                      <div>
                        <h3 className="text-xs font-sans font-semibold text-tertiary">
                          Authentication Verified
                        </h3>
                        <p className="text-[11px] font-mono text-on-surface mt-0.5">
                          Handing off state token to Axion Desktop IDE daemon...
                        </p>
                      </div>
                    </div>

                    <div className="bg-surface-container-low border border-outline-variant rounded p-4 mb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary-container/20 text-primary flex items-center justify-center font-bold font-mono border border-primary-container/40">
                          JR
                        </div>
                        <div className="overflow-hidden">
                          <div className="text-xs font-sans font-medium text-on-surface flex items-center gap-2">
                            <span>{regName || 'Julian Reynolds'}</span>
                            <span className="text-[10px] font-mono text-tertiary">· ADMIN</span>
                          </div>
                          <div className="text-[11px] font-mono text-outline truncate">{email}</div>
                        </div>
                      </div>
                      <div className="mt-3 pt-3 border-t border-outline-variant/60 grid grid-cols-2 gap-2 text-[11px] font-mono">
                        <div className="text-outline">
                          Active Device:{' '}
                          <span className="text-on-surface">MacBook Pro 16&quot;</span>
                        </div>
                        <div className="text-outline">
                          Role: <span className="text-tertiary">Core Maintainer</span>
                        </div>
                        <div className="text-outline">
                          Session Duration: <span className="text-on-surface">30 Days</span>
                        </div>
                        <div className="text-outline">
                          Sync Ring: <span className="text-primary">Encrypted Mesh</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2">
                      <div className="flex justify-between text-[11px] font-mono text-outline">
                        <span>Workspace session token ready...</span>
                        <span className="text-tertiary font-medium tabular-nums" id="redirect-timer">
                          {redirectCountdown}s
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onLaunchWorkspace({ email })}
                        className="w-full bg-primary-container hover:bg-secondary-container text-on-primary-container py-2.5 px-4 rounded text-xs font-sans font-medium flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                      >
                        <span>Launch Workspace Now (Enter)</span>
                        <span className="material-symbols-outlined text-[15px]">rocket_launch</span>
                      </button>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-outline-variant/60 text-center">
                    <button
                      type="button"
                      onClick={() => switchState('default')}
                      className="text-xs font-sans text-on-surface-variant hover:text-on-surface"
                    >
                      Switch Profile
                    </button>
                  </div>
                </div>
              )}

              {/* 5. GITHUB OAUTH VIEW */}
              {authView === 'github' && (
                <div className="auth-view flex-1 flex flex-col justify-between" id="view-github">
                  <div>
                    <div className="flex items-center justify-center gap-4 py-2 mb-4">
                      <div className="w-12 h-12 rounded-full bg-surface-container-low border border-outline-variant flex items-center justify-center text-on-surface">
                        <svg className="w-6 h-6 fill-current" viewBox="0 0 24 24">
                          <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
                        </svg>
                      </div>
                      <div className="flex items-center text-outline">
                        <span className="w-6 border-t border-dashed border-outline" />
                        <span className="material-symbols-outlined text-[18px] text-primary-container px-1">
                          sync_alt
                        </span>
                        <span className="w-6 border-t border-dashed border-outline" />
                      </div>
                      <div className="w-12 h-12 rounded-full bg-primary-container/15 border border-primary-container/40 flex items-center justify-center text-primary">
                        <span className="material-symbols-outlined text-[24px]">hub</span>
                      </div>
                    </div>

                    <div className="text-center mb-4">
                      <h2 className="text-sm font-sans font-semibold text-on-surface">
                        Authorize Axion Desktop IDE
                      </h2>
                      <p className="text-xs font-sans text-on-surface-variant mt-1">
                        Requested by <span className="text-on-surface font-medium">axion-org</span>
                      </p>
                    </div>

                    <div className="bg-surface-container-low border border-outline-variant rounded p-3 mb-4 text-xs font-sans flex flex-col gap-2">
                      <div className="text-[11px] text-outline uppercase tracking-wider font-semibold">
                        Permissions Requested:
                      </div>
                      <div className="flex items-start gap-2 text-on-surface-variant">
                        <span className="material-symbols-outlined text-[16px] text-tertiary mt-0.5">
                          check_circle
                        </span>
                        <div>
                          <strong className="text-on-surface font-mono">repo</strong>
                          <div className="text-[11px] text-outline">
                            Full control of private repositories to push AI diffs &amp; branches
                          </div>
                        </div>
                      </div>
                      <div className="flex items-start gap-2 text-on-surface-variant">
                        <span className="material-symbols-outlined text-[16px] text-tertiary mt-0.5">
                          check_circle
                        </span>
                        <div>
                          <strong className="text-on-surface font-mono">workflow</strong>
                          <div className="text-[11px] text-outline">
                            Trigger and monitor GitHub Actions CI pipelines
                          </div>
                        </div>
                      </div>
                      <div className="flex items-start gap-2 text-on-surface-variant">
                        <span className="material-symbols-outlined text-[16px] text-tertiary mt-0.5">
                          check_circle
                        </span>
                        <div>
                          <strong className="text-on-surface font-mono">
                            read:user &amp; user:email
                          </strong>
                          <div className="text-[11px] text-outline">
                            View profile handle and public email for commit signatures
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2">
                      <button
                        type="button"
                        onClick={() => onLaunchWorkspace({ email: 'julian@axion.dev' })}
                        className="w-full bg-[#238636] hover:bg-[#2ea043] text-white py-2.5 px-4 rounded text-xs font-sans font-medium transition-colors cursor-pointer"
                      >
                        Authorize axion-org
                      </button>
                      <button
                        type="button"
                        onClick={() => switchState('default')}
                        className="w-full bg-transparent hover:bg-surface-container-high text-on-surface-variant hover:text-on-surface py-2 px-4 rounded text-xs font-sans border border-outline-variant transition-colors cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-outline-variant/60 text-center text-[11px] font-sans text-outline">
                    Authorizing will redirect to:{' '}
                    <span className="font-mono text-primary">
                      vscode://axion.auth-callback
                    </span>
                  </div>
                </div>
              )}

              {/* 6. REGISTER VIEW */}
              {authView === 'register' && (
                <div className="auth-view flex-1 flex flex-col justify-between" id="view-register">
                  <div>
                    <div className="mb-3">
                      <h2 className="text-xl font-sans font-semibold text-on-surface tracking-tight">
                        Create your account
                      </h2>
                      <p className="text-xs font-sans text-on-surface-variant">
                        Start synchronizing code and AI agents across devices.
                      </p>
                    </div>

                    <form className="flex flex-col gap-2.5" onSubmit={handleRegisterSubmit}>
                      <div>
                        <label className="block text-[11px] font-sans text-on-surface mb-1">
                          Full Name
                        </label>
                        <input
                          type="text"
                          required
                          value={regName}
                          onChange={(e) => setRegName(e.target.value)}
                          placeholder="Julian Reynolds"
                          className="w-full bg-surface-container-low border border-outline-variant focus:border-primary-container focus:outline-none rounded px-2.5 py-1.5 text-xs font-mono text-on-surface"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-sans text-on-surface mb-1">
                          Work Email
                        </label>
                        <input
                          type="email"
                          required
                          value={regEmail}
                          onChange={(e) => setRegEmail(e.target.value)}
                          placeholder="julian@axion.dev"
                          className="w-full bg-surface-container-low border border-outline-variant focus:border-primary-container focus:outline-none rounded px-2.5 py-1.5 text-xs font-mono text-on-surface"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-sans text-on-surface mb-1">
                          Master Password
                        </label>
                        <div className="relative">
                          <input
                            id="input-reg-pwd"
                            type={showRegPwd ? 'text' : 'password'}
                            required
                            value={regPwd}
                            onChange={(e) => setRegPwd(e.target.value)}
                            className="w-full bg-surface-container-low border border-outline-variant focus:border-primary-container focus:outline-none rounded px-2.5 py-1.5 text-xs font-mono text-on-surface pr-8"
                          />
                          <button
                            type="button"
                            onClick={() => setShowRegPwd((s) => !s)}
                            className="absolute right-2 top-1.5 text-outline hover:text-on-surface"
                          >
                            <span className="material-symbols-outlined text-[15px]">
                              {showRegPwd ? 'visibility_off' : 'visibility'}
                            </span>
                          </button>
                        </div>
                        <div className="flex items-center gap-1.5 mt-1.5">
                          {[1, 2, 3, 4].map((step) => (
                            <div
                              key={step}
                              className={`h-1 flex-1 rounded-full transition-colors ${
                                step <= strength.score
                                  ? strength.score >= 3
                                    ? 'bg-tertiary'
                                    : 'bg-amber-500'
                                  : 'bg-surface-container-highest'
                              }`}
                            />
                          ))}
                          <span className="text-[10px] font-mono text-tertiary shrink-0 ml-1">
                            {strength.label}
                          </span>
                        </div>
                      </div>
                      <div>
                        <label className="block text-[11px] font-sans text-on-surface mb-1">
                          Confirm Password
                        </label>
                        <input
                          type="password"
                          required
                          value={regConfirmPwd}
                          onChange={(e) => setRegConfirmPwd(e.target.value)}
                          className="w-full bg-surface-container-low border border-outline-variant focus:border-primary-container focus:outline-none rounded px-2.5 py-1.5 text-xs font-mono text-on-surface"
                        />
                        {regError && (
                          <p className="text-[11px] font-sans text-error mt-1">{regError}</p>
                        )}
                      </div>
                      <label className="flex items-start gap-2 pt-1 cursor-pointer">
                        <input
                          type="checkbox"
                          defaultChecked
                          required
                          className="mt-0.5 w-3.5 h-3.5 rounded bg-surface-container-low border border-outline-variant accent-[#007acc]"
                        />
                        <span className="text-[11px] font-sans text-on-surface-variant">
                          Agree to Developer Terms &amp; Early Access to Mobile Companion Mesh
                        </span>
                      </label>
                      <button
                        type="submit"
                        className="mt-1 w-full bg-primary-container hover:bg-secondary-container text-on-primary-container py-2 px-4 rounded text-xs font-sans font-medium transition-colors cursor-pointer"
                      >
                        Create Developer Account
                      </button>
                    </form>
                  </div>

                  <div className="pt-3 border-t border-outline-variant/60 text-center">
                    <span className="text-xs font-sans text-on-surface-variant">
                      Already registered?
                    </span>
                    <button
                      type="button"
                      onClick={() => switchState('default')}
                      className="text-xs font-sans text-primary hover:underline ml-1 cursor-pointer"
                    >
                      Sign in
                    </button>
                  </div>
                </div>
              )}

              {/* 7. FORGOT PASSWORD VIEW */}
              {authView === 'forgot' && (
                <div className="auth-view flex-1 flex flex-col justify-between" id="view-forgot">
                  <div>
                    <div className="mb-5">
                      <h2 className="text-xl font-sans font-semibold text-on-surface tracking-tight">
                        Reset your password
                      </h2>
                      <p className="text-xs font-sans text-on-surface-variant mt-1">
                        Enter your work email. We will send a cryptographic recovery token and CLI
                        magic link.
                      </p>
                    </div>

                    {!forgotSent ? (
                      <form
                        className="flex flex-col gap-4"
                        onSubmit={(e) => {
                          e.preventDefault();
                          setForgotSent(true);
                        }}
                      >
                        <div>
                          <label className="block text-xs font-sans text-on-surface mb-1.5">
                            Registered Email
                          </label>
                          <div className="relative">
                            <input
                              id="input-forgot-email"
                              type="email"
                              required
                              value={forgotEmail}
                              onChange={(e) => setForgotEmail(e.target.value)}
                              placeholder="developer@company.com"
                              className="w-full bg-surface-container-low border border-outline-variant focus:border-primary-container focus:outline-none rounded px-3 py-2 text-xs font-mono text-on-surface"
                            />
                            <span className="material-symbols-outlined absolute right-2.5 top-2 text-outline text-base">
                              outgoing_mail
                            </span>
                          </div>
                        </div>

                        <div className="p-3 bg-surface-container-low border border-outline-variant rounded text-[11px] font-mono text-outline">
                          <div className="text-on-surface font-sans font-medium mb-1 flex items-center gap-1.5">
                            <span className="material-symbols-outlined text-[14px] text-primary-container">
                              terminal
                            </span>
                            CLI Recovery Option
                          </div>
                          <span>
                            Run:{' '}
                            <code className="text-primary bg-surface-container-lowest px-1 py-0.5 rounded">
                              axion auth recover --interactive
                            </code>
                          </span>
                        </div>

                        <button
                          type="submit"
                          className="w-full bg-primary-container hover:bg-secondary-container text-on-primary-container py-2.5 px-4 rounded text-xs font-sans font-medium transition-colors cursor-pointer"
                        >
                          Send Cryptographic Reset Link
                        </button>
                      </form>
                    ) : (
                      <div className="p-4 bg-tertiary/10 border border-tertiary/30 rounded text-center">
                        <span className="material-symbols-outlined text-tertiary text-3xl mb-2">
                          mark_email_read
                        </span>
                        <h4 className="text-xs font-sans text-on-surface font-medium">
                          Recovery Link Dispatched
                        </h4>
                        <p className="text-[11px] font-mono text-on-surface-variant mt-1 leading-relaxed">
                          If an active developer account exists for{' '}
                          <span className="text-primary">{forgotEmail}</span>, you will receive
                          instructions within 30 seconds.
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="pt-4 border-t border-outline-variant/60 text-center">
                    <button
                      type="button"
                      onClick={() => switchState('default')}
                      className="text-xs font-sans text-primary hover:underline flex items-center justify-center gap-1 mx-auto cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[14px]">arrow_back</span>
                      Back to sign in
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Quick Shortcuts Bar Underneath Card */}
            <div className="w-full max-w-lg mt-3 flex items-center justify-between text-[11px] font-mono text-outline px-1">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-tertiary" />
                Mesh Relay Status: Normal
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => switchState('github')}
                  className="hover:text-on-surface transition-colors cursor-pointer"
                >
                  OAuth Status
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => switchState('register')}
                  className="hover:text-on-surface transition-colors cursor-pointer"
                >
                  Register Node
                </button>
              </div>
            </div>
          </section>
        </div>

        {/* Floating Sync Status Pill */}
        {showSyncPill && (
          <div className="fixed bottom-4 right-4 z-40 bg-surface-container border border-primary-container px-3 py-1.5 rounded-full flex items-center gap-2 shadow-lg">
            <span className="w-2 h-2 rounded-full bg-tertiary" />
            <span className="text-[11px] font-sans text-on-surface flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[14px] text-tertiary">
                phonelink_ring
              </span>
              Companion WebSocket: Synced (iOS 17.5)
            </span>
            <button
              type="button"
              onClick={() => setShowSyncPill(false)}
              aria-label="Dismiss companion status"
              className="text-outline hover:text-on-surface ml-1 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[13px]">close</span>
            </button>
          </div>
        )}
      </main>
    </div>
  );
};
