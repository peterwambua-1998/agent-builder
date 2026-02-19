
// // ============================================
// // apps/libs/shared/src/patterns/logs.patterns.ts
// // ============================================
// export const LOGS_PATTERNS = {
//   LOGS_GET: 'logs.get',
//   LOGS_GET_SOURCES: 'logs.get_sources',
//   LOGS_DOWNLOAD: 'logs.download',
// } as const;

// // ============================================
// // apps/logs-service/src/dto/logs.dto.ts
// // ============================================
// import { IsOptional, IsNumber, IsString, IsIn } from 'class-validator';

// export class GetLogsDto {
//   @IsOptional()
//   @IsNumber()
//   lines?: number;

//   @IsOptional()
//   @IsString()
//   @IsIn(['error', 'warn', 'info', 'debug', 'verbose'])
//   level?: string;

//   @IsOptional()
//   @IsString()
//   source?: string;
// }

// export class DownloadLogsDto {
//   @IsOptional()
//   @IsString()
//   source?: string;
// }