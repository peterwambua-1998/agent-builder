import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ConfigModule } from '@nestjs/config';
import { WorkflowEngineService } from './workflow-engine.service';
import { Workflow } from '../models/workflow.model';
import { Variable } from '../models/variable.model';
import { Agent } from '../models/agent.model';
import { HttpModule } from '@nestjs/axios';

@Module({
    imports: [
        SequelizeModule.forFeature([Workflow, Variable, Agent]),
        ClientsModule.register([
            {
                name: 'INTEGRATIONS_SERVICE',
                transport: Transport.TCP,
                options: {
                    host: 'localhost',
                    port: 3008
                }
            }
        ]),
        ConfigModule,
        HttpModule
    ],
    providers: [WorkflowEngineService],
    exports: [WorkflowEngineService]
})
export class WorkflowEngineModule {}
