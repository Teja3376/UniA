import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn, VersionColumn } from 'typeorm';
import type { Priority, TestStep } from '@/modules/projects/constants/project.constants';

@Entity({ name: 'test_cases' })
export class TestCase {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ name: 'suite_id', type: 'uuid' }) suiteId: string;
  @Column({ type: 'text' }) name: string;
  @Column({ type: 'text', default: '' }) description: string;
  @Column({ type: 'text', default: 'medium' }) priority: Priority;
  @Column({ type: 'boolean', default: true }) enabled: boolean;
  @Column({ type: 'jsonb' }) steps: TestStep[];
  @VersionColumn() version: number;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updatedAt: Date;
}
