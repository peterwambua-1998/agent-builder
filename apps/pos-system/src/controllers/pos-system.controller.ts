import { Controller } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { PosSystemService } from '../services/pos-system.service';
import type {
    CreatePosSystemDto,
    UpdatePosSystemDto
} from '../dto/pos-system.dto';

@Controller()
export class PosSystemController {
    constructor(private readonly posSystemService: PosSystemService) {}

    @MessagePattern('pos.systems.create')
    async create(data: {
        createPosSystemDto: CreatePosSystemDto;
        userId: string;
        projectId: string;
    }) {
        try {
            const result = await this.posSystemService.create(
                data.createPosSystemDto,
                data.userId,
                data.projectId
            );
            return {
                success: true,
                message: 'POS System created successfully',
                data: result
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to create POS System',
                error: error.message,
                status: error.status || 500
            };
        }
    }

    @MessagePattern('pos.systems.findAll')
    async findAll(data: {
        userId: string;
        projectId: string;
        activeOnly?: boolean;
    }) {
        try {
            const result = await this.posSystemService.findAll(
                data.userId,
                data.projectId,
                data.activeOnly
            );
            return {
                success: true,
                message: 'POS Systems retrieved successfully',
                data: result
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to retrieve POS Systems',
                error: error.message,
                status: error.status || 500
            };
        }
    }

    @MessagePattern('pos.systems.findOne')
    async findOne(data: { id: string; userId: string; projectId: string }) {
        try {
            const result = await this.posSystemService.findOne(
                data.id,
                data.userId,
                data.projectId
            );
            return {
                success: true,
                message: 'POS System retrieved successfully',
                data: result
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to retrieve POS System',
                error: error.message,
                status: error.status || 500
            };
        }
    }

    @MessagePattern('pos.systems.update')
    async update(data: {
        id: string;
        updatePosSystemDto: UpdatePosSystemDto;
        userId: string;
        projectId: string;
    }) {
        try {
            const result = await this.posSystemService.update(
                data.id,
                data.updatePosSystemDto,
                data.userId,
                data.projectId
            );
            return {
                success: true,
                message: 'POS System updated successfully',
                data: result
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to update POS System',
                error: error.message,
                status: error.status || 500
            };
        }
    }

    @MessagePattern('pos.systems.remove')
    async remove(data: { id: string; userId: string; projectId: string }) {
        try {
            await this.posSystemService.remove(
                data.id,
                data.userId,
                data.projectId
            );
            return {
                success: true,
                message: 'POS System deleted successfully'
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to delete POS System',
                error: error.message,
                status: error.status || 500
            };
        }
    }

    @MessagePattern('pos.systems.toggleActive')
    async toggleActive(data: {
        id: string;
        userId: string;
        projectId: string;
    }) {
        try {
            const result = await this.posSystemService.toggleActive(
                data.id,
                data.userId,
                data.projectId
            );
            return {
                success: true,
                message: 'POS System status toggled successfully',
                data: result
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to toggle POS System status',
                error: error.message,
                status: error.status || 500
            };
        }
    }
}
