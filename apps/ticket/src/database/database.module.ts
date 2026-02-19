import { Module } from '@nestjs/common';
import {
  SequelizeModule,
  type SequelizeModuleOptions
} from '@nestjs/sequelize';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { Ticket } from '../tickets/models/ticket.model';
import { Channel } from '../channel/channel.model';
import { TicketFeedback } from '../tickets/models/ticket-feedback.model';
import { TicketResponse } from '../tickets/models/ticket-response.model';
import { TicketConfig } from '../ticket-config/ticket-config.model';
import { AgentNote } from '../tickets/models';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env']
    }),
    SequelizeModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: async (
        configService: ConfigService
      ): Promise<SequelizeModuleOptions> => {
        console.log('Connecting to Ticket DB...', {
          host: configService.get('TICKET_DB_HOST'),
          port: configService.get('TICKET_DB_PORT'),
          username: configService.get('TICKET_DB_USERNAME'),
          database: configService.get('TICKET_DB_NAME')
        });

        const config = {
          dialect: 'postgres' as const,
          host: configService.get<string>('TICKET_DB_HOST'),
          port: parseInt(
            configService.get<string>('TICKET_DB_PORT', '5432'),
            10
          ),
          username: configService.get<string>('TICKET_DB_USERNAME'),
          password: configService.get<string>('TICKET_DB_PASSWORD'),
          database: configService.get<string>('TICKET_DB_NAME'),
          models: [
            Ticket,
            Channel,
            TicketFeedback,
            TicketResponse,
            TicketConfig,
            AgentNote
          ],
          autoLoadModels: true,
          synchronize: true,
          logging: false, // Disable SQL logging
          define: {
            timestamps: true,
            underscored: false,
            freezeTableName: false
          },
          sync: { force: false },
          pool: {
            max: 5,
            min: 0,
            acquire: 30000,
            idle: 10000
          }
        };

        return config;
      },
      inject: [ConfigService]
    })
  ],
  exports: [SequelizeModule]
})
export class DatabaseModule { }
