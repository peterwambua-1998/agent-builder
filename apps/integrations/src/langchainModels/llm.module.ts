import { Module } from '@nestjs/common';
import { LLMModelData } from './llm.models';
import { LLMController } from './llm.controller';
import { LLMService } from './llm.service';
import { SequelizeModule } from '@nestjs/sequelize';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';

@Module({
    imports: [
        SequelizeModule.forFeature([LLMModelData]),
        HttpModule,
        ConfigModule,
        ClientsModule.registerAsync([
            {
                name: 'ADMIN_SERVICE',
                imports: [ConfigModule],
                useFactory: (configService: ConfigService) => ({
                    transport: Transport.TCP,
                    options: {
                        host: configService.get('ADMIN_SERVICE_HOST'),
                        port: configService.get('ADMIN_SERVICE_PORT') // 3012
                    }
                }),
                inject: [ConfigService]
            },
            {
                name: 'KNOWLEDGE_BASE_SERVICE',
                imports: [ConfigModule],
                useFactory: (configService: ConfigService) => ({
                    transport: Transport.TCP,
                    options: {
                        host: configService.get('KNOWLEDGE_BASE_SERVICE_HOST'),
                        port: configService.get('KNOWLEDGE_BASE_SERVICE_PORT') // 3005
                    }
                }),
                inject: [ConfigService]
            },
        ])
    ],
    controllers: [LLMController],
    providers: [LLMService],
    exports: []
})
export class LlmModule { }
