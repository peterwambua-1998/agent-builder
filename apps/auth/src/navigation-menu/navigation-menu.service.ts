import {
    Injectable,
    NotFoundException,
    ConflictException,
    Logger
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Sequelize } from 'sequelize-typescript';
import { NavigationMenu } from './navigation-menu.model';
import { CreateNavigationMenuDto } from './dto/create-navigation-menu.dto';
import { UpdateNavigationMenuDto } from './dto/update-navigation-menu.dto';
import { INavigationMenuResponse } from './interfaces/navigation-menu-response.interface';
import { NavigationMenuStatus } from './enums/navigation-menu-status.enum';
import { Op } from 'sequelize';

@Injectable()
export class NavigationMenuService {
    private readonly logger = new Logger(NavigationMenuService.name);
    constructor(
        @InjectModel(NavigationMenu)
        private readonly navigationMenuModel: typeof NavigationMenu,
        private readonly sequelize: Sequelize
    ) {}

    async createNavigationMenu(
        createNavigationMenuDto: CreateNavigationMenuDto,
        userId: string
    ): Promise<INavigationMenuResponse> {
        if (!userId) {
            throw new NotFoundException('User ID is required');
        }

        const { title, parentId, planIds, level, url, ...menuData } =
            createNavigationMenuDto;
        const transaction = await this.sequelize.transaction();

        try {
            // Check for existing menu item with same URL for this user
            // URLs should be unique per user, not titles
            const existingMenuItem = await this.navigationMenuModel.findOne({
                where: {
                    url, // Check URL instead of title
                    userId
                },
                transaction
            });

            if (existingMenuItem) {
                throw new ConflictException(
                    `Navigation menu item with URL "${url}" already exists for this user.`
                );
            }

            // Validate parent exists if parentId is provided
            if (parentId) {
                const parentExists = await this.navigationMenuModel.findOne({
                    where: { id: parentId, userId },
                    transaction
                });
                if (!parentExists) {
                    throw new NotFoundException(
                        'Parent navigation menu item not found.'
                    );
                }
            }

            // Build creation data
            const createData: any = {
                ...menuData,
                title,
                url, // Make sure URL is included
                level,
                userId
            };

            // Only add parentId if it's defined
            if (parentId !== undefined) {
                createData.parentId = parentId;
            }

            // Only add planIds if it's defined and not empty
            if (planIds !== undefined && planIds.length > 0) {
                createData.planIds = planIds;
            }

            this.logger.log(
                'Creating navigation menu item with data:',
                createData
            );
            const navigationMenu = await this.navigationMenuModel.create(
                createData,
                {
                    transaction
                }
            );

            await transaction.commit();
            return navigationMenu.toJSON();
        } catch (error) {
            await transaction.rollback();

            // Handle specific constraint violations
            if (error.name === 'SequelizeUniqueConstraintError') {
                throw new ConflictException(
                    `Navigation menu item with URL "${url}" already exists for this user.`
                );
            }

            this.logger.error('Error creating navigation menu:', error);
            throw error;
        }
    }

    async findAllNavigationMenus(
        userId: string
    ): Promise<INavigationMenuResponse[]> {
        if (!userId) {
            throw new NotFoundException('User ID is required');
        }
        const navigationMenus = await this.navigationMenuModel.findAll({
            where: { userId },
            include: [
                { model: NavigationMenu, as: 'parent' }
                // { model: Plan, as: 'plan' }, // Uncomment if you want to include Plan data
            ],
            order: [
                ['order', 'ASC'],
                ['title', 'ASC']
            ]
        });
        return navigationMenus.map((menu) => menu.toJSON());
    }

    async findNavigationMenuById(
        id: string,
        userId: string
    ): Promise<INavigationMenuResponse> {
        if (!userId) {
            throw new NotFoundException('User ID is required');
        }
        const navigationMenu = await this.navigationMenuModel.findOne({
            where: { id, userId },
            include: [
                { model: NavigationMenu, as: 'parent' }
                // { model: Plan, as: 'plan' },
            ]
        });
        if (!navigationMenu) {
            throw new NotFoundException('Navigation menu item not found.');
        }
        return navigationMenu.toJSON();
    }

