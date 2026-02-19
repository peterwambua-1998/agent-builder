import { NestFactory } from '@nestjs/core';
import { KnowledgeBaseModule } from './knowledge-base.module';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { getConnectionToken } from '@nestjs/sequelize';
import { EmbeddingModelService } from './services/embeddingModels.service';
import { OllamaService } from './services/ollamaService';

async function bootstrap() {
    const app = await NestFactory.createMicroservice<MicroserviceOptions>(
        KnowledgeBaseModule,
        {
            transport: Transport.TCP,
            options: {
                host: process.env.KNOWLEDGE_BASE_SERVICE_HOST || 'localhost',
                port: 3005
            }
        }
    );

    // const sequelize = app.get(getConnectionToken());
    //await sequelize.sync({ force: true });

    await app.listen();
    const embedding_service = app.get(EmbeddingModelService);
    const ollamaservice = app.get(OllamaService);
    await embedding_service.seedEmbedModels();
    await ollamaservice.seed();

    console.log('Knowledge Base Service is running on port 3005');
}
bootstrap();
