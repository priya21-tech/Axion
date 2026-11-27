import { IdeFileNode } from '../types/axion';

export const MOBILE_RELAY_ORIGINAL = `import { WebSocket } from 'ws';
import { GitHubSyncEngine } from './GitHubSyncEngine';
import { parseAstDiff, HandoffPayload } from '@axion/ast-parser';

// Direct WebRTC / Local WebSocket bridge for Flutter companion
export class MobileRelayClient extends EventEmitter {
  private socket: WebSocket | null = null;
  private syncEngine: GitHubSyncEngine;
  private deviceFingerprint: string;

  constructor(engine: GitHubSyncEngine) {
    super();
    this.syncEngine = engine;
    this.deviceFingerprint = 'rf_companion_v2_9f8a';
  }

  // Line 18: Reconcile offline mobile commits upon LAN handoff connection
  public async syncWorkspaceWithRemote(payload: HandoffPayload): Promise<boolean> {
    const { pendingPatches, targetBranch, clientSeq } = payload;
    const hasDiverged = await this.syncEngine.detectBranchDivergence(targetBranch);

    if (hasDiverged) {
      this.emit('sync:divergence_warning', { branch: targetBranch, clientSeq });
      const reconciledAst = await parseAstDiff(pendingPatches, { optimistic: true });
      return this.syncEngine.applyThreeWayMerge(reconciledAst);
    }

    return this.syncEngine.fastForwardBranch(targetBranch);
  }

  public disconnectRelay(): void {
    this.socket?.close(1000, 'Handoff complete');
  }
}`;

export const MOBILE_RELAY_PATCHED = `import { WebSocket } from 'ws';
import { GitHubSyncEngine } from './GitHubSyncEngine';
import { parseAstDiff, HandoffPayload } from '@axion/ast-parser';

// Direct WebRTC / Local WebSocket bridge for Flutter companion
export class MobileRelayClient extends EventEmitter {
  private socket: WebSocket | null = null;
  private syncEngine: GitHubSyncEngine;
  private deviceFingerprint: string;

  constructor(engine: GitHubSyncEngine) {
    super();
    this.syncEngine = engine;
    this.deviceFingerprint = 'rf_companion_v2_9f8a';
  }

  // Line 18: Reconcile offline mobile commits with optimistic cache fallback
  public async syncWorkspaceWithRemote(payload: HandoffPayload): Promise<boolean> {
    const { pendingPatches, targetBranch, clientSeq } = payload;
    const hasDiverged = await this.syncEngine.detectBranchDivergence(targetBranch);

    if (hasDiverged) {
      this.emit('sync:divergence_warning', { branch: targetBranch, clientSeq });
      const reconciledAst = await parseAstDiff(pendingPatches, {
        optimistic: true,
        cacheFallback: true,
      });
      return this.syncEngine.applyThreeWayMerge(reconciledAst);
    }

    return this.syncEngine.fastForwardBranch(targetBranch);
  }

  public disconnectRelay(): void {
    this.socket?.close(1000, 'Handoff complete');
  }
}`;

