// apps/api-gateway/src/logs/logs.service.ts
import { Injectable } from '@nestjs/common';
import { DatabaseService } from './database';

interface SearchLogsDto {
  limit?: number;
  level?: string;
  context?: string;
  message?: string;
  startDate?: Date;
  endDate?: Date;
}

@Injectable()
export class LoggerService {
  constructor(private readonly databaseService: DatabaseService) {}

  async log(
    level: string,
    message: string,
    context?: string,
    metadata?: any,
  ): Promise<any> {
    try {
      const result = await this.databaseService.query(
        `INSERT INTO application_logs (level, message, context, metadata, timestamp)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [
          level,
          message,
          context || 'Application',
          metadata ? JSON.stringify(metadata) : null,
          new Date(),
        ]
      );

      return result.rows[0];
    } catch (error) {
      console.error('Failed to save log:', error);
      throw error;
    }
  }

  async getLogs(
    limit = 100,
    level?: string,
    context?: string,
    search?: string,
    startDate?: Date,
    endDate?: Date,
  ): Promise<any[]> {
    try {
      let query = 'SELECT * FROM application_logs WHERE 1=1';
      const params: any[] = [];
      let paramIndex = 1;

      if (level) {
        query += ` AND level = $${paramIndex}`;
        params.push(level);
        paramIndex++;
      }

      if (context) {
        query += ` AND context = $${paramIndex}`;
        params.push(context);
        paramIndex++;
      }

      if (search) {
        query += ` AND message ILIKE $${paramIndex}`;
        params.push(`%${search}%`);
        paramIndex++;
      }

      if (startDate) {
        query += ` AND timestamp >= $${paramIndex}`;
        params.push(startDate);
        paramIndex++;
      }

      if (endDate) {
        query += ` AND timestamp <= $${paramIndex}`;
        params.push(endDate);
        paramIndex++;
      }

      query += ` ORDER BY timestamp DESC LIMIT $${paramIndex}`;
      params.push(limit);

      const result = await this.databaseService.query(query, params);
      return result.rows;
    } catch (error) {
      console.error('Failed to fetch logs:', error);
      throw error;
    }
  }

  async searchLogs(dto: SearchLogsDto): Promise<any[]> {
    return this.getLogs(
      dto.limit,
      dto.level,
      dto.context,
      dto.message,
      dto.startDate,
      dto.endDate,
    );
  }

  async getLogStats(): Promise<any> {
    try {
      const result = await this.databaseService.query(`
        SELECT 
          COUNT(*) as total,
          COUNT(*) FILTER (WHERE level = 'error') as error,
          COUNT(*) FILTER (WHERE level = 'warn') as warn,
          COUNT(*) FILTER (WHERE level = 'info') as info,
          COUNT(*) FILTER (WHERE level = 'debug') as debug
        FROM application_logs
        WHERE timestamp > NOW() - INTERVAL '24 hours'
      `);

      return result.rows[0];
    } catch (error) {
      console.error('Failed to fetch log stats:', error);
      throw error;
    }
  }

  async getLogsFromToday(): Promise<number> {
    try {
      const result = await this.databaseService.query(`
        SELECT COUNT(*) as count
        FROM application_logs
        WHERE DATE(timestamp) = CURRENT_DATE
      `);

      return parseInt(result.rows[0].count);
    } catch (error) {
      console.error('Failed to fetch today logs:', error);
      return 0;
    }
  }

  async getContexts(): Promise<string[]> {
    try {
      const result = await this.databaseService.query(`
        SELECT DISTINCT context 
        FROM application_logs 
        WHERE context IS NOT NULL 
        ORDER BY context
      `);

      return result.rows.map((row) => row.context);
    } catch (error) {
      console.error('Failed to fetch contexts:', error);
      return [];
    }
  }

  async clearOldLogs(olderThanDays: number): Promise<{ count: number }> {
    try {
      const result = await this.databaseService.query(
        `DELETE FROM application_logs 
         WHERE timestamp < NOW() - INTERVAL '${olderThanDays} days'
         RETURNING id`
      );

      return { count: result.rowCount || 0 };
    } catch (error) {
      console.error('Failed to clear old logs:', error);
      throw error;
    }
  }
}