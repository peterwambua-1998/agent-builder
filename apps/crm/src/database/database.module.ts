import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { SequelizeModule } from '@nestjs/sequelize';
import { Lead } from '../models/lead.model';
import { LeadActivity } from '../models/lead-activity.model';
import { LeadScore } from '../models/lead-score.model';
import { ScheduledEmail } from '../models/scheduled-email.model';
import { LeadFollowUp } from '../models/lead-follow-up.model';
import { PotentialContact } from '../models/potential-contact.model';
import { PotentialClient } from '../models/potential-client.model';

@Module({
    imports: [
        SequelizeModule.forRootAsync({
            imports: [ConfigModule],
            useFactory: (configService: ConfigService) => ({
                dialect: 'postgres',
                host: configService.get('CRM_DB_HOST'),
                port: configService.get('CRM_DB_PORT'),
                username: configService.get('CRM_DB_USERNAME'),
                password: configService.get('CRM_DB_PASSWORD'),
                database: configService.get('CRM_DB_NAME'),
                models: [
                    Lead,
                    LeadActivity,
                    LeadScore,
                    ScheduledEmail,
                    LeadFollowUp,
                    PotentialClient,
                    PotentialContact
                ],
                autoLoadModels: true,
                synchronize: true,
                logging: false,
                alter: false
            }),
            inject: [ConfigService]
        })
    ],
    exports: [SequelizeModule]
})
export class DatabaseModule {}
