import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ConfigModule } from '@nestjs/config';
import { Call } from './models/call.model';
import { Contact } from './models/contact.model';
import { CallLog } from './models/call-log.model';
import { CallCenterService } from './services/call-center.service';
import { SipGatewayService } from './services/sip-gateway.service';
import { CallCenterController } from './controllers/call-center.controller';
import { CallSignalingController } from './controllers/call-signaling.controller';
import { CallCenterGateway } from './gateways/call-center.gateway';
import { NoteService } from './services/note.service';
import { Note } from './models/note.model';
import { NoteController } from './controllers/note.controller';
import { Recording } from './models/recording.model';
import { AsteriskAMIService } from './trunk/services/Asterisk ami.service';
import { QueueService } from './services/queue.service';
import { QueueSettings } from './models/queue-settings.model';
import { CallQueue } from './models/queue.model';
import { IVRFlow } from './models/ivr-flow.model';
import { IVRSession } from './models/ivr-session.model';
import { IVRService } from './services/ivr.service';

@Module({
    imports: [
        ConfigModule.forRoot(),
         ClientsModule.register([
                    {
                        name: 'ADMIN_SERVICE',
                        transport: Transport.TCP,
                        options: { host: 'localhost', port: 3012 }
                    }
                ]),
        SequelizeModule.forFeature([Call, Contact, CallLog,CallQueue, QueueSettings,IVRFlow,IVRSession, Note,Recording])
    ],
    controllers: [
        CallCenterController,
        CallSignalingController,
        NoteController
    ],
    providers: [
        CallCenterService,
        SipGatewayService,
        CallCenterGateway,
        AsteriskAMIService,
        IVRService, 
        QueueService,
        NoteService
    ],
    exports: [CallCenterService, SipGatewayService,AsteriskAMIService,QueueService,IVRService, NoteService]
})
export class CallCenterModule {}
