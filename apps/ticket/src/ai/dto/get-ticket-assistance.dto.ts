import { IsString, IsNotEmpty, IsObject } from 'class-validator';
import { Ticket } from '../../tickets/models/ticket.model';

export class GetTicketAssistanceDto {
    @IsNotEmpty()
    @IsObject()
    ticket: Ticket;

    @IsString()
    @IsNotEmpty()
    userId: string;

    @IsString()
    query?: string;
}
