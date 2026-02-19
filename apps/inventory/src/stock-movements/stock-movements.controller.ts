import {
    BadRequestException,
    Controller,
    Inject,
    NotFoundException
} from '@nestjs/common';
import { ClientProxy, MessagePattern, Payload } from '@nestjs/microservices';
import { StockMovementsService } from './stock-movements.service';
import { ApiResponseDto } from '../common/dto/api-response.dto';
import { firstValueFrom } from 'rxjs';

interface RequestPayload {
    projectId: string;
    userId: string;
    query?: {
        variant_id?: string;
        reference_type?: string;
        start_date?: string;
        end_date?: string;
        page?: number;
        limit?: number;
    };
}

interface CreateStockMovementPayload {
    projectId: string;
    userId: string;
    data: {
        variant_id: string;
        inventoryStockId: string;
        quantity: number;
        reference_type: string;
        reference_id: string;
        notes: string;
        created_by: string;
    };
}

@Controller()
export class StockMovementsController {
    constructor(
        private readonly stockMovementsService: StockMovementsService,
        @Inject('PROJECT_SERVICE')
        private projectClient: ClientProxy
    ) {}

    private async ensureProjectExists(userId: string, projectId: string) {
        let project = await firstValueFrom(
            this.projectClient.send('project.getById', {
                id: projectId,
                userId
            })
        );

        if (!project) {
            throw new NotFoundException('Project was not found');
        }

        return project;
    }

    @MessagePattern('crm.inventory.createStockMovement')
    async createStockMovement(
        @Payload() payload: CreateStockMovementPayload
    ): Promise<ApiResponseDto<any>> {
        try {
            const { projectId, userId, data } = payload;

            if (!payload.userId || !payload.projectId) {
                throw new BadRequestException(
                    'Project ID and User ID is required'
                );
            }

            await this.ensureProjectExists(payload.userId, payload.projectId);

            // Create the stock movement record
            const movement = await this.stockMovementsService.create({
                projectId,
                variant_id: data.variant_id,
                quantity: data.quantity,
                reference_type: data.reference_type,
                reference_id: data.reference_id,
                notes: data.notes,
                created_by: data.created_by,
                userId
            });

            return ApiResponseDto.success(
                { success: true, movement },
                'Stock movement created successfully'
            );
        } catch (error) {
            console.error('Error creating stock movement:', error);
            return ApiResponseDto.error(
                `Failed to create stock movement: ${error.message}`,
                [{ success: false, error: error.message }]
            );
        }
    }

    @MessagePattern('crm.inventory.findAllStockMovements')
    async findAll(
        @Payload() payload: RequestPayload
    ): Promise<ApiResponseDto<any>> {
        try {
            if (!payload.userId || !payload.projectId) {
                throw new BadRequestException(
                    'Project ID and User ID is required'
                );
            }

            await this.ensureProjectExists(payload.userId, payload.projectId);

            const { projectId, userId, query } = payload;

            const result = await this.stockMovementsService.findAll(
                projectId,
                userId,
                {
                    variant_id: query?.variant_id,
                    reference_type: query?.reference_type,
                    start_date: query?.start_date
                        ? new Date(query.start_date)
                        : undefined,
                    end_date: query?.end_date
                        ? new Date(query.end_date)
                        : undefined,
                    page: query?.page,
                    limit: query?.limit
                }
            );

            const message = `Retrieved ${result.movements.length} stock movements`;
            return ApiResponseDto.success(result, message);
        } catch (error) {
            return ApiResponseDto.error('failed to retrieve stock movements');
        }
    }
}
