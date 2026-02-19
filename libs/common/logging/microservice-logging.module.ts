// apps/libs/shared/src/logging/microservice-logging.module.ts
import { Module, Global } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { MicroserviceLoggerService } from './microservice-logger.service';
import { GlobalLoggingInterceptor } from './global-logging.interceptor';

@Global()
@Module({
  imports: [ConfigModule],
  providers: [
    MicroserviceLoggerService,
    {
      provide: APP_INTERCEPTOR,
      useClass: GlobalLoggingInterceptor,
    },
  ],
  exports: [MicroserviceLoggerService],
})
export class MicroserviceLoggingModule {}