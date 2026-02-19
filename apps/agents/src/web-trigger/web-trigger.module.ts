import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { WebTriggerService } from './web-trigger.service';
import { WebTriggerController } from './web-trigger.controller';
import { WebSession } from '../models/web-session.model';
import { Workflow } from '../models/workflow.model';
import { Variable } from '../models/variable.model';
import { Agent } from '../models/agent.model';
import { WorkflowEngineModule } from '../services/workflow-engine.module';

@Module({
    imports: [
        SequelizeModule.forFeature([WebSession, Workflow, Variable, Agent]),
        WorkflowEngineModule
    ],
    controllers: [WebTriggerController],
    providers: [WebTriggerService],
    exports: [WebTriggerService]
})
export class WebTriggerModule {}
