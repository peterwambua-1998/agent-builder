export class CreateClientDto {
    userId: string;
    projectId: string;
    name: string;
    phone?: string;
    email?: string;
    physicalAddress?: string;
    preferredContactChannel?: string;
    lastInteractionDate?: Date;
    source?: 'phone' | 'email' | 'website';
}
