import {
    BadRequestException,
    Inject,
    Injectable,
    NotFoundException
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { LowStockAlert } from './models/low-stock-alert.model';
import type { CreateAlertDto } from './dto/create-alert.dto';
import type { UpdateAlertDto } from './dto/update-alert.dto';
import type { Transaction } from 'sequelize';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class LowStockAlertsService {
    constructor(
        @InjectModel(LowStockAlert)
        private alertModel: typeof LowStockAlert,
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
        projectId: string,
        userId: string,
        createAlertDto: CreateAlertDto
    ): Promise<LowStockAlert> {
        const { variant_id, threshold, active, notification_email } =
            createAlertDto;

        try {
            if (!userId || !projectId) {
                throw new BadRequestException(
                    'Project ID and User ID is required'
                );
            }

            await this.ensureProjectExists(userId, projectId);

            // Check if alert already exists
            const existingAlert = await this.alertModel.findOne({
                where: { variantId: variant_id, projectId, userId }
            });

            if (existingAlert) {
                // Update existing alert instead of throwing error
                await existingAlert.update({
                    threshold,
                    active: active !== undefined ? active : true,
                    notification_email,
                    notification_sent: false
                });
                return existingAlert;
            }

            return this.alertModel.create({
                projectId,
                userId,
                variantId: variant_id,
                threshold,
                active: active !== undefined ? active : true,
                notification_email,
                notification_sent: false
            });
        } catch (error) {
            console.log(error);
            throw error;
        }
    }

    async findAll(
        projectId: string,
        userId: string,
        options: {
            active_only?: boolean;
            resolved?: boolean;
            page?: number;
            limit?: number;
        }
    ): Promise<{
        total: number;
        pages: number;
        current_page: number;
        alerts: LowStockAlert[];
    }> {
        try {
            if (!userId || !projectId) {
                throw new BadRequestException(
                    'Project ID and User ID is required'
                );
            }

            await this.ensureProjectExists(userId, projectId);

            const { active_only, resolved, page = 1, limit = 10 } = options;
            const offset = (page - 1) * limit;

            // Build filter conditions
            const where: any = { projectId, userId };

            if (active_only) where.active = true;
            if (resolved !== undefined) where.notification_sent = resolved;

            const { count, rows } = await this.alertModel.findAndCountAll({
                where,
                limit: Number.parseInt(limit.toString()),
                offset: Number.parseInt(offset.toString()),
                order: [['createdAt', 'DESC']]
            });

            return {
                total: count,
                pages: Math.ceil(count / limit),
                current_page: Number.parseInt(page.toString()),
                alerts: rows
            };
        } catch (error) {
            console.log(error);
            throw error;
        }
    }

    async findOne(id: string, userId: string): Promise<LowStockAlert> {
        const alert = await this.alertModel.findOne({ where: { id, userId } });

        if (!alert) {
            throw new NotFoundException('Low stock alert not found');
        }

        return alert;
    }

    async update(
        id: string,
        userId: string,
        updateAlertDto: UpdateAlertDto
    ): Promise<LowStockAlert | any> {
        try {
            if (!userId) {
                throw new BadRequestException(
                    'Project ID and User ID is required'
                );
            }

            const alert = await this.findOne(id, userId);

            if (!alert.projectId) {
                throw new NotFoundException('Project ID is required');
            }

            await this.ensureProjectExists(userId, alert.projectId);

            const {
                threshold,
                active,
                notification_email,
                reset_notification
            } = updateAlertDto;

            await alert.update({
                threshold:
                    threshold !== undefined ? threshold : alert.threshold,
                active: active !== undefined ? active : alert.active,
                notification_email:
                    notification_email !== undefined
                        ? notification_email
                        : alert.notification_email,
                notification_sent:
                    reset_notification === true
                        ? false
                        : alert.notification_sent,
                last_notification_at:
                    reset_notification === true
                        ? null
                        : alert.last_notification_at
            });

            return alert;
        } catch (error) {
            console.log(error);
            throw error;
        }
    }

    async remove(id: string, userId: string): Promise<void> {
        const alert = await this.findOne(id, userId);
        await alert.destroy();
    }

    async updateByVariantId(
        projectId: string,
        variantId: string,
        userId: string,
        updateAlertDto: UpdateAlertDto
    ): Promise<LowStockAlert> {
        try {
            const {
                threshold,
                active,
                notification_email,
                reset_notification
            } = updateAlertDto;

            await this.ensureProjectExists(userId, projectId);

            const alert = await this.alertModel.findOne({
                where: { variantId, projectId, userId }
            });

            if (!alert) {
                let newAlart = await this.alertModel.create({
                    projectId,
                    userId,
                    variantId,
                    threshold,
                    active: active !== undefined ? active : true,
                    notification_email,
                    notification_sent: false
                });

                return newAlart;
            }

            await alert.update({
                threshold:
                    threshold !== undefined ? threshold : alert.threshold,
                active: active !== undefined ? active : alert.active,
                notification_email:
                    notification_email !== undefined
                        ? notification_email
                        : alert.notification_email,
                notification_sent:
                    reset_notification === true
                        ? false
                        : alert.notification_sent,
                last_notification_at:
                    reset_notification === true
                        ? null
                        : alert.last_notification_at
            });

            return alert;
        } catch (error) {
            console.log(error);

            throw error;
        }
    }

    async removeByVariantId(
        projectId: string,
        variantId: string
    ): Promise<void> {
        const alert = await this.alertModel.findOne({
            where: { variantId, projectId }
        });

        if (alert) {
            await alert.destroy();
        }
    }

    async getThreshold(variant_id: string): Promise<number> {
        const alert = await this.alertModel.findOne({
            where: { variantId: variant_id, active: true }
        });
        return alert ? alert.threshold : 5; // Default threshold if no alert is set
    }

    async createOrUpdateAlert(
        variant_id: string,
        currentQuantity: number,
        projectId: string,
        transaction?: Transaction
    ): Promise<void> {
        const alert = await this.alertModel.findOne({
            where: { variantId: variant_id, projectId },
            transaction
        });

        if (
            alert &&
            alert.active &&
            currentQuantity <= alert.threshold &&
            !alert.notification_sent
        ) {
            await alert.update(
                {
                    notification_sent: true,
                    last_notification_at: new Date()
                },
                { transaction }
            );

            // TODO: Implement notification logic (email, system alert, etc)
            console.log(
                `Low stock alert triggered for variant ${variant_id}. Current quantity: ${currentQuantity}, Threshold: ${alert.threshold}`
            );
        }
    }
}
