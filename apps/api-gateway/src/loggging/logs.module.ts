// // apps/api-gateway/src/logs/logs.module.ts
// import { Module } from '@nestjs/common';
// import { ConfigModule } from '@nestjs/config';
// import { LogsController } from './logs.controller';
// import { LogsIngestionController } from './logs-ingestion.controller';
// import { LoggerService } from './logs.service';
// import { LoggingInterceptor } from './logging.service.interceptor';
// import { LogsGateway } from './logs.gateway';
// import { DatabaseService } from './database';
// import { APP_INTERCEPTOR } from '@nestjs/core';

// @Module({
//   imports: [ConfigModule],
//   providers: [
//     DatabaseService,
//     LoggerService,
//     LogsGateway,
//     {
//       provide: APP_INTERCEPTOR,
//       useClass: LoggingInterceptor,
//     },
//   ],
//   controllers: [
//     LogsController,
//     LogsIngestionController, // Add this
//   ],
//   exports: [LoggerService, DatabaseService],
// })
// export class LoggingModule {}