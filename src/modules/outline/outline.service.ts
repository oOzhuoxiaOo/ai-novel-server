import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Outline } from './entities/outline.entity';
import { Chapter } from './entities/chapter.entity';
import { CreateOutlineDto } from './dto/create-outline.dto';
import { GenerateChapterDto } from './dto/generate-chapter.dto';
import {
  AiService,
  GenerateOutlineRequest,
  GenerateChapterRequest,
} from '../ai/ai.service';

@Injectable()
export class OutlineService {
  private readonly logger = new Logger(OutlineService.name);

  constructor(
    @InjectRepository(Outline)
    private outlineRepository: Repository<Outline>,
    @InjectRepository(Chapter)
    private chapterRepository: Repository<Chapter>,
    private aiService: AiService,
  ) {}

  /**
   * 创建目录
   */
  async createOutline(
    createOutlineDto: CreateOutlineDto,
    userId: string,
  ): Promise<Outline> {
    this.logger.log(`开始创建目录，用户ID: ${userId}`);
    this.logger.log(
      `创建目录参数: ${JSON.stringify(createOutlineDto, null, 2)}`,
    );

    const outline = this.outlineRepository.create({
      ...createOutlineDto,
      userId,
      status: 'draft',
    });

    this.logger.log(`创建的目录对象: ${JSON.stringify(outline, null, 2)}`);

    const savedOutline = await this.outlineRepository.save(outline);
    this.logger.log(`目录保存成功，ID: ${savedOutline.id}`);
    this.logger.log(
      `保存后的目录数据: ${JSON.stringify(savedOutline, null, 2)}`,
    );

    return savedOutline;
  }

  /**
   * 生成目录大纲
   */
  async generateOutline(outlineId: string, userId: string): Promise<Outline> {
    this.logger.log(`开始生成目录，ID: ${outlineId}, 用户ID: ${userId}`);

    const outline = await this.outlineRepository.findOne({
      where: { id: outlineId, userId },
    });

    if (!outline) {
      this.logger.error(`目录不存在: ${outlineId}`);
      throw new NotFoundException('目录不存在');
    }

    if (outline.status === 'generating') {
      this.logger.warn(`目录正在生成中: ${outlineId}`);
      throw new BadRequestException('目录正在生成中，请稍后重试');
    }

    try {
      this.logger.log(`找到目录: ${outline.title}`);
      this.logger.log(
        `目录信息: 类型=${outline.genre}, 目标字数=${outline.targetLength}`,
      );

      // 更新状态为生成中
      this.logger.log('更新状态为生成中...');
      outline.status = 'generating';
      await this.outlineRepository.save(outline);

      // 调用 AI 生成目录
      const aiRequest: GenerateOutlineRequest = {
        title: outline.title,
        genre: outline.genre,
        description: outline.description,
        targetLength: outline.targetLength,
        model: outline.model, // 传递模型参数
      };

      this.logger.log(`AI 请求参数: ${JSON.stringify(aiRequest, null, 2)}`);
      this.logger.log(`使用的模型: ${outline.model || '默认模型'}`);
      this.logger.log('调用 AI 服务生成目录...');
      const aiResponse = await this.aiService.generateOutline(aiRequest);

      this.logger.log('AI 服务返回结果，开始解析...');

      // 解析 AI 返回的 JSON 数据
      let outlineData;
      try {
        outlineData = JSON.parse(aiResponse.content);
        this.logger.log(`解析成功，总章节数: ${outlineData.totalChapters}`);
      } catch (error) {
        this.logger.error('解析 AI 响应失败:', error);
        this.logger.error(`原始内容: ${aiResponse.content.substring(0, 500)}`);
        throw new Error('AI 返回的目录格式错误');
      }

      // 更新目录信息
      this.logger.log('更新目录数据...');
      outline.outlineData = outlineData;
      outline.totalChapters = outlineData.totalChapters || 0;
      outline.estimatedTotalWords = outlineData.estimatedTotalWords || 0;
      outline.aiTokensUsed = aiResponse.tokens;
      outline.aiModelUsed = aiResponse.model;
      outline.status = 'completed';

      const savedOutline = await this.outlineRepository.save(outline);
      this.logger.log('目录数据保存成功');
      this.logger.log(
        `更新后的目录数据: ${JSON.stringify(savedOutline, null, 2)}`,
      );

      // 创建章节记录
      if (outlineData.outline && Array.isArray(outlineData.outline)) {
        this.logger.log(`创建 ${outlineData.outline.length} 个章节记录...`);
        const chapters = outlineData.outline.map(
          (chapterData: any, index: number) => {
            const chapter = this.chapterRepository.create({
              chapterNumber: chapterData.chapterNumber || index + 1,
              title: chapterData.title,
              summary: chapterData.summary,
              targetLength: chapterData.estimatedWords || 5000,
              status: 'pending',
              outlineId: outlineId,
              userId: userId,
            });
            this.logger.log(
              `创建章节 ${index + 1}: ${JSON.stringify(chapter, null, 2)}`,
            );
            return chapter;
          },
        );

        const savedChapters = await this.chapterRepository.save(chapters);
        this.logger.log(`章节记录创建完成，共 ${savedChapters.length} 个章节`);
        this.logger.log(
          `保存的章节数据: ${JSON.stringify(savedChapters, null, 2)}`,
        );
      }

      this.logger.log(`目录生成成功: ${outlineId}`);
      return savedOutline;
    } catch (error) {
      // 更新状态为失败
      outline.status = 'failed';
      await this.outlineRepository.save(outline);

      this.logger.error(`目录生成失败: ${outlineId}`, error);
      throw new Error(`目录生成失败: ${error.message}`);
    }
  }

