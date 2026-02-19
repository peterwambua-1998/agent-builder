import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Ticket } from './models/ticket.model';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { ticketStatusEnum } from './enums/ticket-status.enum';
import { ticketConditionEnum } from './enums/ticket-condition.enum';

@Injectable()
export class TicketsProducerService {
    constructor(
        @InjectModel(Ticket) private ticketModel: typeof Ticket,
        @InjectQueue('ticketsQueue') private readonly ticketsQueue: Queue
    ) {}

    // async scheduleSlaJobs(ticketId: string, createdAt: Date) {
    //   const now = new Date();

    //   // Schedule first notification (4 hours after creation)
    //   const firstNotificationTime = new Date(createdAt.getTime() + 4 * 60 * 60 * 1000);
    //   const firstDelay = firstNotificationTime.getTime() - now.getTime();

    //   // Schedule second notification (6 hours after creation)
    //   const secondNotificationTime = new Date(createdAt.getTime() + 6 * 60 * 60 * 1000);
    //   const secondDelay = secondNotificationTime.getTime() - now.getTime();

    //   // Add first job (2-hour warning)
    //   await this.ticketsQueue.add('handleSlaWarning', { ticketId }, { delay: firstDelay });

    //   // Add second job (SLA breach)
    //   await this.ticketsQueue.add('slaBreach', { ticketId }, { delay: secondDelay });
    // }

    // TODO: Resolved status needs sorting out
    async scheduleSLAJobs(ticket: Partial<Ticket>, isNew: boolean = false) {
        const now = new Date();
    }

    async sendTest(ticketId: string, createdAt: Date) {
        const now = new Date();
        console.log('sendTest');
        // Schedule first notification (4 hours after creation)
        const firstNotificationTime = new Date(
            createdAt.getTime() + 2 * 60 * 1000
        );
        const firstDelay = firstNotificationTime.getTime() - now.getTime();

        // Schedule second notification (6 hours after creation)
        const secondNotificationTime = new Date(
            createdAt.getTime() + 3 * 60 * 1000
        );
        const secondDelay = secondNotificationTime.getTime() - now.getTime();

        // Add first job (2-hour warning)
        await this.ticketsQueue.add(
            'process',
            { ticketId, processName: 'slaWarning' },
            { delay: firstDelay }
        );

        // Add second job (SLA breach)
        await this.ticketsQueue.add(
            'process',
            { ticketId, processName: 'slaBreach' },
            { delay: secondDelay }
        );
    }
}
