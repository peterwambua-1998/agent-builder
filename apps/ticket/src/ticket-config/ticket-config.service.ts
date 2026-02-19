import {
    Injectable,
    Logger,
    InternalServerErrorException
} from '@nestjs/common';
import { CreateTicketConfigDto } from './dto/create-ticket-config.dto';
import { UpdateTicketConfigDto } from './dto/update-ticket-config.dto';
import { InjectModel } from '@nestjs/sequelize';
import { TicketConfig } from './ticket-config.model';

@Injectable()
export class TicketConfigService {
    private readonly logger = new Logger(TicketConfigService.name);

    constructor(
        @InjectModel(TicketConfig)
        private ticketConfigModel: typeof TicketConfig
    ) { }

    async create(createTicketConfigDto: Partial<CreateTicketConfigDto>) {
        try {
            this.logger.log('Creating new ticket config');
            const existingConfig = await this.ticketConfigModel.findOne({
                where: {
                    project_id: createTicketConfigDto.project_id
                }
            });
            if (existingConfig) {
                this.logger.log(
                    `Ticket config already exists for this project_id:${existingConfig.project_id}`);
                return existingConfig;
            }
            return await this.ticketConfigModel.create(createTicketConfigDto);
        } catch (error) {
            this.handleError('create', error);
        }
    }

    async findAll(user_id?: string, project_id?: string) {
        try {
            this.logger.log(
                `Finding ticket configs${user_id ? ` for user: ${user_id}` : ''}${project_id ? ` for project: ${project_id}` : ''}`
            );
            if (user_id && project_id) {
                const existingConfig = await this.ticketConfigModel.findOne({
                    where: {
                        project_id,
                    },
                });


                if (!existingConfig) {
                    return await this.ticketConfigModel.create({ user_id, project_id });
                }
                return existingConfig
            }
            return await this.ticketConfigModel.findAll();
        } catch (error) {
            this.handleError('findAll', error);
        }
    }

    async findOne(id: string) {
        try {
            this.logger.log(`Finding ticket config with project_id: ${id}`);
            return await this.ticketConfigModel.findOne({
                where: {
                    project_id: id
                }
            });
        } catch (error) {
            this.handleError('findOne', error);
        }
    }

    async findByDomain(domain: string, project_id: string) {
        try {
            this.logger.log(`Finding ticket config with domain: ${domain}, project_id: ${project_id}`);
            const result = await this.ticketConfigModel.findOne({
                where: { project_id }
            });

            return result;
        } catch (error) {
            this.handleError('findByDomain', error);
        }
    }

    async update(
        id: string,
        updateTicketConfigDto: Partial<UpdateTicketConfigDto>
    ) {
        try {
            const { project_id, ...updateData } = updateTicketConfigDto;

            this.logger.log(
                `Updating ticket config with id=${id}, project_id=${project_id}`
            );

            const existingConfig = await this.ticketConfigModel.findOne({
                where: {
                    project_id,
                },
            });

            if (!existingConfig) {
                return await this.ticketConfigModel.create({ user_id: id, ...updateTicketConfigDto });
            }

            await existingConfig.update(updateData);
            return 'updated';

        } catch (error) {
            this.handleError('update', error);
            throw error; // keep original stack trace
        }
    }


    async remove(id: string) {
        try {
            this.logger.log(`Removing ticket config with id: ${id}`);
            return await this.ticketConfigModel.destroy({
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
            `Ticket config service error in ${context}: ${error?.message}`
        );
    }
}
