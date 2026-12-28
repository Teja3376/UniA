import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

// One tested website, identified by its origin (scheme + host + port).
@Entity({ name: 'applications', schema: 'public' })
export class Application {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'text', unique: true })
  origin: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
