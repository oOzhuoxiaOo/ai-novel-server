import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';

export enum NovelStatus {
  DRAFT = 'draft',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  PAUSED = 'paused',
}

export enum NovelType {
  FANTASY = 'fantasy',
  URBAN = 'urban',
  SCIENCE_FICTION = 'science_fiction',
  ROMANCE = 'romance',
  MYSTERY = 'mystery',
  HISTORICAL = 'historical',
  OTHER = 'other',
}

@Entity('novels')
export class Novel {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 200 })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({
    type: 'enum',
    enum: NovelType,
    default: NovelType.OTHER,
  })
  type: NovelType;

  @Column({
    type: 'enum',
    enum: NovelStatus,
    default: NovelStatus.DRAFT,
  })
  status: NovelStatus;

  @Column({ length: 100, nullable: true })
  genre: string;

  @Column({ length: 100, nullable: true })
  style: string;

  @Column({ default: 0 })
  wordCount: number;

  @Column({ default: 0 })
  chapterCount: number;

  @Column({ default: false })
  isPublic: boolean;

  @Column({ default: 0 })
  viewCount: number;

  @Column({ default: 0 })
  likeCount: number;

  @Column({ default: 0 })
  favoriteCount: number;

  @ManyToOne(() => User, (user) => user.novels)
  @JoinColumn({ name: 'author_id' })
  author: User;

  @Column()
  authorId: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
