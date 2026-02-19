import { PostgresSaver } from '@langchain/langgraph-checkpoint-postgres';
import { Provider } from '@nestjs/common';
import { Pool } from 'pg';

export const POSTGRES_POOL = 'POSTGRES_POOL';

/*
export const PostgresPoolProvider: Provider = {
    provide: POSTGRES_POOL,
    useFactory: async () => {
        const dbUrl = process.env.DATABASE_URL || 'postgresql://postgres:1286@localhost:5432/embedding_service';
        const pool = new Pool({

            connectionString: dbUrl,
            max: 20,
            idleTimeoutMillis: 30000,
            connectionTimeoutMillis: 2000,

        });

        let checkpointer = new PostgresSaver(pool);
        await checkpointer.setup();
        return checkpointer;
    },
};*/


export const PostgresPoolProvider: Provider = {
    provide: POSTGRES_POOL,
    useFactory: async () => {
        // Direct configuration instead of using .env
        const pool = new Pool({
            host: 'localhost',
            port: 5432,
            user: 'postgres',
            password: '1286', // Update with your actual password
            database: 'embedding_service', // Database name
            max: 500,
            idleTimeoutMillis: 30000,
            connectionTimeoutMillis: 2000,
            application_name: 'embedding_service'
        });

        const checkpointer = new PostgresSaver(pool);
        await checkpointer.setup();

        console.log('Knowledge Base Postgres pool connected...');
        return checkpointer;
    }
};
