import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Novel } from './entities/novel.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Novel])],
  exports: [TypeOrmModule],
})
export class NovelsModule {}
