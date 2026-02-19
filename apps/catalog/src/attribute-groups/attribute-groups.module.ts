import { Module } from '@nestjs/common';
import { AttributeGroupsService } from './attribute-groups.service';
import { AttributeGroupsController } from './attribute-groups.controller';
import { ModelsModule } from '../models/models.module';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';

@Module({
    imports: [
        ModelsModule,
        ConfigModule,
        ClientsModule.registerAsync([
            {
                name: 'PROJECT_SERVICE',
                imports: [ConfigModule],
                useFactory: (configService: ConfigService) => ({
                    transport: Transport.TCP,
                    options: {
                        host: configService.get('PROJECT_SERVICE_HOST'),
                        port: configService.get('PROJECT_SERVICE_PORT') // 3006
                    }
                }),
                inject: [ConfigService]
            }
        ])
    ],
    controllers: [AttributeGroupsController],
    providers: [AttributeGroupsService],
    exports: [AttributeGroupsService]
})
export class AttributeGroupsModule {}
