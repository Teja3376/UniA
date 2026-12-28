import type { RunState } from '@/modules/runs/types';
import type { Role } from '@/modules/workspace/types';

export type EnvironmentType = 'development' | 'staging' | 'production';

export type Safety = 'inspect' | 'interactive';

export interface Environment {
  id: string; projectId: string; name: string; type: EnvironmentType; baseUrl: string; safety: Safety; excludedPaths: string[];
  maxPages: number; maxDepth: number; hasLogin: boolean; authorizedBy: string; authorizedAt: string;
}

export interface LastRunInfo { id: string; state: RunState; passed: number; failed: number; skipped: number; createdAt: string }

export interface ProjectListItem {
  id: string; name: string; description: string; archivedAt: string | null; lastRun: LastRunInfo | null;
  environments: Pick<Environment, 'id' | 'name' | 'type' | 'baseUrl'>[];
}

export interface Project {
  id: string; name: string; description: string; archivedAt: string | null; organizationId: string; role: Role; environments: Environment[];
}

export interface PageEntry { id: string; path: string; title: string; module: string; excluded: boolean; lastSeenAt: string }
