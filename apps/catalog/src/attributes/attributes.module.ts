import { Module } from '@nestjs/common';
import { AttributesService } from './attributes.service';
import { AttributesController } from './attributes.controller';
import { ModelsModule } from '../models/models.module';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ConfigModule, ConfigService } from '@nestjs/config';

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
    controllers: [AttributesController],
    providers: [AttributesService],
    exports: [AttributesService]
})
export class AttributesModule {}
