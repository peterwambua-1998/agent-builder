import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { TicketAIService } from './services/ticket-ai.service';
import { IntergrationService } from './services/myModel';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { TicketRagService } from './services/ticket-rag.service';
import { TicketAiController } from './ticket-ai.controller';
import { VectorModule } from './vector/vector.module';

@Module({
    imports: [
        HttpModule,
        VectorModule,
        ClientsModule.register([
            {
                name: 'INTEGRATIONS_SERVICE',
                transport: Transport.TCP,
                options: { host: 'localhost', port: 3008 }
            }
        ])
    ],
    controllers: [TicketAiController],
    providers: [TicketAIService, IntergrationService, TicketRagService],
    exports: [TicketAIService, IntergrationService, TicketRagService]
})
export class AIModule {}
