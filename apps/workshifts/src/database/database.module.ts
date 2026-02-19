import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { SequelizeModule } from '@nestjs/sequelize';
import { Shift } from '../shifts/models/shift.model';
import { ShiftBreak } from '../shifts/models/shift-break.model';

@Module({
    imports: [
        SequelizeModule.forRootAsync({
            imports: [ConfigModule],
            useFactory: (configService: ConfigService) => ({
                dialect: 'postgres',
                host: configService.get('WORKSHIFTS_DB_HOST'),
                port: configService.get('WORKSHIFTS_DB_PORT'),
                username: configService.get('WORKSHIFTS_DB_USERNAME'),
                password: configService.get('WORKSHIFTS_DB_PASSWORD'),
                database: configService.get('WORKSHIFTS_DB_NAME'),
                models: [Shift, ShiftBreak],
                autoLoadModels: true,
                synchronize: true,
                logging: false
            }),
            inject: [ConfigService]
        })
    ]
})
export class DatabaseModule {}
