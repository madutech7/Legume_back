import { Injectable, NestInterceptor, ExecutionContext, CallHandler, Logger } from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Request, Response } from 'express';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest<Request>();
    const response = context.switchToHttp().getResponse<Response>();
    const { method, url, ip } = request;
    const userAgent = request.get('user-agent') || '';
    const start = Date.now();

    return next.handle().pipe(
      tap({
        next: () => {
          const elapsed = Date.now() - start;
          this.logger.log(
            `${method} ${url} ${response.statusCode} +${elapsed}ms — ${ip} "${userAgent}"`,
          );
        },
        error: (err) => {
          const elapsed = Date.now() - start;
          this.logger.warn(
            `${method} ${url} ${err.status || 500} +${elapsed}ms — ${ip}`,
          );
        },
      }),
    );
  }
}
