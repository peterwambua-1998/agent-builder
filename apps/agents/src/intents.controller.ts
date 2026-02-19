import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { IntentsService } from './intents.service';
import { CreateIntentDto, UpdateIntentDto } from './dto/intent.dto';

@Controller()
export class IntentsController {
    constructor(private readonly intentsService: IntentsService) {}

    @MessagePattern('intents.create')
    async create(@Payload() createIntentDto: CreateIntentDto) {
        return this.intentsService.create(createIntentDto);
    }

    @MessagePattern('intents.findAll')
    async findAll(@Payload() { agentId }: { agentId: string }) {
        return this.intentsService.findAll(agentId);
    }

    @MessagePattern('intents.findOne')
    async findOne(@Payload() { id }: { id: string }) {
        return this.intentsService.findOne(id);
    }

    @MessagePattern('intents.update')
    async update(
        @Payload()
        {
            id,
            updateIntentDto
        }: {
            id: string;
            updateIntentDto: UpdateIntentDto;
        }
    ) {
        return this.intentsService.update(id, updateIntentDto);
    }

    @MessagePattern('intents.remove')
    async remove(@Payload() { id }: { id: string }) {
        return this.intentsService.remove(id);
    }
}
