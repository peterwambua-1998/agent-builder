import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { TagsService } from './tags.service';
import { CreateTagDto } from './dto/create-tag.dto';
import { UpdateTagDto } from './dto/update-tag.dto';

@Controller()
export class TagsController {
    constructor(private readonly tagsService: TagsService) {}

    @MessagePattern('orders.tags.create')
    async create(@Payload() createTagDto: CreateTagDto) {
        console.log('createTagDto', createTagDto);
        return await this.tagsService.create(createTagDto);
    }

    @MessagePattern('orders.tags.findAll')
    async findAll(@Payload() payload: { userId: string; projectId: string }) {
        return await this.tagsService.findAll(payload.projectId);
    }

    @MessagePattern('orders.tags.findOne')
    async findOne(@Payload() id: string) {
        return await this.tagsService.findOne(id);
    }

    @MessagePattern('orders.tags.update')
    async update(
        @Payload() payload: { id: string; updateTagDto: UpdateTagDto }
    ) {
        return await this.tagsService.update(payload.id, payload.updateTagDto);
    }

    @MessagePattern('orders.tags.remove')
    async remove(@Payload() payload: { id: string }) {
        return await this.tagsService.remove(payload.id);
    }
}
