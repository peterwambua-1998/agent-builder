import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { InvoicesService } from './invoices.service';

@Controller()
export class InvoicesController {
    constructor(private readonly invoicesService: InvoicesService) {}

    @MessagePattern('crm.orders.invoices.findAll')
    async findAll(
        @Payload() data: { projectId: string; query: any; userId: string }
    ) {
        try {
            const result = await this.invoicesService.findAll(
                data.projectId,
                data.query,
                data.userId
            );
            return {
                success: true,
                message: `Retrieved ${result.invoices.length} invoices successfully`,
                data: result,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to retrieve invoices',
                error: error.message,
                timestamp: new Date().toISOString()
            };
        }
    }

    @MessagePattern('crm.orders.invoices.findOne')
    async findOne(@Payload() data: { invoiceId: string }) {
        return await this.invoicesService.findOne(data.invoiceId);
    }

    @MessagePattern('crm.orders.invoices.updateStatus')
    async updateStatus(@Payload() data: { invoiceId: string; status: string }) {
        try {
            const result = await this.invoicesService.updateStatus(data);
            return {
                success: true,
                message: 'Invoice status updated successfully',
                data: result,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            console.error('Error updating invoice status:', error);
            return {
                success: false,
                message: 'Failed to update invoice status',
                error: error.message,
                timestamp: new Date().toISOString()
            };
        }
    }
}
