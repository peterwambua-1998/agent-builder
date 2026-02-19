import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { ApiTags } from '@nestjs/swagger';
import { OpportunityService } from '../services/opportunity.service';

@ApiTags('opportunities')
@Controller()
export class OpportunityController {
    constructor(private readonly opportunityService: OpportunityService) {}

    @MessagePattern('opportunities.findAll')
    async findAll(@Payload() filters: any) {
        try {
            const result = await this.opportunityService.findAll(filters);
            return { success: true, data: result };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    @MessagePattern('opportunities.findOne')
    async findOne(@Payload() id: string) {
        try {
            const result = await this.opportunityService.findOne(id);
            return { success: true, data: result };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    @MessagePattern('opportunities.getStats')
    async getStats(@Payload() payload: { projectId: string }) {
        try {
            const result = await this.opportunityService.getStats(
                payload.projectId
            );
            return { success: true, data: result };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }
}
