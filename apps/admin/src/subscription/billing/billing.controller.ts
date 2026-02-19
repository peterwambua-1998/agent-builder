import { Controller } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { BillingService } from './billing.service';
import type { CreateBillingDto } from './dto/create-billing.dto';
import type { UpdateBillingDto } from './dto/update-billing.dto';
import { ResponseUtil } from '../common/utils/response.util';

@Controller()
export class BillingController {
    constructor(private readonly billingService: BillingService) {}

    @MessagePattern('subscription.billing.create')
    async create(data: {
        createBillingDto: CreateBillingDto;
        authorization?: string;
        userId: string;
    }) {
        try {
            const result = await this.billingService.create(
                data.createBillingDto,
                data.userId
            );
            return ResponseUtil.success(
                result,
                'Billing information created successfully',
                201
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to create billing information',
                error.message,
                400
            );
        }
    }

    @MessagePattern('subscription.billing.findBySubscriber')
    async findBySubscriber(data: {
        subscriberId: number;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const result = await this.billingService.findBySubscriber(
                data.subscriberId,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error(
                    'Billing information not found',
                    null,
                    404
                );
            }
            return ResponseUtil.success(
                result,
                'Billing information retrieved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to retrieve billing information',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.billing.update')
    async update(data: {
        subscriberId: number;
        updateBillingDto: UpdateBillingDto;
        authorization?: string;
        userId: string;
    }) {
        try {
            const result = await this.billingService.update(
                data.subscriberId,
                data.updateBillingDto,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error(
                    'Billing information not found',
                    null,
                    404
                );
            }
            return ResponseUtil.success(
                result,
                'Billing information updated successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to update billing information',
                error.message,
                400
            );
        }
    }

    @MessagePattern('subscription.billing.remove')
    async remove(data: {
        subscriberId: number;
        authorization?: string;
        userId: string;
    }) {
        try {
            const result = await this.billingService.remove(
                data.subscriberId,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error(
                    'Billing information not found',
                    null,
                    404
                );
            }
            return ResponseUtil.success(
                null,
                'Billing information deleted successfully',
                204
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to delete billing information',
                error.message,
                500
            );
        }
    }
}
