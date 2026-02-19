import { Controller } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { InvoicesService } from './invoices.service';
import type { CreateInvoiceDto } from './dto/create-invoice.dto';
import type { UpdateInvoiceDto } from './dto/update-invoice.dto';
import { ResponseUtil } from '../common/utils/response.util';

@Controller()
export class InvoicesController {
    constructor(private readonly invoicesService: InvoicesService) {}

    @MessagePattern('subscription.invoices.create')
    async create(data: {
        createInvoiceDto: CreateInvoiceDto;
        authorization?: string;
        userId: string;
    }) {
        try {
            const result = await this.invoicesService.create(
                data.createInvoiceDto,
                data.userId
            );
            return ResponseUtil.success(
                result,
                'Invoice created successfully',
                201
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to create invoice',
                error.message,
                400
            );
        }
    }

    @MessagePattern('subscription.invoices.findAll')
    async findAll(data: {
        page?: number;
        limit?: number;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const { page = 1, limit = 10, userId } = data;
            const result = await this.invoicesService.findAll(
                page,
                limit,
                userId
            );
            return ResponseUtil.paginated(
                result.data,
                page,
                limit,
                result.total,
                'Invoices retrieved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to retrieve invoices',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.invoices.findBySubscription')
    async findBySubscription(data: {
        subscriptionId: number;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const result = await this.invoicesService.findBySubscription(
                data.subscriptionId,
                data.userId
            );
            return ResponseUtil.success(
                result,
                'Subscription invoices retrieved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to retrieve subscription invoices',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.invoices.findByStatus')
    async findByStatus(data: {
        status: string;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const result = await this.invoicesService.findByStatus(
                data.status,
                data.userId
            );
            return ResponseUtil.success(
                result,
                'Invoices by status retrieved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to retrieve invoices by status',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.invoices.findOne')
    async findOne(data: {
        id: number;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const result = await this.invoicesService.findOne(
                data.id,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error('Invoice not found', null, 404);
            }
            return ResponseUtil.success(
                result,
                'Invoice retrieved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to retrieve invoice',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.invoices.findByNumber')
    async findByInvoiceNumber(data: {
        invoiceNumber: string;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const result = await this.invoicesService.findByInvoiceNumber(
                data.invoiceNumber,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error('Invoice not found', null, 404);
            }
            return ResponseUtil.success(
                result,
                'Invoice retrieved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to retrieve invoice',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.invoices.update')
    async update(data: {
        id: number;
        updateInvoiceDto: UpdateInvoiceDto;
        authorization?: string;
        userId: string;
    }) {
        try {
            const result = await this.invoicesService.update(
                data.id,
                data.updateInvoiceDto,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error('Invoice not found', null, 404);
            }
            return ResponseUtil.success(result, 'Invoice updated successfully');
        } catch (error) {
            return ResponseUtil.error(
                'Failed to update invoice',
                error.message,
                400
            );
        }
    }

    @MessagePattern('subscription.invoices.markAsPaid')
    async markAsPaid(data: {
        id: number;
        authorization?: string;
        userId: string;
    }) {
        try {
            const result = await this.invoicesService.markAsPaid(
                data.id,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error('Invoice not found', null, 404);
            }
            return ResponseUtil.success(
                result,
                'Invoice marked as paid successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to mark invoice as paid',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.invoices.remove')
    async remove(data: { id: number; authorization?: string; userId: string }) {
        try {
            const result = await this.invoicesService.remove(
                data.id,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error('Invoice not found', null, 404);
            }
            return ResponseUtil.success(
                null,
                'Invoice deleted successfully',
                204
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to delete invoice',
                error.message,
                500
            );
        }
    }
}
