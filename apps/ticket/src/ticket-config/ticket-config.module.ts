import { Module } from '@nestjs/common';
import { TicketConfigService } from './ticket-config.service';
import { TicketConfigController } from './ticket-config.controller';
import { SequelizeModule } from '@nestjs/sequelize';
import { TicketConfig } from './ticket-config.model';

@Module({
    imports: [SequelizeModule.forFeature([TicketConfig])],
    controllers: [TicketConfigController],
    providers: [TicketConfigService]
})
export class TicketConfigModule {}
