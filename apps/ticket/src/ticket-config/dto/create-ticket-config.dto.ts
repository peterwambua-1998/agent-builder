export class CreateTicketConfigDto {
    user_id: string;
    max_tickets_per_agent?: number = 10;
    clientDomainName?: string;
    linkColor?: string;
    primaryColor?: string = 'green';
    secondaryColor?: string = 'red';
    buttonColor?: string = 'lightgreen';
    ticketName?: string;
    logo?: string;
    project_id?: string
}
