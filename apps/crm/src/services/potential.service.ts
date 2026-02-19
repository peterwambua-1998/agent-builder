import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { PotentialClient } from '../models/potential-client.model';
import { PotentialContact } from '../models/potential-contact.model';

@Injectable()
export class Potential {
    /**
     *
     */
    constructor(
        @InjectModel(PotentialClient)
        private readonly potentialClient: typeof PotentialClient,
        @InjectModel(PotentialContact)
        private readonly potentialContact: typeof PotentialContact
    ) {}

    async getClientAndContacts(projectId: string) {
        try {
            let clients = await this.potentialClient.findAll({
                where: { projectId },
                include: [PotentialContact]
            });
            console.log(clients);
            return clients;
        } catch (error) {
            console.log(error);
            throw error;
        }
    }
}
