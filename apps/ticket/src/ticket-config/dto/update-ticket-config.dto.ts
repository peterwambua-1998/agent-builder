import { PartialType } from '@nestjs/mapped-types';
import { CreateTicketConfigDto } from './create-ticket-config.dto';

export class UpdateTicketConfigDto extends PartialType(CreateTicketConfigDto) {
    id: string;
}
