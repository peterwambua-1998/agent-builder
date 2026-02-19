import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { HttpModule } from '@nestjs/axios';

import { Lead } from '../models/lead.model';
import { LeadActivity } from '../models/lead-activity.model';
import { LeadScore } from '../models/lead-score.model';
import { LeadFollowUp } from '../models/lead-follow-up.model';
import { ScheduledEmail } from '../models/scheduled-email.model';
import { PotentialClient } from '../models/potential-client.model';
import { PotentialContact } from '../models/potential-contact.model';
import { Opportunity } from '../models/opportunity.model';

import { LeadController } from './lead.controller';
import { LeadFollowUpController } from '../controllers/lead-follow-up.controller';
import { OpportunityController } from '../controllers/opportunity.controller';
import { LeadService } from '../services/lead.service';
import { OpportunityService } from '../services/opportunity.service';
import { LeadActivityService } from '../services/lead-activity.service';
import { LeadFollowUpService } from '../services/lead-follow-up.service';
import { FollowUpSchedulerService } from '../services/follow-up-scheduler.service';
import { LeadScoringService } from '../services/lead-scoring.service';
import { LeadAssignmentService } from '../services/lead-assignment.service';
// import { AiService } from '../shared/ai/ai.service';
import { EmailService } from '../services/email.service';
import { NotificationService } from '../services/notification.service';
import { Potential } from '../services/potential.service';
// import { EmailSchedulerService } from '../services/email-scheduler.service';

import { DatabaseModule } from '../database/database.module';
import { WorkflowSyncController } from '../controllers/workflow-sync.controller';
import { WorkflowSyncService } from '../services/workflow-sync.service';
import { ActivatedWorkflow } from '../models/activated-workflow.model';
import { WorkflowExecutionService } from '../services/workflow-execution.service';

@Module({
    imports: [
        DatabaseModule,
        SequelizeModule.forFeature([
            Lead,
            LeadActivity,
            LeadScore,
            LeadFollowUp,
            ScheduledEmail,
            PotentialClient,
            PotentialContact,
            Opportunity,
            ActivatedWorkflow
        ]),
        ConfigModule,
        HttpModule,
        EventEmitterModule.forRoot(),
        ClientsModule.registerAsync([
            {
                name: 'AUTH_SERVICE',
                imports: [ConfigModule],
                useFactory: (configService: ConfigService) => ({
                    transport: Transport.TCP,
                    options: {
                        host:
                            configService.get('AUTH_SERVICE_HOST') ||
                            'localhost',
                        port: configService.get('AUTH_SERVICE_PORT') || 3001
                    }
                }),
                inject: [ConfigService]
            },
            {
                name: 'ORDERS_SERVICE',
                imports: [ConfigModule],
                useFactory: (configService: ConfigService) => ({
                    transport: Transport.TCP,
                    options: {
                        host:
                            configService.get('ORDERS_SERVICE_HOST') ||
                            'localhost',
                        port: configService.get('ORDERS_SERVICE_PORT') || 3003
                    }
                }),
                inject: [ConfigService]
            },
            {
                name: 'PROJECT_SERVICE',
                imports: [ConfigModule],
                useFactory: (configService: ConfigService) => ({
                    transport: Transport.TCP,
                    options: {
                        host:
                            configService.get('PROJECT_SERVICE_HOST') ||
                            'localhost',
                        port: configService.get('PROJECT_SERVICE_PORT') || 3006
                    }
                }),
                inject: [ConfigService]
            }
        ]),
        ClientsModule.register([
            {
                name: 'ADMIN_SERVICE',
                transport: Transport.TCP,
                options: { host: 'localhost', port: 3012 }
            }
        ])
    ],
    controllers: [
        LeadController,
        LeadFollowUpController,
        OpportunityController,
        WorkflowSyncController
    ],
    providers: [
        LeadService,
        OpportunityService,
        LeadActivityService,
        LeadFollowUpService,
        FollowUpSchedulerService,
        LeadScoringService,
        LeadAssignmentService,
        // AiService,
        EmailService,
        NotificationService,
        Potential,
        // EmailSchedulerService,
        WorkflowSyncService,
        WorkflowExecutionService
    ],
    exports: [
        LeadService,
        OpportunityService,
        LeadActivityService,
        LeadFollowUpService,
        LeadScoringService,
        LeadAssignmentService,
        // AiService,
        EmailService,
        NotificationService,
        WorkflowSyncService,
        WorkflowExecutionService
        // EmailSchedulerService,
    ]
})
export class LeadsModule {}
