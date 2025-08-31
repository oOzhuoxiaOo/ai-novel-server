import {
  IsString,
  IsNotEmpty,
  IsNumber,
  Min,
  Max,
  IsOptional,
} from 'class-validator';

export class GenerateChapterDto {
  @IsString()
  @IsNotEmpty({ message: '章节标题不能为空' })
  chapterTitle: string;

  @IsNumber()
  @Min(500, { message: '目标字数不能少于500字' })
  @Max(10000, { message: '目标字数不能超过1万字' })
  targetLength: number;

  @IsString()
  @IsOptional()
  previousContent?: string;

  @IsString()
  @IsOptional()
  model?: string;
}
