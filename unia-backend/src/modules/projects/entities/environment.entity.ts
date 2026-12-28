import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';
import type { EnvironmentType, SafetyMode } from '@/modules/projects/constants/project.constants';

// One deployment of a project.
@Entity({ name: 'environments' })
export class Environment {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ name: 'project_id', type: 'uuid' }) projectId: string;
  @Column({ type: 'text' }) name: string;
  @Column({ type: 'text' }) type: EnvironmentType;
  @Column({ name: 'base_url', type: 'text' }) baseUrl: string;
  @Column({ type: 'text', default: 'inspect' }) safety: SafetyMode;
  @Column({ name: 'excluded_paths', type: 'text', array: true, default: '{}' }) excludedPaths: string[];
  @Column({ name: 'max_pages', type: 'int', default: 25 }) maxPages: number;
  @Column({ name: 'max_depth', type: 'int', default: 3 }) maxDepth: number;
  // Never selected by default, so it cannot end up in a response by accident.
  @Column({ name: 'login_encrypted', type: 'text', nullable: true, select: false }) loginEncrypted?: string | null;
  // Who confirmed they may test this address, and when.
  @Column({ name: 'authorized_by', type: 'text', nullable: true }) authorizedBy: string | null;
  @Column({ name: 'authorized_at', type: 'timestamptz', nullable: true }) authorizedAt: Date | null;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt: Date;
}
