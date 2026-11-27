export type ScreenName = 'auth' | 'ide' | 'admin' | 'profile';

export type AuthViewState =
  | 'default'
  | 'error'
  | 'loading'
  | 'success'
  | 'github'
  | 'register'
  | 'forgot';

export type UserProfile = {
  name: string;
  initials: string;
  email: string;
  role: string;
  device: string;
  avatarUrl: string;
};

export interface IdeFileNode {
  id: string;
  name: string;
  path: string;
  type: 'file' | 'folder';
  icon?: string;
  iconColor?: string;
  badge?: 'M' | 'A' | 'U';
  language?: string;
  content?: string;
  children?: IdeFileNode[];
}

export interface AgentMessage {
  id: string;
  role: 'user' | 'agent';
  text: string;
  timestamp: string;
  toolCall?: string;
}

export type AdminSection =
  | 'overview'
  | 'users-management'
  | 'projects-workspaces'
  | 'ai-models-routing'
  | 'api-token-usage'
  | 'agent-tasks'
  | 'github-integrations'
  | 'synchronisation-logs'
  | 'system-health-infra'
  | 'security-audit-logs'
  | 'settings';
