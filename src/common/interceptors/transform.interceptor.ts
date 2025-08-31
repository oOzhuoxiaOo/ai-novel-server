import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface Response<T> {
  code: string;
  data: T;
  msg: string;
}

@Injectable()
export class TransformInterceptor<T>
  implements NestInterceptor<T, Response<T>>
{
  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<Response<T>> {
    return next.handle().pipe(
      map((data: unknown) => {
        // 如果已经是标准格式，直接返回
        if (
          data &&
          typeof data === 'object' &&
          data !== null &&
          'code' in data &&
          typeof (data as { code: unknown }).code === 'string'
        ) {
          return data as Response<T>;
        }

        // 转换为标准格式
        return {
          code: '0',
          data: data as T,
          msg: 'success',
        };
      }),
    );
  }
}
