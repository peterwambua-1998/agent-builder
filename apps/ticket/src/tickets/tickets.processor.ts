import { Processor, WorkerHost } from '@nestjs/bullmq';
import { TicketsService } from './service/tickets.service';
import { Job } from 'bullmq';
import { ticketConditionEnum } from './enums/ticket-condition.enum';
import { ticketStatusEnum } from './enums/ticket-status.enum';
import { InjectModel } from '@nestjs/sequelize';

@Processor('ticketsQueue')
export class TicketsProcessor extends WorkerHost {
    constructor(private readonly ticketService: TicketsService) {
        super();
    }
    async process(job: Job<any, any, string>): Promise<any> {
        switch (job.name) {
            default:
                return 'not implemented';
        }
    }
}
