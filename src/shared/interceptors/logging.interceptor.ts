import { CallHandler, ExecutionContext, Injectable, Logger, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest();
    const response = context.switchToHttp().getResponse();
    const { method, originalUrl } = request;
    const start = Date.now();

    this.logger.log(`--> ${method} ${originalUrl}`);


    const originalJson = response.json.bind(response);
    response.json = (body: unknown) => {
      this.logger.log(`<-- ${method} ${originalUrl} ${response.statusCode} +${Date.now() - start}ms ${JSON.stringify(body)}`);
      return originalJson(body);
    };

    return next.handle();
  }
}
