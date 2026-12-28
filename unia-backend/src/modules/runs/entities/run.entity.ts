import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Application } from '@/modules/applications/entities/application.entity';
import { RUN_STATE, type RunState } from '@/modules/runs/constants/run-state';

@Entity({ name: 'runs', schema: 'public' })
@Index('idx_runs_application_started', ['applicationId', 'startedAt'])
export class Run {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'application_id', type: 'uuid' })
  applicationId: string;

  @ManyToOne(() => Application, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'application_id' })
  application?: Application;

  @Column({ name: 'start_url', type: 'text' })
  startUrl: string;

  @Column({ name: 'max_pages', type: 'int' })
  maxPages: number;

  @Column({ name: 'max_depth', type: 'int' })
  maxDepth: number;

  @Column({ type: 'text', default: RUN_STATE.RUNNING })
  state: RunState;

  // Null until the operator picks modules.
  @Column({ name: 'selected_modules', type: 'text', array: true, nullable: true })
  selectedModules: string[] | null;

  @Column({ name: 'pages_checked', type: 'int', default: 0 })
  pagesChecked: number;

  @Column({ type: 'int', default: 0 })
  passed: number;

  @Column({ type: 'int', default: 0 })
  failed: number;

  @Column({ type: 'int', default: 0 })
  skipped: number;

  @Column({ type: 'text', nullable: true })
  error: string | null;

  @CreateDateColumn({ name: 'started_at', type: 'timestamptz' })
  startedAt: Date;

  @Column({ name: 'finished_at', type: 'timestamptz', nullable: true })
  finishedAt: Date | null;
}
