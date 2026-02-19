import { Module } from '@nestjs/common';
import { DatabaseService } from './database'; // or wherever it's located

@Module({
  providers: [DatabaseService],  // ← Move it here
  exports: [DatabaseService],     // ← Export it so other modules can use it
})
export class LoggingModule {}