import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { ChannelService } from './channel.service';
import { CreateChannelDto } from './dto/create-channel.dto';
import { UpdateChannelDto } from './dto/update-channel.dto';

@Controller()
export class ChannelController {
    constructor(private readonly channelService: ChannelService) {}

    @MessagePattern('tickets-service.channels.create')
    create(
        @Payload()
        createChannelDto: {
            name: string;
            color: string;
            description: string;
            active: boolean;
        }
    ) {
        return this.channelService.create(createChannelDto);
    }

    @MessagePattern('tickets-service.channels.findAll')
    findAll(@Payload() payload: any) {
        return this.channelService.findAll(payload.name);
    }

    @MessagePattern('tickets-service.channels.findOne')
    findOne(@Payload() id: string) {
        return this.channelService.findOne(id);
    }

    @MessagePattern('tickets-service.channels.update')
    update(@Payload() data: any) {
        const { id, updateChannelDto } = data;
        return this.channelService.update(id, updateChannelDto);
    }

    @MessagePattern('tickets-service.channels.remove')
    remove(@Payload() id: string) {
        return this.channelService.remove(id);
    }

    @MessagePattern('tickets-service.channels.getChannelByName')
    getChannelByName(@Payload() name: string) {
        return this.channelService.getChannelByName(name);
    }
}
