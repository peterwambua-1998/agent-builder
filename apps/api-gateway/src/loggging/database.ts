import {
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pool, PoolClient, QueryResult, QueryResultRow } from 'pg';

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private pool: Pool;

  constructor(private readonly configService: ConfigService) {}

  async onModuleInit() {
    this.pool = new Pool({
      host: this.configService.get<string>('DB_HOST', 'localhost'),
      port: this.configService.get<number>('DB_PORT', 5432),
      database: this.configService.get<string>('DB_NAME', 'logs_service'),
      user: this.configService.get<string>('DB_USER', 'postgres'),
      password: this.configService.get<string>('DB_PASSWORD', '1286'),
      max: this.configService.get<number>('DB_POOL_MAX', 20),
      idleTimeoutMillis: this.configService.get<number>(
        'DB_IDLE_TIMEOUT',
        30000,
      ),
      connectionTimeoutMillis: this.configService.get<number>(
        'DB_CONNECTION_TIMEOUT',
        2000,
      ),
    });

    this.pool.on('error', (err) => {
      console.error(
        '[DatabaseService] Unexpected error on idle client',
        err,
      );
    });

    // Create tables if they don't exist
    await this.initializeTables();
  }

  private async initializeTables() {
    try {
      await this.pool.query(`
        CREATE TABLE IF NOT EXISTS application_logs (
          id SERIAL PRIMARY KEY,
          level VARCHAR(10) NOT NULL,
          message TEXT NOT NULL,
          context VARCHAR(100),
          timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          metadata JSONB,
          ip VARCHAR(45),
          user_agent TEXT,
          request_id VARCHAR(100),
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );

        CREATE INDEX IF NOT EXISTS idx_logs_level ON application_logs(level);
        CREATE INDEX IF NOT EXISTS idx_logs_context ON application_logs(context);
        CREATE INDEX IF NOT EXISTS idx_logs_timestamp ON application_logs(timestamp DESC);
        CREATE INDEX IF NOT EXISTS idx_logs_created_at ON application_logs(created_at DESC);
      `);
      
      console.log('[DatabaseService] ✓ Tables initialized successfully');
    } catch (error) {
      console.error('[DatabaseService] ✗ Failed to initialize tables:', error);
      throw error;
    }
  }

  async onModuleDestroy() {
    if (this.pool) {
      await this.pool.end();
    }
  }

async query<T extends QueryResultRow = any>(
  sql: string,
  params?: any[],
): Promise<QueryResult<T>> {
  return this.pool.query<T>(sql, params);
}

  async getClient(): Promise<PoolClient> {
    return this.pool.connect();
  }

  getPool(): Pool {
    return this.pool;
  }
}