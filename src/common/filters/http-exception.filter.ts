import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
} from '@nestjs/common';
import { Response } from 'express';
import { ResponseUtil } from '../utils/response.util';

interface ExceptionResponse {
  message?: string | string[];
  error?: string;
}

@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const status = exception.getStatus();
    const exceptionResponse = exception.getResponse() as ExceptionResponse;

    let message = '请求失败';
    let data: unknown = null;

    if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
      if ('message' in exceptionResponse && exceptionResponse.message) {
        message = Array.isArray(exceptionResponse.message)
          ? exceptionResponse.message[0]
          : exceptionResponse.message;
      }
      if ('error' in exceptionResponse && exceptionResponse.error) {
        data = {
          error: exceptionResponse.error,
          statusCode: status,
        };
      }
    }

    // 根据状态码设置不同的错误消息
    switch (status) {
      case 400:
        message = message || '请求参数错误';
        break;
      case 401:
        message = message || '未授权访问';
        break;
      case 403:
        message = message || '权限不足';
        break;
      case 404:
        message = message || '资源不存在';
        break;
      case 409:
        message = message || '资源冲突';
        break;
      case 500:
        message = message || '服务器内部错误';
        break;
      default:
        message = message || '请求失败';
    }

    const errorResponse = ResponseUtil.error(message, '1', data);

    response.status(status).json(errorResponse);
  }
}
