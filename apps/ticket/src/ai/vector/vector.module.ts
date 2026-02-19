import { Module, Provider } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { PGVectorStore } from '@langchain/community/vectorstores/pgvector';
import { OpenAIEmbeddings } from '@langchain/openai';
import { Pool } from 'pg';

export const POSTGRES_POOL = 'POSTGRES_POOL';
export const VECTOR_STORE = 'VECTOR_STORE';

const vectorStoreProvider: Provider = {
    provide: VECTOR_STORE,
    useFactory: (pool: Pool) => {
        return new PGVectorStore(new OpenAIEmbeddings(), {
            pool,
            tableName: 'embeddings'
        });
    },
    inject: [POSTGRES_POOL]
};

const postgresPoolProvider: Provider = {
    provide: POSTGRES_POOL,
    useFactory: (configService: ConfigService) => {
        return new Pool({
            connectionString: configService.get<string>('DATABASE_URL')
        });
    },
    inject: [ConfigService]
};

@Module({
    imports: [ConfigModule],
    providers: [postgresPoolProvider, vectorStoreProvider],
    exports: [POSTGRES_POOL, VECTOR_STORE]
})
export class VectorModule {}
