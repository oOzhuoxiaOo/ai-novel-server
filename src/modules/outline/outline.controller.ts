import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  UseGuards,
  Request,
  Logger,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { OutlineService } from './outline.service';
import { CreateOutlineDto } from './dto/create-outline.dto';
import { GenerateChapterDto } from './dto/generate-chapter.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';

@Controller('outlines')
@UseGuards(JwtAuthGuard)
export class OutlineController {
  private readonly logger = new Logger(OutlineController.name);

  constructor(private readonly outlineService: OutlineService) {}

  /**
   * 创建目录
   */
  @Post()
  async createOutline(
    @Body() createOutlineDto: CreateOutlineDto,
    @Request() req,
  ) {
    return await this.outlineService.createOutline(
      createOutlineDto,
      req.user.id,
    );
  }

  /**
   * 生成目录大纲
   */
  @Post(':id/generate')
  async generateOutline(@Param('id') id: string, @Request() req) {
    this.logger.log(`收到生成目录请求，ID: ${id}, 用户: ${req.user.username}`);
    return await this.outlineService.generateOutline(id, req.user.id);
  }

  /**
   * 生成章节内容（流式）
   */
  @Post(':outlineId/chapters/:chapterId/generate')
  async generateChapter(
    @Param('outlineId') outlineId: string,
    @Param('chapterId') chapterId: string,
    @Body() generateChapterDto: GenerateChapterDto,
    @Request() req,
    @Res() res: Response,
  ) {
    // 设置 SSE 头
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Cache-Control',
    });

    try {
      this.logger.log(
        `开始流式生成章节，目录ID: ${outlineId}, 章节ID: ${chapterId}`,
      );

      // 发送开始事件
      res.write(
        `data: ${JSON.stringify({ type: 'start', message: '开始生成章节内容...' })}\n\n`,
      );

      // 不等待结果，让流式输出实时进行
      this.outlineService
        .generateChapterStream(
          outlineId,
          chapterId,
          generateChapterDto,
          req.user.id,
          (data) => {
            // 发送进度数据
            res.write(`data: ${JSON.stringify(data)}\n\n`);

            // 如果是完成事件，关闭连接
            if (data.type === 'complete') {
              res.end();
            }
          },
        )
        .catch((error) => {
          this.logger.error('流式生成章节失败:', error);
          // 发送错误事件
          res.write(
            `data: ${JSON.stringify({ type: 'error', message: error.message })}\n\n`,
          );
          res.end();
        });
    } catch (error) {
      this.logger.error('流式生成章节失败:', error);
      // 发送错误事件
      res.write(
        `data: ${JSON.stringify({ type: 'error', message: error.message })}\n\n`,
      );
      res.end();
    }
  }

  /**
   * 批量生成章节内容
   */
  @Post(':outlineId/chapters/batch-generate')
  async batchGenerateChapters(
    @Param('outlineId') outlineId: string,
    @Body() generateChapterDto: GenerateChapterDto,
    @Request() req,
  ) {
    return await this.outlineService.batchGenerateChapters(
      outlineId,
      generateChapterDto,
      req.user.id,
    );
  }

  /**
   * 获取用户的所有目录
   */
  @Get()
  async getUserOutlines(@Request() req) {
    return await this.outlineService.getUserOutlines(req.user.id);
  }

  /**
   * 获取目录详情
   */
  @Get(':id')
  async getOutlineById(@Param('id') id: string, @Request() req) {
    return await this.outlineService.getOutlineById(id, req.user.id);
  }

  /**
   * 获取章节详情
   */
  @Get('chapters/:id')
  async getChapterById(@Param('id') id: string, @Request() req) {
    return await this.outlineService.getChapterById(id, req.user.id);
  }

  /**
   * 获取可用 AI 模型列表
   */
  @Get('models')
  async getAvailableModels(@Request() req) {
    const aiService = this.outlineService['aiService'];
    return aiService.getAvailableModels();
  }

  /**
   * 测试 AI 服务连接
   */
  @Get('test/ai-connection')
  async testAiConnection(@Request() req) {
    const aiService = this.outlineService['aiService'];

    const results = {
      networkTest: await aiService.testNetworkConnection(),
      aiHealth: await aiService.checkHealth(),
      availableModels: aiService.getAvailableModels(),
      timestamp: new Date().toISOString(),
    };

    return results;
  }

  /**
   * 删除目录
   */
  @Delete(':id')
  async deleteOutline(@Param('id') id: string, @Request() req) {
    return await this.outlineService.deleteOutline(id, req.user.id);
  }
}
