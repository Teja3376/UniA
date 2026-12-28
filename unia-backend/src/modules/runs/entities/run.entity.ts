import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';
import type { SafetyMode } from '@/modules/projects/constants/project.constants';
import type { CheckKind } from '@/modules/runs/constants/check-kind';
import { RUN_STATE, type RunState } from '@/modules/runs/constants/run-state';

export type RunTrigger = 'manual' | 'schedule' | 'ci';

export interface ModuleInfo {
  name: string;
  pages: number;
  examples: string[];
}

// Fixed when the run is created, so later edits to the environment cannot change a queued run.
export interface RunConfig {
  kinds: CheckKind[];
  safety: SafetyMode;
  // null: ask the person who started it. []: every module.
  modules: string[] | null;
  excludedPaths: string[];
}

@Entity({ name: 'runs' })
@Index('idx_runs_project_started', ['projectId', 'startedAt'])
export class Run {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ name: 'project_id', type: 'uuid' }) projectId: string;
  @Column({ name: 'environment_id', type: 'uuid' }) environmentId: string;
  @Column({ name: 'suite_id', type: 'uuid', nullable: true }) suiteId: string | null;
  @Column({ type: 'text', default: 'manual' }) trigger: RunTrigger;
  @Column({ name: 'created_by', type: 'text', nullable: true }) createdBy: string | null;
  @Column({ name: 'commit_sha', type: 'text', nullable: true }) commitSha: string | null;
  @Column({ name: 'start_url', type: 'text' }) startUrl: string;
  @Column({ name: 'max_pages', type: 'int' }) maxPages: number;
  @Column({ name: 'max_depth', type: 'int' }) maxDepth: number;
  @Column({ type: 'jsonb', default: {} }) config: RunConfig;
  @Column({ type: 'text', default: RUN_STATE.QUEUED }) state: RunState;
  @Column({ name: 'selected_modules', type: 'text', array: true, nullable: true }) selectedModules: string[] | null;

  // Live progress, written by the worker that holds the run.
  @Column({ name: 'worker_id', type: 'text', nullable: true }) workerId: string | null;
  @Column({ name: 'heartbeat_at', type: 'timestamptz', nullable: true }) heartbeatAt: Date | null;
  @Column({ type: 'text', nullable: true }) current: string | null;
  @Column({ type: 'jsonb', nullable: true }) modules: ModuleInfo[] | null;
  @Column({ name: 'auth_page', type: 'text', nullable: true }) authPage: string | null;
  @Column({ name: 'pause_id', type: 'uuid', nullable: true }) pauseId: string | null;
  @Column({ name: 'pages_total', type: 'int', default: 0 }) pagesTotal: number;
  @Column({ name: 'pages_checked', type: 'int', default: 0 }) pagesChecked: number;
  @Column({ type: 'int', default: 0 }) passed: number;
  @Column({ type: 'int', default: 0 }) failed: number;
  @Column({ type: 'int', default: 0 }) skipped: number;

  @Column({ type: 'text', nullable: true }) error: string | null;
  // The run finished, but something around it did not (for example the report upload).
  @Column({ type: 'text', nullable: true }) warning: string | null;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt: Date;
  @Column({ name: 'started_at', type: 'timestamptz', nullable: true }) startedAt: Date | null;
  @Column({ name: 'finished_at', type: 'timestamptz', nullable: true }) finishedAt: Date | null;
}
