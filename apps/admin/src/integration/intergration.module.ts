import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ApiCredentialService } from './services/api-credential.service';
import { ApiCredentialController } from './controller/api-credential.controller';
import { ApiPermissionService } from './services/api_permission.service';
import { ApiPermissionController } from './controller/api-permission.controller';
import { ExternalApiService } from './services/external-api.service';
import { ExternalApiController } from './controller/external-api.controller';
import { WebhookDeliveryService } from './services/webhook-delivery.service';
import { WebhookDeliveryController } from './controller/webhook-delivery.controller';
import { WebhookRegistrationService } from './services/webhook-registration.service';
import { WebhookRegistrationController } from './controller/webhook-registration.controller';
import { ExternalApi } from './database-models/external_api.model';
import { ApiCredential } from './database-models/api_credential.models';
import { ApiPermission } from './database-models/api_permission.model';
import { WebhookDelivery } from './database-models/webhook_delivery.model';
import { WebhookRegistration } from './database-models/webhook_registration.model';
import { DatabaseModule } from '../database/database.module';
import { ApiEndpoint } from './database-models/api_endpoint.model';
import { ApiEndpointService } from './services/api-endpoint.service';
import { ApiEndpointController } from './controller/api-endpoint.controller';
import { LlmModel } from './database-models/llm.provider-models';
import { LlmOptional } from './database-models/llm-optional.model';
import { LlmProvider } from './database-models/llmproviders';
import { LlmProviderService } from './services/llmProvider.service';
import { LlmProviderController } from './controller/llmProvider.controller';
import { EncryptionService } from './services/encryption.service';
import { PricingModule } from './scraper/pricingModule';
import { ClientsModule, Transport } from '@nestjs/microservices';

@Module({
    imports: [
        ConfigModule.forRoot({ envFilePath: '.env' }),
        DatabaseModule,
        PricingModule,
        SequelizeModule.forFeature([
            ExternalApi,
            ApiCredential,
            ApiPermission,
            ApiEndpoint,
            WebhookDelivery,
            WebhookRegistration,
            LlmModel,
            LlmProvider,
            LlmOptional
        ]),

    ],
    controllers: [
        ApiCredentialController,
        ApiPermissionController,
        ExternalApiController,
        WebhookDeliveryController,
        WebhookRegistrationController,
        ApiEndpointController,
        LlmProviderController
    ],
    providers: [
        ApiCredentialService,
        ApiPermissionService,
        ExternalApiService,
        WebhookDeliveryService,
        WebhookRegistrationService,
        ApiEndpointService,
        EncryptionService,
        LlmProviderService,
        //IntergrationService
    ],
    exports: []
})
export class IntegrationModule { }
