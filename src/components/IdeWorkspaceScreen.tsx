import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  IDE_FILE_TREE,
  MOBILE_RELAY_ORIGINAL,
  MOBILE_RELAY_PATCHED,
  OUTLINE_SYMBOLS,
  TIMELINE_COMMITS,
} from '../data/ideFiles';
import { AgentMessage, IdeFileNode, UserProfile } from '../types/axion';
import {
  IDE_DOWNLOAD_SPECS,
  IDE_VERSION,
  IdePlatform,
  triggerIdeDownload,
} from '../utils/downloadIde';
import { ThemeSwitch } from './ThemeSwitch';

interface IdeWorkspaceScreenProps {
  user: UserProfile;
  logoUrl: string;
  onOpenAdmin: () => void;
  onOpenProfile: () => void;
  onSignOut: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}

type ActivityTab =
  | 'ide-workspace'
  | 'global-search'
  | 'source-control'
  | 'extensions'
  | 'github-sync'
  | 'mobile-companion';

type BottomTab = 'TERMINAL' | 'PROBLEMS' | 'OUTPUT' | 'DEBUG CONSOLE' | 'AGENT ACTIVITY';

function flattenFiles(nodes: IdeFileNode[]): IdeFileNode[] {
  const list: IdeFileNode[] = [];
  for (const node of nodes) {
    if (node.type === 'file') list.push(node);
    if (node.children) list.push(...flattenFiles(node.children));
  }
  return list;
}

