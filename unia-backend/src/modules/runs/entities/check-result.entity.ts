import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type { CheckKind } from '@/common/constants/check-kind';
import type { CheckStatus } from '@/common/constants/check-status';
import type { Viewport } from '@/common/constants/viewport';
import type { Classification, Evidence } from '@/common/dto/check-result.dto';
import { Run } from '@/modules/runs/entities/run.entity';

@Entity({ name: 'check_results', schema: 'public' })
@Index('idx_check_results_run_status', ['runId', 'status'])
@Index('idx_check_results_run_module', ['runId', 'module'])
export class CheckResult {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'run_id', type: 'uuid' })
  runId: string;

  @ManyToOne(() => Run, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'run_id' })
  run?: Run;

  // See moduleOf() in the crawler rules; a person can also move a page to another module.
  @Column({ type: 'text' })
  module: string;

  @Column({ type: 'text' })
  url: string;

  @Column({ type: 'text' })
  kind: CheckKind;

  @Column({ type: 'text' })
  name: string;

  @Column({ type: 'text' })
  viewport: Viewport;

  @Column({ type: 'text' })
  status: CheckStatus;

  @Column({ type: 'text' })
  expected: string;

  @Column({ type: 'text' })
  actual: string;

  // File name inside the run's shots/ folder.
  @Column({ type: 'text', nullable: true })
  screenshot: string | null;

  // Likely cause of a failure, from fixed rules (see classify()).
  @Column({ type: 'text', nullable: true })
  classification: Classification | null;

  @Column({ type: 'jsonb', nullable: true })
  evidence: Evidence | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
