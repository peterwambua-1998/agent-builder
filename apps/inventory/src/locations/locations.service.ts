import {
    BadRequestException,
    Inject,
    Injectable,
    NotFoundException
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { InventoryLocation } from './models/inventory-location.model';
import type { CreateLocationDto } from './dto/create-location.dto';
import type { UpdateLocationDto } from './dto/update-location.dto';
import { InventoryStock } from '../inventory/models/inventory-stock.model';
import type { Transaction } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import { Op, QueryTypes } from 'sequelize';
import { firstValueFrom } from 'rxjs';
import { ClientProxy, RpcException } from '@nestjs/microservices';

@Injectable()
export class LocationsService {
    constructor(
        @Inject(Sequelize) private sequelize: Sequelize,
        @InjectModel(InventoryLocation)
        private locationModel: typeof InventoryLocation,
        @InjectModel(InventoryStock)
        private stockModel: typeof InventoryStock,
        // @InjectModel(Project)
        // private projectModel: typeof Project,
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

    async create(
        createLocationDto: CreateLocationDto
    ): Promise<InventoryLocation> {
        const { projectId, name, address, is_default, userId } =
            createLocationDto;

        try {
            // ensure projet exists
            await this.ensureProjectExists(userId, projectId);

            // Check if location with same name already exists
            const existingLocation = await this.locationModel.findOne({
                where: { name, projectId, userId }
            });

            if (existingLocation) {
                throw new BadRequestException(
                    `Location with name "${name}" already exists in this project`
                );
            }

            // If this location is set as default, update any existing default locations
            if (is_default) {
                await this.locationModel.update(
                    { is_default: false },
                    { where: { is_default: true, projectId, userId } }
                );
            }

            return await this.locationModel.create({
                projectId,
                name,
                address,
                is_default: is_default || false,
                userId
            });
        } catch (error) {
            console.log(error);

            if (error instanceof BadRequestException) {
                throw new RpcException(error.message);
            }
            throw new RpcException({
                statusCode: '500',
                message: `Failed to create location: ${error.message}`
            });
        }
    }

    async findAll(
        projectId: string,
        userId: string
    ): Promise<InventoryLocation[]> {
        try {
            if (!projectId || !userId) {
                throw new BadRequestException(
                    'Project ID or User ID is missing from request'
                );
            }
            await this.ensureProjectExists(userId, projectId);

            return this.locationModel.findAll({
                where: { projectId, userId },
                order: [['name', 'ASC']]
            });
        } catch (error) {
            throw new BadRequestException(
                `Failed to retrieve locations: ${error.message}`
            );
        }
    }

    async findOne(
        id: string,
        projectId: string,
        userId: string
    ): Promise<InventoryLocation> {
        if (!projectId || !userId) {
            throw new BadRequestException(
                'Project ID or User ID is missing from request'
            );
        }
        await this.ensureProjectExists(userId, projectId);

        const location = await this.locationModel.findOne({
            where: { id, projectId, userId },
            include: [
                {
                    model: InventoryStock,
                    attributes: [
                        'id',
                        'variant_id',
                        'quantity',
                        'reservedQuantity'
                    ]
                }
            ]
        });

        if (!location) {
            throw new NotFoundException(
                `Inventory location with ID ${id} not found or does not belong to this project`
            );
        }

        return location;
    }

    async update(
        id: string,
        projectId: string,
        userId: string,
        updateLocationDto: UpdateLocationDto
    ): Promise<InventoryLocation> {
        if (!projectId || !userId) {
            throw new BadRequestException(
                'Project ID or User ID is missing from request'
            );
        }
        await this.ensureProjectExists(userId, projectId);

        const location = await this.locationModel.findOne({
            where: { id, projectId, userId }
        });

        if (!location) {
            throw new NotFoundException(
                `Inventory location with ID ${id} not found or does not belong to this project`
            );
        }

        try {
            const { name, address, is_default } = updateLocationDto;

            // Check if name is being changed and if it would conflict
            if (name && name !== location.name) {
                const existingLocation = await this.locationModel.findOne({
                    where: { name, projectId, id: { [Op.ne]: id } }
                });

                if (existingLocation) {
                    throw new BadRequestException(
                        `Location with name "${name}" already exists in this project`
                    );
                }
            }

            // If this location is being set as default, update any existing default locations
            if (is_default && !location.is_default) {
                await this.locationModel.update(
                    { is_default: false },
                    { where: { is_default: true, projectId, userId } }
                );
            }

            await location.update({
                name: name || location.name,
                address: address !== undefined ? address : location.address,
                is_default:
                    is_default !== undefined ? is_default : location.is_default
            });

            return location;
        } catch (error) {
            if (error instanceof BadRequestException) {
                throw error;
            }
            throw new BadRequestException(
                `Failed to update location: ${error.message}`
            );
        }
    }

    async remove(id: string, projectId: string, userId: string): Promise<void> {
        try {
            if (!projectId || !userId) {
                throw new BadRequestException(
                    'Project ID or User ID is missing from request'
                );
            }
            await this.ensureProjectExists(userId, projectId);

            const location = await this.locationModel.findOne({
                where: { id, projectId, userId }
            });

            if (!location) {
                throw new NotFoundException(
                    `Inventory location with ID ${id} not found or does not belong to this project`
                );
            }

            // Check if location has associated inventory
            const stockCount = await this.stockModel.count({
                where: { location_id: id }
            });

            if (stockCount > 0) {
                throw new BadRequestException(
                    'Cannot delete location with existing inventory. Transfer inventory to another location first.'
                );
            }

            // Check if this is the default location
            if (location.is_default) {
                throw new BadRequestException(
                    'Cannot delete the default location. Set another location as default first.'
                );
            }

            await location.destroy();
        } catch (error) {
            if (
                error instanceof BadRequestException ||
                error instanceof NotFoundException
            ) {
                throw error;
            }
            throw new BadRequestException(
                `Failed to delete location: ${error.message}`
            );
        }
    }

    async getLocationOrFail(
        id: string,
        projectId: string,
        userId: string,
        transaction?: Transaction
    ): Promise<InventoryLocation> {
        if (!projectId || !userId) {
            throw new BadRequestException(
                'Project ID or User ID is missing from request'
            );
        }
        await this.ensureProjectExists(userId, projectId);

        const location = await this.locationModel.findOne({
            where: { id, projectId, userId },
            transaction
        });

        if (!location) {
            throw new NotFoundException(
                `Inventory location with ID ${id} not found or does not belong to this project`
            );
        }

        return location;
    }
}
