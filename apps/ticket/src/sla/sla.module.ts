import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { HttpModule } from '@nestjs/axios';
import { ScheduleModule } from '@nestjs/schedule';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';

import { SLAPolicy } from './models/sla-policy.model';
import { SLATracker } from './models/sla-tracker.model';
import { SLAAlert } from './models/sla-alert.model';

import { SLAManagerService } from './services/sla-manager.service';
import { SLACalculatorService } from './services/sla-calculator.service';
import { SLAAlertService } from './services/sla-alert.service';
import { SLAEscalationService } from './services/sla-escalation.service';
import { SLAMonitoringJob } from './jobs/sla-monitoring.job';
import { SLAGateway } from './gateways/sla.gateway';
import { SLAController } from './controllers/sla.controller';
import { Ticket } from '../tickets/models/ticket.model';
import { JwtAuthService } from '../auth/jwt-auth.service';

@Module({
    imports: [
        SequelizeModule.forFeature([SLAPolicy, SLATracker, SLAAlert, Ticket]),
        HttpModule,
        ScheduleModule.forRoot(),
        JwtModule.registerAsync({
            imports: [ConfigModule],
            inject: [ConfigService],
            useFactory: (configService: any) => ({
                secret: process.env.JWT_SECRET || 'defaultSecret',
                signOptions: {
                    expiresIn: '7d' // Token expiration time
                }
            })
        })
    ],
    controllers: [SLAController],
    providers: [
        SLAManagerService,
        SLACalculatorService,
        SLAAlertService,
        SLAEscalationService,
        // SLAMonitoringJob,
        SLAGateway,
        JwtAuthService
    ],
    exports: [
        SLAManagerService,
        SLACalculatorService,
        SLAAlertService,
        SLAEscalationService
    ]
})
export class SLAModule {}
