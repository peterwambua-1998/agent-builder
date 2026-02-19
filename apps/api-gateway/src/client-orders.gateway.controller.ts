import {
    Controller,
    Get,
    Param,
    UseGuards,
    Req,
    Inject,
    Logger
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { ClientJwtAuthGuard } from './guards/client-jwt-auth.guard';

@Controller('client-portal')
@UseGuards(ClientJwtAuthGuard)
export class ClientOrdersGatewayController {
    private readonly logger = new Logger(ClientOrdersGatewayController.name);

    constructor(
        @Inject('ORDERS_SERVICE')
        private readonly ordersService: ClientProxy
    ) {}

    @Get('orders')
    async getClientOrders(@Req() req: any) {
        try {
            const { email } = req.client;

            this.logger.log(`Getting orders for client: ${email}`);

            const result = await firstValueFrom(
                this.ordersService.send('crm.orders.getByContactEmail', {
                    email
                })
            );

            return result;
        } catch (error) {
            this.logger.error('Error getting client orders:', error);
            throw error;
        }
    }

    @Get('orders/:id')
    async getClientOrderById(@Req() req: any, @Param('id') orderId: string) {
        try {
            const { email } = req.client;

            this.logger.log(`Getting order ${orderId} for client: ${email}`);

            const result = await firstValueFrom(
                this.ordersService.send('crm.orders.getByIdForContact', {
                    orderId,
                    email
                })
            );

            return result;
        } catch (error) {
            this.logger.error('Error getting client order:', error);
            throw error;
        }
    }
}
