import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { LowStockAlertsService } from './low-stock-alert.service';
import type { CreateAlertDto } from './dto/create-alert.dto';
import type { UpdateAlertDto } from './dto/update-alert.dto';
import type { LowStockAlert } from './models/low-stock-alert.model';
import { ApiResponseDto } from '../common/dto/api-response.dto';

interface RequestPayload {
    projectId: string;
    userId: string;
    data?: any;
    params?: any;
    query?: any;
}

@Controller()
export class LowStockAlertsController {
    constructor(
        private readonly lowStockAlertsService: LowStockAlertsService
    ) {}

    @MessagePattern('crm.inventory.createAlert')
    async create(
        @Payload() payload: RequestPayload & { data: CreateAlertDto }
    ): Promise<ApiResponseDto<LowStockAlert>> {
        const { projectId, userId, data } = payload;
        const alert = await this.lowStockAlertsService.create(
            projectId,
            userId,
            data
        );
        return ApiResponseDto.success(
            alert,
            'Low stock alert created successfully'
        );
    }

    @MessagePattern('crm.inventory.findAllAlerts')
    async findAll(
        @Payload()
        payload: RequestPayload & {
            query?: {
                active_only?: boolean;
                resolved?: boolean;
                page?: number;
                limit?: number;
            };
        }
    ): Promise<ApiResponseDto<any>> {
        const { projectId, userId, query } = payload;

        const result = await this.lowStockAlertsService.findAll(
            projectId,
            userId,
            {
                active_only:
                    typeof query?.active_only === 'string'
                        ? query.active_only === 'true'
                            ? true
                            : query.active_only === 'false'
                              ? false
                              : undefined
                        : typeof query?.active_only === 'boolean'
                          ? query.active_only
                          : undefined,
                resolved:
                    query?.resolved === true || query?.resolved === false
                        ? query.resolved
                        : query?.resolved === 'true'
                          ? true
                          : query?.resolved === 'false'
                            ? false
                            : undefined,
                page: query?.page,
                limit: query?.limit
            }
        );

        return ApiResponseDto.success(
            result,
            `Retrieved ${result.alerts.length} low stock alerts`
        );
    }

    @MessagePattern('crm.inventory.updateAlert')
    async update(
        @Payload()
        payload: RequestPayload & {
            params?: { id: string };
            variantId?: string;
            data: UpdateAlertDto;
        }
    ): Promise<ApiResponseDto<LowStockAlert>> {
        const { params, variantId, data, projectId, userId } = payload;

        // Handle update by variantId if provided
        if (variantId) {
            const alert = await this.lowStockAlertsService.updateByVariantId(
                projectId,
                variantId,
                userId,
                data
            );
            return ApiResponseDto.success(
                alert,
                'Low stock alert updated successfully'
            );
        }

        // Otherwise update by id
        if (params?.id) {
            const alert = await this.lowStockAlertsService.update(
                params.id,
                userId,
                data
            );
            return ApiResponseDto.success(
                alert,
                'Low stock alert updated successfully'
            );
        }

        throw new Error('Either variantId or params.id must be provided');
    }

    @MessagePattern('crm.inventory.removeAlert')
    async remove(
        @Payload() payload: RequestPayload & { params: { id: string } }
    ): Promise<ApiResponseDto<null>> {
        const { params, userId } = payload;
        await this.lowStockAlertsService.remove(params.id, userId);
        return ApiResponseDto.success(
            null,
            'Low stock alert deleted successfully'
        );
    }

    @MessagePattern('crm.inventory.deleteAlert')
    async deleteByVariantId(
        @Payload() payload: RequestPayload & { variantId: string }
    ): Promise<ApiResponseDto<null>> {
        const { projectId, variantId } = payload;
        await this.lowStockAlertsService.removeByVariantId(
            projectId,
            variantId
        );
        return ApiResponseDto.success(
            null,
            'Low stock alert deleted successfully'
        );
    }
}
