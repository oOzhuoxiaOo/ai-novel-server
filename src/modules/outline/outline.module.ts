import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OutlineController } from './outline.controller';
import { OutlineService } from './outline.service';
import { Outline } from './entities/outline.entity';
import { Chapter } from './entities/chapter.entity';
import { AiModule } from '../ai/ai.module';

@Module({
  imports: [TypeOrmModule.forFeature([Outline, Chapter]), AiModule],
  controllers: [OutlineController],
  providers: [OutlineService],
  exports: [OutlineService],
})
export class OutlineModule {}
