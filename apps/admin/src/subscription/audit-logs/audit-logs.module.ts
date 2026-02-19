import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { AuditLogsService } from './audit-logs.service';
import { AuditLogsController } from './audit-logs.controller';
import { SubscriberAuditLog } from './models/subscriber-audit-log.model';

@Module({
    imports: [SequelizeModule.forFeature([SubscriberAuditLog])],
    controllers: [AuditLogsController],
    providers: [AuditLogsService],
    exports: [AuditLogsService]
})
export class AuditLogsModule {}
