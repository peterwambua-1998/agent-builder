import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ProductsService } from './products.service';
import { ProductsController } from './products.controller';
import { ModelsModule } from '../models/models.module';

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
            },
            {
                name: 'INVENTORY_SERVICE',
                imports: [ConfigModule],
                useFactory: (configService: ConfigService) => ({
                    transport: Transport.TCP,
                    options: {
                        host: configService.get(
                            'INVENTORY_SERVICE_HOST',
                            'localhost'
                        ),
                        port: configService.get('INVENTORY_SERVICE_PORT', 3009)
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
                        host: configService.get(
                            'KNOWLEDGE_BASE_SERVICE_HOST',
                            'localhost'
                        ),
                        port: configService.get(
                            'KNOWLEDGE_BASE_SERVICE_PORT',
                            3005
                        )
                    }
                }),
                inject: [ConfigService]
            },
            {
                name: 'ADMIN_SERVICE',
                imports: [ConfigModule],
                useFactory: (configService: ConfigService) => ({
                    transport: Transport.TCP,
                    options: {
                        host: configService.get(
                            'ADMIN_SERVICE_HOST',
                            'localhost'
                        ),
                        port: configService.get('ADMIN_SERVICE_PORT', 3012)
                    }
                }),
                inject: [ConfigService]
            }
        ])
    ],
    controllers: [ProductsController],
    providers: [ProductsService],
    exports: [ProductsService]
})
export class ProductsModule {}
