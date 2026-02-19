import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { SequelizeModule } from '@nestjs/sequelize';
import { Agent } from '../models/agent.model';
import { AgentConfig } from '../models/agent-config.model';
import { Variable } from '../models/variable.model';
import { Flow } from '../models/flow.model';
import { CardNode } from '../models/card-node.model';
import { ChildNode } from '../models/child-node.model';
import { AINodeConfig } from '../models/aiNode-config.model';
import { Edge } from '../models/edge.model';
import { AIGlobalSettings } from '../models/ai-global-settings.model';
import { AiInstructions } from '../models/ai-instructions.model';
import { Settings } from '../models/settings.model';
import { ConversationMessage } from '../models/conversation-message.model';
import { VariableSnapshot } from '../models/variable-snapshot.model';
import { WorkflowExecution } from '../models/workflow-execution.model';
import { Workflow } from '../models/workflow.model';
import { SmsConfig } from '../models/sms-config.model';
import { SmsSession } from '../models/sms-session.model';

@Module({
    imports: [
        SequelizeModule.forRootAsync({
            imports: [ConfigModule],
            useFactory: (configService: ConfigService) => ({
                dialect: 'postgres',
                host: configService.get('AGENT_DB_HOST'),
                port: configService.get('AGENT_DB_PORT'),
                username: configService.get('AGENT_DB_USERNAME'),
                password: configService.get('AGENT_DB_PASSWORD'),
                database: configService.get('AGENT_DB_NAME'),
                models: [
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
                    Settings,
                    ConversationMessage,
                    VariableSnapshot,
                    WorkflowExecution,
                    Workflow,
                    SmsConfig,
                    SmsSession
                ],
                autoLoadModels: true,
                synchronize: true,
                logging: false,
                alter: true
            }),
            inject: [ConfigService]
        })
    ]
})
export class DatabaseModule {}
