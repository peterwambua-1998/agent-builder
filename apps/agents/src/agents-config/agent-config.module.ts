import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { ConfigModule, ConfigService } from '@nestjs/config'; // Import ConfigService
import { AgentConfigService } from './agent-config.service';
import { AgentConfigController } from './agent-config.controller';
import { AgentConfig } from '../models/agent-config.model';
import { Agent } from '../models/agent.model';

@Module({
    imports: [SequelizeModule.forFeature([AgentConfig, Agent])],
    providers: [AgentConfigService],
    controllers: [AgentConfigController],
    exports: [AgentConfigService]
})
export class AgentConfigModule {}
