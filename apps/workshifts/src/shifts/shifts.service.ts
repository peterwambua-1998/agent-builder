import { Inject, Injectable } from '@nestjs/common';
import { Shift } from './models/shift.model';
import { ShiftBreak } from './models/shift-break.model';
import type { CreateShiftDto } from './dto/create-shift.dto';
import type { UpdateShiftDto } from './dto/update-shift.dto';
import { InjectModel } from '@nestjs/sequelize';
import { Sequelize } from 'sequelize-typescript';
import { ClientProxy } from '@nestjs/microservices';

@Injectable()
export class ShiftsService {
    constructor(
        @InjectModel(Shift)
        private readonly shiftModel: typeof Shift,
        @InjectModel(ShiftBreak)
        private readonly shiftBreakModel: typeof ShiftBreak,
        private readonly sequelize: Sequelize,

        @Inject('ADMIN_SERVICE')
        private readonly adminClient: ClientProxy
    ) {}

    async create(
        createShiftDto: CreateShiftDto,
        userId: string
    ): Promise<{
        success: boolean;
        message: string;
        data?: any;
        error?: string;
    }> {
        const transaction = await this.sequelize.transaction();

        try {
            // Validate skills if provided
            if (createShiftDto.skillIds && createShiftDto.skillIds.length > 0) {
                const skillValidation = await this.validateSkills(
                    createShiftDto.skillIds
                );
                if (!skillValidation.success) {
                    await transaction.rollback();
                    return {
                        ...skillValidation,
                        message:
                            skillValidation.message ?? 'Skill validation failed'
                    };
                }
            }

            // Create the shift
            const shift = await this.shiftModel.create(
                {
                    name: createShiftDto.name,
                    description: createShiftDto.description || '',
                    color: createShiftDto.color,
                    agentCount: createShiftDto.agentCount,
                    projectId: createShiftDto.projectId,
                    userId: userId,
                    validateBusinessHours:
                        createShiftDto.validateBusinessHours ?? true,
                    recurrence:
                        createShiftDto.advancedSettings?.recurrence || 'weekly',
                    recurrenceCount:
                        createShiftDto.advancedSettings?.recurrence === 'weekly'
                            ? 52
                            : 1,
                    days: createShiftDto.days,
                    schedule: {
                        shiftId: '',
                        startTime: `${createShiftDto.startTime}:00`,
                        endTime: `${createShiftDto.endTime}:00`
                    },
                    skillIds: createShiftDto.skillIds || [],
                    agentIds: createShiftDto.agentIds || [],
                    focusArea: createShiftDto.focusArea,
                    settings: createShiftDto.advancedSettings
                        ? {
                              notifications:
                                  createShiftDto.advancedSettings.notifications,
                              coverRequests:
                                  createShiftDto.advancedSettings.coverRequests,
                              overlapMinutes:
                                  createShiftDto.advancedSettings.overlapMinutes
                          }
                        : null
                } as any,
                { transaction }
            );

            // Update schedule with actual shift ID
            await shift.update(
                {
                    schedule: {
                        shiftId: shift.id,
                        startTime: `${createShiftDto.startTime}:00`,
                        endTime: `${createShiftDto.endTime}:00`
                    }
                },
                { transaction }
            );

            // Create breaks if provided
            if (createShiftDto.breaks && createShiftDto.breaks.length > 0) {
                await Promise.all(
                    createShiftDto.breaks.map((breakDto) =>
                        this.shiftBreakModel.create(
                            {
                                shiftId: shift.id,
                                name: breakDto.name,
                                startTime: `${breakDto.startTime}:00`,
                                endTime: `${breakDto.endTime}:00`,
                                userId: userId
                            } as any,
                            { transaction }
                        )
                    )
                );
            }

            await transaction.commit();

            // Fetch the complete shift data with associations
            const completeShift = await this.shiftModel.findByPk(shift.id, {
                include: [
                    {
                        model: ShiftBreak,
                        as: 'breaks'
                    }
                ]
            });

            return {
                success: true,
                message: 'Shift created successfully',
                data: completeShift
            };
        } catch (error) {
            await transaction.rollback();
            return {
                success: false,
                message: 'Shift creation failed',
                error: error.message
            };
        }
    }

