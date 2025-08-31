import {
  IsString,
  IsNotEmpty,
  IsNumber,
  Min,
  Max,
  IsOptional,
} from 'class-validator';

export class CreateOutlineDto {
  @IsString()
  @IsNotEmpty({ message: '标题不能为空' })
  title: string;

  @IsString()
  @IsNotEmpty({ message: '类型不能为空' })
  genre: string;

  @IsString()
  @IsNotEmpty({ message: '简介不能为空' })
  description: string;

  @IsNumber()
  @Min(1000, { message: '目标字数不能少于1000字' })
  @Max(1000000, { message: '目标字数不能超过100万字' })
  targetLength: number;

  @IsString()
  @IsOptional()
  model?: string;
}
