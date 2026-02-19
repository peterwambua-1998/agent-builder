import { PartialType } from '@nestjs/mapped-types';
import { CreateTicketDto } from 'apps/ticket/src/tickets/dto/create-ticket.dto';

export class UpdateTicketDto extends PartialType(CreateTicketDto) {
    id: string;
}