function renderSyntaxLine(line: string): React.ReactNode {
  const trimmed = line.trimStart();
  if (trimmed.startsWith('//') || trimmed.startsWith('#')) {
    return <span className="text-outline italic">{line}</span>;
  }

  const tokens = line.split(/(\b(?:import|from|export|class|extends|private|public|async|await|const|let|return|if|new|void|boolean|string|number|interface|function|true|false|null|super|this)\b|'[^']*'|"[^"]*"|`[^`]*`)/g);
  return tokens.map((part, idx) => {
    if (!part) return null;
    if (
      /^(import|from|export|class|extends|public|async|await|const|let|return|if|new|function)$/.test(
        part
      )
    ) {
      return (
        <span key={idx} className="text-primary-container font-semibold">
          {part}
        </span>
      );
    }
    if (/^(private|super|this|true|false|null|void|boolean|string|number|interface)$/.test(part)) {
      return (
        <span key={idx} className="text-primary">
          {part}
        </span>
      );
    }
    if (/^(['"`]).*\1$/.test(part)) {
      return (
        <span key={idx} className="text-tertiary">
          {part}
        </span>
      );
    }
    if (/^(MobileRelayClient|GitHubSyncEngine|WebSocket|EventEmitter|HandoffPayload|Promise)$/.test(part)) {
      return (
        <span key={idx} className="text-secondary font-medium">
          {part}
        </span>
      );
    }
    return (
      <span key={idx} className="text-on-surface">
        {part}
      </span>
    );
  });
}

export const IdeWorkspaceScreen: React.FC<IdeWorkspaceScreenProps> = ({
  user,
  logoUrl,
  onOpenAdmin,
  onOpenProfile,
  onSignOut,
  theme,
  onToggleTheme,
}) => {
  const [fileContents, setFileContents] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const f of flattenFiles(IDE_FILE_TREE)) {
      map[f.id] = f.content || '';
    }
    return map;
  });

  const [extraFiles, setExtraFiles] = useState<IdeFileNode[]>([]);
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({
    'folder-axion': true,
    'folder-src': true,
    'folder-components': true,
    'folder-agent': true,
    'folder-editor': true,
    'folder-sync': true,
    'folder-hooks': false,
    'folder-flutter': true,
    'folder-lib': true,
  });

  const allFiles = useMemo(() => [...flattenFiles(IDE_FILE_TREE), ...extraFiles], [extraFiles]);

  const [openTabIds, setOpenTabIds] = useState<string[]>([
    'file-mobile-relay',
    'file-agent-plan',
    'file-package',
  ]);
  const [activeFileId, setActiveFileId] = useState<string>('file-mobile-relay');
  const [unsavedIds, setUnsavedIds] = useState<Record<string, boolean>>({
    'file-mobile-relay': true,
  });

  const [activityTab, setActivityTab] = useState<ActivityTab>('ide-workspace');
  const [showLeftSidebar, setShowLeftSidebar] = useState(true);
  const [showSplitEditor, setShowSplitEditor] = useState(false);
  const [showTerminal, setShowTerminal] = useState(true);
  const [terminalMaximized, setTerminalMaximized] = useState(false);
  const [bottomTab, setBottomTab] = useState<BottomTab>('TERMINAL');

  const [activeLine, setActiveLine] = useState<number>(28);
  const [outlineOpen, setOutlineOpen] = useState(false);
  const [timelineOpen, setTimelineOpen] = useState(false);

  // Header dropdowns / modals
  const [selectedWorkspace, setSelectedWorkspace] = useState('axion-core / frontend-react');
  const [showWorkspaceMenu, setShowWorkspaceMenu] = useState(false);
  const [selectedBranch, setSelectedBranch] = useState('feature/rf-cross-device-sync');
  const [showBranchMenu, setShowBranchMenu] = useState(false);
  const [selectedModel, setSelectedModel] = useState('Claude 3.5 Sonnet (Agentic)');
  const [showModelMenu, setShowModelMenu] = useState(false);
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState('');
  const [showNotifications, setShowNotifications] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showDownloadMenu, setShowDownloadMenu] = useState(false);
  const [downloadToast, setDownloadToast] = useState<string | null>(null);
  const [showSyncToast, setShowSyncToast] = useState(true);

  const handleDownloadIde = (platform: IdePlatform) => {
    const spec = triggerIdeDownload(platform);
    setShowDownloadMenu(false);
    setDownloadToast(`Downloading ${spec.filename} (${spec.size})`);
    setTerminalLines((prev) => [
      ...prev,
      `[${new Date().toTimeString().slice(0, 8)}] [Axion] Starting installer download: ${spec.filename}`,
    ]);
  };

  useEffect(() => {
    if (!downloadToast) return;
    const timer = window.setTimeout(() => setDownloadToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [downloadToast]);

  // New file inline input
  const [creatingFile, setCreatingFile] = useState(false);
  const [newFileName, setNewFileName] = useState('');

  // Search & Source Control
  const [searchQuery, setSearchQuery] = useState('syncWorkspace');
  const [commitMsg, setCommitMsg] = useState('');
  const [commitToast, setCommitToast] = useState<string | null>(null);

  // Agent state
  const [patchStatus, setPatchStatus] = useState<'pending' | 'applied' | 'rejected'>('pending');
  const [agentInput, setAgentInput] = useState('');
  const [agentMessages, setAgentMessages] = useState<AgentMessage[]>([]);

  // Terminal interactive shell
  const [terminalInput, setTerminalInput] = useState('');
  const [terminalLines, setTerminalLines] = useState<string[]>([
    'Axion Development Environment v1.4.2 [Built-in WebSocket Relay Core]',
    '[14:38:02] [Axion] Daemon started on port 9443 • WebSocket listener active.',
    '[14:38:03] [Axion] GitHub upstream: github.com/axion/core (synced at HEAD: b82a7f).',
    '[14:38:04] [Axion] Mobile companion authenticated: iPhone 15 Pro (Session #rf_sess_891).',
    '[14:38:04] [Axion] Ready for mobile companion peer handoff. 0 merge conflicts detected.',
  ]);
  const terminalEndRef = useRef<HTMLDivElement>(null);

  const activeFile = useMemo(
    () => allFiles.find((f) => f.id === activeFileId) || allFiles[0],
    [allFiles, activeFileId]
  );

  const activeCode = fileContents[activeFile.id] ?? activeFile.content ?? '';
  const codeLines = useMemo(() => activeCode.split('\n'), [activeCode]);

  const openFile = (fileId: string, jumpLine?: number) => {
    setActiveFileId(fileId);
    setOpenTabIds((prev) => (prev.includes(fileId) ? prev : [...prev, fileId]));
    setActiveLine(jumpLine ?? 1);
  };

  const closeTab = (e: React.MouseEvent, fileId: string) => {
    e.stopPropagation();
    setOpenTabIds((prev) => {
      const next = prev.filter((id) => id !== fileId);
      if (activeFileId === fileId && next.length > 0) {
        setActiveFileId(next[next.length - 1]);
      }
      return next.length > 0 ? next : ['file-mobile-relay'];
    });
  };

  const handleApprovePatch = () => {
    setFileContents((prev) => ({
      ...prev,
      'file-mobile-relay': MOBILE_RELAY_PATCHED,
    }));
    setPatchStatus('applied');
    setUnsavedIds((prev) => ({ ...prev, 'file-mobile-relay': false }));
    setTerminalLines((prev) => [
      ...prev,
      `[${new Date().toTimeString().slice(0, 8)}] [Forge Agent] Applied patch (+3 -1) to src/components/sync/MobileRelayClient.ts`,
      `[${new Date().toTimeString().slice(0, 8)}] [Axion] AST verified • 0 errors • Synced to iPhone 15 Pro`,
    ]);
    if (activeFileId !== 'file-mobile-relay') {
      openFile('file-mobile-relay', 24);
    }
  };

  const handleRejectPatch = () => {
    setFileContents((prev) => ({
      ...prev,
      'file-mobile-relay': MOBILE_RELAY_ORIGINAL,
    }));
    setPatchStatus('rejected');
    setTerminalLines((prev) => [
      ...prev,
      `[${new Date().toTimeString().slice(0, 8)}] [Forge Agent] Patch proposal dismissed by user.`,
    ]);
  };

  const handleSendAgentQuery = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const prompt = agentInput.trim();
    if (!prompt) return;
    const now = new Date().toTimeString().slice(0, 8);
    const userMsg: AgentMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: prompt,
      timestamp: now,
    };
    const replyMsg: AgentMessage = {
      id: `a_${Date.now() + 1}`,
      role: 'agent',
      timestamp: now,
      toolCall: `ast.inspect("${activeFile.name}") — 0 conflicts`,
      text:
        prompt.toLowerCase().includes('test')
          ? `Verified ${activeFile.name} against 14 AST invariants. Optimistic cache fallback passes offline handoff simulation.`
          : `Analyzed ${activeFile.name} (${codeLines.length} lines). WebRTC fallback and three-way merge guards are aligned with ${selectedBranch}.`,
    };
    setAgentMessages((prev) => [...prev, userMsg, replyMsg]);
    setAgentInput('');
  };

  const handleTerminalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = terminalInput.trim();
    if (!cmd) return;
    if (cmd === 'clear') {
      setTerminalLines([]);
      setTerminalInput('');
      return;
    }
    let response = `zsh: executed '${cmd}' (exit 0)`;
    if (cmd === 'help') {
      response = 'Available commands: axion status | git status | npm test | clear';
    } else if (cmd === 'axion status') {
      response = 'Axion Daemon :9443 ACTIVE | Companion iPhone 15 Pro (14ms RTT) | 0 conflicts';
    } else if (cmd === 'git status') {
      response = `On branch ${selectedBranch}\nModified: AgentPlanProgress.tsx, MobileRelayClient.ts`;
    } else if (cmd === 'npm test') {
      response = '✓ 24/24 AST sync & WebSocket handoff tests passed (412ms)';
    }
    setTerminalLines((prev) => [...prev, `$ ${cmd}`, response]);
    setTerminalInput('');
  };

  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [terminalLines]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowCommandPalette((s) => !s);
      } else if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && patchStatus === 'pending') {
        e.preventDefault();
        handleApprovePatch();
      } else if (e.key === 'Escape') {
        setShowCommandPalette(false);
        setShowSettingsModal(false);
        setShowNotifications(false);
        setShowDownloadMenu(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handleCreateFile = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newFileName.trim();
    if (!clean) {
      setCreatingFile(false);
      return;
    }
    const newId = `file-custom-${Date.now()}`;
    const created: IdeFileNode = {
      id: newId,
      name: clean,
      path: `src/${clean}`,
      type: 'file',
      icon: clean.endsWith('.json') ? 'data_object' : 'code',
      iconColor: 'text-primary',
      badge: 'U',
      language: clean.endsWith('.json') ? 'JSON' : 'TypeScript',
      content: `// ${clean} — created in Axion Desktop IDE\nexport const moduleReady = true;\n`,
    };
    setExtraFiles((prev) => [...prev, created]);
    setFileContents((prev) => ({ ...prev, [newId]: created.content || '' }));
    setCreatingFile(false);
    setNewFileName('');
    openFile(newId, 1);
  };

  const renderTree = (nodes: IdeFileNode[], depth = 0) => {
    return nodes.map((node) => {
      if (node.type === 'folder') {
        const isOpen = !!expandedFolders[node.id];
        return (
          <div key={node.id}>
            <button
              type="button"
              onClick={() =>
                setExpandedFolders((prev) => ({ ...prev, [node.id]: !prev[node.id] }))
              }
              style={{ paddingLeft: `${8 + depth * 12}px` }}
              className="w-full flex items-center h-6 pr-2 hover:bg-surface-container cursor-pointer text-left"
            >
              <span className="material-symbols-outlined text-[14px] mr-1 text-outline">
                {isOpen ? 'keyboard_arrow_down' : 'keyboard_arrow_right'}
              </span>
              <span
                className={`material-symbols-outlined text-[15px] mr-1.5 ${
                  node.iconColor || 'text-primary'
                }`}
              >
                {node.icon || 'folder'}
              </span>
              <span className="text-on-surface text-[12px] font-sans font-medium truncate">
                {node.name}
              </span>
            </button>
            {isOpen && node.children && <div>{renderTree(node.children, depth + 1)}</div>}
          </div>
        );
      }

      const isActive = activeFile.id === node.id;
      return (
        <button
          key={node.id}
          type="button"
          onClick={() => openFile(node.id)}
          style={{ paddingLeft: `${22 + depth * 12}px` }}
          className={`w-full flex items-center justify-between h-6 pr-2 cursor-pointer text-left transition-colors ${
            isActive
              ? 'bg-primary-container/20 text-on-surface font-semibold'
              : 'hover:bg-surface-container text-on-surface-variant'
          }`}
        >
          <div className="flex items-center min-w-0">
            <span
              className={`material-symbols-outlined text-[14px] mr-1.5 shrink-0 ${
                node.iconColor || 'text-primary'
              }`}
            >
              {node.icon || 'code'}
            </span>
            <span className="font-mono text-[11px] truncate">{node.name}</span>
          </div>
          {node.badge && (
            <span
              className={`text-[10px] font-mono font-bold ml-1 ${
                node.badge === 'M'
                  ? 'text-tertiary'
                  : node.badge === 'A'
                  ? 'text-tertiary-fixed'
                  : 'text-primary'
              }`}
            >
              {node.badge}
            </span>
          )}
        </button>
      );
    });
  };

  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: { file: IdeFileNode; lineNum: number; lineText: string }[] = [];
    for (const f of allFiles) {
      const content = fileContents[f.id] ?? f.content ?? '';
      content.split('\n').forEach((lineText, i) => {
        if (lineText.toLowerCase().includes(q)) {
          results.push({ file: f, lineNum: i + 1, lineText: lineText.trim() });
        }
      });
    }
    return results.slice(0, 20);
  }, [allFiles, fileContents, searchQuery]);

  const paletteMatches = useMemo(() => {
    const q = paletteQuery.trim().toLowerCase();
    return allFiles.filter(
      (f) => f.name.toLowerCase().includes(q) || f.path.toLowerCase().includes(q)
    );
  }, [allFiles, paletteQuery]);

  return (
    <div className="min-h-screen bg-surface font-mono text-on-surface antialiased select-none">
      {/* FIXED TOP IDE HEADER */}
      <header className="fixed top-0 left-0 right-0 h-10 bg-surface-container-low z-50 flex items-center justify-between px-2 border-b border-outline-variant/50">
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1.5 pr-2">
            <span className="w-3 h-3 rounded-full bg-error/80 hover:bg-error transition-colors" />
            <span className="w-3 h-3 rounded-full bg-tertiary-fixed/80 hover:bg-tertiary-fixed transition-colors" />
            <span className="w-3 h-3 rounded-full bg-tertiary/80 hover:bg-tertiary transition-colors" />
          </div>

          <div className="flex items-center gap-2 border-r border-outline-variant/50 pr-3">
            <img
              alt="Axion Logo"
              src={logoUrl}
              referrerPolicy="no-referrer"
              className="h-5 w-5 rounded object-cover"
            />
            <span className="font-sans text-xs text-on-surface font-semibold tracking-tight whitespace-nowrap">
              Axion
            </span>
          </div>

          {/* Workspace Selector */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowWorkspaceMenu((s) => !s);
                setShowBranchMenu(false);
              }}
              className="flex items-center gap-1 px-2 py-1 rounded bg-surface-container hover:bg-surface-container-high border border-outline-variant/40 transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-outline text-[16px]">
                folder_open
              </span>
              <span className="font-mono text-[11px] text-on-surface whitespace-nowrap">
                {selectedWorkspace}
              </span>
              <span className="material-symbols-outlined text-outline text-[14px]">
                expand_more
              </span>
            </button>
            {showWorkspaceMenu && (
              <div className="absolute left-0 top-full mt-1 w-64 bg-surface-container-low border border-outline-variant rounded shadow-xl py-1 z-50">
                {[
                  'axion-core / frontend-react',
                  'axion-core / ast-engine',
                  'flutter-companion / mobile',
                ].map((ws) => (
                  <button
                    key={ws}
                    type="button"
                    onClick={() => {
                      setSelectedWorkspace(ws);
                      setShowWorkspaceMenu(false);
                    }}
                    className="w-full text-left px-3 py-1.5 text-[11px] font-mono hover:bg-surface-container-high text-on-surface"
                  >
                    {ws}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Git Branch Selector */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowBranchMenu((s) => !s);
                setShowWorkspaceMenu(false);
              }}
              className="flex items-center gap-1 px-2 py-1 rounded bg-surface-container hover:bg-surface-container-high border border-outline-variant/40 transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-tertiary text-[14px]">
                fork_right
              </span>
              <span className="font-mono text-[11px] text-on-surface-variant whitespace-nowrap">
                {selectedBranch}
              </span>
            </button>
            {showBranchMenu && (
              <div className="absolute left-0 top-full mt-1 w-60 bg-surface-container-low border border-outline-variant rounded shadow-xl py-1 z-50">
                {['feature/rf-cross-device-sync', 'main', 'feat/webrtc-daemon'].map((br) => (
                  <button
                    key={br}
                    type="button"
                    onClick={() => {
                      setSelectedBranch(br);
                      setShowBranchMenu(false);
                    }}
                    className="w-full text-left px-3 py-1.5 text-[11px] font-mono hover:bg-surface-container-high text-on-surface"
                  >
                    {br}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="hidden xl:flex items-center gap-1.5 px-2 py-1 text-on-surface-variant">
            <span className="w-2 h-2 rounded-full bg-tertiary" />
            <span className="font-sans text-[11px] text-on-surface-variant whitespace-nowrap">
              Connected: github.com/axion/core
            </span>
          </div>
        </div>

        {/* Center Command Palette Trigger */}
        <div className="flex-1 max-w-xl mx-3 hidden md:flex items-center">
          <button
            type="button"
            onClick={() => setShowCommandPalette(true)}
            className="w-full flex items-center justify-between px-2.5 py-1 rounded bg-surface-container border border-outline-variant/60 hover:border-outline transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2 text-outline">
              <span className="material-symbols-outlined text-[16px]">search</span>
              <span className="font-sans text-[11px] text-outline">
                Search files, symbols or press ⌘K for AI...
              </span>
            </div>
            <kbd className="font-mono text-[10px] text-on-surface-variant bg-surface-container-high px-1.5 py-0.5 rounded border border-outline-variant/60">
              ⌘K
            </kbd>
          </button>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2 shrink-0">
          {/* AI Model Selector */}
          <div className="relative hidden lg:block">
            <button
              type="button"
              onClick={() => setShowModelMenu((s) => !s)}
              className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-container border border-primary/40 hover:border-primary transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-primary text-[14px]">bolt</span>
              <span className="font-sans text-[11px] text-primary font-medium whitespace-nowrap">
                {selectedModel}
              </span>
              <span className="material-symbols-outlined text-primary text-[12px]">
                arrow_drop_down
              </span>
            </button>
            {showModelMenu && (
              <div className="absolute right-0 top-full mt-1 w-60 bg-surface-container-low border border-outline-variant rounded shadow-xl py-1 z-50">
                {[
                  'Claude 3.5 Sonnet (Agentic)',
                  'Gemini 2.5 Pro',
                  'OpenAI GPT-4o',
                  'DeepSeek-Coder v2.5',
                ].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setSelectedModel(m);
                      setShowModelMenu(false);
                    }}
                    className="w-full text-left px-3 py-1.5 text-[11px] font-sans hover:bg-surface-container-high text-on-surface"
                  >
                    {m}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Download Desktop IDE */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowDownloadMenu((s) => !s);
                setShowModelMenu(false);
              }}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-primary-container hover:bg-secondary-container text-on-primary-container text-[11px] font-sans font-medium transition-colors shadow-sm cursor-pointer whitespace-nowrap"
              title={`Download Axion Desktop IDE v${IDE_VERSION}`}
            >
              <span className="material-symbols-outlined text-[14px]">download</span>
              <span className="hidden sm:inline">Download IDE</span>
              <span className="material-symbols-outlined text-[12px]">arrow_drop_down</span>
            </button>
            {showDownloadMenu && (
              <div className="absolute right-0 top-full mt-1 w-64 bg-surface-container-low border border-outline-variant rounded shadow-2xl py-1.5 z-50">
                <div className="px-3 py-1 border-b border-outline-variant/50 text-[10px] font-mono text-outline uppercase tracking-wider">
                  Axion Desktop IDE · v{IDE_VERSION}
                </div>
                {(['macos', 'windows', 'linux'] as IdePlatform[]).map((os) => {
                  const spec = IDE_DOWNLOAD_SPECS[os];
                  return (
                    <button
                      key={os}
                      type="button"
                      onClick={() => handleDownloadIde(os)}
                      className="w-full text-left px-3 py-2 hover:bg-surface-container-high flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <div>
                        <div className="text-[11px] font-sans font-medium text-on-surface">
                          {spec.label} ({spec.ext})
                        </div>
                        <div className="text-[10px] font-mono text-outline">{spec.arch}</div>
                      </div>
                      <span className="text-[10px] font-mono text-primary">{spec.size}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex items-center gap-1 border-l border-outline-variant/50 pl-2">
            <ThemeSwitch theme={theme} onToggle={onToggleTheme} compact />
            <button
              type="button"
              onClick={() => setShowLeftSidebar((s) => !s)}
              className="w-7 h-7 flex items-center justify-center rounded text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface transition-colors"
              title="Toggle Primary Side Bar"
            >
              <span className="material-symbols-outlined text-[18px]">dock_to_left</span>
            </button>
            <button
              type="button"
              onClick={() => setShowSplitEditor((s) => !s)}
              className={`w-7 h-7 flex items-center justify-center rounded transition-colors ${
                showSplitEditor
                  ? 'bg-primary-container/25 text-primary'
                  : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
              }`}
              title="Split Editor Right"
            >
              <span className="material-symbols-outlined text-[18px]">vertical_split</span>
            </button>
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowNotifications((s) => !s)}
                className="w-7 h-7 flex items-center justify-center rounded text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface transition-colors"
                title="Notifications"
              >
                <span className="material-symbols-outlined text-[18px]">notifications</span>
              </button>
              {showNotifications && (
                <div className="absolute right-0 top-full mt-1 w-72 bg-surface-container-low border border-outline-variant rounded shadow-2xl p-3 z-50 text-xs font-sans">
                  <div className="font-semibold text-on-surface mb-2">Workspace Notifications</div>
                  <div className="space-y-2 text-[11px] text-on-surface-variant">
                    <div className="p-2 rounded bg-surface-container border border-outline-variant/60">
                      Mobile Companion synced 3 AST diffs (#b82a7f)
                    </div>
                    <div className="p-2 rounded bg-surface-container border border-outline-variant/60">
                      Forge Agent proposed patch in MobileRelayClient.ts
                    </div>
                  </div>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setShowSettingsModal(true)}
              className="w-7 h-7 flex items-center justify-center rounded text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface transition-colors"
              title="Settings"
            >
              <span className="material-symbols-outlined text-[18px]">settings</span>
            </button>
          </div>

          {/* Profile Trigger -> Profile Page */}
          <div
            role="button"
            tabIndex={0}
            onClick={onOpenProfile}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') onOpenProfile();
            }}
            title={`Signed in as ${user.name} — Open Profile`}
            className="relative flex items-center pl-1 cursor-pointer group"
          >
            <img
              alt="Profile"
              src={user.avatarUrl}
              referrerPolicy="no-referrer"
              className="w-6 h-6 rounded-full object-cover ring-1 ring-outline-variant group-hover:ring-primary transition-all"
            />
            <span className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-tertiary ring-1 ring-surface-container-low" />
          </div>
        </div>
      </header>

      {/* FIXED LEFT ACTIVITY BAR */}
      <aside className="fixed left-0 top-10 bottom-6 w-12 bg-surface-container-lowest z-40 flex flex-col justify-between items-center py-1 border-r border-outline-variant/50">
        <nav className="flex flex-col items-center gap-1 w-full">
          <a
            href="#explorer"
            data-path="ide-workspace"
            aria-current={activityTab === 'ide-workspace' ? 'page' : undefined}
            title="Explorer (⇧⌘E)"
            onClick={(e) => {
              e.preventDefault();
              setActivityTab('ide-workspace');
              setShowLeftSidebar(true);
            }}
            className={`w-full h-11 flex items-center justify-center transition-colors relative ${
              activityTab === 'ide-workspace'
                ? 'text-on-primary-container bg-primary-container border-l-2 border-primary-fixed'
                : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[20px]">folder</span>
          </a>

          <a
            href="#search"
            data-path="global-search"
            title="Search (⇧⌘F)"
            onClick={(e) => {
              e.preventDefault();
              setActivityTab('global-search');
              setShowLeftSidebar(true);
            }}
            className={`w-full h-11 flex items-center justify-center transition-colors relative ${
              activityTab === 'global-search'
                ? 'text-on-primary-container bg-primary-container border-l-2 border-primary-fixed'
                : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[20px]">search</span>
          </a>

          <a
            href="#source-control"
            data-path="source-control"
            title="Source Control (⌃⇧G)"
            onClick={(e) => {
              e.preventDefault();
              setActivityTab('source-control');
              setShowLeftSidebar(true);
            }}
            className={`w-full h-11 flex items-center justify-center transition-colors relative ${
              activityTab === 'source-control'
                ? 'text-on-primary-container bg-primary-container border-l-2 border-primary-fixed'
                : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[20px]">commit</span>
            <span className="absolute top-1.5 right-1.5 w-3.5 h-3.5 bg-primary-container text-on-primary-container font-sans text-[9px] flex items-center justify-center rounded-full font-bold tabular-nums">
              3
            </span>
          </a>

          {/* Navigation Trigger to Admin Control Center per prompt.txt */}
          <a
            href="#admin-control-center"
            data-path="ai-agent-panel"
            title="Forge AI Control Center & Admin Telemetry (⌘L)"
            onClick={(e) => {
              e.preventDefault();
              onOpenAdmin();
            }}
            className="w-full h-11 flex items-center justify-center text-tertiary hover:bg-surface-container hover:text-tertiary-fixed transition-colors relative"
          >
            <span className="material-symbols-outlined text-[20px]">smart_toy</span>
            <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-tertiary rounded-full" />
          </a>

          <a
            href="#extensions"
            data-path="extensions"
            title="Extensions (⇧⌘X)"
            onClick={(e) => {
              e.preventDefault();
              setActivityTab('extensions');
              setShowLeftSidebar(true);
            }}
            className={`w-full h-11 flex items-center justify-center transition-colors relative ${
              activityTab === 'extensions'
                ? 'text-on-primary-container bg-primary-container border-l-2 border-primary-fixed'
                : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[20px]">extension</span>
          </a>

          <a
            href="#github-sync"
            data-path="github-sync"
            title="GitHub Sync & PRs"
            onClick={(e) => {
              e.preventDefault();
              setActivityTab('github-sync');
              setShowLeftSidebar(true);
            }}
            className={`w-full h-11 flex items-center justify-center transition-colors relative ${
              activityTab === 'github-sync'
                ? 'text-on-primary-container bg-primary-container border-l-2 border-primary-fixed'
                : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[20px]">sync</span>
          </a>

          <a
            href="#mobile-companion"
            data-path="mobile-companion"
            title="Remote Devices & Relays"
            onClick={(e) => {
              e.preventDefault();
              setActivityTab('mobile-companion');
              setShowLeftSidebar(true);
            }}
            className={`w-full h-11 flex items-center justify-center transition-colors relative ${
              activityTab === 'mobile-companion'
                ? 'text-on-primary-container bg-primary-container border-l-2 border-primary-fixed'
                : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[20px]">devices</span>
          </a>
        </nav>

        <div className="flex flex-col items-center gap-1 w-full">
          <button
            type="button"
            title="Profile & Accounts"
            onClick={onOpenProfile}
            className="w-full h-11 flex items-center justify-center text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">account_circle</span>
          </button>
          <button
            type="button"
            title="Manage Configuration"
            onClick={() => setShowSettingsModal(true)}
            className="w-full h-11 flex items-center justify-center text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">settings</span>
          </button>
        </div>
      </aside>

      {/* MAIN 3-PANE IDE WORKSPACE */}
      <div className="pl-12">
        <main className="relative pt-10 pb-6 w-full min-h-screen bg-surface overflow-x-hidden">
          <div className="flex flex-col w-full h-[calc(100vh-4rem)] max-h-[calc(100vh-4rem)] overflow-hidden">
            <div className="flex flex-1 w-full min-h-0 overflow-hidden bg-surface">
              {/* 1. LEFT SIDEBAR */}
              {showLeftSidebar && (
                <section className="w-64 shrink-0 flex flex-col bg-surface-container-low border-r border-outline-variant/50 text-on-surface">
                  {activityTab === 'ide-workspace' && (
                    <>
                      <div className="h-8 px-2.5 flex items-center justify-between bg-surface-container-low border-b border-outline-variant/40">
                        <span className="font-sans text-[10px] uppercase tracking-wider text-outline font-semibold">
                          Explorer: Axion-Core
                        </span>
                        <div className="flex items-center gap-0.5 text-on-surface-variant">
                          <button
                            type="button"
                            onClick={() => setCreatingFile(true)}
                            className="w-5 h-5 flex items-center justify-center rounded hover:bg-surface-container-high hover:text-on-surface"
                            title="New File"
                          >
                            <span className="material-symbols-outlined text-[15px]">note_add</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedFolders((prev) => ({
                                ...prev,
                                'folder-src': true,
                                'folder-components': true,
                              }))
                            }
                            className="w-5 h-5 flex items-center justify-center rounded hover:bg-surface-container-high hover:text-on-surface"
                            title="Expand Source Folders"
                          >
                            <span className="material-symbols-outlined text-[15px]">
                              create_new_folder
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setTerminalLines((prev) => [
                                ...prev,
                                '[Explorer] Workspace tree refreshed (14 files indexed).',
                              ])
                            }
                            className="w-5 h-5 flex items-center justify-center rounded hover:bg-surface-container-high hover:text-on-surface"
                            title="Refresh Explorer"
                          >
                            <span className="material-symbols-outlined text-[15px]">refresh</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setExpandedFolders({})}
                            className="w-5 h-5 flex items-center justify-center rounded hover:bg-surface-container-high hover:text-on-surface"
                            title="Collapse Folders"
                          >
                            <span className="material-symbols-outlined text-[15px]">
                              unfold_less
                            </span>
                          </button>
                        </div>
                      </div>

                      {creatingFile && (
                        <form
                          onSubmit={handleCreateFile}
                          className="p-2 bg-surface border-b border-outline-variant/50 flex gap-1"
                        >
                          <input
                            autoFocus
                            type="text"
                            value={newFileName}
                            onChange={(e) => setNewFileName(e.target.value)}
                            placeholder="NewRelayHook.ts"
                            className="flex-1 bg-surface-container border border-primary-container rounded px-2 py-1 text-[11px] font-mono text-on-surface focus:outline-none"
                          />
                          <button
                            type="submit"
                            className="px-2 py-1 bg-primary-container text-on-primary-container text-[10px] rounded font-sans"
                          >
                            Add
                          </button>
                        </form>
                      )}

                      <div className="flex-1 overflow-y-auto py-1">
                        {renderTree(IDE_FILE_TREE)}
                        {extraFiles.length > 0 && renderTree(extraFiles)}
                      </div>

                      {/* Accordions: Outline & Timeline */}
                      <div className="shrink-0 border-t border-outline-variant/50 font-sans text-[10px] bg-surface-container-low text-outline">
                        <button
                          type="button"
                          onClick={() => setOutlineOpen((o) => !o)}
                          className="w-full flex items-center justify-between px-2.5 py-1.5 border-b border-outline-variant/40 hover:text-on-surface cursor-pointer"
                        >
                          <div className="flex items-center gap-1 font-semibold uppercase">
                            <span className="material-symbols-outlined text-[14px]">
                              {outlineOpen ? 'keyboard_arrow_down' : 'chevron_right'}
                            </span>
                            <span>Outline</span>
                          </div>
                          <span className="font-mono text-[9px] text-outline tabular-nums">
                            {OUTLINE_SYMBOLS.length} symbols
                          </span>
                        </button>
                        {outlineOpen && (
                          <div className="max-h-28 overflow-y-auto bg-surface py-1 border-b border-outline-variant/40">
                            {OUTLINE_SYMBOLS.map((sym) => (
                              <button
                                key={sym.name}
                                type="button"
                                onClick={() => openFile('file-mobile-relay', sym.line)}
                                className="w-full flex items-center justify-between px-4 py-1 text-[11px] font-mono text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
                              >
                                <span className="truncate">{sym.name}</span>
                                <span className="text-[10px] text-outline tabular-nums">
                                  :{sym.line}
                                </span>
                              </button>
                            ))}
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={() => setTimelineOpen((o) => !o)}
                          className="w-full flex items-center justify-between px-2.5 py-1.5 hover:text-on-surface cursor-pointer"
                        >
                          <div className="flex items-center gap-1 font-semibold uppercase">
                            <span className="material-symbols-outlined text-[14px]">
                              {timelineOpen ? 'keyboard_arrow_down' : 'chevron_right'}
                            </span>
                            <span>Timeline</span>
                          </div>
                          <span className="font-mono text-[9px] text-tertiary">
                            3 commits (mobile)
                          </span>
                        </button>
                        {timelineOpen && (
                          <div className="max-h-28 overflow-y-auto bg-surface py-1">
                            {TIMELINE_COMMITS.map((c) => (
                              <div
                                key={c.hash}
                                className="px-3 py-1 text-[10px] font-mono border-b border-outline-variant/30"
                              >
                                <div className="text-on-surface truncate">{c.msg}</div>
                                <div className="text-outline flex justify-between">
                                  <span>{c.hash}</span>
                                  <span>{c.time}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </>
                  )}

                  {activityTab === 'global-search' && (
                    <div className="flex flex-col h-full">
                      <div className="h-8 px-2.5 flex items-center justify-between border-b border-outline-variant/40">
                        <span className="font-sans text-[10px] uppercase tracking-wider text-outline font-semibold">
                          Global Search
                        </span>
                        <span className="text-[10px] font-mono text-tertiary tabular-nums">
                          {searchMatches.length} hits
                        </span>
                      </div>
                      <div className="p-2 border-b border-outline-variant/40">
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Search across repository..."
                          className="w-full bg-surface-container border border-outline-variant focus:border-primary-container rounded px-2 py-1 text-xs font-mono text-on-surface focus:outline-none"
                        />
                      </div>
                      <div className="flex-1 overflow-y-auto p-1 space-y-1">
                        {searchMatches.map((m, idx) => (
                          <button
                            key={`${m.file.id}-${m.lineNum}-${idx}`}
                            type="button"
                            onClick={() => openFile(m.file.id, m.lineNum)}
                            className="w-full text-left p-2 rounded hover:bg-surface-container transition-colors"
                          >
                            <div className="flex items-center justify-between text-[11px] font-mono text-primary">
                              <span className="truncate">{m.file.name}</span>
                              <span className="text-outline tabular-nums">Ln {m.lineNum}</span>
                            </div>
                            <div className="text-[10px] font-mono text-on-surface-variant truncate mt-0.5">
                              {m.lineText}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {activityTab === 'source-control' && (
                    <div className="flex flex-col h-full">
                      <div className="h-8 px-2.5 flex items-center justify-between border-b border-outline-variant/40">
                        <span className="font-sans text-[10px] uppercase tracking-wider text-outline font-semibold">
                          Source Control
                        </span>
                        <span className="text-[10px] font-mono text-primary">{selectedBranch}</span>
                      </div>
                      <div className="p-2 border-b border-outline-variant/40 space-y-2">
                        <input
                          type="text"
                          value={commitMsg}
                          onChange={(e) => setCommitMsg(e.target.value)}
                          placeholder="Commit message (⌘Enter)"
                          className="w-full bg-surface-container border border-outline-variant focus:border-primary-container rounded px-2 py-1.5 text-xs font-sans text-on-surface focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const msg = commitMsg.trim() || 'Sync mobile AST handoff patch';
                            setCommitToast(`Committed "${msg}" to ${selectedBranch}`);
                            setCommitMsg('');
                            setUnsavedIds({});
                            window.setTimeout(() => setCommitToast(null), 3000);
                          }}
                          className="w-full py-1.5 bg-primary-container hover:bg-secondary-container text-on-primary-container text-xs font-sans font-medium rounded transition-colors cursor-pointer"
                        >
                          Commit &amp; Sync
                        </button>
                        {commitToast && (
                          <div className="text-[11px] font-mono text-tertiary">{commitToast}</div>
                        )}
                      </div>
                      <div className="flex-1 overflow-y-auto p-2 space-y-1 text-xs">
                        <div className="text-[10px] uppercase text-outline font-sans mb-1">
                          Changes (3)
                        </div>
                        {[
                          { id: 'file-mobile-relay', name: 'MobileRelayClient.ts', flag: 'A' },
                          { id: 'file-agent-plan', name: 'AgentPlanProgress.tsx', flag: 'M' },
                          { id: 'file-config', name: 'config.json', flag: 'M' },
                        ].map((chg) => (
                          <button
                            key={chg.id}
                            type="button"
                            onClick={() => openFile(chg.id)}
                            className="w-full flex items-center justify-between px-2 py-1 rounded hover:bg-surface-container font-mono text-[11px]"
                          >
                            <span className="truncate text-on-surface">{chg.name}</span>
                            <span className="text-tertiary font-bold">{chg.flag}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {activityTab === 'extensions' && (
                    <div className="flex flex-col h-full p-2.5 space-y-2 overflow-y-auto">
                      <div className="font-sans text-[10px] uppercase tracking-wider text-outline font-semibold pb-1 border-b border-outline-variant/40">
                        Installed Extensions
                      </div>
                      {[
                        {
                          name: 'Tree-Sitter AST Engine',
                          ver: 'v0.22.4',
                          desc: 'Incremental diff reconciliation',
                        },
                        {
                          name: 'Flutter Companion Bridge',
                          ver: 'v2.1.0',
                          desc: 'iOS / Android LAN handoff',
                        },
                        {
                          name: 'GitHub Actions Lens',
                          ver: 'v1.9.2',
                          desc: 'Inline workflow run status',
                        },
                      ].map((ext) => (
                        <div
                          key={ext.name}
                          className="p-2 rounded bg-surface-container border border-outline-variant space-y-1"
                        >
                          <div className="flex justify-between text-xs font-sans font-medium text-on-surface">
                            <span>{ext.name}</span>
                            <span className="text-[10px] font-mono text-tertiary">{ext.ver}</span>
                          </div>
                          <p className="text-[11px] font-sans text-outline">{ext.desc}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {activityTab === 'github-sync' && (
                    <div className="flex flex-col h-full p-2.5 space-y-3 overflow-y-auto">
                      <div className="font-sans text-[10px] uppercase tracking-wider text-outline font-semibold pb-1 border-b border-outline-variant/40">
                        GitHub Upstream Sync
                      </div>
                      <div className="p-2.5 rounded bg-surface-container border border-outline-variant text-xs space-y-1">
                        <div className="text-on-surface font-sans font-medium">
                          axion/core
                        </div>
                        <div className="text-[11px] font-mono text-tertiary">
                          0↓ behind · 2↑ ahead
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setTerminalLines((prev) => [
                            ...prev,
                            `[GitHub Sync] Pushed 2 commits on ${selectedBranch} to origin.`,
                          ])
                        }
                        className="w-full py-1.5 bg-primary-container hover:bg-secondary-container text-on-primary-container text-xs font-sans font-medium rounded cursor-pointer"
                      >
                        Push 2 Commits to Origin
                      </button>
                    </div>
                  )}

                  {activityTab === 'mobile-companion' && (
                    <div className="flex flex-col h-full p-2.5 space-y-2 overflow-y-auto">
                      <div className="font-sans text-[10px] uppercase tracking-wider text-outline font-semibold pb-1 border-b border-outline-variant/40">
                        Connected Companions
                      </div>
                      <div className="p-2.5 rounded bg-surface-container border border-tertiary/50 space-y-1">
                        <div className="flex items-center justify-between text-xs font-sans text-on-surface">
                          <span>iPhone 15 Pro</span>
                          <span className="text-[10px] font-mono text-tertiary">14ms</span>
                        </div>
                        <div className="text-[11px] font-mono text-outline">
                          iOS 17.5 · Session #rf_sess_891
                        </div>
                      </div>
                      <div className="p-2.5 rounded bg-surface-container border border-outline-variant space-y-1">
                        <div className="flex items-center justify-between text-xs font-sans text-on-surface">
                          <span>Linux Headless Runner</span>
                          <span className="text-[10px] font-mono text-primary">Idle</span>
                        </div>
                        <div className="text-[11px] font-mono text-outline">mesh-us-e1</div>
                      </div>
                      <button
                        type="button"
                        onClick={onOpenAdmin}
                        className="mt-2 w-full py-1.5 bg-surface-container-high hover:bg-surface-container-highest border border-outline-variant text-primary text-xs font-sans rounded cursor-pointer"
                      >
                        Open Fleet Telemetry
                      </button>
                    </div>
                  )}
                </section>
              )}

              {/* 2. CENTER PANEL: Editor + Minimap + Bottom Terminal */}
              <section className="flex-1 flex flex-col min-w-0 bg-surface">
                {/* Tabs Bar */}
                <div className="h-9 bg-surface-container-low border-b border-outline-variant/50 flex items-center justify-between">
                  <div className="flex items-center h-full overflow-x-auto">
                    {openTabIds.map((id) => {
                      const file = allFiles.find((f) => f.id === id);
                      if (!file) return null;
                      const isActive = file.id === activeFile.id;
                      const isUnsaved = !!unsavedIds[file.id];
                      return (
                        <div
                          key={file.id}
                          role="tab"
                          tabIndex={0}
                          aria-selected={isActive}
                          onClick={() => openFile(file.id)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') openFile(file.id);
                          }}
                          className={`group h-full flex items-center gap-1.5 px-3 border-r border-outline-variant/40 cursor-pointer shrink-0 transition-colors ${
                            isActive
                              ? 'bg-surface border-t-2 border-t-primary-container text-on-surface'
                              : 'bg-surface-container-low hover:bg-surface-container text-outline hover:text-on-surface'
                          }`}
                        >
                          <span
                            className={`material-symbols-outlined text-[15px] ${
                              file.iconColor || 'text-primary'
                            }`}
                          >
                            {file.icon || 'code'}
                          </span>
                          <span className="font-mono text-[11px] font-medium whitespace-nowrap">
                            {file.name}
                          </span>
                          {isUnsaved && (
                            <span
                              className="w-1.5 h-1.5 rounded-full bg-tertiary ml-0.5"
                              title="Unsaved changes"
                            />
                          )}
                          <button
                            type="button"
                            onClick={(e) => closeTab(e, file.id)}
                            title="Close"
                            className="w-4 h-4 ml-1 flex items-center justify-center rounded hover:bg-surface-container-highest text-outline hover:text-on-surface opacity-75 group-hover:opacity-100"
                          >
                            <span className="material-symbols-outlined text-[13px]">close</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-1 px-2 text-outline">
                    <button
                      type="button"
                      onClick={() => setShowSplitEditor((s) => !s)}
                      className="w-6 h-6 flex items-center justify-center rounded hover:bg-surface-container hover:text-on-surface"
                      title="Split Editor Right"
                    >
                      <span className="material-symbols-outlined text-[16px]">vertical_split</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowTerminal((s) => !s)}
                      className="w-6 h-6 flex items-center justify-center rounded hover:bg-surface-container hover:text-on-surface"
                      title="Toggle Terminal"
                    >
                      <span className="material-symbols-outlined text-[16px]">terminal</span>
                    </button>
                  </div>
                </div>

                {/* Breadcrumbs Bar */}
                <div className="h-6 px-3 bg-surface border-b border-outline-variant/40 flex items-center gap-1.5 text-[11px] font-mono text-outline overflow-x-auto">
                  {activeFile.path.split('/').map((seg, i, arr) => (
                    <React.Fragment key={`${seg}-${i}`}>
                      {i > 0 && <span className="text-outline-variant">›</span>}
                      <span
                        className={
                          i === arr.length - 1
                            ? 'text-on-surface font-medium'
                            : 'hover:text-on-surface'
                        }
                      >
                        {seg}
                      </span>
                    </React.Fragment>
                  ))}
                  {activeFile.id === 'file-mobile-relay' && (
                    <>
                      <span className="text-outline-variant">›</span>
                      <span className="flex items-center gap-1 text-primary">
                        <span className="material-symbols-outlined text-[13px]">functions</span>
                        syncWorkspaceWithRemote()
                      </span>
                    </>
                  )}
                </div>

                {/* Main Code Canvas + Optional Split + Minimap */}
                <div className="flex-1 flex min-h-0 bg-surface text-on-surface relative overflow-hidden">
                  {/* Primary Code Pane */}
                  <div className="flex-1 overflow-y-auto overflow-x-auto py-2 text-[12px] leading-5 font-mono">
                    {codeLines.map((line, index) => {
                      const lineNum = index + 1;
                      const isAddedBlock =
                        activeFile.id === 'file-mobile-relay' && lineNum >= 18 && lineNum <= 20;
                      const isFocused = lineNum === activeLine;
                      return (
                        <div
                          key={lineNum}
                          onClick={() => setActiveLine(lineNum)}
                          className={`flex items-start cursor-text px-2 ${
                            isAddedBlock
                              ? 'bg-tertiary-container/15 border-l-2 border-tertiary'
                              : isFocused
                              ? 'bg-surface-container-high/60 border-l-2 border-primary'
                              : 'border-l-2 border-transparent hover:bg-surface-container-low'
                          }`}
                        >
                          <span
                            className={`w-10 shrink-0 text-right pr-3 select-none tabular-nums text-[11px] ${
                              isAddedBlock
                                ? 'text-tertiary font-bold'
                                : isFocused
                                ? 'text-primary font-bold'
                                : 'text-outline'
                            }`}
                          >
                            {lineNum}
                          </span>
                          <pre className="flex-1 whitespace-pre font-mono">
                            {renderSyntaxLine(line)}
                            {isFocused && (
                              <span className="inline-block w-1.5 h-3.5 bg-primary ml-1 align-middle animate-pulse" />
                            )}
                          </pre>
                        </div>
                      );
                    })}

                    {/* Ghost Suggestion on MobileRelayClient.ts */}
                    {activeFile.id === 'file-mobile-relay' && patchStatus === 'pending' && (
                      <button
                        type="button"
                        onClick={handleApprovePatch}
                        className="w-full text-left pl-12 pr-4 py-1 text-primary/70 hover:text-primary italic flex items-center gap-1.5 text-[11px] cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[13px] text-tertiary">
                          bolt
                        </span>
                        <span>
                          // Forge AI (Click or ⌘↵ to apply): Add optimistic cacheFallback to
                          parseAstDiff()
                        </span>
                      </button>
                    )}
                  </div>

                  {/* Optional Split Editor Pane */}
                  {showSplitEditor && (
                    <div className="w-1/2 border-l border-outline-variant/50 bg-surface-container-low overflow-y-auto p-3 font-mono text-[11px]">
                      <div className="flex items-center justify-between pb-2 mb-2 border-b border-outline-variant/40 text-primary">
                        <span>Split View: GitHubSyncEngine.ts</span>
                        <button
                          type="button"
                          onClick={() => setShowSplitEditor(false)}
                          className="text-outline hover:text-on-surface"
                        >
                          <span className="material-symbols-outlined text-[14px]">close</span>
                        </button>
                      </div>
                      <pre className="whitespace-pre-wrap text-on-surface-variant leading-relaxed">
                        {fileContents['file-github-sync']}
                      </pre>
                    </div>
                  )}

                  {/* Minimap Column */}
                  <div className="w-16 shrink-0 bg-surface-container-lowest/70 border-l border-outline-variant/40 relative py-2 px-1 flex flex-col gap-0.5">
                    {codeLines.slice(0, 28).map((_, idx) => (
                      <div
                        key={idx}
                        onClick={() => setActiveLine(idx + 1)}
                        className={`h-1 rounded-xs cursor-pointer ${
                          idx >= 17 && idx <= 19
                            ? 'bg-tertiary w-5/6'
                            : idx + 1 === activeLine
                            ? 'bg-primary w-4/5'
                            : 'bg-outline-variant/60 w-3/4'
                        }`}
                      />
                    ))}
                    <div
                      className="absolute left-0 right-0 h-14 bg-surface-container-high/40 border border-outline-variant/60 pointer-events-none transition-all"
                      style={{
                        top: `${Math.min(75, Math.round((activeLine / Math.max(1, codeLines.length)) * 100))}%`,
                      }}
                    />
                  </div>
                </div>

                {/* Bottom Docked Terminal Panel */}
                {showTerminal && (
                  <div
                    className={`${
                      terminalMaximized ? 'h-72' : 'h-44'
                    } shrink-0 bg-surface-container-lowest border-t border-outline-variant/50 flex flex-col`}
                  >
                    <div className="h-7 px-3 bg-surface-container-low border-b border-outline-variant/40 flex items-center justify-between">
                      <div className="flex items-center gap-4 text-[11px] font-sans">
                        {(
                          [
                            'TERMINAL',
                            'PROBLEMS',
                            'OUTPUT',
                            'DEBUG CONSOLE',
                            'AGENT ACTIVITY',
                          ] as BottomTab[]
                        ).map((tab) => (
                          <button
                            key={tab}
                            type="button"
                            onClick={() => setBottomTab(tab)}
                            className={`flex items-center gap-1 pb-0.5 whitespace-nowrap cursor-pointer ${
                              bottomTab === tab
                                ? 'font-semibold text-on-surface border-b-2 border-primary-container'
                                : tab === 'AGENT ACTIVITY'
                                ? 'text-tertiary hover:text-tertiary-fixed'
                                : 'text-outline hover:text-on-surface'
                            }`}
                          >
                            {tab === 'AGENT ACTIVITY' && (
                              <span className="w-1.5 h-1.5 rounded-full bg-tertiary" />
                            )}
                            <span>{tab}</span>
                            {tab === 'PROBLEMS' && (
                              <span className="px-1 rounded-full bg-surface-container-highest text-[9px] font-mono tabular-nums">
                                0
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center gap-2 text-outline">
                        <span className="text-[10px] font-mono text-outline hidden sm:inline">
                          zsh (axion-sync-daemon)
                        </span>
                        <button
                          type="button"
                          onClick={() => setTerminalMaximized((m) => !m)}
                          className="w-5 h-5 flex items-center justify-center rounded hover:bg-surface-container-high hover:text-on-surface"
                          title={terminalMaximized ? 'Restore Panel' : 'Maximize Panel'}
                        >
                          <span className="material-symbols-outlined text-[14px]">
                            {terminalMaximized ? 'expand_more' : 'expand_less'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowTerminal(false)}
                          className="w-5 h-5 flex items-center justify-center rounded hover:bg-surface-container-high hover:text-on-surface"
                          title="Close Panel"
                        >
                          <span className="material-symbols-outlined text-[14px]">close</span>
                        </button>
                      </div>
                    </div>

                    <div className="flex-1 p-2.5 overflow-y-auto font-mono text-[11px] leading-relaxed text-on-surface">
                      {bottomTab === 'TERMINAL' && (
                        <>
                          {terminalLines.map((line, i) => (
                            <div
                              key={i}
                              className={
                                line.startsWith('$')
                                  ? 'text-primary mt-1'
                                  : line.includes('✓') || line.includes('Applied')
                                  ? 'text-tertiary'
                                  : 'text-outline'
                              }
                            >
                              {line}
                            </div>
                          ))}
                          <form
                            onSubmit={handleTerminalSubmit}
                            className="flex items-center gap-1.5 mt-1"
                          >
                            <span className="text-tertiary font-bold">user@axion-mbp</span>
                            <span className="text-primary-container font-semibold">
                              ~/axion-core
                            </span>
                            <span className="text-outline">({selectedBranch}) $</span>
                            <input
                              type="text"
                              value={terminalInput}
                              onChange={(e) => setTerminalInput(e.target.value)}
                              placeholder="Type 'help', 'axion status', or 'npm test'..."
                              className="flex-1 bg-transparent text-on-surface placeholder-outline focus:outline-none font-mono text-[11px]"
                            />
                          </form>
                          <div ref={terminalEndRef} />
                        </>
                      )}
                      {bottomTab === 'PROBLEMS' && (
                        <div className="text-outline">
                          No workspace problems detected across 14 indexed TypeScript and Dart files.
                        </div>
                      )}
                      {bottomTab === 'OUTPUT' && (
                        <div className="text-on-surface-variant">
                          [Tree-Sitter v0.22] Parsed 318 AST nodes in 12ms. Mutual TLS relay
                          verified on port 9443.
                        </div>
                      )}
                      {bottomTab === 'DEBUG CONSOLE' && (
                        <div className="text-outline">
                          Debugger attached to WebSocket bridge (Session #rf_sess_891).
                        </div>
                      )}
                      {bottomTab === 'AGENT ACTIVITY' && (
                        <div className="text-tertiary space-y-1">
                          <div>[Forge Agent] Indexed 14 files in axion-core</div>
                          <div>
                            [Forge Agent] Patch status for MobileRelayClient.ts: {patchStatus}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </section>

              {/* 3. RIGHT PANEL: FORGE AGENT */}
              <aside className="w-80 shrink-0 bg-surface-container-low border-l border-outline-variant/50 flex flex-col justify-between">
                <div className="shrink-0 p-2.5 border-b border-outline-variant/40 bg-surface-container-low">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-tertiary text-[18px]">
                        smart_toy
                      </span>
                      <span className="font-sans text-[13px] font-semibold tracking-tight text-on-surface">
                        FORGE AGENT
                      </span>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-primary-container/15 text-primary border border-primary/25 text-[10px] font-mono flex items-center gap-1 font-semibold">
                      <span className="material-symbols-outlined text-[11px]">bolt</span>
                      3.5 Sonnet
                    </span>
                  </div>
                  <div className="flex items-center justify-between mt-2 pt-1.5 border-t border-outline-variant/30 text-[10px] font-mono text-outline">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-primary" />
                      <span className="text-primary font-medium">
                        {patchStatus === 'applied'
                          ? 'Patch Verified & Synced'
                          : 'Analyzing & Planning...'}
                      </span>
                    </div>
                    <span className="tabular-nums">{allFiles.length} files indexed</span>
                  </div>
                </div>

                {/* Feed */}
                <div className="flex-1 overflow-y-auto p-2.5 space-y-3 text-[11px] font-sans">
                  <div className="p-2.5 rounded bg-surface-container border border-outline-variant/70">
                    <span className="text-[10px] uppercase text-outline font-semibold tracking-wider">
                      Current Goal
                    </span>
                    <p className="text-on-surface mt-1 font-medium leading-relaxed">
                      Implement zero-conflict branch handoff when switching from mobile app back to
                      desktop IDE.
                    </p>
                  </div>

                  <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded bg-surface-container-high border border-outline-variant/50 text-tertiary font-mono text-[10px]">
                    <span className="material-symbols-outlined text-[13px] text-tertiary">
                      terminal
                    </span>
                    <span>Executed git.status() — 0 uncommitted conflicts</span>
                  </div>

                  {/* Task Stepper */}
                  <div className="relative pl-5 border-l-2 border-outline-variant/60 space-y-4 my-2">
                    <div className="relative">
                      <div className="absolute -left-[25px] top-0.5 w-4 h-4 rounded-full bg-surface-container-highest border border-tertiary flex items-center justify-center">
                        <span className="material-symbols-outlined text-tertiary text-[11px] font-bold">
                          check
                        </span>
                      </div>
                      <div className="font-medium text-on-surface">
                        Analyze src/sync/MobileRelayClient.ts &amp; GitHubSyncEngine.ts
                      </div>
                      <div className="text-[10px] text-outline font-mono mt-0.5">
                        Inspected 318 AST nodes • verified WebSocket hooks
                      </div>
                    </div>

                    <div className="relative">
                      <div className="absolute -left-[25px] top-0.5 w-4 h-4 rounded-full bg-surface-container-highest border border-tertiary flex items-center justify-center">
                        <span className="material-symbols-outlined text-tertiary text-[11px] font-bold">
                          check
                        </span>
                      </div>
                      <div className="font-medium text-on-surface">
                        Verify pending commits on mobile feature branch
                      </div>
                      <div className="text-[10px] text-outline font-mono mt-0.5">
                        Found commit 9f8a3c (&quot;Refactor sync payload schema&quot;)
                      </div>
                    </div>

                    <div className="relative">
                      <div
                        className={`absolute -left-[25px] top-0.5 w-4 h-4 rounded-full flex items-center justify-center ${
                          patchStatus === 'applied'
                            ? 'bg-surface-container-highest border border-tertiary'
                            : 'bg-primary-container border-2 border-primary-fixed'
                        }`}
                      >
                        {patchStatus === 'applied' ? (
                          <span className="material-symbols-outlined text-tertiary text-[11px] font-bold">
                            check
                          </span>
                        ) : (
                          <span className="w-1.5 h-1.5 rounded-full bg-white" />
                        )}
                      </div>
                      <div
                        className={`font-semibold ${
                          patchStatus === 'applied' ? 'text-tertiary' : 'text-primary'
                        }`}
                      >
                        Propose patch with optimistic cache fallback
                      </div>
                      <div className="text-[10px] text-outline font-mono mt-0.5">
                        {patchStatus === 'applied'
                          ? 'Patch applied to MobileRelayClient.ts'
                          : patchStatus === 'rejected'
                          ? 'Proposal dismissed'
                          : '2 files affected • 1 hunk ready for review'}
                      </div>
                    </div>
                  </div>

                  {/* Diff Card */}
                  <div className="rounded bg-surface-container-lowest border border-outline-variant overflow-hidden font-mono text-[10px]">
                    <div className="px-2.5 py-1.5 bg-surface-container flex items-center justify-between border-b border-outline-variant/60">
                      <div className="flex items-center gap-1.5 text-on-surface font-semibold">
                        <span className="material-symbols-outlined text-[13px] text-primary">
                          drive_file_rename
                        </span>
                        <span>MobileRelayClient.ts</span>
                      </div>
                      <span className="text-tertiary font-bold">+3 -1</span>
                    </div>
                    <div className="p-2 space-y-0.5 leading-snug">
                      <div className="text-error bg-error-container/30 px-1 py-0.5 rounded-xs line-through">
                        - return this.syncEngine.forcePullBranch(targetBranch);
                      </div>
                      <div className="text-tertiary bg-tertiary-container/15 px-1 py-0.5 rounded-xs">
                        + const reconciledAst = await parseAstDiff(pendingPatches, &#123;
                      </div>
                      <div className="text-tertiary bg-tertiary-container/15 px-1 py-0.5 rounded-xs">
                        + optimistic: true, cacheFallback: true &#125;);
                      </div>
                    </div>
                    <div className="p-2 bg-surface-container-low flex items-center gap-2 border-t border-outline-variant/60">
                      <button
                        type="button"
                        onClick={handleApprovePatch}
                        disabled={patchStatus === 'applied'}
                        className={`flex-1 py-1.5 px-2 rounded text-center font-sans font-semibold text-[11px] transition-colors flex items-center justify-center gap-1 cursor-pointer ${
                          patchStatus === 'applied'
                            ? 'bg-tertiary-container text-on-tertiary-container cursor-default'
                            : 'bg-primary-container hover:bg-secondary-container text-on-primary-container'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[13px]">check</span>
                        <span>
                          {patchStatus === 'applied' ? 'Applied' : 'Approve & Apply (⌘↵)'}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={handleRejectPatch}
                        className="py-1.5 px-2.5 rounded bg-surface-container hover:bg-surface-container-high text-outline hover:text-on-surface font-sans text-[11px] transition-colors cursor-pointer"
                      >
                        Reject
                      </button>
                    </div>
                  </div>

                  {/* Interactive Chat Messages */}
                  {agentMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`p-2.5 rounded border text-[11px] ${
                        msg.role === 'user'
                          ? 'bg-surface-container border-outline-variant text-on-surface'
                          : 'bg-surface border-primary-container/40 text-on-surface-variant'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[10px] font-mono text-outline mb-1">
                        <span className={msg.role === 'agent' ? 'text-tertiary' : 'text-primary'}>
                          {msg.role === 'agent' ? 'Forge Agent' : user.name}
                        </span>
                        <span>{msg.timestamp}</span>
                      </div>
                      {msg.toolCall && (
                        <div className="text-[10px] font-mono text-tertiary mb-1">
                          &gt; {msg.toolCall}
                        </div>
                      )}
                      <p className="leading-relaxed">{msg.text}</p>
                    </div>
                  ))}
                </div>

                {/* Natural Language Query Input Dock */}
                <form
                  onSubmit={handleSendAgentQuery}
                  className="shrink-0 p-2.5 bg-surface-container-low border-t border-outline-variant/50"
                >
                  <div className="relative bg-surface-container border border-outline-variant/70 rounded focus-within:border-primary-container transition-colors p-2 flex flex-col gap-2">
                    <textarea
                      rows={2}
                      value={agentInput}
                      onChange={(e) => setAgentInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSendAgentQuery();
                        }
                      }}
                      placeholder="Ask Forge Agent or explain code... (@ to mention file)"
                      className="bg-transparent text-[11px] font-sans text-on-surface placeholder:text-outline focus:outline-none resize-none"
                    />
                    <div className="flex items-center justify-between pt-1 border-t border-outline-variant/40">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setAgentInput((prev) => `${prev}@${activeFile.name} `)
                          }
                          className="px-1.5 py-0.5 rounded bg-surface-container-low hover:bg-surface-container-high text-[10px] font-mono text-outline hover:text-on-surface flex items-center gap-0.5"
                        >
                          <span>@</span>
                          <span>Add Context</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setAgentInput((prev) => `${prev}#b82a7f `)}
                          className="px-1.5 py-0.5 rounded bg-surface-container-low hover:bg-surface-container-high text-[10px] font-mono text-outline hover:text-on-surface"
                        >
                          #commit
                        </button>
                      </div>
                      <button
                        type="submit"
                        title="Send to Agent (Enter)"
                        className="w-6 h-6 rounded bg-primary-container hover:bg-secondary-container text-on-primary-container flex items-center justify-center transition-colors shadow-sm cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[14px]">arrow_upward</span>
                      </button>
                    </div>
                  </div>
                </form>
              </aside>
            </div>
          </div>

          {/* Download IDE Toast */}
          {downloadToast && (
            <aside className="fixed bottom-[4.75rem] right-4 z-40 flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-surface-container-high border border-tertiary/50 shadow-lg text-on-surface backdrop-blur-md">
              <span className="material-symbols-outlined text-[15px] text-tertiary">
                download_done
              </span>
              <span className="font-mono text-[11px] text-on-surface">{downloadToast}</span>
            </aside>
          )}

          {/* Floating Sync Status Toast */}
          {showSyncToast && (
            <aside className="fixed bottom-9 right-4 z-40 flex items-center gap-3 px-3 py-1.5 rounded-full bg-surface-container-high border border-primary/40 shadow-lg text-on-surface backdrop-blur-md">
              <span className="w-2 h-2 rounded-full bg-tertiary" />
              <span className="font-mono text-[11px] text-on-surface">
                Desktop Connected — Synchronised with Mobile · Ref{' '}
                <span className="text-primary">#b82a7f</span>
              </span>
              <button
                type="button"
                onClick={() => setShowSyncToast(false)}
                aria-label="Close sync toast"
                className="w-4 h-4 flex items-center justify-center rounded text-outline hover:text-on-surface transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[14px]">close</span>
              </button>
            </aside>
          )}
        </main>
      </div>

      {/* BOTTOM STATUS BAR */}
      <footer className="fixed bottom-0 left-0 right-0 h-6 bg-primary-container text-on-primary-container z-50 flex items-center justify-between px-2.5 text-[11px] font-mono">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setShowBranchMenu((s) => !s)}
            className="flex items-center gap-1 hover:bg-secondary-container px-1.5 py-0.5 rounded transition-colors"
          >
            <span className="material-symbols-outlined text-[13px]">fork_right</span>
            <span>{selectedBranch}*</span>
          </button>
          <span className="flex items-center gap-1">
            <span className="material-symbols-outlined text-[13px]">sync_alt</span>
            <span className="tabular-nums">0↓ 2↑</span>
          </span>
          <span className="flex items-center gap-1 tabular-nums">
            <span className="material-symbols-outlined text-[13px]">cancel</span>
            <span>0</span>
            <span className="material-symbols-outlined text-[13px] ml-1">warning</span>
            <span>1</span>
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            setActivityTab('mobile-companion');
            setShowLeftSidebar(true);
          }}
          className="hidden md:flex items-center gap-1.5 font-sans hover:bg-secondary-container px-2.5 py-0.5 rounded transition-colors cursor-pointer"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-[#80f7dc]" />
          <span>Mobile Companion Connected (iPhone 15 Pro · synced 2m ago)</span>
        </button>

        <div className="flex items-center gap-3 tabular-nums">
          <span>Ln {activeLine}, Col 18</span>
          <span className="hidden sm:inline">Spaces: 2</span>
          <span className="hidden sm:inline">UTF-8</span>
          <span>{activeFile.language || 'TypeScript React'}</span>
          <span className="hidden lg:inline">Prettier</span>
          <button
            type="button"
            onClick={onOpenAdmin}
            className="flex items-center gap-1 hover:bg-secondary-container px-1.5 py-0.5 rounded transition-colors cursor-pointer"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#80f7dc]" />
            <span>Axion Engine: Online</span>
          </button>
        </div>
      </footer>

      {/* COMMAND PALETTE MODAL (⌘K) */}
      {showCommandPalette && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-start justify-center pt-20 px-4"
          onClick={() => setShowCommandPalette(false)}
        >
          <div
            className="w-full max-w-lg bg-surface-container-low border border-outline-variant rounded-lg shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center px-3 py-2.5 border-b border-outline-variant/60 gap-2">
              <span className="material-symbols-outlined text-primary text-[18px]">search</span>
              <input
                autoFocus
                type="text"
                value={paletteQuery}
                onChange={(e) => setPaletteQuery(e.target.value)}
                placeholder="Jump to file or run workspace command..."
                className="flex-1 bg-transparent text-xs font-mono text-on-surface placeholder-outline focus:outline-none"
              />
              <kbd className="text-[10px] font-mono text-outline bg-surface-container-high px-1.5 py-0.5 rounded">
                ESC
              </kbd>
            </div>
            <div className="max-h-72 overflow-y-auto p-1">
              <button
                type="button"
                onClick={() => {
                  setShowCommandPalette(false);
                  onOpenAdmin();
                }}
                className="w-full flex items-center justify-between px-3 py-2 rounded hover:bg-primary-container hover:text-on-primary-container text-left text-xs font-sans text-on-surface"
              >
                <span className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px]">dashboard</span>
                  Open Axion Admin Control Center
                </span>
                <span className="font-mono text-[10px] opacity-80">Admin</span>
              </button>
              {paletteMatches.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    openFile(f.id);
                    setShowCommandPalette(false);
                    setPaletteQuery('');
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 rounded hover:bg-surface-container-high text-left text-xs font-mono text-on-surface"
                >
                  <span>{f.name}</span>
                  <span className="text-[10px] text-outline">{f.path}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SETTINGS MODAL */}
      {showSettingsModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center px-4"
          onClick={() => setShowSettingsModal(false)}
        >
          <div
            className="w-full max-w-md bg-surface-container-low border border-outline-variant rounded-lg shadow-2xl p-5 font-sans"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-outline-variant/60">
              <h3 className="text-sm font-semibold text-on-surface">Workspace Configuration</h3>
              <button
                type="button"
                onClick={() => setShowSettingsModal(false)}
                className="text-outline hover:text-on-surface cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>
            <div className="py-4 space-y-4 text-xs">
              <div className="flex items-center justify-between pb-3 border-b border-outline-variant/40">
                <div>
                  <div className="font-semibold text-on-surface">Color Theme</div>
                  <div className="text-[11px] font-mono text-outline">
                    {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
                  </div>
                </div>
                <ThemeSwitch theme={theme} onToggle={onToggleTheme} />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-on-surface-variant">AST Engine Mode</span>
                <span className="font-mono text-tertiary">Tree-Sitter v0.22</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-on-surface-variant">Active Agent Model</span>
                <span className="font-mono text-primary">{selectedModel}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-on-surface-variant">Mobile Relay Port</span>
                <span className="font-mono text-on-surface">wss://0.0.0.0:9443</span>
              </div>
            </div>
            <div className="pt-3 border-t border-outline-variant/60 flex justify-between">
              <button
                type="button"
                onClick={() => {
                  setShowSettingsModal(false);
                  onOpenAdmin();
                }}
                className="px-3 py-1.5 rounded bg-surface-container-high hover:bg-surface-container-highest text-primary text-xs font-medium cursor-pointer"
              >
                Open Admin Telemetry
              </button>
              <button
                type="button"
                onClick={() => setShowSettingsModal(false)}
                className="px-4 py-1.5 rounded bg-primary-container hover:bg-secondary-container text-on-primary-container text-xs font-medium cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
