import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { SequelizeModule } from '@nestjs/sequelize';
import { ScheduledEventModel } from '../scheduleEvent/models';
import { Comment, Mention } from '../google/youtube/models';

@Module({
    imports: [
        SequelizeModule.forRootAsync({
            imports: [ConfigModule],
            useFactory: (configService: ConfigService) => ({
                dialect: 'postgres',
                host: configService.get('SOCIAL_MEDIA_MGT_DB_HOST'),
                port: configService.get('SOCIAL_MEDIA_MGT_DB_PORT'),
                username: configService.get('SOCIAL_MEDIA_MGT_DB_USERNAME'),
                password: configService.get('SOCIAL_MEDIA_MGT_DB_PASSWORD'),
                database: configService.get('SOCIAL_MEDIA_MGT_DB_NAME'),
                models: [ScheduledEventModel, Mention, Comment],
                autoLoadModels: true,
                synchronize: true,
                logging: false,
                alter: true
            }),
            inject: [ConfigService]
        })
    ],
    exports: [SequelizeModule]
})
export class DatabaseModule {}
