import { Module } from '@nestjs/common';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { GeneralSettingsModule } from './general-settings/general-settings.module';
import { SubscriptionModule } from './subscription/subscription-module';
import { SkillManagementModule } from './skillmanagement/skillmanagement.module';
import { TicketConfigurationModule } from './ticketconfiguration/ticketconfiguration.module';
import { CallCenterSettingsModule } from './callcenter-settings/callcenter-settings.module';
import { ProjectSettingsModule } from './project-settings/project-settings.module';
import { IntegrationModule } from './integration/intergration.module';
import { AdminHealthController } from './admin-health.controller';
import { SequelizeModule } from '@nestjs/sequelize';
import { ServiceDowntime } from 'apps/api-gateway/src/health-monitor/service-downtime.model';
import { SalesPoConfigModule } from './sales-po-config';
import { QuickSolutionModule } from './callcenter-settings/quick-solution/quick-solution.module';
import { NotificationsModule } from './notifications';
import { EmailSettingsModule } from './admin-email/EmailSettingsModule ';
import { MicroserviceLoggingModule } from '@app/common/logging/microservice-logging.module';

@Module({
    imports: [
        MicroserviceLoggingModule,
        GeneralSettingsModule,
        SubscriptionModule,
        SkillManagementModule,
        TicketConfigurationModule,
        CallCenterSettingsModule,
        ProjectSettingsModule,
        IntegrationModule,
        SalesPoConfigModule,
        QuickSolutionModule,
        NotificationsModule,
        EmailSettingsModule,
        SequelizeModule.forFeature([ServiceDowntime])
    ],
    controllers: [AdminController, AdminHealthController],
    providers: [AdminService]
})
export class AdminModule {}