    async findAll(
        userId?: string,
        projectId?: string
    ): Promise<{
        success: boolean;
        message: string;
        data?: any[];
        error?: string;
    }> {
        try {
            // Build where clause based on filters
            const whereClause: any = {};
            if (userId) {
		    console.log({userId})
                whereClause.userId = userId;
            }
            if (projectId) {
                whereClause.projectId = projectId;
            }

            const shifts = await this.shiftModel.findAll({
                where: whereClause,
                include: [
                    {
                        model: ShiftBreak,
                        as: 'breaks',
                        required: false
                    }
                ],
                order: [['createdAt', 'DESC']]
            });

            const formattedShifts = await Promise.all(
                shifts.map((shift) => this.formatShiftResponse(shift))
            );

            return {
                success: true,
                message: 'Shifts retrieved successfully',
                data: formattedShifts
            };
        } catch (error) {
            console.error('Error in findAll:', error);
            return {
                success: false,
                message: 'Failed to retrieve shifts',
                error: error.message
            };
        }
    }

    async findOne(
        id: string,
        userId?: string
    ): Promise<{
        success: boolean;
        message: string;
        data?: any;
        error?: string;
    }> {
        try {
            // Build where clause with optional user filtering for security
            const whereClause: any = { id };
            if (userId) {
                whereClause.userId = userId;
            }

            const shift = await this.shiftModel.findOne({
                where: whereClause,
                include: [
                    {
                        model: ShiftBreak,
                        as: 'breaks'
                    }
                ]
            });

            if (!shift) {
                return {
                    success: false,
                    message: 'Shift not found',
                    error: `Shift with ID ${id} not found${userId ? ' for this user' : ''}`
                };
            }

            const formattedShift = await this.formatShiftResponse(shift);
            return {
                success: true,
                message: 'Shift retrieved successfully',
                data: formattedShift
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to retrieve shift',
                error: error.message
            };
        }
    }

