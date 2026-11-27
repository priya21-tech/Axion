export interface SyncEventRow {
  commit: string;
  commitColor: string;
  repo: string;
  client: string;
  clientIcon: 'smartphone' | 'laptop_mac' | 'dns';
  clientIconColor: string;
  branch: string;
  status: 'Synced' | 'Reconciled' | 'Auto-Rolled';
  timestamp: string;
}

export const SYNC_EVENTS: SyncEventRow[] = [
  {
    commit: '7f1a8c4',
    commitColor: 'text-tertiary',
    repo: 'axion-core',
    client: 'iPhone 15 Pro (Mesh-01)',
    clientIcon: 'smartphone',
    clientIconColor: 'text-primary',
    branch: 'feat/webrtc-daemon',
    status: 'Synced',
    timestamp: '14:38:04',
  },
  {
    commit: 'e4a19c0',
    commitColor: 'text-secondary',
    repo: 'axion-diff-engine',
    client: 'MacBook Pro M3 Max',
    clientIcon: 'laptop_mac',
    clientIconColor: 'text-secondary',
    branch: 'patch/binary-compressor',
    status: 'Reconciled',
    timestamp: '14:36:51',
  },
  {
    commit: '9b23d11',
    commitColor: 'text-outline',
    repo: 'rf-cross-device-sync',
    client: 'Linux Headless Runner',
    clientIcon: 'dns',
    clientIconColor: 'text-outline',
    branch: 'main',
    status: 'Synced',
    timestamp: '14:34:19',
  },
  {
    commit: 'c380fa2',
    commitColor: 'text-outline',
    repo: 'axion-mobile',
    client: 'iPhone 15 Pro (Mesh-01)',
    clientIcon: 'smartphone',
    clientIconColor: 'text-primary',
    branch: 'mobile-patch-12',
    status: 'Auto-Rolled',
    timestamp: '14:31:02',
  },
  {
    commit: 'b82a7f8',
    commitColor: 'text-tertiary',
    repo: 'axion-telemetry',
    client: 'MacBook Pro M3 Max',
    clientIcon: 'laptop_mac',
    clientIconColor: 'text-secondary',
    branch: 'feat/prometheus-export',
    status: 'Synced',
    timestamp: '14:27:45',
  },
];

export const DAG_AUDIT_DAYS = [
  { day: '03/01', totalPct: 72, failPct: 2.1, runs: 2840 },
  { day: '03/02', totalPct: 78, failPct: 1.8, runs: 3010 },
  { day: '03/03', totalPct: 84, failPct: 1.4, runs: 3190 },
  { day: '03/04', totalPct: 80, failPct: 1.6, runs: 2980 },
  { day: '03/05', totalPct: 65, failPct: 1.2, runs: 2450 },
  { day: '03/06', totalPct: 69, failPct: 1.5, runs: 2620 },
  { day: '03/07', totalPct: 88, failPct: 2.0, runs: 3340 },
  { day: '03/08', totalPct: 92, failPct: 1.7, runs: 3520 },
  { day: '03/09', totalPct: 96, failPct: 1.9, runs: 3710 },
  { day: '03/10', totalPct: 89, failPct: 1.5, runs: 3390 },
  { day: '03/11', totalPct: 94, failPct: 1.6, runs: 3600 },
  { day: '03/12', totalPct: 97, failPct: 1.4, runs: 3780 },
  { day: '03/13', totalPct: 95, failPct: 1.8, runs: 3690 },
  { day: 'Today', totalPct: 98, failPct: 1.6, runs: 3840 },
];

export const CONCURRENCY_POINTS = [
  { label: '02/12', web: 2100, mobile: 820, x: 0, yWeb: 160, yMob: 185 },
  { label: '02/15', web: 2650, mobile: 1020, x: 80, yWeb: 145, yMob: 180 },
  { label: '02/18', web: 4100, mobile: 1680, x: 160, yWeb: 110, yMob: 160 },
  { label: '02/22', web: 3520, mobile: 2100, x: 240, yWeb: 125, yMob: 150 },
  { label: '02/25', web: 5400, mobile: 2740, x: 320, yWeb: 80, yMob: 135 },
  { label: '03/01', web: 4780, mobile: 3320, x: 400, yWeb: 95, yMob: 120 },
  { label: '03/04', web: 6720, mobile: 3890, x: 480, yWeb: 50, yMob: 110 },
  { label: '03/07', web: 5910, mobile: 4480, x: 560, yWeb: 70, yMob: 95 },
  { label: '03/09', web: 8914, mobile: 5120, x: 640, yWeb: 40, yMob: 85 },
  { label: '03/12', web: 6420, mobile: 5640, x: 720, yWeb: 55, yMob: 70 },
  { label: '03/14', web: 7650, mobile: 6180, x: 800, yWeb: 32, yMob: 60 },
];

export const ADMIN_USERS = [
  { id: 'usr_01', name: 'Julian Vance', email: 'julian.vance@axion.internal', role: 'Superadmin', tier: 'Enterprise', devices: 3, status: 'Active', lastSeen: 'Now' },
  { id: 'usr_02', name: 'Elena Rostova', email: 'elena@axion.dev', role: 'Core Maintainer', tier: 'Enterprise', devices: 2, status: 'Active', lastSeen: '4m ago' },
  { id: 'usr_03', name: 'Marcus Chen', email: 'm.chen@acme-systems.io', role: 'Workspace Owner', tier: 'Team', devices: 4, status: 'Active', lastSeen: '11m ago' },
  { id: 'usr_04', name: 'Priya Nair', email: 'priya@axion.dev', role: 'ML Infra Lead', tier: 'Enterprise', devices: 2, status: 'Active', lastSeen: '29m ago' },
  { id: 'usr_05', name: 'Devon Brooks', email: 'devon@northstar.eng', role: 'Developer', tier: 'Community', devices: 1, status: 'Token Expiring', lastSeen: '2h ago' },
];

export const ADMIN_MODELS = [
  { name: 'Claude 3.5 Sonnet', provider: 'Anthropic Mesh', share: '58%', tokens24h: '858k', p95: '410ms', cacheHit: '91.4%', status: 'Healthy' },
  { name: 'OpenAI GPT-4o', provider: 'Azure US-East', share: '26%', tokens24h: '384k', p95: '360ms', cacheHit: '86.2%', status: 'Healthy' },
  { name: 'DeepSeek-Coder v2.5', provider: 'Relay Inference', share: '12%', tokens24h: '177k', p95: '185ms', cacheHit: '93.1%', status: 'Healthy' },
  { name: 'Self-Hosted vLLM (H100)', provider: 'Cluster mesh-us-e1', share: '4%', tokens24h: '59k', p95: '92ms', cacheHit: '96.0%', status: 'Healthy' },
];

export const AUDIT_LOGS = [
  { time: '14:38:02 UTC', actor: 'julian.vance@axion.internal', action: 'Issued mutual TLS cert #0044', target: 'MacBook Pro M3 Max', severity: 'Info' },
  { time: '14:22:19 UTC', actor: 'github-oauth-daemon', action: 'Rotated installation webhook secret', target: 'axion/core', severity: 'Info' },
  { time: '13:54:08 UTC', actor: 'anomaly-guardrail', action: 'Auto-rolled back mobile patch #c380fa2', target: 'axion-mobile', severity: 'Warning' },
  { time: '12:10:44 UTC', actor: 'elena@axion.dev', action: 'Updated AST parser threshold to 2.5%', target: 'mesh-us-e1', severity: 'Info' },
];
