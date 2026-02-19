export class CreateContactDto {
    name: string;
    username?: string;
    phone?: string;
    email?: string;
    profileUrl?: string;
    note?: string;
    physicalAddress?: string;
    country: string;
    source?: string;
    state?: string;
    town?: string;
    zipCode?: string;
    preferredContactChannel: string;
    lastInteractionDate?: Date;
    clientId?: string;
    tagIds?: string[];
    projectId?: string;
}
