import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ConfigModule } from '@nestjs/config';
import { HttpModule } from '@nestjs/axios';

import { TrunkController } from './trunk.controller';
import { SipTrunkService } from './services/sip-trunk.service';
import { AsteriskConfigService } from './services/asterisk-config.service';

import { SipTrunk } from './models/sip-trunk.model';
import { CallLog, SipDid, SipProvider } from './models';
import { SmsService } from './services/sms.service';

@Module({
  imports: [
    SequelizeModule.forFeature([
      SipTrunk,
      SipProvider,
      SipDid,
      CallLog
    ]),
    ClientsModule.register([
      {
        name: 'INTEGRATIONS_SERVICE',
        transport: Transport.TCP,
        options: {
          host: 'localhost',
          port: 3008
        }
      }
    ]),
    ConfigModule,
    HttpModule
  ],
  controllers: [TrunkController],
  providers: [SipTrunkService, AsteriskConfigService, SmsService],
  exports: [
    SequelizeModule,
    SipTrunkService,
    SmsService,
    AsteriskConfigService,
  ],
})
export class TrunkModule {}