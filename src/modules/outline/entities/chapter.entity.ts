import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '../../../users/entities/user.entity';
import { Outline } from './outline.entity';

@Entity('chapters')
export class Chapter {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'chapter_number' })
  chapterNumber: number;

  @Column({ length: 255 })
  title: string;

  @Column({ type: 'text', nullable: true })
  summary: string;

  @Column({ type: 'text', nullable: true })
  content: string;

  @Column({ name: 'word_count', default: 0 })
  wordCount: number;

  @Column({ name: 'target_length' })
  targetLength: number;

  @Column({
    name: 'status',
    type: 'enum',
    enum: ['pending', 'generating', 'completed', 'failed'],
    default: 'pending',
  })
  status: 'pending' | 'generating' | 'completed' | 'failed';

  @Column({ name: 'ai_tokens_used', default: 0 })
  aiTokensUsed: number;

  @Column({ name: 'ai_model_used', length: 100, nullable: true })
  aiModelUsed: string;

  @Column({ name: 'generation_time', type: 'int', default: 0 })
  generationTime: number; // 生成耗时（毫秒）

  @ManyToOne(() => Outline, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'outline_id' })
  outline: Outline;

  @Column({ name: 'outline_id' })
  outlineId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'user_id' })
  userId: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