    async updateNavigationMenu(
        id: string,
        userId: string,
        updateNavigationMenuDto: UpdateNavigationMenuDto
    ): Promise<INavigationMenuResponse> {
        if (!userId) {
            throw new NotFoundException('User ID is required');
        }

        const transaction = await this.sequelize.transaction();

        try {
            const navigationMenu = await this.navigationMenuModel.findOne({
                where: { id, userId },
                transaction
            });
            if (!navigationMenu) {
                throw new NotFoundException('Navigation menu item not found.');
            }

            const { title, parentId, planIds, ...dataToUpdate } =
                updateNavigationMenuDto;

            if (title !== undefined && title !== navigationMenu.title) {
                // Build WHERE clause conditionally to avoid undefined values
                const whereClause: any = {
                    title,
                    userId,
                    id: { [Op.ne]: id }
                };

                // Only add parentId to WHERE clause if it's not undefined
                if (navigationMenu.parentId !== undefined) {
                    whereClause.parentId = navigationMenu.parentId;
                }

                const existingMenuItemWithTitle =
                    await this.navigationMenuModel.findOne({
                        where: whereClause,
                        transaction
                    });

                if (existingMenuItemWithTitle) {
                    throw new ConflictException(
                        'Navigation menu item with this title and parent already exists for this user.'
                    );
                }
            }

            if (parentId !== undefined) {
                if (parentId === id) {
                    throw new ConflictException(
                        'A navigation menu item cannot be its own parent.'
                    );
                }
                if (parentId) {
                    const parentExists = await this.navigationMenuModel.findOne(
                        {
                            where: { id: parentId, userId },
                            transaction
                        }
                    );
                    if (!parentExists) {
                        throw new NotFoundException(
                            'Parent navigation menu item not found.'
                        );
                    }
                    // Prevent circular dependencies (simple check for direct parent)
                    if (parentExists.parentId === id) {
                        throw new ConflictException(
                            'Circular parent dependency detected.'
                        );
                    }
                }
            }

            // Prepare update data
            const updateData: any = { ...dataToUpdate };
            if (title !== undefined) {
                updateData.title = title;
            }
            if (parentId !== undefined) {
                updateData.parentId = parentId;
            }
            if (planIds !== undefined) {
                updateData.planIds = planIds;
            }

            await navigationMenu.update(updateData, { transaction });
            await transaction.commit();
            return this.findNavigationMenuById(id, userId);
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async updateNavigationMenuStatus(
        id: string,
        status: NavigationMenuStatus,
        userId: string
    ): Promise<INavigationMenuResponse> {
        if (!userId) {
            throw new NotFoundException('User ID is required');
        }

        const transaction = await this.sequelize.transaction();
        try {
            const navigationMenu = await this.navigationMenuModel.findOne({
                where: { id, userId },
                transaction
            });
            if (!navigationMenu) {
                throw new NotFoundException('Navigation menu item not found.');
            }

            await navigationMenu.update({ status }, { transaction });
            await transaction.commit();
            return navigationMenu.toJSON();
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async deleteNavigationMenu(
        id: string,
        userId: string
    ): Promise<{ success: boolean; message: string; wasDeleted: boolean }> {
        if (!userId) {
            throw new NotFoundException('User ID is required');
        }

        const transaction = await this.sequelize.transaction();
        try {
            const navigationMenu = await this.navigationMenuModel.findOne({
                where: { id, userId },
                transaction
            });
            if (!navigationMenu) {
                return {
                    success: false,
                    message: 'Navigation menu item not found',
                    wasDeleted: false
                };
            }

            // Check for child menu items
            const hasChildren = await this.navigationMenuModel.count({
                where: { parentId: id, userId },
                transaction
            });

            if (hasChildren > 0) {
                throw new ConflictException(
                    'Cannot delete navigation menu item with active child items. Reassign or delete children first.'
                );
            }

            await navigationMenu.destroy({ transaction });
            await transaction.commit();
            return {
                success: true,
                message: 'Navigation menu item deleted successfully',
                wasDeleted: true
            };
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    // Additional method to find navigation menus by specific planId
    async findNavigationMenusByPlanId(
        planId: number,
        userId: string
    ): Promise<INavigationMenuResponse[]> {
        if (!userId) {
            throw new NotFoundException('User ID is required');
        }

        const navigationMenus = await this.navigationMenuModel.findAll({
            where: {
                userId,
                planIds: {
                    [Op.contains]: [planId] // Use contains operator for JSON arrays
                }
            },
            include: [{ model: NavigationMenu, as: 'parent' }],
            order: [
                ['order', 'ASC'],
                ['title', 'ASC']
            ]
        });

        return navigationMenus.map((menu) => menu.toJSON());
    }

    // Additional method to find navigation menus by multiple planIds
    async findNavigationMenusByPlanIds(
        planIds: number[],
        userId: string
    ): Promise<INavigationMenuResponse[]> {
        if (!userId) {
            throw new NotFoundException('User ID is required');
        }

        const navigationMenus = await this.navigationMenuModel.findAll({
            where: {
                userId,
                planIds: {
                    [Op.overlap]: planIds // Use overlap operator to find any matching planIds
                }
            },
            include: [{ model: NavigationMenu, as: 'parent' }],
            order: [
                ['order', 'ASC'],
                ['title', 'ASC']
            ]
        });

        return navigationMenus.map((menu) => menu.toJSON());
    }
}
