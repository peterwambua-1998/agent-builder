export enum ticketConditionEnum {
    NO_AGENT = 'noAgent',
    NO_DUE_DATE = 'noDueDate',
    DUE_DATE_DUE = 'dueDateDue',

    RESOLVED = 'onTicketResolved',
    ASSIGNED = 'onTicketAssignment',
    CREATED = 'onTicketCreated',
    SLA_WARNING = 'onSlaWarning',
    SLA_BREACH = 'onSlaBreach'
}
