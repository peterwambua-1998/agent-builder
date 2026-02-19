import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { SmsTriggerController } from './sms-trigger.controller';
import { SmsTriggerService } from './sms-trigger.service';
import { SmsConfig } from '../models/sms-config.model';
import { SmsSession } from '../models/sms-session.model';
import { WorkflowEngineModule } from '../services/workflow-engine.module';

@Module({
    imports: [
        SequelizeModule.forFeature([SmsConfig, SmsSession]),
        WorkflowEngineModule
    ],
    controllers: [SmsTriggerController],
    providers: [SmsTriggerService],
    exports: [SmsTriggerService]
})
export class SmsTriggerModule {}
