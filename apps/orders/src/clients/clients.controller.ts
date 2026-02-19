import { Controller } from '@nestjs/common';
import { ClientsService } from './clients.service';
import { CreateClientDto } from '@app/common/dto/create-client.dto';
import { UpdateClientDto } from '@app/common/dto/update-client.dto';
import { MessagePattern, Payload } from '@nestjs/microservices';

@Controller()
export class ClientsController {
    constructor(private readonly clientsService: ClientsService) {}

    // this method is used to create a new client
    @MessagePattern('orders.clients.create')
    async create(@Payload() payload: { createClientDto: any; userId: string }) {
        return await this.clientsService.create(
            payload.createClientDto,
            payload.userId
        );
    }

    // this method is used to get all clients
    @MessagePattern('orders.clients.findAll')
    async findAll(@Payload() payload: { userId: string; projectId: string }) {
        let res = await this.clientsService.findAllByUser(
            payload.userId,
            payload.projectId
        );
        return res;
    }

    @MessagePattern('orders.clients.findOne')
    async findOne(@Payload() payload: { id: string }) {
        return await this.clientsService.findOne(payload.id);
    }

    // this method is used to update a client by id
    @MessagePattern('orders.clients.update')
    async update(
        @Payload()
        payload: {
            id: string;
            updateClientDto: UpdateClientDto;
            userId: string;
        }
    ) {
        return await this.clientsService.update(
            payload.id,
            payload.updateClientDto,
            payload.userId
        );
    }

    // CRM service endpoint to get all clients for lead form
    @MessagePattern('crm.clients.getAll')
    async getAllForCRM(@Payload() payload: { projectId: string }) {
        return await this.clientsService.findAllByProject(payload.projectId);
    }

    // CRM service endpoint to get contacts for a client
    @MessagePattern('crm.clients.getContacts')
    async getClientContacts(@Payload() payload: { clientId: string }) {
        return await this.clientsService.getContactsByClient(payload.clientId);
    }

    // this method is used to delete a client by id
    @MessagePattern('orders.clients.remove')
    async remove(@Payload() payload: { id: string; userId: string }) {
        return await this.clientsService.remove(payload.id, payload.userId);
    }

    // find by email of phone number
    @MessagePattern('orders.client.findByFilter')
    async findByFilter(
        @Payload() payload: { filters: any; queryType: string }
    ) {
        return await this.clientsService.findByFilter(
            payload.filters,
            payload.queryType
        );
    }
}
