import { PartialType } from '@nestjs/swagger';
import { CreateTicketFieldDto } from './create-ticket-field.dto';

export class UpdateTicketFieldDto extends PartialType(CreateTicketFieldDto) {}
