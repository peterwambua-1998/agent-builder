import { Controller } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { ShiftsService } from './shifts.service';
import type { CreateShiftDto } from './dto/create-shift.dto';
import type { UpdateShiftDto } from './dto/update-shift.dto';

@Controller()
export class ShiftsController {
    constructor(private readonly shiftsService: ShiftsService) {}

    @MessagePattern('workshifts.shifts.create')
    async create(data: CreateShiftDto & { userId: string }) {
        console.log('Received data:', data);

        const { userId, ...createShiftDto } = data;
        console.log('Extracted userId:', userId);

        return this.shiftsService.create(createShiftDto as any, userId);
    }

    @MessagePattern('workshifts.shifts.findAll')
    async findAll(data: { userId: string; projectId?: string }) {
        return this.shiftsService.findAll(data.userId, data.projectId);
    }

    @MessagePattern('workshifts.shifts.findOne')
    async findOne(data: { id: string; userId: string }) {
        return this.shiftsService.findOne(data.id, data.userId);
    }

    @MessagePattern('workshifts.shifts.update')
    async update(data: {
        id: string;
        updateShiftDto: UpdateShiftDto;
        userId: string;
    }) {
        return this.shiftsService.update(
            data.id,
            data.updateShiftDto,
            data.userId
        );
    }

    @MessagePattern('workshifts.shifts.remove')
    async remove(data: { id: string; userId: string }) {
        return this.shiftsService.remove(data.id, data.userId);
    }

    @MessagePattern('workshifts.shifts.assignAgents')
    async assignAgents(data: {
        shiftId: string;
        agentIds: string[];
        userId: string;
    }) {
        return this.shiftsService.assignAgents(
            data.shiftId,
            data.agentIds,
            data.userId
        );
    }

    @MessagePattern('workshifts.shifts.unassignAgents')
    async unassignAgents(data: {
        shiftId: string;
        agentIds: string[];
        userId: string;
    }) {
        return this.shiftsService.unassignAgents(
            data.shiftId,
            data.agentIds,
            data.userId
        );
    }

    @MessagePattern('workshifts.shifts.findByProject')
    async findByProject(data: { projectId: string; userId: string }) {
        return this.shiftsService.findByProject(data.projectId, data.userId);
    }
}
