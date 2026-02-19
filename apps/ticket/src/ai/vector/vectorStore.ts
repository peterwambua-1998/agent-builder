import {
    PGVectorStore,
    type DistanceStrategy
} from '@langchain/community/vectorstores/pgvector';
import { Injectable, Inject } from '@nestjs/common';
import { IntergrationService } from '../services/myModel';

export const VECTOR_STORE = 'VECTOR_STORE';

@Injectable()
export class TicketVectorStoreService {
    constructor(
        private readonly intergrationService: IntergrationService
    ) {}

    async getStore(userId: string, modelName?: string): Promise<PGVectorStore> {
        const embeddings = await this.intergrationService.getMyEmbeddingModel(userId, modelName);

        const config = {
            postgresConnectionOptions: {
                type: 'postgres' as const,
                host: 'localhost',
                port: 5432,
                user: 'postgres',
                password: '1286',
                database: 'embedding_service',
                application_name: 'embedding_service',
                // Connection pool configuration
                pool: {
                    max: 20,
                    min: 0,
                    idle: 10000,
                    acquire: 30000,
                    evict: 1000
                }
            },
            tableName: 'embeddings',
            columns: {
                idColumnName: 'id',
                vectorColumnName: 'vector',
                contentColumnName: 'content',
                metadataColumnName: 'metadata'
            },
            distanceStrategy: 'cosine' as DistanceStrategy
        };

        return await PGVectorStore.initialize(embeddings, config);
    }
}

export const VectorStoreProvider = {
    provide: VECTOR_STORE,
    useClass: TicketVectorStoreService
};
