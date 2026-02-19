import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AgentsController } from './agents.controller';
import { AgentsService } from './agents.service';
import { DatabaseModule } from './database/database.module';
import { SequelizeModule } from '@nestjs/sequelize';
import { Agent } from './models/agent.model';
import { AgentConfig } from './models/agent-config.model';
import { Variable } from './models/variable.model';
import { Flow } from './models/flow.model';
import { CardNode } from './models/card-node.model';
import { ChildNode } from './models/child-node.model';
import { AINodeConfig } from './models/aiNode-config.model';
import { Edge } from './models/edge.model';
import { EnhanceTextChild } from './flow-builder/enhance-text-child';
import { FlowBuilderService } from './flow-builder/flow-builder.service';
import { FlowBuilderController } from './flow-builder/flow-builder.controller';
import { VariablesController } from './variables.controller';
import { VariablesService } from './variables.service';
import { AIGlobalSettings } from './models/ai-global-settings.model';
import { AiInstructions } from './models/ai-instructions.model';
import { AIGlobalSettingsController } from './ai-global-settings.controller';
import { AIGlobalSettingsService } from './ai-global-settings.service';
import { AiInstructionsController } from './ai-instructions.controller';
import { AiInstructionsService } from './ai-instructions.service';
import { Intent } from './models/intent.model';
import { Phrases } from './models/phrases.model';
import { IntentsController } from './intents.controller';
import { IntentsService } from './intents.service';
import { Workflow } from './models/workflow.model';
import { WorkflowController } from './workflow.controller';
import { WorkflowService } from './workflow.service';
import { AgentConfigController } from './agents-config/agent-config.controller';
import { AgentConfigService } from './agents-config/agent-config.service';
import { Settings } from './models/settings.model';
import { AgentsHealthController } from './agents-health.controller';
import { WorkflowExecution } from './models/workflow-execution.model';
import { ConversationMessage } from './models/conversation-message.model';
import { VariableSnapshot } from './models/variable-snapshot.model';
import { WorkflowExecutionService } from './conversation/workflow-execution.service';
import { ConversationService } from './conversation/conversation.service';
import { ConversationController } from './conversation/conversation.controller';
import { HttpModule } from '@nestjs/axios';
import { WebTriggerModule } from './web-trigger/web-trigger.module';
import { WebSession } from './models/web-session.model';
import { WorkflowEngineModule } from './services/workflow-engine.module';
import { SmsTriggerModule } from './sms-trigger/sms-trigger.module';
import { SmsConfig } from './models/sms-config.model';
import { EmailModule } from './services/email.module';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { MicroserviceLoggingModule } from '@app/common/logging/microservice-logging.module';
import { IntergrationService } from './services/myModels';

@Module({
    imports: [
        HttpModule.registerAsync({
            useFactory: () => ({
                timeout: 8000
            })
        }),
        ConfigModule.forRoot({ envFilePath: '.env' }),
        ClientsModule.registerAsync([
            {
                name: 'INTEGRATIONS_SERVICE',
                imports: [ConfigModule],
                useFactory: async (configService: ConfigService) => ({
                    transport: Transport.TCP,
                    options: {
                        host: configService.get('INTEGRATIONS_SERVICE_HOST'),
                        port: configService.get('INTEGRATIONS_SERVICE_PORT')
                    }
                }),
                inject: [ConfigService]
            },
            {
                name: 'CRM_SERVICE',
                imports: [ConfigModule],
                useFactory: async (configService: ConfigService) => ({
                    transport: Transport.TCP,
                    options: {
                        host: configService.get('CRM_SERVICE_HOST'),
                        port: configService.get('CRM_SERVICE_PORT')
                    }
                }),
                inject: [ConfigService]
            },
            {
                name: 'TICKET_SERVICE',
                imports: [ConfigModule],
                useFactory: async (configService: ConfigService) => ({
                    transport: Transport.TCP,
                    options: {
                        host: configService.get('TICKET_SERVICE_HOST'),
                        port: configService.get('TICKET_SERVICE_PORT')
                    }
                }),
                inject: [ConfigService]
            }
        ]),
        MicroserviceLoggingModule,
        DatabaseModule,
        WebTriggerModule,
        SmsTriggerModule,
        WorkflowEngineModule,
        EmailModule,
        SequelizeModule.forFeature([
            Agent,
            AgentConfig,
            Variable,
            Flow,
            CardNode,
            ChildNode,
            AINodeConfig,
            Edge,
            AIGlobalSettings,
            AiInstructions,
            Intent,
            Phrases,
            Workflow,
            Settings,
            WorkflowExecution,
            ConversationMessage,
            VariableSnapshot,
            WebSession,
            SmsConfig
        ])
    ],
    controllers: [
        AgentsController,
        FlowBuilderController,
        VariablesController,
        AIGlobalSettingsController,
        AiInstructionsController,
        IntentsController,
        WorkflowController,
        AgentConfigController,
        AgentsHealthController,
        ConversationController
    ],
    providers: [
        AgentsService,
        EnhanceTextChild,
        FlowBuilderService,
        VariablesService,
        AIGlobalSettingsService,
        AiInstructionsService,
        IntentsService,
        WorkflowService,
        AgentConfigService,
        WorkflowExecutionService,
        ConversationService,
        IntergrationService
    ]
})
export class AgentsModule {}
