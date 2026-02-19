import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { SequelizeModule } from '@nestjs/sequelize';
import { Project } from '../models/project.model';

@Module({
    imports: [
        SequelizeModule.forRootAsync({
            imports: [ConfigModule],
            useFactory: (configService: ConfigService) => ({
                dialect: 'postgres',
                host: configService.get('PROJECT_DB_HOST'),
                port: configService.get('PROJECT_DB_PORT'),
                username: configService.get('PROJECT_DB_USERNAME'),
                password: configService.get('PROJECT_DB_PASSWORD'),
                database: configService.get('PROJECT_DB_NAME'),
                models: [Project],
                autoLoadModels: true,
                synchronize: true,
                logging: false
            }),
            inject: [ConfigService]
        })
    ],
    exports: [SequelizeModule]
})
export class DatabaseModule {}
