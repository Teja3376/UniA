import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity({ name: 'schedules' })
export class Schedule {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ name: 'project_id', type: 'uuid' }) projectId: string;
  @Column({ name: 'environment_id', type: 'uuid' }) environmentId: string;
  @Column({ name: 'suite_id', type: 'uuid', nullable: true }) suiteId: string | null;
  @Column({ type: 'text' }) name: string;
  @Column({ type: 'text' }) frequency: 'daily' | 'weekly';
  // 0 = Sunday. Used only by weekly schedules.
  @Column({ type: 'int', default: 1 }) weekday: number;
  @Column({ name: 'time_of_day', type: 'time' }) timeOfDay: string;
  @Column({ type: 'text' }) timezone: string;
  @Column({ type: 'boolean', default: true }) enabled: boolean;
  @Column({ name: 'next_run_at', type: 'timestamptz', nullable: true }) nextRunAt: Date | null;
  @Column({ name: 'last_run_id', type: 'uuid', nullable: true }) lastRunId: string | null;
  @Column({ name: 'last_error', type: 'text', nullable: true }) lastError: string | null;
  @Column({ name: 'created_by', type: 'text' }) createdBy: string;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt: Date;
}
