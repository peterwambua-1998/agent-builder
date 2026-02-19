import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { SequelizeModule } from '@nestjs/sequelize';
import { HealthCheck } from './health-check.model';
import { ServiceDowntime } from './service-downtime.model';

@Module({
    imports: [
        SequelizeModule.forRootAsync({
            imports: [ConfigModule],
            inject: [ConfigService],
            useFactory: (configService: ConfigService) => {
                console.log(
                    'DatabaseModule: Setting up Sequelize with config:',
                    {
                        host: configService.get<string>('API_GATEWAY_DB_HOST'),
                        port: configService.get<number>('API_GATEWAY_DB_PORT'),
                        username: configService.get<string>(
                            'API_GATEWAY_DB_USERNAME'
                        ),
                        database: configService.get<string>(
                            'API_GATEWAY_DB_NAME'
                        ),
                        dialect: 'postgres'
                    }
                );

                return {
                    dialect: 'postgres',
                    host:
                        configService.get<string>('API_GATEWAY_DB_HOST') ||
                        'localhost',
                    port:
                        configService.get<number>('API_GATEWAY_DB_PORT') ||
                        5432,
                    username:
                        configService.get<string>('API_GATEWAY_DB_USERNAME') ||
                        'test',
                    password:
                        configService.get<string>('API_GATEWAY_DB_PASSWORD') ||
                        'new_secure_password',
                    database:
                        configService.get<string>('API_GATEWAY_DB_NAME') ||
                        'api_gateway_service',
                    models: [HealthCheck, ServiceDowntime],
                    synchronize: true,
                    autoLoadModels: true,

                    logging: false
                };
            }
        }),
        // Register the model for feature injection
        SequelizeModule.forFeature([HealthCheck, ServiceDowntime])
    ],
    exports: [SequelizeModule] // Export SequelizeModule so other modules can use it
})
export class DatabaseModule {}
