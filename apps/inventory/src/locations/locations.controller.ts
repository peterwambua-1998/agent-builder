import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { LocationsService } from './locations.service';
import type { CreateLocationDto } from './dto/create-location.dto';
import type { UpdateLocationDto } from './dto/update-location.dto';
import type { InventoryLocation } from './models/inventory-location.model';
import { ApiResponseDto } from '../common/dto/api-response.dto';

interface RequestPayload {
    projectId: string;
    userId: string;
    data?: any;
    params?: any;
}

@Controller()
export class LocationsController {
    constructor(private readonly locationsService: LocationsService) {}

    @MessagePattern('crm.inventory.createLocation')
    async create(
        @Payload() payload: RequestPayload & { data: CreateLocationDto }
    ): Promise<ApiResponseDto<InventoryLocation>> {
        const { projectId, userId, data } = payload;
        data.projectId = projectId;
        data.userId = userId;
        const location = await this.locationsService.create(data);
        return ApiResponseDto.success(
            location,
            `Location "${location.name}" created successfully`
        );
    }

    @MessagePattern('crm.inventory.findAllLocations')
    async findAll(
        @Payload() payload: RequestPayload
    ): Promise<ApiResponseDto<InventoryLocation[]>> {
        const { projectId, userId } = payload;
        const locations = await this.locationsService.findAll(
            projectId,
            userId
        );
        return ApiResponseDto.success(
            locations,
            `Retrieved ${locations.length} locations`
        );
    }

    @MessagePattern('crm.inventory.findOneLocation')
    async findOne(
        @Payload() payload: RequestPayload & { params: { id: string } }
    ): Promise<ApiResponseDto<InventoryLocation>> {
        const { projectId, userId, params } = payload;
        const location = await this.locationsService.findOne(
            params.id,
            projectId,
            userId
        );
        return ApiResponseDto.success(
            location,
            `Location "${location.name}" retrieved successfully`
        );
    }

    @MessagePattern('crm.inventory.updateLocation')
    async update(
        @Payload()
        payload: RequestPayload & {
            params: { id: string };
            data: UpdateLocationDto;
        }
    ): Promise<ApiResponseDto<InventoryLocation>> {
        const { projectId, userId, params, data } = payload;
        const location = await this.locationsService.update(
            params.id,
            projectId,
            userId,
            data
        );
        return ApiResponseDto.success(
            location,
            `Location "${location.name}" updated successfully`
        );
    }

    @MessagePattern('crm.inventory.removeLocation')
    async remove(
        @Payload() payload: RequestPayload & { params: { id: string } }
    ): Promise<ApiResponseDto<null>> {
        const { projectId, userId, params } = payload;
        const location = await this.locationsService.findOne(
            params.id,
            projectId,
            userId
        );
        const locationName = location ? location.name : 'Location';

        await this.locationsService.remove(params.id, projectId, userId);
        return ApiResponseDto.success(
            null,
            `${locationName} deleted successfully`
        );
    }
}