    async update(
        id: string,
        updateShiftDto: UpdateShiftDto,
        userId: string
    ): Promise<{
        success: boolean;
        message: string;
        data?: any;
        error?: string;
    }> {
        const transaction = await this.sequelize.transaction();

        const normalizeTime = (time: string): string => {
            if (!time) return time;
            if (/^\d{2}:\d{2}:\d{2}$/.test(time)) return time;
            if (/^\d{2}:\d{2}$/.test(time)) return `${time}:00`;
            throw new Error(`Invalid time format: ${time}`);
        };

        try {
            const shift = await this.shiftModel.findOne({
                where: { id, userId }
            });

            if (!shift) {
                await transaction.rollback();
                return {
                    success: false,
                    message: 'Shift not found',
                    error: `Shift with ID ${id} not found for this user`
                };
            }

            if (updateShiftDto.skillIds && updateShiftDto.skillIds.length > 0) {
                const skillValidation = await this.validateSkills(
                    updateShiftDto.skillIds
                );
                if (!skillValidation.success) {
                    await transaction.rollback();
                    return {
                        ...skillValidation,
                        message:
                            skillValidation.message ?? 'Skill validation failed'
                    };
                }
            }

            const updateData: any = {};
            if (updateShiftDto.name) updateData.name = updateShiftDto.name;
            if (updateShiftDto.description !== undefined)
                updateData.description = updateShiftDto.description;
            if (updateShiftDto.color) updateData.color = updateShiftDto.color;
            if (updateShiftDto.agentCount)
                updateData.agentCount = updateShiftDto.agentCount;
            if (updateShiftDto.projectId)
                updateData.projectId = updateShiftDto.projectId;
            if (updateShiftDto.focusArea)
                updateData.focusArea = updateShiftDto.focusArea;
            if (updateShiftDto.validateBusinessHours !== undefined)
                updateData.validateBusinessHours =
                    updateShiftDto.validateBusinessHours;
            if (updateShiftDto.days) updateData.days = updateShiftDto.days;
            if (updateShiftDto.skillIds !== undefined)
                updateData.skillIds = updateShiftDto.skillIds;

            // Note: agentIds should be managed through assignAgents/unassignAgents methods
            // If you need to set agentIds directly via update, it will REPLACE the entire array
            if (updateShiftDto.agentIds !== undefined) {
                console.warn(
                    'WARNING: Setting agentIds via update will REPLACE the entire array. Use assignAgents() to add agents.'
                );
                updateData.agentIds = updateShiftDto.agentIds;
            }

            if (updateShiftDto.startTime || updateShiftDto.endTime) {
                const currentSchedule = shift.schedule;
                updateData.schedule = {
                    shiftId: shift.id,
                    startTime: updateShiftDto.startTime
                        ? normalizeTime(updateShiftDto.startTime)
                        : currentSchedule.startTime,
                    endTime: updateShiftDto.endTime
                        ? normalizeTime(updateShiftDto.endTime)
                        : currentSchedule.endTime
                };
            }

            if (updateShiftDto.advancedSettings) {
                updateData.settings = {
                    notifications:
                        updateShiftDto.advancedSettings.notifications,
                    coverRequests:
                        updateShiftDto.advancedSettings.coverRequests,
                    overlapMinutes:
                        updateShiftDto.advancedSettings.overlapMinutes
                };
                if (updateShiftDto.advancedSettings.recurrence) {
                    updateData.recurrence =
                        updateShiftDto.advancedSettings.recurrence;
                    updateData.recurrenceCount =
                        updateShiftDto.advancedSettings.recurrence === 'weekly'
                            ? 52
                            : 1;
                }
            }

            await shift.update(updateData, { transaction });

            if (updateShiftDto.breaks !== undefined) {
                await this.shiftBreakModel.destroy({
                    where: { shiftId: id },
                    transaction
                });

                if (updateShiftDto.breaks.length > 0) {
                    await Promise.all(
                        updateShiftDto.breaks.map((breakDto) =>
                            this.shiftBreakModel.create(
                                {
                                    shiftId: id,
                                    name: breakDto.name,
                                    startTime: normalizeTime(
                                        breakDto.startTime
                                    ),
                                    endTime: normalizeTime(breakDto.endTime),
                                    userId: userId
                                } as any,
                                { transaction }
                            )
                        )
                    );
                }
            }

            await transaction.commit();

            const updatedShift = await this.findOne(id, userId);
            return {
                success: true,
                message: 'Shift updated successfully',
                data: updatedShift.data
            };
        } catch (error) {
            await transaction.rollback();
            return {
                success: false,
                message: 'Shift update failed',
                error: error.message
            };
        }
    }

    async remove(
        id: string,
        userId: string
    ): Promise<{
        success: boolean;
        message: string;
        error?: string;
    }> {
        const transaction = await this.sequelize.transaction();

        try {
            const shift = await this.shiftModel.findOne({
                where: { id, userId }
            });

            if (!shift) {
                await transaction.rollback();
                return {
                    success: false,
                    message: 'Shift deletion failed',
                    error: `Shift with ID ${id} not found for this user`
                };
            }

            await this.shiftBreakModel.destroy({
                where: { shiftId: id },
                transaction
            });

            await this.shiftModel.destroy({
                where: { id, userId },
                transaction
            });

            await transaction.commit();

            return {
                success: true,
                message: 'Shift deleted successfully'
            };
        } catch (error) {
            await transaction.rollback();
            return {
                success: false,
                message: 'Shift deletion failed',
                error: error.message
            };
        }
    }

