import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import type { CheckKind } from '@/modules/runs/constants/check-kind';

// Saved coverage: automatic checks on some modules, plus test cases.
@Entity({ name: 'test_suites' })
export class TestSuite {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ name: 'project_id', type: 'uuid' }) projectId: string;
  @Column({ type: 'text' }) name: string;
  @Column({ type: 'text', default: '' }) description: string;
  // Empty means the suite runs only its test cases.
  @Column({ type: 'text', array: true, default: '{}' }) kinds: CheckKind[];
  // Empty means every module.
  @Column({ type: 'text', array: true, default: '{}' }) modules: string[];
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updatedAt: Date;
}
