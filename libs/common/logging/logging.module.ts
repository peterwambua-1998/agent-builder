// // apps/libs/shared/src/logging/logging.module.ts
// import { Module, Global } from '@nestjs/common';
// import { ConfigModule } from '@nestjs/config';
// import { DatabaseService } from './database.service';
// import { LoggerService } from './logger.service';
// import { LoggingInterceptor } from './logging.interceptor';

// @Global() // Make it global so it's available everywhere
// @Module({
//   imports: [ConfigModule],
//   providers: [DatabaseService, LoggerService, LoggingInterceptor],
//   exports: [DatabaseService, LoggerService, LoggingInterceptor],
// })
// export class SharedLoggingModule {}