    async assignAgents(
        shiftId: string,
        agentIds: string[],
        userId: string
    ): Promise<{
        success: boolean;
        message: string;
        data?: any;
        error?: string;
    }> {
        try {
            const shift = await this.shiftModel.findOne({
                where: { id: shiftId, userId }
            });

            if (!shift) {
                return {
                    success: false,
                    message: 'Shift not found',
                    error: `Shift with ID ${shiftId} not found for this user`
                };
            }

            const currentAgentIds = shift.agentIds || [];
            const agentCount = shift.agentCount;
            const availableSlots = agentCount - currentAgentIds.length;

            if (availableSlots <= 0) {
                return {
                    success: false,
                    message: 'Cannot assign agents',
                    error: `Shift is at full capacity (${agentCount}/${agentCount} agents assigned)`
                };
            }

            const newAgentsToAdd = agentIds.filter(
                (id) => !currentAgentIds.includes(id)
            );

            if (newAgentsToAdd.length === 0) {
                return {
                    success: false,
                    message: 'No new agents to assign',
                    error: 'All provided agents are already assigned to this shift'
                };
            }

            if (newAgentsToAdd.length > availableSlots) {
                return {
                    success: false,
                    message: 'Cannot assign all agents',
                    error: `Only ${availableSlots} slot(s) available, but trying to assign ${newAgentsToAdd.length} agent(s). Current: ${currentAgentIds.length}/${agentCount}`
                };
            }

            const updatedAgentIds = [...currentAgentIds, ...newAgentsToAdd];
            await shift.update({ agentIds: updatedAgentIds });

            const updatedShift = await this.findOne(shiftId, userId);

            // ✅ Emit notification
            try {
                newAgentsToAdd.forEach((agentId) => {
                    this.adminClient.emit('notifications.create', {
                        createNotificationDto: {
                            projectId: shift.projectId,
                            userId,
                            memberId: agentId,
                            type: 'SHIFT_ASSIGNED',
                            title: `Assigned to Shift: ${shift.name}`,
                            message: `You have been assigned to shift "${shift.name}".`,
                            relatedEntityId: shift.id,
                            actionUrl: `/projects/${shift.projectId}/shifts/${shift.id}`,
                            metadata: {
                                shiftId: shift.id,
                                assignedBy: userId
                            }
                        },
                        userId: agentId
                    });
                });
            } catch (notificationError) {
                console.log(
                    `Failed to send shift assignment notification: ${notificationError.message}`
                );
            }

            return {
                success: true,
                message: `Successfully assigned ${newAgentsToAdd.length} agent(s). Current capacity: ${updatedAgentIds.length}/${agentCount}`,
                data: updatedShift.data
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to assign agents',
                error: error.message
            };
        }
    }

    async unassignAgents(
        shiftId: string,
        agentIds: string[],
        userId: string
    ): Promise<{
        success: boolean;
        message: string;
        data?: any;
        error?: string;
    }> {
        try {
            const shift = await this.shiftModel.findOne({
                where: { id: shiftId, userId }
            });

            if (!shift) {
                return {
                    success: false,
                    message: 'Shift not found',
                    error: `Shift with ID ${shiftId} not found for this user`
                };
            }

            const currentAgentIds = shift.agentIds || [];
            const newAgentIds = currentAgentIds.filter(
                (id) => !agentIds.includes(id)
            );
            await shift.update({ agentIds: newAgentIds });

            const updatedShift = await this.findOne(shiftId, userId);

            // ✅ Emit notification for unassigned agents
            try {
                agentIds.forEach((agentId) => {
                    this.adminClient.emit('notifications.create', {
                        createNotificationDto: {
                            projectId: shift.projectId,
                            userId,
                            memberId: agentId,
                            type: 'SHIFT_UNASSIGNED',
                            title: `Unassigned from Shift: ${shift.name}`,
                            message: `You have been removed from shift "${shift.name}".`,
                            relatedEntityId: shift.id,
                            actionUrl: `/projects/${shift.projectId}/shifts/${shift.id}`,
                            metadata: {
                                shiftId: shift.id,
                                unassignedBy: userId
                            }
                        },
                        userId: agentId
                    });
                });
            } catch (notificationError) {
                console.log(
                    `Failed to send shift unassignment notification: ${notificationError.message}`
                );
            }

            return {
                success: true,
                message: 'Agents unassigned successfully',
                data: updatedShift.data
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to unassign agents',
                error: error.message
            };
        }
    }

