import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { ResponseUtil } from './common/utils/response.util';

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    @InjectDataSource() private dataSource: DataSource,
  ) {}

  @Get()
  getHello() {
    const message = this.appService.getHello();
    return ResponseUtil.success(message, '获取欢迎信息成功');
  }

  @Get('health')
  async getHealth() {
    try {
      // 测试数据库连接
      await this.dataSource.query('SELECT 1');
      const healthData = {
        status: 'ok',
        database: 'connected',
        timestamp: new Date().toISOString(),
      };
      return ResponseUtil.success(healthData, '系统健康检查成功');
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      const errorData = {
        status: 'error',
        database: 'disconnected',
        error: errorMessage,
        timestamp: new Date().toISOString(),
      };
      return ResponseUtil.error('系统健康检查失败', '1', errorData);
    }
  }
}
