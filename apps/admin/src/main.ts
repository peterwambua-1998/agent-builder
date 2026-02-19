import { NestFactory } from '@nestjs/core';
import { AdminModule } from './admin.module';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { LlmProviderService } from './integration/services/llmProvider.service';
import { ExternalApiService } from './integration/services/external-api.service';
import { WebhookRegistrationService } from './integration/services/webhook-registration.service';
import { getConnectionToken } from '@nestjs/sequelize';
//import { IntergrationService } from './integration/services/myModels';

async function bootstrap() {
    const app = await NestFactory.createMicroservice<MicroserviceOptions>(
        AdminModule,
        {
            transport: Transport.TCP, // Default to TCP if not set
            options: {
                host: 'localhost',
                port: 3012
            }
        }
    );
    const llmProviderService = app.get(LlmProviderService);
    const externalApiService = app.get(ExternalApiService);
    const webhookRegistrationService = app.get(WebhookRegistrationService);
   // const modelservice = app.get(IntergrationService);



    //const sequelize = app.get(getConnectionToken());
    //await sequelize.sync({ force: true });
    // Seed LLM providers, external APIs, and webhook registrations

    await webhookRegistrationService.seedWebhookRegistrations();
    await llmProviderService.seedProviderDb();
    await externalApiService.seedExternalApis();
    //modelservice.test();


    await app.listen();
    console.log('Admin Service is running on port 3012');
}
bootstrap();
