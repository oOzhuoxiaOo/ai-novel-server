import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { User } from '../../../users/entities/user.entity';
import { Chapter } from './chapter.entity';

@Entity('outlines')
export class Outline {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 255 })
  title: string;

  @Column({ length: 100 })
  genre: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ name: 'target_length' })
  targetLength: number;

  @Column({ length: 100, nullable: true })
  model: string; // 指定使用的 AI 模型

  @Column({ type: 'json', nullable: true })
  outlineData: any; // 存储 AI 生成的目录数据

  @Column({ name: 'total_chapters', default: 0 })
  totalChapters: number;

  @Column({ name: 'estimated_total_words', default: 0 })
  estimatedTotalWords: number;

  @Column({
    name: 'status',
    type: 'enum',
    enum: ['draft', 'generating', 'completed', 'failed'],
    default: 'draft',
  })
  status: 'draft' | 'generating' | 'completed' | 'failed';

  @Column({ name: 'ai_tokens_used', default: 0 })
  aiTokensUsed: number;

  @Column({ name: 'ai_model_used', length: 100, nullable: true })
  aiModelUsed: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'user_id' })
  userId: string;

  @OneToMany(() => Chapter, (chapter) => chapter.outline, {
    cascade: true,
  })
  chapters: Chapter[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
