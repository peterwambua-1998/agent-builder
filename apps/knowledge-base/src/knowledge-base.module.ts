import { Module } from '@nestjs/common';
import { KnowledgeBaseController } from './knowledge-base.controller';
import { KnowledgeBaseService } from './knowledge-base.service';
import { BullModule } from '@nestjs/bullmq';
import { DocumentProcessor } from './embedding.processor';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { DataSource } from './models/dataSource.model';
import { DataSourceDocument } from './models/dataSourceDocument.model';
import { Token } from './models/token.model';
import { PageToken } from './models/pagetoken.model';
import { DriveChannel } from './models/drive-channel.model';
import { SequelizeModule } from '@nestjs/sequelize';
import { DatabaseModule } from './database/database.module';
import { DriveProcessor } from './drive/drive-webhook.processor';
import { DriveController } from './drive/drive.controller';
import { DriveAuthService } from './drive/drive-auth.service';
import { DriveService } from './drive/drive.service';
import { ChannelRenewalService } from './drive/channel-renewal.service';
import { ClientsModule, Transport } from '@nestjs/microservices';
// import { KnowledgeAgent } from './agents/knowledge-agent-updated';
// import { LangGraphKnowledgeAgent } from './agents/langgraph-knowledge-agent';
// import { SqlCatalogService } from './tools/sql-catalog';
// import { SqlCatalogTool } from './tools/sql-catalog-wrapper.tool';
// import { KnowledgeBaseTool } from './tools/knowledge-base.tool';
import { VectorStoreProvider } from './vector/vectorstore';
import { Chat } from './chat/chat';
// import { RagAgent } from './chat/new-agent';
import { PostgresPoolProvider } from './vector/postgresPool';
import { KnowledgeBaseHealthController } from './knowledge-base-health.controller';
import { ServiceDowntime } from 'apps/api-gateway/src/health-monitor/service-downtime.model';
import { RedisJobPublisher } from './redis.publisher';
// import { ModernRagAgent } from './chat/langchain-agent';
import { ModernRagAgent } from './chat/langgraph-agent';
import { EmbeddingModelController } from './controller/embeddingModelController';
import { EmbeddingModelService } from './services/embeddingModels.service';
import { HttpModule } from '@nestjs/axios';
import { EmbeddingLLMmodel } from './models/embedding.model';
import { EmbeddingProvider } from './models/embeddingllMProvider.model';
import { EmbeddingProviderService } from './services/embedding-provider.service';
import { EmbeddingProviderController } from './controller/embedding-provider.controller';
import { OllamaService } from './services/ollamaService';
import { OllamaController } from './controller/ollamaController';
import { OllamaModel } from './models/ollama-models';
import { IntergrationService } from './services/myModels';
import {  KnowledgeBaseVectorStoreService } from './vector/vectorstore';
import { MicroserviceLoggingModule } from '@app/common/logging/microservice-logging.module';
// import { DocuemtRagAgent } from './chat/langchain-agent';
import { NewAgent } from './chat/new-agent';

@Module({
    imports: [
        ConfigModule.forRoot({
            isGlobal: true,
            envFilePath: '.env'
        }),
        ClientsModule.registerAsync([
            {
                name: 'INTEGRATIONS_SERVICE',
                imports: [ConfigModule],
                useFactory: (configService: ConfigService) => ({
                    transport: Transport.TCP,
                    options: {
                        host: configService.get('INTEGRATIONS_SERVICE_HOST'),
                        port: configService.get('INTEGRATIONS_SERVICE_PORT') // 3008
                    }
                }),
                inject: [ConfigService]
            },
            {
                name: 'CATALOG_SERVICE',
                imports: [ConfigModule],
                useFactory: (configService: ConfigService) => ({
                    transport: Transport.TCP,
                    options: {
                        host: configService.get('CATALOG_SERVICE_HOST'),
                        port: configService.get('CATALOG_SERVICE_PORT') // 3008
                    }
                }),
                inject: [ConfigService]
            }
        ]),
        ScheduleModule.forRoot(),
        DatabaseModule,
        BullModule.forRoot({
            connection: {
                host: process.env.REDIS_HOST || 'localhost',
                port: 6379
            }
        }),
        BullModule.registerQueue(
            {
                name: 'document-queue'
            },
            {
                name: 'drive'
            }
        ),
        SequelizeModule.forFeature([
            DataSource,
            DataSourceDocument,
            Token,
            PageToken,
            DriveChannel,
            ServiceDowntime,
            EmbeddingLLMmodel,
            EmbeddingProvider,
            OllamaModel
        ]),
        HttpModule,
        MicroserviceLoggingModule,
    ],
    controllers: [
        KnowledgeBaseController,
        DriveController,
        KnowledgeBaseHealthController,
        EmbeddingModelController,
        EmbeddingProviderController,
        OllamaController
    ],
    providers: [
        KnowledgeBaseService,
        DocumentProcessor,
        DriveProcessor,
        DriveAuthService,
        DriveService,
        ChannelRenewalService,
        VectorStoreProvider,
        Chat,
        PostgresPoolProvider,
        RedisJobPublisher,
        ModernRagAgent,
        PostgresPoolProvider,
        EmbeddingModelService,
        EmbeddingProviderService,
        OllamaService,
        IntergrationService,
        // DocuemtRagAgent,
        NewAgent
        // KnowledgeAgent, // Added this - it was missing!
        // LangGraphKnowledgeAgent,
        // SqlCatalogService,
        // SqlCatalogTool,
        // KnowledgeBaseTool,
    ],
    exports: [
        VectorStoreProvider,
        // RagAgent,
        PostgresPoolProvider,
    ]
})
export class KnowledgeBaseModule {}
