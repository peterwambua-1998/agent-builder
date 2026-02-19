import { MessagePattern, Payload, RpcException } from '@nestjs/microservices';
import { NavigationMenuService } from './navigation-menu.service';
import { CreateNavigationMenuDto } from './dto/create-navigation-menu.dto';
import { UpdateNavigationMenuDto } from './dto/update-navigation-menu.dto';
import { NavigationMenuStatus } from './enums/navigation-menu-status.enum';
import { Controller, Logger } from '@nestjs/common';

@Controller()
export class NavigationMenuController {
    private readonly logger = new Logger(NavigationMenuController.name);

    constructor(
        private readonly navigationMenuService: NavigationMenuService
    ) {}

    @MessagePattern('navigation-menus.create')
    async create(
        @Payload() payload: CreateNavigationMenuDto & { userId: string }
    ) {
        if (!payload.userId) {
            throw new RpcException({
                statusCode: 400,
                message: 'User ID is required',
                error: 'BadRequest'
            });
        }

        this.logger.log('Creating navigation menu item:', payload);
        return await this.navigationMenuService.createNavigationMenu(
            payload,
            payload.userId
        );
    }

    @MessagePattern('navigation-menus.findAll')
    async findAll(@Payload('userId') userId: string) {
        try {
            if (!userId) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'User ID is required',
                    error: 'BadRequest'
                });
            }
            return await this.navigationMenuService.findAllNavigationMenus(
                userId
            );
        } catch (error) {
            this.logger.error(
                'Error finding all navigation menu items:',
                error
            );
            throw new RpcException({
                statusCode: error.status || 500,
                message: error.message || 'Internal server error',
                error: error.name || 'UnknownError'
            });
        }
    }

    @MessagePattern('navigation-menus.findOne')
    async findOne(@Payload() payload: { id: string; userId: string }) {
        try {
            if (!payload?.id) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'Navigation Menu ID is required',
                    error: 'BadRequest'
                });
            }
            if (!payload.userId) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'User ID is required',
                    error: 'BadRequest'
                });
            }
            return await this.navigationMenuService.findNavigationMenuById(
                payload.id,
                payload.userId
            );
        } catch (error) {
            this.logger.error(
                'Error finding navigation menu item by ID:',
                error
            );
            throw new RpcException({
                statusCode: error.status || 500,
                message: error.message || 'Internal server error',
                error: error.name || 'UnknownError'
            });
        }
    }

    @MessagePattern('navigation-menus.update')
    async update(
        @Payload()
        payload: {
            id: string;
            userId: string;
            data: UpdateNavigationMenuDto;
        }
    ) {
        try {
            if (!payload?.id) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'Navigation Menu ID is required',
                    error: 'BadRequest'
                });
            }
            if (!payload.userId) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'User ID is required',
                    error: 'BadRequest'
                });
            }
            if (!payload?.data || Object.keys(payload.data).length === 0) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'Update data is required and cannot be empty',
                    error: 'BadRequest'
                });
            }
            this.logger.log(
                `Updating navigation menu item ${payload.id} with data:`,
                payload.data
            );
            return await this.navigationMenuService.updateNavigationMenu(
                payload.id,
                payload.userId,
                payload.data
            );
        } catch (error) {
            this.logger.error('Error updating navigation menu item:', error);
            throw new RpcException({
                statusCode: error.status || 500,
                message: error.message || 'Internal server error',
                error: error.name || 'UnknownError'
            });
        }
    }

    @MessagePattern('navigation-menus.updateStatus')
    async updateStatus(
        @Payload()
        payload: {
            id: string;
            userId: string;
            status: NavigationMenuStatus;
        }
    ) {
        try {
            if (!payload?.id) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'Navigation Menu ID is required',
                    error: 'BadRequest'
                });
            }
            if (!payload.userId) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'User ID is required',
                    error: 'BadRequest'
                });
            }
            if (!payload?.status) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'Status is required',
                    error: 'BadRequest'
                });
            }
            this.logger.log(
                `Updating navigation menu item status for ${payload.id} to ${payload.status}`
            );
            return await this.navigationMenuService.updateNavigationMenuStatus(
                payload.id,
                payload.status,
                payload.userId
            );
        } catch (error) {
            this.logger.error(
                'Error updating navigation menu item status:',
                error
            );
            throw new RpcException({
                statusCode: error.status || 500,
                message: error.message || 'Internal server error',
                error: error.name || 'UnknownError'
            });
        }
    }

    @MessagePattern('navigation-menus.delete')
    async delete(@Payload() payload: { id: string; userId: string }) {
        try {
            if (!payload?.id) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'Navigation Menu ID is required',
                    error: 'BadRequest'
                });
            }
            if (!payload.userId) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'User ID is required',
                    error: 'BadRequest'
                });
            }
            this.logger.log(`Deleting navigation menu item: ${payload.id}`);
            await this.navigationMenuService.deleteNavigationMenu(
                payload.id,
                payload.userId
            );
            return {
                success: true,
                message: 'Navigation menu item deleted successfully'
            };
        } catch (error) {
            this.logger.error('Error deleting navigation menu item:', error);
            throw new RpcException({
                statusCode: error.status || 500,
                message: error.message || 'Internal server error',
                error: error.name || 'UnknownError'
            });
        }
    }
}
