import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { HttpModule } from '@nestjs/axios';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ScheduleModule } from '@nestjs/schedule';
import { ActivatedWorkflow } from './models/activated-workflow.model';
import { TicketRoutingRule } from './models/ticket-routing-rule.model';
import { AgentExpertise } from './models/agent-expertise.model';
import { TicketRoutingLog } from './models/ticket-routing-log.model';
import { Ticket } from '../tickets/models/ticket.model';
import { WorkflowSyncService } from './services/workflow-sync.service';
import { WorkflowExecutorService } from './services/workflow-executor.service';
import { TimeBasedAutomationService } from './services/time-based-automation.service';
import { AutomationController } from './controllers/automation.controller';
import { AIModule } from '../ai/ai.module';
import { TicketAIService } from '../ai/services/ticket-ai.service';
import { IntergrationService } from '../ai/services/myModel';
import { VectorStoreProvider } from '../ai/vector/vectorStore';
import { TicketAiController } from '../ai/ticket-ai.controller';
import { TicketRagService } from '../ai/services/ticket-rag.service';
import { AgentAssistantController } from '../agent-assistant/agent-assistant.controller';
import { AgentAssistantService } from '../agent-assistant/agent-assistant.service';

@Module({
    imports: [
        SequelizeModule.forFeature([
            ActivatedWorkflow,
            TicketRoutingRule,
            AgentExpertise,
            TicketRoutingLog,
            Ticket
        ]),
        HttpModule,
        ScheduleModule.forRoot(),
        EventEmitterModule.forRoot(),
        ClientsModule.register([
            {
                name: 'ADMIN_SERVICE',
                transport: Transport.TCP,
                options: { host: 'localhost', port: 3012 }
            },
            {
                name: 'AUTH_SERVICE',
                transport: Transport.TCP,
                options: { host: 'localhost', port: 3001 }
            },
            {
                name: 'INTEGRATIONS_SERVICE',
                transport: Transport.TCP,
                options: { host: 'localhost', port: 3008 }
            },
            {
                name: 'PROJECT_SERVICE',
                transport: Transport.TCP,
                options: { host: 'localhost', port: 3006 }
            }
        ])
    ],
    controllers: [AutomationController, TicketAiController, AgentAssistantController ],

    providers: [
        WorkflowSyncService,
        WorkflowExecutorService,
        TimeBasedAutomationService,
        IntergrationService,
        VectorStoreProvider,
        TicketAIService,
        TicketRagService,
AgentAssistantService,
    ],
    exports: [WorkflowSyncService, WorkflowExecutorService, TicketAIService, AgentAssistantService]
})
export class RoutingModule {}