    async findByProject(
        projectId: string,
        userId?: string
    ): Promise<{
        success: boolean;
        message: string;
        data?: any[];
        error?: string;
    }> {
        try {
            const whereClause: any = { projectId };
            if (userId) {
                whereClause.userId = userId;
            }

            const shifts = await this.shiftModel.findAll({
                where: whereClause,
                include: [
                    {
                        model: ShiftBreak,
                        as: 'breaks',
                        required: false
                    }
                ],
                order: [['createdAt', 'DESC']]
            });

            const formattedShifts = await Promise.all(
                shifts.map((shift) => this.formatShiftResponse(shift))
            );

            return {
                success: true,
                message: 'Project shifts retrieved successfully',
                data: formattedShifts
            };
        } catch (error) {
            console.error('Error in findByProject:', error);
            return {
                success: false,
                message: 'Failed to retrieve project shifts',
                error: error.message
            };
        }
    }

    private async validateSkills(skillIds: string[]): Promise<{
        success: boolean;
        message?: string;
        error?: string;
    }> {
        if (!skillIds || skillIds.length === 0) {
            return { success: true, message: 'No skills to validate.' };
        }
        console.log(
            `Skipping external skill validation for IDs: ${skillIds.join(', ')}`
        );
        return { success: true };
    }

    private async formatShiftResponse(shift: any): Promise<any> {
        try {
            console.log('Formatting shift:', shift.id);

            const shiftData = shift.toJSON ? shift.toJSON() : shift;

            const formatted = {
                id: shiftData.id,
                name: shiftData.name,
                description: shiftData.description || '',
                color: shiftData.color,
                agentCount: shiftData.agentCount,
                projectId: shiftData.projectId,
                userId: shiftData.userId,
                focusArea: shiftData.focusArea,
                createdAt: shiftData.createdAt,
                updatedAt: shiftData.updatedAt,
                validateBusinessHours: shiftData.validateBusinessHours,
                recurrence: shiftData.recurrence,
                recurrenceCount: shiftData.recurrenceCount,
                recurrenceEndDate: shiftData.recurrenceEndDate,
                days: shiftData.days || [],
                schedule: shiftData.schedule || {},
                skillIds: shiftData.skillIds || [],
                agentIds: shiftData.agentIds || [],
                breaks: (shiftData.breaks || []).map((breakItem) => ({
                    id: breakItem.id,
                    shiftId: breakItem.shiftId,
                    name: breakItem.name,
                    startTime: breakItem.startTime,
                    endTime: breakItem.endTime,
                    userId: breakItem.userId,
                    createdAt: breakItem.createdAt,
                    updatedAt: breakItem.updatedAt
                })),
                settings: shiftData.settings || null
            };

            return formatted;
        } catch (error) {
            console.error('Error formatting shift response:', error);
            const shiftData = shift.toJSON ? shift.toJSON() : shift;
            return {
                ...shiftData,
                breaks: (shiftData.breaks || []).map((breakItem) => ({
                    id: breakItem.id,
                    shiftId: breakItem.shiftId,
                    name: breakItem.name,
                    startTime: breakItem.startTime,
                    endTime: breakItem.endTime,
                    userId: breakItem.userId,
                    createdAt: breakItem.createdAt,
                    updatedAt: breakItem.updatedAt
                })),
                _metadata: {
                    error: 'Failed to load complete data',
                    message: error.message
                }
            };
        }
    }
}
