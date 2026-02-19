import { Module } from '@nestjs/common';

import { TicketsModule } from './tickets/tickets.module';
import { DatabaseModule } from './database/database.module';
import { ChannelModule } from './channel/channel.module';
import { TicketConfigModule } from './ticket-config/ticket-config.module';
import { TickectHealthController } from './tickets-health.controller';
import { CallCenterModule } from './call-center/call-center.module';
import { MicroserviceLoggingModule } from '@app/common/logging/microservice-logging.module';
import { TrunkModule } from './call-center/trunk/trunk.module';

@Module({
    imports: [
        DatabaseModule,
        MicroserviceLoggingModule,
        TicketsModule,
        ChannelModule,
        TicketConfigModule,
        CallCenterModule,
        TrunkModule
    ],
    controllers: [TickectHealthController],
    providers: []
})
export class TicketServiceModule {}
