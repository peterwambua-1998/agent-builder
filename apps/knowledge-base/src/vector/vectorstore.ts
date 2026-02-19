import {
    PGVectorStore,
    type DistanceStrategy
} from '@langchain/community/vectorstores/pgvector';
import { Provider, Injectable, OnModuleDestroy, Logger } from '@nestjs/common';
import { IntergrationService } from '../services/myModels';
import { Pool, PoolConfig } from 'pg';
import { HuggingFaceInferenceEmbeddings } from '@langchain/community/embeddings/hf';

// Make sure to load environment variables
const {
    EMBEDDING_SERVICE_DB_HOST,
    EMBEDDING_SERVICE_DB_PORT,
    EMBEDDING_SERVICE_DB_USERNAME,
    EMBEDDING_SERVICE_DB_PASSWORD,
    EMBEDDING_SERVICE_DB_NAME
} = process.env;

export const VECTOR_STORE = 'VECTOR_STORE';

@Injectable()
export class KnowledgeBaseVectorStoreService implements OnModuleDestroy {
    private pool: Pool;
    private readonly logger = new Logger(KnowledgeBaseVectorStoreService.name);
    private storeCache: Map<string, PGVectorStore> = new Map();

    constructor(private readonly intergrationService: IntergrationService) {
        const poolConfig: PoolConfig = {
            host: process.env.EMBEDDING_SERVICE_DB_HOST,
            port: Number(process.env.EMBEDDING_SERVICE_DB_PORT),
            user: process.env.EMBEDDING_SERVICE_DB_USERNAME,
            password: process.env.EMBEDDING_SERVICE_DB_PASSWORD,
            database: process.env.EMBEDDING_SERVICE_DB_NAME,
            application_name: 'embedding_service',
            max: 20, // Reduced from 500
            idleTimeoutMillis: 10000,
            connectionTimeoutMillis: 5000,
        };
        
        this.pool = new Pool(poolConfig);
        
        this.pool.on('error', (err, client) => {
            this.logger.error('Unexpected error on idle client', err);
        });
    }

    async onModuleDestroy() {
        this.logger.log('Closing vector store connection pool');
        this.storeCache.clear();
        await this.pool.end();
    }

    async getStore(userId: string, modelName?: string): Promise<PGVectorStore> {
        const cacheKey = `${userId}:${modelName || 'default'}`;
        
        // Return cached instance if exists
        if (this.storeCache.has(cacheKey)) {
            return this.storeCache.get(cacheKey)!;
        }

        try {
            // const embeddings = await this.intergrationService.getMyEmbeddingModel(userId, modelName);
            const embeddings = new HuggingFaceInferenceEmbeddings({
                apiKey: process.env.HF_API_KEY,
                provider: 'hf-inference',
                model: 'BAAI/bge-large-en-v1.5',
            });


            const config = {
                pool: this.pool,
                tableName: 'embeddings',
                columns: {
                    idColumnName: 'id',
                    vectorColumnName: 'vector',
                    contentColumnName: 'content',
                    metadataColumnName: 'metadata'
                },
                distanceStrategy: 'cosine' as DistanceStrategy
            };

            const store = await PGVectorStore.initialize(embeddings, config);
            this.storeCache.set(cacheKey, store);
            
            return store;
        } catch (error) {
            this.logger.error(`Failed to initialize vector store for user ${userId}`, error);
            throw error;
        }
    }
}

export const VectorStoreProvider: Provider = {
    provide: VECTOR_STORE,
    useClass: KnowledgeBaseVectorStoreService
};