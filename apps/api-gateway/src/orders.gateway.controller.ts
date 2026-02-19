import {
    Body,
    Controller,
    Get,
    Inject,
    Param,
    Post,
    Patch,
    Delete,
    Query,
    UseGuards,
    Put,
    Res,
    StreamableFile
} from '@nestjs/common';
import { Response } from 'express';
import { ClientProxy } from '@nestjs/microservices';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { UserId } from './decorators/user.decorator';
import { firstValueFrom } from 'rxjs';
import { get } from 'http';

@Controller('')
@UseGuards(JwtAuthGuard)
export class OrdersGatewayController {
    constructor(@Inject('ORDERS_SERVICE') private ordersClient: ClientProxy) { }

    // Orders endpoints
    @Get('orders')
    async findAllOrders(
        @Query() queryDto: any,
        @Query('projectId') projectId: string
    ) {
        return await firstValueFrom(
            this.ordersClient.send('crm.orders.findAll', {
                projectId,
                queryDto
            })
        );
    }

    @Post('orders')
    async createOrder(
        @Body() createOrderDto: any,
        @Body('projectId') projectId: string,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.ordersClient.send('crm.orders.create', {
                projectId,
                createOrderDto,
                userId
            })
        );
    }

    @Get('orders/:id')
    async findOneOrder(@Param('id') id: string) {
        return await firstValueFrom(
            this.ordersClient.send('crm.orders.findOne', { id })
        );
    }

    @Post('orders/:id/cancel')
    async cancelOrder(@Param('id') id: string, @UserId() userId: string) {
        return await firstValueFrom(
            this.ordersClient.send('crm.orders.cancel', { id, userId })
        );
    }

    // Invoices endpoints
    @Get('invoices')
    async findAllInvoices(
        @Query('projectId') projectId: string,
        @Query() query: any,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.ordersClient.send('crm.orders.invoices.findAll', {
                projectId,
                query,
                userId
            })
        );
    }

    // Returns endpoints
    @Post('returns/:orderId')
    async createReturn(
        @Body() createReturnDto: any,
        @Param('orderId') orderId: string,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.ordersClient.send('crm.orders.returns.create', {
                orderId,
                createReturnDto,
                userId
            })
        );
    }

    @Get('returns/:orderId')
    async findReturnsForOrder(@Param('orderId') orderId: string) {
        return await firstValueFrom(
            this.ordersClient.send('crm.orders.returns.findForOrder', {
                orderId
            })
        );
    }

    @Get('returns')
    async getAllReturns(
        @Query('projectId') projectId: string,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.ordersClient.send('crm.orders.returns.findAll', {
                projectId,
                userId
            })
        );
    }

    @Get('return/:returnId')
    async getReturnById(@Param('returnId') returnId: string) {
        return await firstValueFrom(
            this.ordersClient.send('crm.orders.returns.findById', {
                returnId
            })
        );
    }

    @Post('return/:returnId/approve')
    async approveReturn(
        @Param('returnId') returnId: string,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.ordersClient.send('crm.orders.returns.approve', {
                returnId,
                userId
            })
        );
    }

    @Post('return/:returnId/reject')
    async rejectReturn(
        @Param('returnId') returnId: string,
        @Body('rejectionReason') rejectionReason: string,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.ordersClient.send('crm.orders.returns.reject', {
                returnId,
                userId,
                rejectionReason
            })
        );
    }

    // Clients endpoints
    @Get('crm/clients/:projectId')
    async getClients(
        @Param('projectId') projectId: string,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.ordersClient.send('orders.clients.findAll', {
                projectId,
                userId
            })
        );
    }

    @Get('/crm/client/:id')
    async getClientById(@Param('id') id: string) {
        return await firstValueFrom(
            this.ordersClient.send('orders.clients.findOne', {
                id
            })
        );
    }

    @Post('crm/clients')
    async createClient(
        @Body() createClientDto: any,
        @Body('projectId') projectId: string,
        @UserId() userId: string
    ) {
        console.log('projectId==', createClientDto);
        createClientDto.projectId = projectId;
        return await firstValueFrom(
            this.ordersClient.send('orders.clients.create', {
                createClientDto,
                userId
            })
        );
    }

    @Post('crm/clients/:id')
    async updateClient(
        @Param('id') id: string,
        @Body() updateClientDto: any,
        @Body('projectId') projectId: string,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.ordersClient.send('orders.clients.update', {
                projectId,
                id,
                updateClientDto,
                userId
            })
        );
    }

    @Delete('clients/:id/delete')
    async deleteClient(
        @Param('id') id: string,
        @Body('projectId') projectId: string,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.ordersClient.send('orders.clients.remove', {
                projectId,
                id,
                userId
            })
        );
    }

    @Get('client/orders/:projectId/:clientId')
    async getOrdersByClientId(
        @Param('projectId') projectId: string,
        @Param('clientId') clientId: string
    ) {
        return await firstValueFrom(
            this.ordersClient.send('crm.orders.getOrdersByClientId', {
                projectId,
                clientId
            })
        );
    }

    //  contacts endpoints
    @Get('crm/contact/:id')
    async getContactsById(@Param('id') id: string, @UserId() userId: string) {
        return await firstValueFrom(
            this.ordersClient.send('orders.contacts.findOne', {
                id,
                userId
            })
        );
    }

    @Get('crm/contacts/all/:projectId')
    async getContacts(
        @Param('projectId') projectId: string,
        @UserId() userId: string,
        @Query('page') page?: number,
        @Query('limit') limit?: number,
        @Query('search') search?: string,
    ) {
        const query = {
            limit: limit ? Number(limit) : undefined,
            page: limit ? Number(page) : undefined,
            search: search ? search : undefined
        }
        return await firstValueFrom(
            this.ordersClient.send('orders.contacts.findAll', {
                userId,
                projectId,
                query
            })
        );
    }

    @Post('crm/contacts')
    async createContact(
        @Body() createContactDto: any,
        @Body('projectId') projectId: string,
        @UserId() userId: string
    ) {
        createContactDto.projectId = projectId;
        return await firstValueFrom(
            this.ordersClient.send('orders.contacts.create', {
                createContactDto,
                userId
            })
        );
    }

    @Put('crm/contacts/:contactId')
    async updateContact(
        @Param('contactId') contactId: string,
        @Body() updateContactDto: any,
        @Body('projectId') projectId: string,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.ordersClient.send('orders.contacts.update', {
                contactId,
                updateContactDto,
                userId
            })
        );
    }

    @Delete('crm/contact/:id')
    async deleteContact(@Param('id') id: string, @UserId() userId: string) {
        return await firstValueFrom(
            this.ordersClient.send('orders.contacts.remove', {
                id,
                userId
            })
        );
    }

    // Client Notes endpoints
    @Post('crm/notes')
    async createClientNote(
        @Body() createClientNoteDto: any,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.ordersClient.send('orders.clientNotes.create', {
                dto: createClientNoteDto,
                userId
            })
        );
    }

    @Get('crm/clients/:clientId/notes')
    async getNotesByClientId(
        @UserId() userId: string,
        @Param('clientId') clientId: string
    ) {
        return await firstValueFrom(
            this.ordersClient.send('orders.clientNotes.findAll', {
                userId,
                clientId
            })
        );
    }

    @Get('client-notes/:id')
    async findOneClientNote(@Param('id') id: string, @UserId() userId: string) {
        return await firstValueFrom(
            this.ordersClient.send('orders.clientNotes.findOne', { id, userId })
        );
    }

    @Put('cm/notes/:id')
    async updateNote(
        @Param('id') id: string,
        @Body() updateClientNoteDto: any,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.ordersClient.send('orders.clientNotes.update', {
                id,
                updateClientNoteDto,
                userId
            })
        );
    }

    @Delete('crm/notes/:id')
    async deleteNote(@Param('id') id: string, @UserId() userId: string) {
        return await firstValueFrom(
            this.ordersClient.send('orders.clientNotes.remove', { id, userId })
        );
    }

    // Client Documents endpoints
    @Get('crm/clients/:clientId/documents')
    async getDocumentsByClientId(
        @UserId() userId: string,
        @Param('clientId') clientId: string
    ) {
        return await firstValueFrom(
            this.ordersClient.send('orders.clientDocuments.findAll', {
                userId,
                clientId
            })
        );
    }

    @Get('crm/clients/:clientId/contacts')
    async getClientContacts(@Param('clientId') clientId: string) {
        return await firstValueFrom(
            this.ordersClient.send('orders.clientContacts.findAll', {
                clientId
            })
        );
    }

    @Post('crm/documents')
    async createClientDocument(
        @Body() createClientDocumentDto: any,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.ordersClient.send('orders.clientDocuments.create', {
                dto: createClientDocumentDto,
                userId
            })
        );
    }

    @Delete('crm/documents/:id')
    async deleteDocument(@Param('id') id: string, @UserId() userId: string) {
        return await firstValueFrom(
            this.ordersClient.send('orders.clientDocuments.remove', {
                id,
                userId
            })
        );
    }

    // implement download document

    // Tags endpoints
    @Post('crm/tags/:projectId')
    async createTag(
        @Body() createTagDto: any,
        @Param('projectId') projectId: string,
        @UserId() userId: string
    ) {
        console.log('projectId', projectId);
        createTagDto.projectId = projectId;
        return await firstValueFrom(
            this.ordersClient.send('orders.tags.create', {
                ...createTagDto,
                userId
            })
        );
    }

    @Get('crm/tags/:projectId')
    async getTags(
        @UserId() userId: string,
        @Param('projectId') projectId: string
    ) {
        return await firstValueFrom(
            this.ordersClient.send('orders.tags.findAll', { userId, projectId })
        );
    }

    @Get('crm/tags/:id')
    async getTagById(@Param('id') id: string, @UserId() userId: string) {
        return await firstValueFrom(
            this.ordersClient.send('orders.tags.findOne', { id, userId })
        );
    }

    @Put('crm/tags/:id')
    async updateTag(
        @Param('id') id: string,
        @Body() updateTagDto: any,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.ordersClient.send('orders.tags.update', {
                id,
                updateTagDto,
                userId
            })
        );
    }

    @Delete('crm/tags/:id')
    async deleteTag(@Param('id') id: string, @UserId() userId: string) {
        return await firstValueFrom(
            this.ordersClient.send('orders.tags.remove', { id, userId })
        );
    }

    // Contact Tags endpoints
    @Get('crm/tags/:id/contacts')
    async getContactsByTagId(
        @Param('id') id: string,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.ordersClient.send('orders.contactTags.findOne', { id, userId })
        );
    }

    @Post('contact-tags')
    async createContactTag(
        @Body() createContactTagDto: any,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.ordersClient.send('orders.contactTags.create', {
                dto: createContactTagDto,
                userId
            })
        );
    }

    @Get('contact-tags')
    async findAllContactTags(@UserId() userId: string) {
        return await firstValueFrom(
            this.ordersClient.send('orders.contactTags.findAll', { userId })
        );
    }

    @Patch('contact-tags/:id')
    async updateContactTag(
        @Param('id') id: string,
        @Body() updateContactTagDto: any,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.ordersClient.send('orders.contactTags.update', {
                id,
                updateContactTagDto,
                userId
            })
        );
    }

    @Delete('contact-tags/:id')
    async removeContactTag(@Param('id') id: string, @UserId() userId: string) {
        return await firstValueFrom(
            this.ordersClient.send('orders.contactTags.remove', { id, userId })
        );
    }

    @Post('orders/:id/send-invoice-email')
    async sendInvoiceEmail(
        @Param('id') orderId: string,
        @Body() body: { contactEmail: string }
    ) {
        return await firstValueFrom(
            this.ordersClient.send('crm.orders.sendInvoiceEmail', {
                orderId,
                contactEmail: body.contactEmail
            })
        );
    }

    @Get('orders/:id/invoice/pdf')
    async generateInvoicePdf(
        @Param('id') orderId: string,
        @Res({ passthrough: true }) res: Response,
        @UserId() userId: string
    ) {
        const response = await firstValueFrom(
            this.ordersClient.send('crm.orders.generateInvoicePdf', {
                orderId,
                userId
            })
        );

        if (response.success) {
            // Convert the data back to Buffer if it's not already
            const pdfBuffer = Buffer.from(response.data);

            res.set({
                'Content-Type': 'application/pdf',
                'Content-Disposition': `attachment; filename="Invoice-${orderId}.pdf"`,
                'Content-Length': pdfBuffer.length
            });

            return new StreamableFile(pdfBuffer);
        } else {
            throw new Error(response.error || 'Failed to generate invoice PDF');
        }
    }

    @Get('orders/:id/print')
    async printOrder(
        @Param('id') orderId: string,
        @Res({ passthrough: true }) res: Response,
        @UserId() userId: string
    ) {
        const response = await firstValueFrom(
            this.ordersClient.send('crm.orders.printOrder', { orderId, userId })
        );

        if (response.success) {
            // Convert the data back to Buffer if it's not already
            const pdfBuffer = Buffer.from(response.data);

            res.set({
                'Content-Type': 'application/pdf',
                'Content-Disposition': `inline; filename="Order-${orderId}.pdf"`,
                'Content-Length': pdfBuffer.length
            });

            return new StreamableFile(pdfBuffer);
        } else {
            throw new Error(response.error || 'Failed to generate order PDF');
        }
    }

    @Post('orders/checkout/:projectId')
    async processCheckout(
        @Param('projectId') projectId: string,
        @UserId() userId: string,
        @Body()
        checkoutData: {
            cartItems: any[];
            customer: any;
            shippingDetails?: any;
            paymentProvider: 'mpesa' | 'paypal' | 'paystack' | 'stripe';
            deliveryMethod?: string;
            generateInvoice?: boolean;
        }
    ) {
        return await firstValueFrom(
            this.ordersClient.send('crm.orders.processCheckout', {
                projectId,
                userId,
                checkoutData
            })
        );
    }
}