  /**
   * 流式生成章节内容
   */
  async generateChapterStream(
    outlineId: string,
    chapterId: string,
    generateChapterDto: GenerateChapterDto,
    userId: string,
    onProgress: (data: any) => void,
  ): Promise<Chapter> {
    this.logger.log(
      `开始流式生成章节，目录ID: ${outlineId}, 章节ID: ${chapterId}`,
    );

    const outline = await this.outlineRepository.findOne({
      where: { id: outlineId, userId },
    });

    if (!outline) {
      throw new NotFoundException('目录不存在');
    }

    const chapter = await this.chapterRepository.findOne({
      where: { id: chapterId, outlineId, userId },
    });

    if (!chapter) {
      throw new NotFoundException('章节不存在');
    }

    if (chapter.status === 'generating') {
      throw new BadRequestException('章节正在生成中，请稍后重试');
    }

    try {
      // 更新状态为生成中
      chapter.status = 'generating';
      await this.chapterRepository.save(chapter);

      onProgress({ type: 'status', message: '章节状态已更新为生成中' });

      const startTime = Date.now();

      // 调用 AI 生成章节（流式）
      const aiRequest: GenerateChapterRequest = {
        outline: JSON.stringify(outline.outlineData),
        chapterTitle: generateChapterDto.chapterTitle,
        previousContent: generateChapterDto.previousContent,
        targetLength: generateChapterDto.targetLength,
        model: generateChapterDto.model,
      };

      onProgress({
        type: 'ai_call',
        message: '开始调用 AI 服务生成章节内容...',
      });

      const aiResponse = await this.aiService.generateChapterStream(
        aiRequest,
        (chunk) => {
          onProgress({ type: 'content_chunk', content: chunk });
        },
      );

      const endTime = Date.now();
      const generationTime = endTime - startTime;

      onProgress({
        type: 'ai_complete',
        message: 'AI 生成完成，正在保存数据...',
      });

      // 更新章节信息
      chapter.content = aiResponse.content;
      chapter.title = generateChapterDto.chapterTitle;
      chapter.wordCount = this.countWords(aiResponse.content);
      chapter.targetLength = generateChapterDto.targetLength;
      chapter.aiTokensUsed = aiResponse.tokens;
      chapter.aiModelUsed = aiResponse.model;
      chapter.generationTime = generationTime;
      chapter.status = 'completed';

      const savedChapter = await this.chapterRepository.save(chapter);

      onProgress({ type: 'save_complete', message: '章节数据保存完成' });

      // 发送完成事件
      onProgress({ type: 'complete', data: savedChapter });

      this.logger.log(`章节生成成功: ${chapterId}`);
      return savedChapter;
    } catch (error) {
      // 更新状态为失败
      chapter.status = 'failed';
      await this.chapterRepository.save(chapter);

      this.logger.error(`章节生成失败: ${chapterId}`, error);
      throw new Error(`章节生成失败: ${error.message}`);
    }
  }

