import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { SequelizeModule } from '@nestjs/sequelize';
import { DataSource } from '../models/dataSource.model';
import { DataSourceDocument } from '../models/dataSourceDocument.model';
import { EmbeddingLLMmodel } from '../models/embedding.model';
import { EmbeddingProvider } from '../models/embeddingllMProvider.model';
import { OllamaModel } from '../models/ollama-models';

@Module({
    imports: [
        ConfigModule.forRoot({
            isGlobal: true
        }),

        SequelizeModule.forRootAsync({
            imports: [ConfigModule],
            inject: [ConfigService],

            useFactory: (configService: ConfigService) => ({
                dialect: 'postgres',
                host:
                    configService.get('KNOWLEDGE_BASE_DB_HOST') || 'localhost',
                port: parseInt(
                    configService.get('KNOWLEDGE_BASE_DB_PORT') || '5432',
                    10
                ),
                username:
                    configService.get('KNOWLEDGE_BASE_DB_USERNAME') ||
                    'postgres',
                password:
                    configService.get('KNOWLEDGE_BASE_DB_PASSWORD') || '1286',
                database:
                    configService.get('KNOWLEDGE_BASE_DB_NAME') ||
                    'knowledgebase_service',
                models: [
                    DataSource,
                    DataSourceDocument,
                    EmbeddingLLMmodel,
                    EmbeddingProvider,
                    OllamaModel
                ],
                autoLoadModels: true,
                synchronize: true,
                sync: { force: false },
                logging: false
            })
        })
    ],
    exports: [SequelizeModule]
})
export class DatabaseModule {}
