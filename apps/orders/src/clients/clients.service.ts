import {
    Injectable,
    NotFoundException,
    ForbiddenException,
    Inject,
    Logger
} from '@nestjs/common';
import { CreateClientDto } from '@app/common/dto/create-client.dto';
import { UpdateClientDto } from '@app/common/dto/update-client.dto';
import { InjectModel } from '@nestjs/sequelize';
import { Client } from './clients.model';
import { Contact } from '../contacts/contacts.model';
import { Order } from '../order/models/order.model';
import { OrderItem } from '../order/models/order-item.model';
import { Invoice } from '../invoices/models/invoice.model';
import { catchError, firstValueFrom, of, timeout } from 'rxjs';
import { ClientProxy } from '@nestjs/microservices';

@Injectable()
export class ClientsService {
    private readonly logger = new Logger(ClientsService.name);

    constructor(
        @InjectModel(Client)
        private clientModel: typeof Client,
        @InjectModel(Contact)
        private contactModel: typeof Contact,
        @Inject('CATALOG_SERVICE')
        private readonly catalogClient: ClientProxy,

        @Inject('INVENTORY_SERVICE')
        private readonly inventoryClient: ClientProxy
    ) {}

    private async getProductVariant(variantId: string): Promise<any> {
        try {
            const result = await firstValueFrom(
                this.catalogClient
                    .send('crm.catalog.get_product_variant_by_id', variantId)
                    .pipe(
                        timeout(5000),
                        catchError((error) => {
                            this.logger.error(
                                `Failed to get variant ${variantId}:`,
                                error
                            );
                            return of(null);
                        })
                    )
            );

            return result;
        } catch (error) {
            this.logger.error(`Error getting variant ${variantId}:`, error);
            return null;
        }
    }

    private async getInventoryStock(stockId: string): Promise<any> {
        try {
            const result = await firstValueFrom(
                this.inventoryClient
                    .send('crm.inventory.getStockById', { stockId })
                    .pipe(
                        timeout(5000),
                        catchError((error) => {
                            this.logger.error(
                                `Failed to get inventory stock ${stockId}:`,
                                error
                            );
                            return of(null);
                        })
                    )
            );
            return result;
        } catch (error) {
            this.logger.error(
                `Error getting inventory stock ${stockId}:`,
                error
            );
            return null;
        }
    }

    async create(createClientDto: Partial<CreateClientDto>, userId: string) {
        try {
            return await this.clientModel.create({
                ...createClientDto,
                userId
            });
        } catch (error) {
            console.error('Error creating client:', error.message);
            throw error;
        }
    }

    async findAllByUser(userId: string, projectId: string) {
        try {
            return await this.clientModel.findAll({
                where: { userId, projectId },
                include: [
                    {
                        model: Contact,
                        required: false,
                        attributes: ['id', 'name', 'email', 'phone']
                    }
                ],
                order: [['createdAt', 'DESC']]
            });
        } catch (error) {
            console.error('Error finding clients by user:', error.message);
            throw error;
        }
    }

    async findOne(id: string) {
        try {
            const client = await this.clientModel.findByPk(id, {
                include: [
                    {
                        model: Contact,
                        required: false,
                        attributes: ['id', 'name', 'email', 'phone']
                    },
                    {
                        model: Order,
                        include: [OrderItem]
                    },
                    {
                        model: Invoice
                    }
                ]
            });

            if (!client) {
                throw new NotFoundException('Client not found');
            }

            let orders = client?.orders;

            console.log(client?.orders);

            let enrichedOrders: any = null;

            if (orders) {
                enrichedOrders = await Promise.all(
                    orders.map(async (order) => {
                        const orderJson = order.toJSON();

                        // Enrich order items with variant and product data
                        if (
                            orderJson.orderItems &&
                            orderJson.orderItems.length > 0
                        ) {
                            const enrichedItems = await Promise.all(
                                orderJson.orderItems.map(async (item: any) => {
                                    const [variant, inventoryStock] =
                                        await Promise.all([
                                            this.getProductVariant(
                                                item.variantId
                                            ),
                                            this.getInventoryStock(
                                                item.inventoryStockId
                                            )
                                        ]);

                                    return {
                                        ...item,
                                        variant: variant || null,
                                        inventoryStock: inventoryStock || null
                                    };
                                })
                            );
                            orderJson.orderItems = enrichedItems;
                        }

                        return orderJson;
                    })
                );
            }

            if (enrichedOrders) {
                let newClient = client.toJSON();
                newClient.orders = enrichedOrders;
                return newClient;
            }

            return client;
        } catch (error) {
            console.error('Error finding client:', error.message);
            throw error;
        }
    }

    async update(
        id: string,
        updateClientDto: Partial<UpdateClientDto>,
        userId: string
    ) {
        try {
            // First check if the client exists and belongs to the user
            const client = await this.findOne(id);

            updateClientDto.userId = userId;

            const [updated] = await this.clientModel.update(updateClientDto, {
                where: { id, userId }
            });

            if (updated === 0) {
                throw new NotFoundException(
                    'Client not found or no changes made'
                );
            }

            // Return updated client with relationships
            return await this.findOne(id);
        } catch (error) {
            console.error('Error updating client:', error.message);
            throw error;
        }
    }

    async remove(id: string, userId: string) {
        try {
            // First check if the client exists and belongs to the user
            await this.findOne(id);

            const deleted = await this.clientModel.destroy({
                where: { id, userId }
            });

            if (deleted === 0) {
                throw new NotFoundException(
                    'Client not found or already deleted'
                );
            }

            return { success: true, message: 'Client deleted successfully' };
        } catch (error) {
            console.error('Error deleting client:', error.message);
            throw error;
        }
    }

    async findByFilter(filters: any, queryType: string) {
        try {
            if (queryType == 'client') {
                let where: any = {};
                if (!filters.taxId) {
                    throw new Error('tax id not included');
                }
                where.taxId = filters.taxId;
                return await this.clientModel.findOne({ where });
            }

            if (queryType == 'contact') {
                let where: any = {};
                if (!filters.email) {
                    throw new Error('email not included');
                }
                where.email = filters.email;

                return await this.contactModel.findOne({ where });
            }
        } catch (error) {
            throw error;
        }
    }

    // For CRM service: Get all clients by project with contacts
    async findAllByProject(projectId: string) {
        try {
            return await this.clientModel.findAll({
                where: { projectId },
                include: [
                    {
                        model: Contact,
                        required: false,
                        attributes: ['id', 'name', 'email', 'phone']
                    }
                ],
                order: [['createdAt', 'DESC']]
            });
        } catch (error) {
            console.error('Error finding clients by project:', error.message);
            throw error;
        }
    }

    // For CRM service: Get contacts for a specific client
    async getContactsByClient(clientId: string) {
        try {
            return await this.contactModel.findAll({
                where: { clientId },
                attributes: [
                    'id',
                    'name',
                    'email',
                    'phone',
                    'physicalAddress',
                    'preferredContactChannel'
                ],
                order: [['createdAt', 'DESC']]
            });
        } catch (error) {
            console.error('Error getting contacts by client:', error.message);
            throw error;
        }
    }
}
