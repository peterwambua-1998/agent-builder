import { Module } from '@nestjs/common';
import { CategoriesService } from './categories.service';
import { CategoriesController } from './categories.controller';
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
    controllers: [CategoriesController],
    providers: [CategoriesService],
    exports: [CategoriesService]
})
export class CategoriesModule {}