  /**
   * 生成章节内容
   */
  async generateChapter(
    outlineId: string,
    chapterId: string,
    generateChapterDto: GenerateChapterDto,
    userId: string,
  ): Promise<Chapter> {
    const outline = await this.outlineRepository.findOne({
      where: { id: outlineId, userId },
    });

    if (!outline) {
      throw new NotFoundException('目录不存在');
    }

    const chapter = await this.chapterRepository.findOne({
      where: { id: chapterId, outlineId, userId },
    });

    if (!chapter) {
      throw new NotFoundException('章节不存在');
    }

    if (chapter.status === 'generating') {
      throw new BadRequestException('章节正在生成中，请稍后重试');
    }

    try {
      // 更新状态为生成中
      chapter.status = 'generating';
      await this.chapterRepository.save(chapter);

      const startTime = Date.now();

      // 调用 AI 生成章节
      const aiRequest: GenerateChapterRequest = {
        outline: JSON.stringify(outline.outlineData),
        chapterTitle: generateChapterDto.chapterTitle,
        previousContent: generateChapterDto.previousContent,
        targetLength: generateChapterDto.targetLength,
      };

      const aiResponse = await this.aiService.generateChapter(aiRequest);

      const endTime = Date.now();
      const generationTime = endTime - startTime;

      // 更新章节信息
      chapter.content = aiResponse.content;
      chapter.title = generateChapterDto.chapterTitle;
      chapter.wordCount = this.countWords(aiResponse.content);
      chapter.targetLength = generateChapterDto.targetLength;
      chapter.aiTokensUsed = aiResponse.tokens;
      chapter.aiModelUsed = aiResponse.model;
      chapter.generationTime = generationTime;
      chapter.status = 'completed';

      const savedChapter = await this.chapterRepository.save(chapter);

      this.logger.log(`章节生成成功: ${chapterId}`);
      return savedChapter;
    } catch (error) {
      // 更新状态为失败
      chapter.status = 'failed';
      await this.chapterRepository.save(chapter);

      this.logger.error(`章节生成失败: ${chapterId}`, error);
      throw new Error(`章节生成失败: ${error.message}`);
    }
  }

  /**
   * 获取用户的所有目录
   */
  async getUserOutlines(userId: string): Promise<Outline[]> {
    this.logger.log(`查询用户目录，用户ID: ${userId}`);

    const outlines = await this.outlineRepository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
      relations: ['chapters'],
    });

    this.logger.log(`查询到 ${outlines.length} 个目录`);
    this.logger.log(`目录列表: ${JSON.stringify(outlines, null, 2)}`);

    return outlines;
  }

  /**
   * 获取目录详情
   */
  async getOutlineById(outlineId: string, userId: string): Promise<Outline> {
    const outline = await this.outlineRepository.findOne({
      where: { id: outlineId, userId },
      relations: ['chapters'],
    });

    if (!outline) {
      throw new NotFoundException('目录不存在');
    }

    return outline;
  }

  /**
   * 获取章节详情
   */
  async getChapterById(chapterId: string, userId: string): Promise<Chapter> {
    const chapter = await this.chapterRepository.findOne({
      where: { id: chapterId, userId },
      relations: ['outline'],
    });

    if (!chapter) {
      throw new NotFoundException('章节不存在');
    }

    return chapter;
  }

  /**
   * 批量生成章节内容
   */
  async batchGenerateChapters(
    outlineId: string,
    generateChapterDto: GenerateChapterDto,
    userId: string,
  ): Promise<Chapter[]> {
    const outline = await this.outlineRepository.findOne({
      where: { id: outlineId, userId },
      relations: ['chapters'],
    });

    if (!outline) {
      throw new NotFoundException('目录不存在');
    }

    if (!outline.chapters || outline.chapters.length === 0) {
      throw new BadRequestException('目录中没有章节');
    }

    const results: Chapter[] = [];
    const pendingChapters = outline.chapters.filter(
      (chapter) => chapter.status === 'pending',
    );

    if (pendingChapters.length === 0) {
      throw new BadRequestException('没有待生成的章节');
    }

    // 逐个生成章节
    for (const chapter of pendingChapters) {
      try {
        const generatedChapter = await this.generateChapter(
          outlineId,
          chapter.id,
          generateChapterDto,
          userId,
        );
        results.push(generatedChapter);
      } catch (error) {
        this.logger.error(`批量生成章节失败: ${chapter.id}`, error);
        // 继续生成其他章节
      }
    }

    return results;
  }

  /**
   * 删除目录
   */
  async deleteOutline(outlineId: string, userId: string): Promise<void> {
    const result = await this.outlineRepository.delete({
      id: outlineId,
      userId,
    });

    if (result.affected === 0) {
      throw new NotFoundException('目录不存在');
    }
  }

  /**
   * 计算字数
   */
  private countWords(text: string): number {
    if (!text) return 0;
    // 简单的中文字符计数
    return text.replace(/\s+/g, '').length;
  }
}
