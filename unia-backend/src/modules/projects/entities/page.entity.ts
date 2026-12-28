import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

// One discovered page in the application map.
@Entity({ name: 'pages' })
export class PageEntry {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ name: 'environment_id', type: 'uuid' }) environmentId: string;
  @Column({ type: 'text' }) path: string;
  @Column({ type: 'text', default: '' }) title: string;
  @Column({ type: 'text' }) module: string;
  // Set when a person moved the page, so the next discovery keeps their choice.
  @Column({ name: 'module_locked', type: 'boolean', default: false }) moduleLocked: boolean;
  @Column({ type: 'boolean', default: false }) excluded: boolean;
  @Column({ name: 'first_seen_at', type: 'timestamptz' }) firstSeenAt: Date;
  @Column({ name: 'last_seen_at', type: 'timestamptz' }) lastSeenAt: Date;
}
