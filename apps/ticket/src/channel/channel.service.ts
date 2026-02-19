import {
    Injectable,
    Logger,
    InternalServerErrorException
} from '@nestjs/common';
import { CreateChannelDto } from './dto/create-channel.dto';
import { UpdateChannelDto } from './dto/update-channel.dto';
import { InjectModel } from '@nestjs/sequelize';
import { Channel } from './channel.model';
import { Op } from 'sequelize';

@Injectable()
export class ChannelService {
    private readonly logger = new Logger(ChannelService.name);

    constructor(
        @InjectModel(Channel)
        private channelModel: typeof Channel
    ) {}

    async create(createChannelDto: Partial<CreateChannelDto>) {
        try {
            this.logger.log('Creating new channel');
            return await this.channelModel.create(createChannelDto);
        } catch (error) {
            this.handleError('create', error);
        }
    }

    async findAll(name?: string) {
        try {
            this.logger.log(
                `Finding channels${name ? ` with name: ${name}` : ''}`
            );
            if (name) {
                const channel = await this.channelModel.findOne({
                    where: { name, active: true }
                });
                return channel;
            }
            return await this.channelModel.findAll();
        } catch (error) {
            this.handleError('findAll', error);
        }
    }

    async findOne(id: string) {
        try {
            this.logger.log(`Finding channel with id: ${id}`);
            return await this.channelModel.findOne({
                where: {
                    id: id
                }
            });
        } catch (error) {
            this.handleError('findOne', error);
        }
    }

    async update(id: string, updateChannelDto: Partial<UpdateChannelDto>) {
        try {
            this.logger.log(`Updating channel with id: ${id}`);
            return await this.channelModel.update(updateChannelDto, {
                where: {
                    id: id
                }
            });
        } catch (error) {
            this.handleError('update', error);
        }
    }

    async getChannelByName(name: string) {
        try {
            this.logger.log(`Finding channel with name: ${name}`);

            const [channel, created] = await this.channelModel.findOrCreate({
                where: {
                    name: { [Op.iLike]: name } // used for search
                },
                defaults: {
                    name, // plain string — used for creation
                    active: true // include any other required fields
                }
            });

            this.logger.log(
                `Channel found or created: ${channel.name}, created=${created}`
            );
            return channel;
        } catch (error) {
            this.handleError('getChannelByName', error);
        }
    }

    async remove(id: string) {
        try {
            this.logger.log(`Removing channel with id: ${id}`);
            return await this.channelModel.destroy({
                where: {
                    id: id
                }
            });
        } catch (error) {
            this.handleError('remove', error);
        }
    }

    private handleError(context: string, error: any): never {
        this.logger.error(`[${context}] ${error?.message}`, error?.stack);
        throw new InternalServerErrorException(
            `Channel service error in ${context}: ${error?.message}`
        );
    }
}