export const IDE_FILE_TREE: IdeFileNode[] = [
  {
    id: 'folder-axion',
    name: '.axion',
    path: '.axion',
    type: 'folder',
    icon: 'folder_managed',
    iconColor: 'text-tertiary',
    children: [
      {
        id: 'file-config',
        name: 'config.json',
        path: '.axion/config.json',
        type: 'file',
        icon: 'data_object',
        iconColor: 'text-outline',
        language: 'JSON',
        content: `{
  "workspaceId": "rf_core_9443",
  "relayEndpoint": "wss://mesh-us-e1.axion.internal:9443",
  "astParser": {
    "engine": "tree-sitter-v0.22",
    "incrementalDiff": true,
    "optimisticFallback": true
  },
  "companion": {
    "device": "iPhone 15 Pro",
    "fingerprint": "rf_companion_v2_9f8a",
    "webrtcFallback": true
  }
}`,
      },
      {
        id: 'file-lock',
        name: 'sync-manifest.lock',
        path: '.axion/sync-manifest.lock',
        type: 'file',
        icon: 'lock',
        iconColor: 'text-outline',
        language: 'JSON',
        content: `{
  "lockVersion": 2,
  "headCommit": "b82a7f8c901d",
  "branch": "feature/rf-cross-device-sync",
  "lastHandoffSeq": 891,
  "sha256": "9f8a3c7d14e2b0a9443c12f80e719c2a",
  "verified": true
}`,
      },
    ],
  },
  {
    id: 'folder-src',
    name: 'src',
    path: 'src',
    type: 'folder',
    icon: 'folder',
    iconColor: 'text-primary',
    children: [
      {
        id: 'folder-components',
        name: 'components',
        path: 'src/components',
        type: 'folder',
        icon: 'folder',
        iconColor: 'text-primary-fixed-dim',
        children: [
          {
            id: 'folder-agent',
            name: 'agent',
            path: 'src/components/agent',
            type: 'folder',
            icon: 'folder',
            iconColor: 'text-tertiary-fixed',
            children: [
              {
                id: 'file-agent-plan',
                name: 'AgentPlanProgress.tsx',
                path: 'src/components/agent/AgentPlanProgress.tsx',
                type: 'file',
                icon: 'code',
                iconColor: 'text-primary',
                badge: 'M',
                language: 'TypeScript React',
                content: `import React from 'react';

export interface PlanStep {
  id: string;
  title: string;
  detail: string;
  status: 'done' | 'active' | 'pending';
}

export const AgentPlanProgress: React.FC<{ steps: PlanStep[] }> = ({ steps }) => {
  return (
    <div className="space-y-3 pl-4 border-l border-outline-variant/40">
      {steps.map((step) => (
        <div key={step.id} className="relative">
          <p className="text-xs font-medium text-on-surface">{step.title}</p>
          <p className="text-[11px] font-mono text-outline">{step.detail}</p>
        </div>
      ))}
    </div>
  );
};`,
              },
              {
                id: 'file-diff-viewer',
                name: 'DiffViewerModal.tsx',
                path: 'src/components/agent/DiffViewerModal.tsx',
                type: 'file',
                icon: 'code',
                iconColor: 'text-primary',
                language: 'TypeScript React',
                content: `import React from 'react';

export interface DiffHunk {
  file: string;
  additions: number;
  deletions: number;
  lines: string[];
}

export const DiffViewerModal: React.FC<{ hunk: DiffHunk; onApply: () => void }> = ({
  hunk,
  onApply,
}) => (
  <div className="rounded border border-outline-variant bg-surface-container-lowest p-3">
    <div className="flex items-center justify-between text-xs font-mono mb-2">
      <span>{hunk.file}</span>
      <span className="text-tertiary">+{hunk.additions} -{hunk.deletions}</span>
    </div>
    <button onClick={onApply} className="px-3 py-1 bg-primary-container text-white rounded text-xs">
      Apply Patch
    </button>
  </div>
);`,
              },
              {
                id: 'file-tool-exec',
                name: 'ToolExecutionCard.tsx',
                path: 'src/components/agent/ToolExecutionCard.tsx',
                type: 'file',
                icon: 'code',
                iconColor: 'text-primary',
                language: 'TypeScript React',
                content: `import React from 'react';

export function ToolExecutionCard({ command, durationMs }: { command: string; durationMs: number }) {
  return (
    <div className="flex items-center justify-between px-2.5 py-1.5 rounded bg-surface-container border border-outline-variant/40 text-xs font-mono">
      <span className="text-tertiary-fixed">{command}</span>
      <span className="text-outline">{durationMs}ms</span>
    </div>
  );
}`,
              },
            ],
          },
          {
            id: 'folder-editor',
            name: 'editor',
            path: 'src/components/editor',
            type: 'folder',
            icon: 'folder',
            iconColor: 'text-primary-fixed-dim',
            children: [
              {
                id: 'file-monaco',
                name: 'MonacoEditorWrapper.tsx',
                path: 'src/components/editor/MonacoEditorWrapper.tsx',
                type: 'file',
                icon: 'code',
                iconColor: 'text-primary',
                language: 'TypeScript React',
                content: `import React from 'react';

export const MonacoEditorWrapper: React.FC<{ filePath: string; value: string }> = ({
  filePath,
  value,
}) => {
  return (
    <section aria-label={filePath} className="flex-1 bg-surface font-mono text-xs p-3">
      <pre className="whitespace-pre-wrap text-on-surface">{value}</pre>
    </section>
  );
};`,
              },
              {
                id: 'file-minimap',
                name: 'MinimapOverlay.tsx',
                path: 'src/components/editor/MinimapOverlay.tsx',
                type: 'file',
                icon: 'code',
                iconColor: 'text-primary',
                language: 'TypeScript React',
                content: `import React from 'react';

export const MinimapOverlay: React.FC<{ totalLines: number; activeLine: number }> = ({
  totalLines,
  activeLine,
}) => {
  const topPercent = Math.min(85, Math.round((activeLine / Math.max(1, totalLines)) * 100));
  return (
    <aside className="w-16 border-l border-outline-variant/20 bg-surface-container-lowest relative">
      <div
        className="absolute left-0 right-0 h-14 bg-surface-container-high/50 border border-outline-variant/40"
        style={{ top: \`\${topPercent}%\` }}
      />
    </aside>
  );
};`,
              },
            ],
          },
          {
            id: 'folder-sync',
            name: 'sync',
            path: 'src/components/sync',
            type: 'folder',
            icon: 'folder',
            iconColor: 'text-primary-fixed-dim',
            children: [
              {
                id: 'file-mobile-relay',
                name: 'MobileRelayClient.ts',
                path: 'src/components/sync/MobileRelayClient.ts',
                type: 'file',
                icon: 'javascript',
                iconColor: 'text-primary',
                badge: 'A',
                language: 'TypeScript',
                content: MOBILE_RELAY_ORIGINAL,
              },
              {
                id: 'file-github-sync',
                name: 'GitHubSyncEngine.ts',
                path: 'src/components/sync/GitHubSyncEngine.ts',
                type: 'file',
                icon: 'javascript',
                iconColor: 'text-primary',
                language: 'TypeScript',
                content: `export interface AstNodeTree {
  branch: string;
  commitsAhead: number;
  conflicts: number;
}

export class GitHubSyncEngine {
  async detectBranchDivergence(branch: string): Promise<boolean> {
    const remoteHead = await this.fetchRemoteRef(branch);
    return remoteHead !== 'b82a7f';
  }

  async applyThreeWayMerge(ast: AstNodeTree): Promise<boolean> {
    return ast.conflicts === 0;
  }

  async fastForwardBranch(branch: string): Promise<boolean> {
    return Boolean(branch);
  }

  private async fetchRemoteRef(branch: string): Promise<string> {
    return branch === 'main' ? '9b23d11' : 'b82a7f';
  }
}`,
              },
            ],
          },
        ],
      },
      {
        id: 'folder-hooks',
        name: 'hooks',
        path: 'src/hooks',
        type: 'folder',
        icon: 'folder',
        iconColor: 'text-primary-fixed-dim',
        children: [
          {
            id: 'file-use-relay',
            name: 'useRelaySession.ts',
            path: 'src/hooks/useRelaySession.ts',
            type: 'file',
            icon: 'javascript',
            iconColor: 'text-primary',
            language: 'TypeScript',
            content: `import { useState, useEffect } from 'react';

export function useRelaySession(endpoint: string) {
  const [connected, setConnected] = useState(true);
  const [latencyMs, setLatencyMs] = useState(14);

  useEffect(() => {
    const timer = setInterval(() => {
      setLatencyMs((prev) => (prev === 14 ? 16 : 14));
    }, 5000);
    return () => clearInterval(timer);
  }, [endpoint]);

  return { connected, setConnected, latencyMs };
}`,
          },
        ],
      },
      {
        id: 'file-app',
        name: 'App.tsx',
        path: 'src/App.tsx',
        type: 'file',
        icon: 'code',
        iconColor: 'text-primary',
        language: 'TypeScript React',
        content: `import React from 'react';
import { MobileRelayClient } from './components/sync/MobileRelayClient';
import { GitHubSyncEngine } from './components/sync/GitHubSyncEngine';

export function App() {
  const engine = new GitHubSyncEngine();
  const relay = new MobileRelayClient(engine);
  return <main data-relay={Boolean(relay)}>Axion Core IDE Runtime</main>;
}`,
      },
      {
        id: 'file-index',
        name: 'index.tsx',
        path: 'src/index.tsx',
        type: 'file',
        icon: 'code',
        iconColor: 'text-primary',
        language: 'TypeScript React',
        content: `import { createRoot } from 'react-dom/client';
import { App } from './App';

createRoot(document.getElementById('root')!).render(<App />);`,
      },
    ],
  },
  {
    id: 'folder-flutter',
    name: 'flutter-companion',
    path: 'flutter-companion',
    type: 'folder',
    icon: 'folder_special',
    iconColor: 'text-secondary-fixed',
    children: [
      {
        id: 'folder-lib',
        name: 'lib',
        path: 'flutter-companion/lib',
        type: 'folder',
        icon: 'folder',
        iconColor: 'text-secondary-fixed',
        children: [
          {
            id: 'file-main-dart',
            name: 'main.dart',
            path: 'flutter-companion/lib/main.dart',
            type: 'file',
            icon: 'phone_iphone',
            iconColor: 'text-secondary',
            language: 'Dart',
            content: `import 'package:flutter/material.dart';
import 'relay_service.dart';

void main() {
  final service = RelayService(gatewayUrl: 'wss://mesh-us-e1.axion.internal:9443');
  service.connect();
  runApp(const MaterialApp(home: Scaffold(body: Center(child: Text('Axion Mobile')))));
}`,
          },
          {
            id: 'file-relay-dart',
            name: 'relay_service.dart',
            path: 'flutter-companion/lib/relay_service.dart',
            type: 'file',
            icon: 'phone_iphone',
            iconColor: 'text-secondary',
            language: 'Dart',
            content: `class RelayService {
  final String gatewayUrl;
  bool isSynced = true;

  RelayService({required this.gatewayUrl});

  void connect() {
    // Establish mutual TLS WebSocket tunnel with workstation daemon
  }
}`,
          },
        ],
      },
    ],
  },
  {
    id: 'file-package',
    name: 'package.json',
    path: 'package.json',
    type: 'file',
    icon: 'data_object',
    iconColor: 'text-outline',
    language: 'JSON',
    content: `{
  "name": "axion-core",
  "version": "2.4.9",
  "private": true,
  "scripts": {
    "dev": "vite --port=3000",
    "sync": "axion sync --daemon",
    "test": "vitest run"
  },
  "dependencies": {
    "@axion/ast-parser": "^0.22.4",
    "react": "^19.0.1",
    "ws": "^8.18.0"
  }
}`,
  },
  {
    id: 'file-tsconfig',
    name: 'tsconfig.json',
    path: 'tsconfig.json',
    type: 'file',
    icon: 'settings',
    iconColor: 'text-outline',
    language: 'JSON',
    content: `{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "jsx": "react-jsx"
  },
  "include": ["src"]
}`,
  },
  {
    id: 'file-readme',
    name: 'README.md',
    path: 'README.md',
    type: 'file',
    icon: 'info',
    iconColor: 'text-outline',
    language: 'Markdown',
    content: `# Axion Core

Seamless AST-level workspace synchronization between Desktop IDE and Field Mobile Companion.

## Commands
- \`axion sync --daemon\` — Starts local WebSocket bridge on port 9443
- \`axion auth recover --interactive\` — Generates cryptographic recovery token`,
  },
];

export const OUTLINE_SYMBOLS = [
  { name: 'MobileRelayClient', kind: 'class', line: 6 },
  { name: 'socket', kind: 'property', line: 7 },
  { name: 'syncEngine', kind: 'property', line: 8 },
  { name: 'deviceFingerprint', kind: 'property', line: 9 },
  { name: 'constructor', kind: 'method', line: 11 },
  { name: 'syncWorkspaceWithRemote', kind: 'method', line: 18 },
  { name: 'disconnectRelay', kind: 'method', line: 31 },
];

export const TIMELINE_COMMITS = [
  { hash: 'b82a7f8', msg: 'Add optimistic AST fallback hooks', author: 'iPhone 15 Pro', time: '2m ago' },
  { hash: '9f8a3c1', msg: 'Refactor sync payload schema', author: 'iPhone 15 Pro', time: '18m ago' },
  { hash: '7f1a8c4', msg: 'Initialize WebRTC LAN relay bridge', author: 'MacBook Pro M3', time: '1h ago' },
];
