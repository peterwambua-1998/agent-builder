import {
    Controller,
    Get,
    Post,
    Patch,
    Delete,
    Body,
    Param,
    Query,
    Inject,
    ParseUUIDPipe,
    ParseIntPipe,
    UseInterceptors,
    UploadedFile,
    BadRequestException,
    UseGuards,
    Headers,
    Put,
    Req,
    UsePipes,
    ValidationPipe
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { FileInterceptor } from '@nestjs/platform-express';
import { firstValueFrom } from 'rxjs';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { UserId } from './decorators/user.decorator';
import { Public } from 'apps/orders/src/common/decorators/public.decorator';

@Controller('admin')
@UseGuards(JwtAuthGuard)
export class AdminGatewayController {
    constructor(@Inject('ADMIN_SERVICE') private adminClient: ClientProxy) { }

    private withAuth(data: any = {}, authorization?: string, userId?: string) {
        return { ...data, authorization, userId };
    }

    @Post('general-settings')
    async createSettings(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() createGeneralSettingDto: any
    ) {
        if (!userId) {
            throw new BadRequestException('User ID is required');
        }
        return this.adminClient.send(
            'generalsettings.create',
            this.withAuth({ createGeneralSettingDto }, auth, userId)
        );
    }

    @Get('general-settings')
    async findAllSettings(@UserId() userId: string) {
        return this.adminClient.send('generalsettings.findAll', { userId });
    }

    @Get('general-settings/active')
    async findActiveSettings(
        @Headers('authorization') auth: string,
        @UserId() userId: string
    ) {
        return this.adminClient.send(
            'generalsettings.findActive',
            this.withAuth({}, auth, userId)
        );
    }

    @Get('general-settings/business-hours')
    async getBusinessHours(
        @Headers('authorization') auth: string,
        @UserId() userId: string
    ) {
        return this.adminClient.send(
            'generalsettings.getBusinessHours',
            this.withAuth({}, auth, userId)
        );
    }

    @Get('general-settings/:id')
    async findOneSettings(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @UserId() userId: string
    ) {
        return this.adminClient.send(
            'generalsettings.findOne',
            this.withAuth({ id }, auth, userId)
        );
    }

    @Patch('general-settings/active')
    async updateActiveSettings(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() updateGeneralSettingDto: any
    ) {
        return this.adminClient.send(
            'generalsettings.updateActive',
            this.withAuth({ updateGeneralSettingDto }, auth, userId)
        );
    }

    @Patch('general-settings/business-hours')
    async updateBusinessHours(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() businessHoursDto: any
    ) {
        return this.adminClient.send(
            'generalsettings.updateBusinessHours',
            this.withAuth({ businessDaysHours: businessHoursDto }, auth, userId)
        );
    }

    @Patch('general-settings/:id')
    async updateSettings(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() updateGeneralSettingDto: any
    ) {
        return this.adminClient.send(
            'generalsettings.update',
            this.withAuth({ id, updateGeneralSettingDto }, auth, userId)
        );
    }

    @Delete('general-settings/:id')
    async removeSettings(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @UserId() userId: string
    ) {
        return this.adminClient.send(
            'generalsettings.remove',
            this.withAuth({ id }, auth, userId)
        );
    }

    //Project Settings
    @Post('project-settings')
    async createProjectSettings(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() createProjectSettingDto: any
    ) {
        if (!userId) {
            throw new BadRequestException('User ID is required');
        }
        if (!createProjectSettingDto.projectId) {
            throw new BadRequestException('Project ID is required');
        }
        return this.adminClient.send(
            'projectsettings.create',
            this.withAuth(
                {
                    createProjectSettingDto,
                    projectId: createProjectSettingDto.projectId
                },
                auth,
                userId
            )
        );
    }

    @Get('project-settings')
    async findAllProjectSettings(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Query('projectId') projectId: string
    ) {
        if (!projectId) {
            throw new BadRequestException('Project ID is required');
        }
        return this.adminClient.send(
            'projectsettings.findAll',
            this.withAuth({ projectId }, auth, userId)
        );
    }

    @Get('project-settings/active')
    async findActiveProjectSettings(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Query('projectId') projectId: string
    ) {
        if (!projectId) {
            throw new BadRequestException('Project ID is required');
        }
        return this.adminClient.send(
            'projectsettings.findActive',
            this.withAuth({ projectId }, auth, userId)
        );
    }

    @Get('project-settings/business-hours')
    async getProjectBusinessHours(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Query('projectId') projectId: string
    ) {
        if (!projectId) {
            throw new BadRequestException('Project ID is required');
        }
        return this.adminClient.send(
            'projectsettings.getBusinessHours',
            this.withAuth({ projectId }, auth, userId)
        );
    }

    @Get('project-settings/:id')
    async findOneProjectSettings(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Query('projectId') projectId: string
    ) {
        console.log('id', id);
        console.log('projectId', id);

        if (!projectId) {
            throw new BadRequestException('Project ID is required');
        }
        return this.adminClient.send(
            'projectsettings.findOne',
            this.withAuth({ id, projectId }, auth, userId)
        );
    }

    @Patch('project-settings/active')
    async updateActiveProjectSettings(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() updateProjectSettingDto: any
    ) {
        if (!updateProjectSettingDto.projectId) {
            throw new BadRequestException('Project ID is required');
        }
        return this.adminClient.send(
            'projectsettings.updateActive',
            this.withAuth(
                {
                    updateProjectSettingDto,
                    projectId: updateProjectSettingDto.projectId
                },
                auth,
                userId
            )
        );
    }

    @Patch('project-settings/business-hours')
    async updateProjectBusinessHours(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() businessHoursDto: any
    ) {
        if (!businessHoursDto.projectId) {
            throw new BadRequestException('Project ID is required');
        }
        return this.adminClient.send(
            'projectsettings.updateBusinessHours',
            this.withAuth(
                {
                    businessDaysHours: businessHoursDto.businessDaysHours,
                    projectId: businessHoursDto.projectId
                },
                auth,
                userId
            )
        );
    }

    @Patch('project-settings/:id')
    async updateProjectSettings(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() updateProjectSettingDto: any
    ) {
        console.log('id', id);

        if (!updateProjectSettingDto.projectId) {
            throw new BadRequestException('Project ID is required');
        }
        return this.adminClient.send(
            'projectsettings.update',
            this.withAuth(
                {
                    id,
                    updateProjectSettingDto,
                    projectId: updateProjectSettingDto.projectId
                },
                auth,
                userId
            )
        );
    }

    @Delete('project-settings/:id')
    async removeProjectSettings(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Query('projectId') projectId: string
    ) {
        if (!projectId) {
            throw new BadRequestException('Project ID is required');
        }
        return this.adminClient.send(
            'projectsettings.remove',
            this.withAuth({ id, projectId }, auth, userId)
        );
    }

    // SUBSCRIBERS ENDPOINTS
    @Post('subscribers')
    async createSubscriber(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() createSubscriberDto: any
    ) {
        return this.adminClient.send(
            'subscription.subscribers.create',
            this.withAuth({ createSubscriberDto }, auth, userId)
        );
    }

    @Get('subscribers')
    async findAllSubscribers(
        @Query('page') page?: number,
        @Query('limit') limit?: number,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'subscription.subscribers.findAll',
            this.withAuth({ page, limit }, auth, userId)
        );
    }

    @Get('subscribers/:id')
    async findOneSubscriber(
        @Param('id') id: string,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'subscription.subscribers.findOne',
            this.withAuth({ id: Number.parseInt(id) }, auth, userId)
        );
    }

    @Get('subscribers/email/:email')
    async findSubscriberByEmail(
        @Param('email') email: string,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'subscription.subscribers.findByEmail',
            this.withAuth({ email }, auth, userId)
        );
    }

    @Patch('subscribers/:id')
    async updateSubscriber(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() updateSubscriberDto: any
    ) {
        return this.adminClient.send(
            'subscription.subscribers.update',
            this.withAuth(
                { id: Number.parseInt(id), updateSubscriberDto },
                auth,
                userId
            )
        );
    }

    @Delete('subscribers/:id')
    async removeSubscriber(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @UserId() userId: string
    ) {
        return this.adminClient.send(
            'subscription.subscribers.remove',
            this.withAuth({ id: Number.parseInt(id) }, auth, userId)
        );
    }

    @Patch('subscribers/:id/last-login')
    async updateLastLogin(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @UserId() userId: string
    ) {
        return this.adminClient.send(
            'subscription.subscribers.updateLastLogin',
            this.withAuth({ id: Number.parseInt(id) }, auth, userId)
        );
    }

    // SUBSCRIPTION PLANS ENDPOINTS
    @Post('plans')
    async createPlan(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() createPlanDto: any
    ) {
        return this.adminClient.send(
            'subscription.plans.create',
            this.withAuth({ createPlanDto }, auth, userId)
        );
    }

    @Public()
    @Get('plans')
    async findAllPlans(@Query('active') active?: boolean) {
        const topic =
            active !== undefined
                ? 'subscription.plans.findByActive'
                : 'subscription.plans.findAll';
        const payload = active !== undefined ? { active } : {};
        // userId is intentionally not added here as this is a public endpoint
        const response = this.adminClient.send(topic, payload);
        return firstValueFrom(response);
    }

    @Get('plans/:id')
    async findOnePlan(
        @Param('id') id: string,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'subscription.plans.findOne',
            this.withAuth({ id: Number.parseInt(id) }, auth, userId)
        );
    }

    @Patch('plans/:id')
    async updatePlan(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() updatePlanDto: any
    ) {
        return this.adminClient.send(
            'subscription.plans.update',
            this.withAuth(
                { id: Number.parseInt(id), updatePlanDto },
                auth,
                userId
            )
        );
    }

    @Delete('plans/:id')
    async removePlan(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @UserId() userId: string
    ) {
        return this.adminClient.send(
            'subscription.plans.remove',
            this.withAuth({ id: Number.parseInt(id) }, auth, userId)
        );
    }

    // SUBSCRIPTIONS ENDPOINTS
    @Post('subscriptions')
    async createSubscription(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() createSubscriptionDto: any
    ) {
        return this.adminClient.send(
            'subscription.subscriptions.create',
            this.withAuth({ createSubscriptionDto }, auth, userId)
        );
    }

    @Get('subscriptions')
    async findAllSubscriptions(
        @Query('subscriber_id') subscriber_id?: number,
        @Query('status') status?: string,
        @Query('page') page?: number,
        @Query('limit') limit?: number,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        let topic = 'subscription.subscriptions.findAll';
        const payload: any = { page, limit };
        if (subscriber_id) {
            topic = 'subscription.subscriptions.findBySubscriber';
            payload.subscriber_id = subscriber_id;
        } else if (status) {
            topic = 'subscription.subscriptions.findByStatus';
            payload.status = status;
        }
        return this.adminClient.send(
            topic,
            this.withAuth(payload, auth, userId)
        );
    }

    @Get('subscriptions/:id')
    async findOneSubscription(
        @Param('id') id: string,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'subscription.subscriptions.findOne',
            this.withAuth({ id: Number.parseInt(id) }, auth, userId)
        );
    }

    @Patch('subscriptions/:id')
    async updateSubscription(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() updateSubscriptionDto: any
    ) {
        return this.adminClient.send(
            'subscription.subscriptions.update',
            this.withAuth(
                { id: Number.parseInt(id), updateSubscriptionDto },
                auth,
                userId
            )
        );
    }

    @Patch('subscriptions/:id/cancel')
    async cancelSubscription(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() cancelDto: { reason?: string }
    ) {
        return this.adminClient.send(
            'subscription.subscriptions.cancel',
            this.withAuth(
                { id: Number.parseInt(id), reason: cancelDto.reason },
                auth,
                userId
            )
        );
    }

    @Patch('subscriptions/:id/upgrade')
    async upgradeSubscription(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() upgradeDto: { new_plan_id: number }
    ) {
        return this.adminClient.send(
            'subscription.subscriptions.upgrade',
            this.withAuth(
                {
                    id: Number.parseInt(id),
                    new_plan_id: upgradeDto.new_plan_id
                },
                auth,
                userId
            )
        );
    }

    @Patch('subscriptions/:id/remove')
    async removeSubscription(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() upgradeDto: { new_plan_id: number }
    ) {
        return this.adminClient.send(
            'subscription.subscriptions.remove',
            this.withAuth(
                {
                    id: Number.parseInt(id),
                    new_plan_id: upgradeDto.new_plan_id
                },
                auth,
                userId
            )
        );
    }

    // PLAN FEATURES ENDPOINTS
    @Post('features')
    async createFeature(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() createFeatureDto: any
    ) {
        return this.adminClient.send(
            'subscription.features.create',
            this.withAuth({ createFeatureDto }, auth, userId)
        );
    }

    @Get('features')
    async findAllFeatures(
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'subscription.features.findAll',
            this.withAuth({}, auth, userId)
        );
    }

    @Get('features/:id')
    async findOneFeature(
        @Param('id') id: string,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'subscription.features.findOne',
            this.withAuth({ id: Number.parseInt(id) }, auth, userId)
        );
    }

    @Patch('features/:id')
    async updateFeature(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() updateFeatureDto: any
    ) {
        return this.adminClient.send(
            'subscription.features.update',
            this.withAuth(
                { id: Number.parseInt(id), updateFeatureDto },
                auth,
                userId
            )
        );
    }

    // PLAN FEATURE VALUES ENDPOINTS
    @Post('feature-values')
    async createFeatureValue(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() createFeatureValueDto: any
    ) {
        return this.adminClient.send(
            'subscription.feature-values.create',
            this.withAuth({ createFeatureValueDto }, auth, userId)
        );
    }

    @Get('feature-values/plan/:planId')
    async findFeatureValuesByPlan(
        @Param('planId') planId: string,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'subscription.feature-values.findByPlan',
            this.withAuth({ planId: Number.parseInt(planId) }, auth, userId)
        );
    }

    @Patch('feature-values/plan/:planId/feature/:featureId')
    async updateFeatureValue(
        @Param('planId') planId: string,
        @Param('featureId') featureId: string,
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() updateData: any
    ) {
        return this.adminClient.send(
            'subscription.feature-values.update',
            this.withAuth(
                {
                    planId: Number.parseInt(planId),
                    featureId: Number.parseInt(featureId),
                    updateData
                },
                auth,
                userId
            )
        );
    }

    @Delete('feature-values/plan/:planId/feature/:featureId')
    async removeFeatureValue(
        @Param('planId') planId: string,
        @Param('featureId') featureId: string,
        @Headers('authorization') auth: string,
        @UserId() userId: string
    ) {
        return this.adminClient.send(
            'subscription.feature-values.remove',
            this.withAuth(
                {
                    planId: Number.parseInt(planId),
                    featureId: Number.parseInt(featureId)
                },
                auth,
                userId
            )
        );
    }

    // // SUBSCRIPTION OVERRIDES ENDPOINTS
    // @Post("subscription-overrides")
    // async createSubscriptionOverride(
    //   @Headers('authorization') auth: string,
    //   @UserId() userId: string,
    //   @Body() createOverrideDto: any,
    // ) {
    //   return this.adminClient.send("subscription.overrides.create", this.withAuth({ createOverrideDto }, auth, userId))
    // }

    // @Get("subscription-overrides/subscription/:subscriptionId")
    // async findOverridesBySubscription(
    //   @Param('subscriptionId') subscriptionId: string,
    //   @Headers('authorization') auth?: string,
    //   @UserId() userId?: string,
    // ) {
    //   return this.adminClient.send(
    //     "subscription.overrides.findBySubscription",
    //     this.withAuth({ subscriptionId: Number.parseInt(subscriptionId) }, auth, userId),
    //   )
    // }

    // @Patch("subscription-overrides/:id")
    // async updateSubscriptionOverride(
    //   @Param('id') id: string,
    //   @Headers('authorization') auth: string,
    //   @UserId() userId: string,
    //   @Body() updateOverrideDto: any,
    // ) {
    //   return this.adminClient.send(
    //     "subscription.overrides.update",
    //     this.withAuth({ id: Number.parseInt(id), updateOverrideDto }, auth, userId),
    //   )
    // }

    // @Delete("subscription-overrides/:id")
    // async removeSubscriptionOverride(
    //   @Param('id') id: string,
    //   @Headers('authorization') auth: string,
    //   @UserId() userId: string,
    // ) {
    //   return this.adminClient.send(
    //     "subscription.overrides.remove",
    //     this.withAuth({ id: Number.parseInt(id) }, auth, userId),
    //   )
    // }

    // INVOICES ENDPOINTS
    @Post('invoices')
    async createInvoice(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() createInvoiceDto: any
    ) {
        return this.adminClient.send(
            'subscription.invoices.create',
            this.withAuth({ createInvoiceDto }, auth, userId)
        );
    }

    @Get('invoices')
    async findAllInvoices(
        @Query('page') page?: number,
        @Query('limit') limit?: number,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'subscription.invoices.findAll',
            this.withAuth({ page, limit }, auth, userId)
        );
    }

    @Get('invoices/:id')
    async findOneInvoice(
        @Param('id') id: string,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'subscription.invoices.findOne',
            this.withAuth({ id: Number.parseInt(id) }, auth, userId)
        );
    }

    @Get('invoices/number/:invoiceNumber')
    async findInvoiceByNumber(
        @Param('invoiceNumber') invoiceNumber: string,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'subscription.invoices.findByNumber',
            this.withAuth({ invoiceNumber }, auth, userId)
        );
    }

    @Get('invoices/subscription/:subscriptionId')
    async findInvoicesBySubscription(
        @Param('subscriptionId') subscriptionId: string,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'subscription.invoices.findBySubscription',
            this.withAuth(
                { subscriptionId: Number.parseInt(subscriptionId) },
                auth,
                userId
            )
        );
    }

    @Get('invoices/status/:status')
    async findInvoicesByStatus(
        @Param('status') status: string,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'subscription.invoices.findByStatus',
            this.withAuth({ status }, auth, userId)
        );
    }

    @Patch('invoices/:id')
    async updateInvoice(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() updateInvoiceDto: any
    ) {
        return this.adminClient.send(
            'subscription.invoices.update',
            this.withAuth(
                { id: Number.parseInt(id), updateInvoiceDto },
                auth,
                userId
            )
        );
    }

    @Patch('invoices/:id/mark-paid')
    async markInvoiceAsPaid(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @UserId() userId: string
    ) {
        return this.adminClient.send(
            'subscription.invoices.markAsPaid',
            this.withAuth({ id: Number.parseInt(id) }, auth, userId)
        );
    }

    @Delete('invoices/:id')
    async removeInvoice(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @UserId() userId: string
    ) {
        return this.adminClient.send(
            'subscription.invoices.remove',
            this.withAuth({ id: Number.parseInt(id) }, auth, userId)
        );
    }

    // PAYMENT METHODS ENDPOINTS
    @Post('payment-methods')
    async createPaymentMethod(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() createPaymentMethodDto: any
    ) {
        return this.adminClient.send(
            'subscription.payment-methods.create',
            this.withAuth({ createPaymentMethodDto }, auth, userId)
        );
    }

    @Get('payment-methods/subscriber/:subscriberId')
    async findPaymentMethodsBySubscriber(
        @Param('subscriberId') subscriberId: string,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'subscription.payment-methods.findBySubscriber',
            this.withAuth(
                { subscriberId: Number.parseInt(subscriberId) },
                auth,
                userId
            )
        );
    }

    @Get('payment-methods/subscriber/:subscriberId/valid')
    async findValidPaymentMethodsBySubscriber(
        @Param('subscriberId') subscriberId: string,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'subscription.payment-methods.findValidBySubscriber',
            this.withAuth(
                { subscriberId: Number.parseInt(subscriberId) },
                auth,
                userId
            )
        );
    }

    @Get('payment-methods/subscriber/:subscriberId/default')
    async findDefaultPaymentMethod(
        @Param('subscriberId') subscriberId: string,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'subscription.payment-methods.findDefault',
            this.withAuth(
                { subscriberId: Number.parseInt(subscriberId) },
                auth,
                userId
            )
        );
    }

    @Get('payment-methods/:id')
    async findOnePaymentMethod(
        @Param('id') id: string,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'subscription.payment-methods.findOne',
            this.withAuth({ id: Number.parseInt(id) }, auth, userId)
        );
    }

    @Patch('payment-methods/:id')
    async updatePaymentMethod(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() updatePaymentMethodDto: any
    ) {
        return this.adminClient.send(
            'subscription.payment-methods.update',
            this.withAuth(
                { id: Number.parseInt(id), updatePaymentMethodDto },
                auth,
                userId
            )
        );
    }

    @Delete('payment-methods/:id')
    async removePaymentMethod(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @UserId() userId: string
    ) {
        return this.adminClient.send(
            'subscription.payment-methods.remove',
            this.withAuth({ id: Number.parseInt(id) }, auth, userId)
        );
    }

    // PAYMENT TRANSACTIONS ENDPOINTS
    @Post('payment-transactions')
    async createPaymentTransaction(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() createTransactionDto: any
    ) {
        return this.adminClient.send(
            'subscription.payment-transactions.create',
            this.withAuth({ createTransactionDto }, auth, userId)
        );
    }

    @Get('payment-transactions/subscriber/:subscriberId')
    async findTransactionsBySubscriber(
        @Param('subscriberId') subscriberId: string,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'subscription.payment-transactions.findBySubscriber',
            this.withAuth(
                { subscriberId: Number.parseInt(subscriberId) },
                auth,
                userId
            )
        );
    }

    @Get('payment-transactions/payment-method/:paymentMethodId')
    async findTransactionsByPaymentMethod(
        @Param('paymentMethodId') paymentMethodId: string,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'subscription.payment-transactions.findByPaymentMethod',
            this.withAuth(
                { paymentMethodId: Number.parseInt(paymentMethodId) },
                auth,
                userId
            )
        );
    }

    @Get('payment-transactions/status/:status')
    async findTransactionsByStatus(
        @Param('status') status: string,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'subscription.payment-transactions.findByStatus',
            this.withAuth({ status }, auth, userId)
        );
    }

    @Get('payment-transactions/:id')
    async findOnePaymentTransaction(
        @Param('id') id: string,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'subscription.payment-transactions.findOne',
            this.withAuth({ id: Number.parseInt(id) }, auth, userId)
        );
    }

    @Patch('payment-transactions/:id/status')
    async updateTransactionStatus(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() statusDto: { status: string; providerResponse?: object }
    ) {
        return this.adminClient.send(
            'subscription.payment-transactions.updateStatus',
            this.withAuth(
                {
                    id: Number.parseInt(id),
                    status: statusDto.status,
                    providerResponse: statusDto.providerResponse
                },
                auth,
                userId
            )
        );
    }

    // TEAM MEMBERS ENDPOINTS
    @Post('team-members')
    async createTeamMember(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() createTeamMemberDto: any
    ) {
        return this.adminClient.send(
            'subscription.team-members.create',
            this.withAuth({ createTeamMemberDto }, auth, userId)
        );
    }

    @Get('team-members/subscriber/:subscriberId')
    async findTeamMembersBySubscriber(
        @Param('subscriberId') subscriberId: string,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'subscription.team-members.findBySubscriber',
            this.withAuth(
                { subscriberId: Number.parseInt(subscriberId) },
                auth,
                userId
            )
        );
    }

    @Get('team-members/subscriber/:subscriberId/active')
    async findActiveTeamMembersBySubscriber(
        @Param('subscriberId') subscriberId: string,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'subscription.team-members.findActiveBySubscriber',
            this.withAuth(
                { subscriberId: Number.parseInt(subscriberId) },
                auth,
                userId
            )
        );
    }

    @Get('team-members/subscriber/:subscriberId/email/:email')
    async findTeamMemberByEmail(
        @Param('subscriberId') subscriberId: string,
        @Param('email') email: string,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'subscription.team-members.findByEmail',
            this.withAuth(
                { subscriberId: Number.parseInt(subscriberId), email },
                auth,
                userId
            )
        );
    }

    @Get('team-members/:id')
    async findOneTeamMember(
        @Param('id') id: string,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'subscription.team-members.findOne',
            this.withAuth({ id: Number.parseInt(id) }, auth, userId)
        );
    }

    @Patch('team-members/:id')
    async updateTeamMember(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() updateTeamMemberDto: any
    ) {
        return this.adminClient.send(
            'subscription.team-members.update',
            this.withAuth(
                { id: Number.parseInt(id), updateTeamMemberDto },
                auth,
                userId
            )
        );
    }

    @Patch('team-members/:id/last-login')
    async updateTeamMemberLastLogin(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @UserId() userId: string
    ) {
        return this.adminClient.send(
            'subscription.team-members.updateLastLogin',
            this.withAuth({ id: Number.parseInt(id) }, auth, userId)
        );
    }

    @Patch('team-members/:id/suspend')
    async suspendTeamMember(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @UserId() userId: string
    ) {
        return this.adminClient.send(
            'subscription.team-members.suspend',
            this.withAuth({ id: Number.parseInt(id) }, auth, userId)
        );
    }

    @Patch('team-members/:id/activate')
    async activateTeamMember(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @UserId() userId: string
    ) {
        return this.adminClient.send(
            'subscription.team-members.activate',
            this.withAuth({ id: Number.parseInt(id) }, auth, userId)
        );
    }

    @Delete('team-members/:id')
    async removeTeamMember(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @UserId() userId: string
    ) {
        return this.adminClient.send(
            'subscription.team-members.remove',
            this.withAuth({ id: Number.parseInt(id) }, auth, userId)
        );
    }

    // API KEYS ENDPOINTS
    @Post('api-keys')
    async createApiKey(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() createApiKeyDto: any
    ) {
        return this.adminClient.send(
            'subscription.api-keys.create',
            this.withAuth({ createApiKeyDto }, auth, userId)
        );
    }

    @Get('api-keys/subscriber/:subscriberId')
    async findApiKeysBySubscriber(
        @Param('subscriberId') subscriberId: string,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'subscription.api-keys.findBySubscriber',
            this.withAuth(
                { subscriberId: Number.parseInt(subscriberId) },
                auth,
                userId
            )
        );
    }

    @Get('api-keys/subscriber/:subscriberId/active')
    async findActiveApiKeysBySubscriber(
        @Param('subscriberId') subscriberId: string,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'subscription.api-keys.findActiveBySubscriber',
            this.withAuth(
                { subscriberId: Number.parseInt(subscriberId) },
                auth,
                userId
            )
        );
    }

    @Get('api-keys/:id')
    async findOneApiKey(
        @Param('id') id: string,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'subscription.api-keys.findOne',
            this.withAuth({ id: Number.parseInt(id) }, auth, userId)
        );
    }

    @Patch('api-keys/:id')
    async updateApiKey(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() updateApiKeyDto: any
    ) {
        return this.adminClient.send(
            'subscription.api-keys.update',
            this.withAuth(
                { id: Number.parseInt(id), updateApiKeyDto },
                auth,
                userId
            )
        );
    }

    @Patch('api-keys/:id/deactivate')
    async deactivateApiKey(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @UserId() userId: string
    ) {
        return this.adminClient.send(
            'subscription.api-keys.deactivate',
            this.withAuth({ id: Number.parseInt(id) }, auth, userId)
        );
    }

    @Delete('api-keys/:id')
    async removeApiKey(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @UserId() userId: string
    ) {
        return this.adminClient.send(
            'subscription.api-keys.remove',
            this.withAuth({ id: Number.parseInt(id) }, auth, userId)
        );
    }

    @Post('api-keys/validate')
    async validateApiKey(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() validateDto: { apiKey: string }
    ) {
        return this.adminClient.send(
            'subscription.api-keys.validate',
            this.withAuth({ apiKey: validateDto.apiKey }, auth, userId)
        );
    }

    // PROJECT PERMISSIONS ENDPOINTS
    @Post('project-permissions')
    async createProjectPermission(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() createProjectPermissionDto: any
    ) {
        return this.adminClient.send(
            'subscription.project-permissions.create',
            this.withAuth({ createProjectPermissionDto }, auth, userId)
        );
    }

    @Get('project-permissions/team-member/:teamMemberId')
    async findProjectPermissionsByTeamMember(
        @Param('teamMemberId') teamMemberId: string,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'subscription.project-permissions.findByTeamMember',
            this.withAuth(
                { teamMemberId: Number.parseInt(teamMemberId) },
                auth,
                userId
            )
        );
    }

    @Get('project-permissions/project/:projectId')
    async findProjectPermissionsByProject(
        @Param('projectId') projectId: string,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'subscription.project-permissions.findByProject',
            this.withAuth(
                { projectId: Number.parseInt(projectId) },
                auth,
                userId
            )
        );
    }

    @Patch('project-permissions/project/:projectId/team-member/:teamMemberId')
    async updateProjectPermission(
        @Param('projectId') projectId: string,
        @Param('teamMemberId') teamMemberId: string,
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() permissionDto: { permissionLevel: string }
    ) {
        return this.adminClient.send(
            'subscription.project-permissions.update',
            this.withAuth(
                {
                    projectId: Number.parseInt(projectId),
                    teamMemberId: Number.parseInt(teamMemberId),
                    permissionLevel: permissionDto.permissionLevel
                },
                auth,
                userId
            )
        );
    }

    @Delete('project-permissions/project/:projectId/team-member/:teamMemberId')
    async removeProjectPermission(
        @Param('projectId') projectId: string,
        @Param('teamMemberId') teamMemberId: string,
        @Headers('authorization') auth: string,
        @UserId() userId: string
    ) {
        return this.adminClient.send(
            'subscription.project-permissions.remove',
            this.withAuth(
                {
                    projectId: Number.parseInt(projectId),
                    teamMemberId: Number.parseInt(teamMemberId)
                },
                auth,
                userId
            )
        );
    }

    // BILLING ENDPOINTS
    @Post('billing')
    async createBilling(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() createBillingDto: any
    ) {
        return this.adminClient.send(
            'subscription.billing.create',
            this.withAuth({ createBillingDto }, auth, userId)
        );
    }

    @Get('billing/subscriber/:subscriberId')
    async findBillingBySubscriber(
        @Param('subscriberId') subscriberId: string,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'subscription.billing.findBySubscriber',
            this.withAuth(
                { subscriberId: Number.parseInt(subscriberId) },
                auth,
                userId
            )
        );
    }

    @Patch('billing/subscriber/:subscriberId')
    async updateBilling(
        @Param('subscriberId') subscriberId: string,
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() updateBillingDto: any
    ) {
        return this.adminClient.send(
            'subscription.billing.update',
            this.withAuth(
                {
                    subscriberId: Number.parseInt(subscriberId),
                    updateBillingDto
                },
                auth,
                userId
            )
        );
    }

    @Delete('billing/subscriber/:subscriberId')
    async removeBilling(
        @Param('subscriberId') subscriberId: string,
        @Headers('authorization') auth: string,
        @UserId() userId: string
    ) {
        return this.adminClient.send(
            'subscription.billing.remove',
            this.withAuth(
                { subscriberId: Number.parseInt(subscriberId) },
                auth,
                userId
            )
        );
    }

    // USAGE METRICS ENDPOINTS
    @Post('usage-metrics')
    async createUsageMetric(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() createUsageMetricDto: any
    ) {
        return this.adminClient.send(
            'subscription.usage-metrics.create',
            this.withAuth({ createUsageMetricDto }, auth, userId)
        );
    }

    @Get('usage-metrics/subscriber/:subscriberId')
    async findUsageMetricsBySubscriber(
        @Param('subscriberId') subscriberId: string,
        @Query('start_date') startDate?: string,
        @Query('end_date') endDate?: string,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'subscription.usage-metrics.findBySubscriber',
            this.withAuth(
                {
                    subscriberId: Number.parseInt(subscriberId),
                    startDate,
                    endDate
                },
                auth,
                userId
            )
        );
    }

    @Get('usage-metrics/subscriber/:subscriberId/date/:date')
    async findUsageMetricByDate(
        @Param('subscriberId') subscriberId: string,
        @Param('date') date: string,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'subscription.usage-metrics.findByDate',
            this.withAuth(
                { subscriberId: Number.parseInt(subscriberId), date },
                auth,
                userId
            )
        );
    }

    @Get('usage-metrics/subscriber/:subscriberId/current-month')
    async findCurrentMonthUsage(
        @Param('subscriberId') subscriberId: string,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'subscription.usage-metrics.findCurrentMonth',
            this.withAuth(
                { subscriberId: Number.parseInt(subscriberId) },
                auth,
                userId
            )
        );
    }

    @Get('usage-metrics/subscriber/:subscriberId/current-week')
    async findCurrentWeekUsage(
        @Param('subscriberId') subscriberId: string,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'subscription.usage-metrics.findCurrentWeek',
            this.withAuth(
                { subscriberId: Number.parseInt(subscriberId) },
                auth,
                userId
            )
        );
    }

    @Get('usage-metrics/subscriber/:subscriberId/monthly/:year/:month')
    async getMonthlyUsageTotals(
        @Param('subscriberId') subscriberId: string,
        @Param('year') year: string,
        @Param('month') month: string,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'subscription.usage-metrics.getMonthlyTotals',
            this.withAuth(
                {
                    subscriberId: Number.parseInt(subscriberId),
                    year: Number.parseInt(year),
                    month: Number.parseInt(month)
                },
                auth,
                userId
            )
        );
    }

    @Get('usage-metrics/:id')
    async findOneUsageMetric(
        @Param('id') id: string,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'subscription.usage-metrics.findOne',
            this.withAuth({ id: Number.parseInt(id) }, auth, userId)
        );
    }

    @Patch('usage-metrics/subscriber/:subscriberId/date/:date')
    async updateUsageMetric(
        @Param('subscriberId') subscriberId: string,
        @Param('date') date: string,
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() updateUsageMetricDto: any
    ) {
        return this.adminClient.send(
            'subscription.usage-metrics.update',
            this.withAuth(
                {
                    subscriberId: Number.parseInt(subscriberId),
                    date,
                    updateUsageMetricDto
                },
                auth,
                userId
            )
        );
    }

    @Put('usage-metrics/subscriber/:subscriberId/date/:date/upsert')
    async upsertUsageMetric(
        @Param('subscriberId') subscriberId: string,
        @Param('date') date: string,
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() usageData: any
    ) {
        return this.adminClient.send(
            'subscription.usage-metrics.upsert',
            this.withAuth(
                {
                    subscriberId: Number.parseInt(subscriberId),
                    date,
                    usageData
                },
                auth,
                userId
            )
        );
    }

    @Delete('usage-metrics/subscriber/:subscriberId/date/:date')
    async removeUsageMetric(
        @Param('subscriberId') subscriberId: string,
        @Param('date') date: string,
        @Headers('authorization') auth: string,
        @UserId() userId: string
    ) {
        return this.adminClient.send(
            'subscription.usage-metrics.remove',
            this.withAuth(
                { subscriberId: Number.parseInt(subscriberId), date },
                auth,
                userId
            )
        );
    }

    // NOTIFICATION PREFERENCES ENDPOINTS
    @Post('notification-preferences')
    async createNotificationPreferences(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() createPreferencesDto: any
    ) {
        return this.adminClient.send(
            'subscription.notification-preferences.create',
            this.withAuth({ createPreferencesDto }, auth, userId)
        );
    }

    @Get('notification-preferences/subscriber/:subscriberId')
    async findNotificationPreferencesBySubscriber(
        @Param('subscriberId') subscriberId: string,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'subscription.notification-preferences.findBySubscriber',
            this.withAuth(
                { subscriberId: Number.parseInt(subscriberId) },
                auth,
                userId
            )
        );
    }

    @Patch('notification-preferences/subscriber/:subscriberId')
    async updateNotificationPreferences(
        @Param('subscriberId') subscriberId: string,
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() updatePreferencesDto: any
    ) {
        return this.adminClient.send(
            'subscription.notification-preferences.update',
            this.withAuth(
                {
                    subscriberId: Number.parseInt(subscriberId),
                    updatePreferencesDto
                },
                auth,
                userId
            )
        );
    }

    // AUDIT LOGS ENDPOINTS
    @Post('audit-logs')
    async createAuditLog(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() createAuditLogDto: any
    ) {
        return this.adminClient.send(
            'subscription.audit-logs.create',
            this.withAuth({ createAuditLogDto }, auth, userId)
        );
    }

    @Get('audit-logs/subscriber/:subscriberId')
    async findAuditLogsBySubscriber(
        @Param('subscriberId') subscriberId: string,
        @Query('page') page?: number,
        @Query('limit') limit?: number,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'subscription.audit-logs.findBySubscriber',
            this.withAuth(
                { subscriberId: Number.parseInt(subscriberId), page, limit },
                auth,
                userId
            )
        );
    }

    @Get('audit-logs/resource/:resourceType/:resourceId')
    async findAuditLogsByResource(
        @Param('resourceType') resourceType: string,
        @Param('resourceId') resourceId: string,
        @Query('page') page?: number,
        @Query('limit') limit?: number,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'subscription.audit-logs.findByResource',
            this.withAuth(
                {
                    resourceType,
                    resourceId: Number.parseInt(resourceId),
                    page,
                    limit
                },
                auth,
                userId
            )
        );
    }

    @Get('audit-logs/action/:actionType')
    async findAuditLogsByActionType(
        @Param('actionType') actionType: string,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'subscription.audit-logs.findByActionType',
            this.withAuth({ actionType }, auth, userId)
        );
    }

    @Get('audit-logs/date-range')
    async findAuditLogsByDateRange(
        @Query('start_date') startDate: string,
        @Query('end_date') endDate: string,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'subscription.audit-logs.findByDateRange',
            this.withAuth({ startDate, endDate }, auth, userId)
        );
    }

    @Get('audit-logs/:id')
    async findOneAuditLog(
        @Param('id') id: string,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'subscription.audit-logs.findOne',
            this.withAuth({ id: Number.parseInt(id) }, auth, userId)
        );
    }

    @Post('audit-logs/log-action')
    async logAction(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() logActionDto: any
    ) {
        return this.adminClient.send(
            'subscription.audit-logs.logAction',
            this.withAuth(logActionDto, auth, userId)
        );
    }

    // PREFERENCES ENDPOINTS
    @Post('preferences')
    async createPreference(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() createPreferenceDto: any
    ) {
        return this.adminClient.send(
            'subscription.preferences.create',
            this.withAuth({ createPreferenceDto }, auth, userId)
        );
    }

    @Get('preferences/subscriber/:subscriberId')
    async findPreferencesBySubscriber(
        @Param('subscriberId') subscriberId: string,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'subscription.preferences.findBySubscriber',
            this.withAuth(
                { subscriberId: Number.parseInt(subscriberId) },
                auth,
                userId
            )
        );
    }

    @Get('preferences/subscriber/:subscriberId/key/:preferenceKey')
    async findPreferenceByKey(
        @Param('subscriberId') subscriberId: string,
        @Param('preferenceKey') preferenceKey: string,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'subscription.preferences.findByKey',
            this.withAuth(
                { subscriberId: Number.parseInt(subscriberId), preferenceKey },
                auth,
                userId
            )
        );
    }

    @Patch('preferences/subscriber/:subscriberId/key/:preferenceKey')
    async updatePreference(
        @Param('subscriberId') subscriberId: string,
        @Param('preferenceKey') preferenceKey: string,
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() updatePreferenceDto: any
    ) {
        return this.adminClient.send(
            'subscription.preferences.update',
            this.withAuth(
                {
                    subscriberId: Number.parseInt(subscriberId),
                    preferenceKey,
                    updatePreferenceDto
                },
                auth,
                userId
            )
        );
    }

    @Put('preferences/subscriber/:subscriberId/key/:preferenceKey/upsert')
    async upsertPreference(
        @Param('subscriberId') subscriberId: string,
        @Param('preferenceKey') preferenceKey: string,
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() upsertDto: { preferenceValue: string; source?: string }
    ) {
        return this.adminClient.send(
            'subscription.preferences.upsert',
            this.withAuth(
                {
                    subscriberId: Number.parseInt(subscriberId),
                    preferenceKey,
                    preferenceValue: upsertDto.preferenceValue,
                    source: upsertDto.source
                },
                auth,
                userId
            )
        );
    }

    @Delete('preferences/subscriber/:subscriberId/key/:preferenceKey')
    async removePreference(
        @Param('subscriberId') subscriberId: string,
        @Param('preferenceKey') preferenceKey: string,
        @Headers('authorization') auth: string,
        @UserId() userId: string
    ) {
        return this.adminClient.send(
            'subscription.preferences.remove',
            this.withAuth(
                { subscriberId: Number.parseInt(subscriberId), preferenceKey },
                auth,
                userId
            )
        );
    }

    // Skill Categories

    // Controller (Gateway/API Gateway)
    @Post('skills-categories')
    async createCategory(
        @Headers('authorization') auth: string,
        @Body() createSkillCategoryDto: any, // Use proper DTO type instead of 'any'
        @UserId() userId?: string
    ) {
        const payload = {
            ...createSkillCategoryDto, // Spread the DTO properties
            userId,
            authorization: auth
        };

        return this.adminClient.send(
            'skillmanagement.categories.create',
            payload // Send the payload directly instead of using withAuth
        );
    }

    @Get('skills-categories')
    async findAllCategories(
        @Query('active') active?: boolean,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        const topic = active
            ? 'skillmanagement.categories.findActive'
            : 'skillmanagement.categories.findAll';

        const payload = this.withAuth({}, auth, userId);
        return this.adminClient.send(topic, payload);
    }

    @Get('skills-categories/:id')
    async findOneCategory(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'skillmanagement.categories.findOne',
            this.withAuth({ id }, auth, userId)
        );
    }

    @Patch('skills-categories/:id')
    async updateCategory(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @Body() updateDto: any,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'skillmanagement.categories.update',
            this.withAuth(
                { id, updateSkillCategoryDto: updateDto },
                auth,
                userId
            )
        );
    }

    @Delete('skills-categories/:id')
    async removeCategory(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'skillmanagement.categories.remove',
            this.withAuth({ id }, auth, userId)
        );
    }

    // Skills
    @Post('skills')
    async createSkill(
        @Headers('authorization') auth: string,
        @Body() createSkillDto: any,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'skillmanagement.skills.create',
            this.withAuth(createSkillDto, auth, userId)
        );
    }

    @Get('skills')
    async findAllSkills(
        @Query('categoryId') categoryId?: string,
        @Query('typeId') typeId?: string,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        if (categoryId) {
            return this.adminClient.send(
                'skillmanagement.skills.findByCategory',
                this.withAuth({ categoryId }, auth, userId)
            );
        }
        if (typeId) {
            return this.adminClient.send(
                'skillmanagement.skills.findByType',
                this.withAuth({ typeId }, auth, userId)
            );
        }
        return this.adminClient.send(
            'skillmanagement.skills.findAll',
            this.withAuth({}, auth, userId)
        );
    }

    @Public()
    @Get('skills/:id')
    async findOneSkill(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'skillmanagement.skills.findOne',
            this.withAuth({ id }, auth, userId)
        );
    }

    @Patch('skills/:id')
    async updateSkill(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @Body() updateDto: any,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'skillmanagement.skills.update',
            this.withAuth({ id, updateSkillDto: updateDto }, auth, userId)
        );
    }

    @Delete('skills/:id')
    async removeSkill(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'skillmanagement.skills.remove',
            this.withAuth({ id }, auth, userId)
        );
    }

    // Skill Types
    @Post('skill-types')
    @Post('skill-types')
    async createSkillType(
        @Headers('authorization') auth: string,
        @Body() createSkillTypeDto: any,
        @UserId() userId?: string
    ) {
        console.log('Incoming createSkillType request:');
        console.log('Authorization:', auth);
        console.log('DTO:', createSkillTypeDto);
        console.log('User ID:', userId);

        const payload = this.withAuth(createSkillTypeDto, auth, userId);
        console.log('Payload sent to microservice:', payload);

        return this.adminClient.send(
            'skillmanagement.skillTypes.create',
            payload
        );
    }

    @Get('skill-types')
    async findAllSkillTypes(
        @Query('trainingLevel') trainingLevel?: string,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        const topic = trainingLevel
            ? 'skillmanagement.skillTypes.findByTrainingLevel'
            : 'skillmanagement.skillTypes.findAll';
        const payload = trainingLevel ? { trainingLevel } : {};
        return this.adminClient.send(
            topic,
            this.withAuth(payload, auth, userId)
        );
    }

    @Get('skill-types/:id')
    async findOneSkillType(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'skillmanagement.skillTypes.findOne',
            this.withAuth({ id }, auth, userId)
        );
    }

    @Patch('skill-types/:id')
    async updateSkillType(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @Body() updateDto: any,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'skillmanagement.skillTypes.update',
            this.withAuth({ id, updateSkillTypeDto: updateDto }, auth, userId)
        );
    }

    @Delete('skill-types/:id')
    async removeSkillType(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'skillmanagement.skillTypes.remove',
            this.withAuth({ id }, auth, userId)
        );
    }

    // Training Requirements
    @Post('skills-training-requirements')
    async createTrainingRequirement(
        @Headers('authorization') auth: string,
        @Body() dto: any,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'skillmanagement.trainingRequirements.create',
            this.withAuth(dto, auth, userId)
        );
    }

    @Get('skills-training-requirements')
    async findAllTrainingRequirements(
        @Query('status') status?: string,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        const topic = status
            ? 'skillmanagement.trainingRequirements.findByStatus'
            : 'skillmanagement.trainingRequirements.findAll';
        const payload = status ? { status } : {};
        return this.adminClient.send(
            topic,
            this.withAuth(payload, auth, userId)
        );
    }

    @Get('skills-training-requirements/:id')
    async findOneTrainingRequirement(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'skillmanagement.trainingRequirements.findOne',
            this.withAuth({ id }, auth, userId)
        );
    }

    @Patch('skills-training-requirements/:id')
    async updateTrainingRequirement(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @Body() updateDto: any,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'skillmanagement.trainingRequirements.update',
            this.withAuth(
                { id, updateTrainingRequirementDto: updateDto },
                auth,
                userId
            )
        );
    }

    @Delete('skills-training-requirements/:id')
    async removeTrainingRequirement(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'skillmanagement.trainingRequirements.remove',
            this.withAuth({ id }, auth, userId)
        );
    }

    // tickect configuration

    // Ticket Statuses
    @Post('tickect-statuses')
    async createTicketStatus(
        @Headers('authorization') auth: string,
        @Body() createTicketStatusDto: any,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'ticketconfiguration.statuses.create',
            this.withAuth(createTicketStatusDto, auth, userId)
        );
    }

    @Get('tickect-statuses')
    async findAllTicketStatuses(
        @Query('enabled') enabled?: boolean,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        const topic =
            enabled !== undefined
                ? 'ticketconfiguration.statuses.findByEnabled'
                : 'ticketconfiguration.statuses.findAll';

        const payload = enabled !== undefined ? { enabled } : {};
        return this.adminClient.send(
            topic,
            this.withAuth(payload, auth, userId)
        );
    }

    @Public()
    @Get('tickect-statuses/:id')
    async findOneTicketStatus(
        @Param('id') id: string,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        const res = this.adminClient.send(
            'ticketconfiguration.statuses.findOne',
            this.withAuth({ id }, auth, userId)
        );
        console.log({ res });
        return res;
    }

    @Patch('tickect-statuses/:id')
    async updateTicketStatus(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @Body() updateTicketStatusDto: any,
        @UserId() userId?: string
    ) {
        const payload = this.withAuth(
            { id, ...updateTicketStatusDto },
            auth,
            userId
        );

        return this.adminClient.send(
            'ticketconfiguration.statuses.update',
            payload
        );
    }

    @Delete('tickect-statuses/:id')
    async removeTicketStatus(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'ticketconfiguration.statuses.remove',
            this.withAuth({ id }, auth, userId)
        );
    }

    // Ticket Priorities
    @Post('tickect-priorities')
    async createTicketPriority(
        @Headers('authorization') auth: string,
        @Body() createTicketPriorityDto: any,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'ticketconfiguration.priorities.create',
            this.withAuth(createTicketPriorityDto, auth, userId)
        );
    }

    @Get('tickect-priorities')
    async findAllTicketPriorities(
        @Query('enabled') enabled?: boolean,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        const topic =
            enabled !== undefined
                ? 'ticketconfiguration.priorities.findByEnabled'
                : 'ticketconfiguration.priorities.findAll';

        const payload = enabled !== undefined ? { enabled } : {};
        return this.adminClient.send(
            topic,
            this.withAuth(payload, auth, userId)
        );
    }

    @Public()
    @Get('tickect-priorities/:id')
    async findOneTicketPriority(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'ticketconfiguration.priorities.findOne',
            this.withAuth({ id }, auth, userId)
        );
    }

    @Patch('tickect-priorities/:id')
    async updateTicketPriority(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @Body() updateTicketPriorityDto: any,
        @UserId() userId?: string
    ) {
        const payload = this.withAuth(
            { id, ...updateTicketPriorityDto },
            auth,
            userId
        );

        return this.adminClient.send(
            'ticketconfiguration.priorities.update',
            payload
        );
    }

    @Delete('tickect-priorities/:id')
    async removeTicketPriority(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'ticketconfiguration.priorities.remove',
            this.withAuth({ id }, auth, userId)
        );
    }

    // Ticket Categories
    @Post('tickect-categories')
    async createTicketCategory(
        @Headers('authorization') auth: string,
        @Body() createTicketCategoryDto: any,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'ticketconfiguration.categories.create',
            this.withAuth(createTicketCategoryDto, auth, userId)
        );
    }

    @Public()
    @Get('tickect-categoriesByProjectId')
    async findAllTicketCategoriesVyProjectID(
        @Query('projectId') projectId: string,
        @Query('enabled') enabled?: boolean
    ) {
        return this.adminClient.send(
            'ticketconfiguration.categories.findAllByProjectId',
            { projectId, enabled }
        );
    }

    @Public()
    @Get('tickect-prioritiesByProjectId')
    async findAllTicketPrioritesByProjectID(
        @Query('projectId') projectId: string,
        @Query('enabled') enabled?: boolean
    ) {
        return this.adminClient.send(
            'ticketconfiguration.priorities.findByProjectID',
            { projectId, enabled }
        );
    }

    @Public()
    @Get('tickect-statusByProjectId')
    async findAllTicketStatusByProjectID(
        @Query('projectId') projectId: string,
        @Query('enabled') enabled?: boolean
    ) {
        return this.adminClient.send(
            'ticketconfiguration.statuses.findProjectId',
            { projectId, enabled }
        );
    }

    @Get('tickect-categories')
    async findAllTicketCategories(
        @Query('enabled') enabled?: boolean,
        @Query('parent') parent?: string,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        let response;
        if (enabled !== undefined) {
            response = this.adminClient.send(
                'ticketconfiguration.categories.findByEnabled',
                this.withAuth({ enabled }, auth, userId)
            );
        } else if (parent) {
            response = this.adminClient.send(
                'ticketconfiguration.categories.findByParent',
                this.withAuth({ parent }, auth, userId)
            );
        } else {
            response = this.adminClient.send(
                'ticketconfiguration.categories.findAll',
                this.withAuth({}, auth, userId)
            );
        }
        return response;
    }

    @Public()
    @Get('tickect-categories/:id')
    async findOneTicketCategory(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'ticketconfiguration.categories.findOne',
            this.withAuth({ id }, auth, userId)
        );
    }

    @Patch('tickect-categories/:id')
    async updateTicketCategory(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @Body() updateTicketCategoryDto: any,
        @UserId() userId?: string
    ) {
        const payload = this.withAuth(
            { id, ...updateTicketCategoryDto },
            auth,
            userId
        );

        return this.adminClient.send(
            'ticketconfiguration.categories.update',
            payload
        );
    }

    @Delete('tickect-categories/:id')
    async removeTicketCategory(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'ticketconfiguration.categories.remove',
            this.withAuth({ id }, auth, userId)
        );
    }

    // Ticket Fields
    @Post('tickect-fields')
    async createTicketField(
        @Headers('authorization') auth: string,
        @Body() createTicketFieldDto: any,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'ticketconfiguration.fields.create',
            this.withAuth(createTicketFieldDto, auth, userId)
        );
    }

    @Get('tickect-fields')
    async findAllTicketFields(
        @Query('enabled') enabled?: boolean,
        @Query('type') type?: string,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        let response;
        if (enabled !== undefined) {
            response = this.adminClient.send(
                'ticketconfiguration.fields.findByEnabled',
                this.withAuth({ enabled }, auth, userId)
            );
        } else if (type) {
            response = this.adminClient.send(
                'ticketconfiguration.fields.findByType',
                this.withAuth({ type }, auth, userId)
            );
        } else {
            response = this.adminClient.send(
                'ticketconfiguration.fields.findAll',
                this.withAuth({}, auth, userId)
            );
        }
        return response;
    }

    @Get('tickect-fields/:id')
    async findOneTicketField(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'ticketconfiguration.fields.findOne',
            this.withAuth({ id }, auth, userId)
        );
    }

    @Patch('tickect-fields/:id')
    async updateTicketField(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @Body() updateTicketFieldDto: any,
        @UserId() userId?: string
    ) {
        // Flatten the DTO to avoid nested structure
        const payload = this.withAuth(
            { id, ...updateTicketFieldDto },
            auth,
            userId
        );

        return this.adminClient.send(
            'ticketconfiguration.fields.update',
            payload
        );
    }

    @Delete('tickect-fields/:id')
    async removeTicketField(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'ticketconfiguration.fields.remove',
            this.withAuth({ id }, auth, userId)
        );
    }

    //LLM PROVIDERS
    @Post('llm-providers')
    async createLLMProvider(
        @Headers('authorization') auth: string,
        @Body() createLLMProviderDto: any,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'llm_provider.create',
            this.withAuth(createLLMProviderDto, auth, userId)
        );
    }

    @Get('llm-providers')
    async findAllLLMProviders(
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        const admin = true;
        return this.adminClient.send(
            'llm_provider.list',
            this.withAuth({ admin }, auth, userId)
        );
    }

    @Get('llm-providerById/:id')
    async findOneLLMProvider(
        @Param('id') id: string,
        @Query('providerName') providerName: string,
        @Headers('authorization') auth: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'llm_provider.find_by_id',
            this.withAuth({ id, providerName }, auth, userId)
        );
    }

    @Patch('llm-providers/:id')
    async updateLLMProvider(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @Body() updateLLMProviderDto: any,
        @UserId() userId?: string
    ) {
        console.log('Updating LLM Provider with ID:', id, updateLLMProviderDto);
        return this.adminClient.send(
            'llm_provider.update',
            this.withAuth({ id, data: updateLLMProviderDto }, auth, userId)
        );
    }

    @Delete('llm-providers/')
    async deleteLLMProvider(
        @Query('providerId') providerId: string,
        @Headers('authorization') auth: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'llm_provider.delete',
            this.withAuth({ providerId }, auth, userId)
        );
    }

    // LLM PROVIDER MODELS
    @Post('llm-models')
    async createLLMModel(
        @Headers('authorization') auth: string,
        @Body() createLLMModelDto: any,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'llm_model.create',
            this.withAuth(createLLMModelDto, auth, userId)
        );
    }

    @Get('llm-modelsByProvider')
    async findAllLLMModels(
        @Query('providerId') providerId: string,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        console.log('provider id is ', providerId);
        return this.adminClient.send(
            'llm_model.list_by_provider',
            this.withAuth({ providerId, includeInactive: true }, auth, userId)
        );
    }

    @Get('llm-models/:id')
    async findOneLLMModel(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'llm_model.find_by_id',
            this.withAuth({ id }, auth, userId)
        );
    }

    @Patch('llm-models/:id')
    async updateLLMModel(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @Body() updateLLMModelDto: any,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'llm_model.update',
            this.withAuth({ id, data: updateLLMModelDto }, auth, userId)
        );
    }

    @Delete('llm-models/')
    async deleteModel(
        @Query('modelId') modelId: string,
        @Headers('authorization') auth: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'llm_model.delete',
            this.withAuth({ modelId }, auth, userId)
        );
    }

    // llm optionals
    @Get('llm-options-by-provider')
    async findAllLLMOptionsByProviderID(
        @Query('providerId') providerId: string,
        @Headers('authorization') auth?: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'llm_optional_by_provider',
            this.withAuth({ providerId }, auth, userId)
        );
    }

    //create
    @Post('llm-options-create')
    async createProviderOptions(
        @Headers('authorization') auth: string,
        @Body() createLLMOptionDto: any,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'llm_optional.create',
            this.withAuth(createLLMOptionDto, auth, userId)
        );
    }

    @Patch('llm-options-update/:id')
    async updateProviderOptions(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @Body() updateLLMOptionDto: any,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'llm_optional.update',
            this.withAuth({ id, data: updateLLMOptionDto }, auth, userId)
        );
    }

    @Delete('llm-optionals-delete')
    async deleteProviderOptions(
        @Headers('authorization') auth: string,
        @Query('optionalId') optionalId: string,
        @UserId() userId?: string
    ) {
        return this.adminClient.send(
            'llm_optionals.delete',
            this.withAuth({ optionalId }, auth, userId)
        );
    }

    // api credentionals
    @Post('api-credential/create')
    async createApiCredentials(
        @Body()
        createDto: {
            apiId: string;
            credentialName: string;
            credentialType: string;
            credentialValue: string;
            isActive: boolean;
            expiresAt: Date;
        }
    ) {
        return this.adminClient.send('api-credential.create', createDto);
    }

    @Get('api-credential/all')
    async findAllApiCredintials() {
        return this.adminClient.send('api-credential.findAll', {});
    }

    @Get('api-credential/byId:id')
    async findByIdApiCredentials(@Param('id') id: string) {
        return this.adminClient.send('api-credential.findById', id);
    }

    @Get('api-credential/by-api/:apiId')
    async findByApiId(@Param('apiId') apiId: string) {
        return this.adminClient.send('api-credential.findByApiId', apiId);
    }

    @Patch('api-credential/update/:id')
    async updateApiCredentials(
        @Param('id') id: string,
        @Body() updateDto: any
    ) {
        const result = await firstValueFrom(
            this.adminClient.send('api-credential.update', {
                id,
                data: updateDto
            })
        );
        console.log('Update API Credentials Result:', result);
        return result;
    }

    @Delete('api-credential/delete/:id')
    async deleteApiCredentials(@Param('id') id: string) {
        return this.adminClient.send('api-credential.delete', id);
    }

    // External apis
    @Post('external-api/create')
    async createEXternalApi(
        @Body()
        body: {
            name: string;
            slug: string;
            provider: string;
            description?: string;
            category: string;
            base_url: string;
            auth_method: string;
            documentation_url: string;
            config: Record<string, any>;
            is_active: boolean;
        }
    ) {
        return this.adminClient.send('external-api.create', body);
    }

    @Get('external-api/all')
    async findAllEXternalApi() {
        return this.adminClient.send('external-api.findAll', {});
    }

    @Get('external-api/getbyId/:id')
    async findOneEXternalApi(@Param('id') id: string) {
        return this.adminClient.send('external-api.findOne', id);
    }

    @Patch('external-api/update/:id')
    async updateEXternalApi(@Param('id') id: string, @Body() data: any) {
        return this.adminClient.send('external-api.update', { id, data });
    }

    @Delete('external-api/delete/:id')
    async deleteEXternalApi(@Param('id') id: string) {
        return this.adminClient.send('external-api.delete', id);
    }

    @Get('external-api/description/:slug')
    async getExternalApiDescription(@Param('slug') slug: string) {
        console.log('external-api.findBySlug');
        return await firstValueFrom(
            this.adminClient.send('external-api.getDescriptionBySlug', slug)
        );
    }

    @Get('external-api/findbySlug/:slug')
    async getExternalApiBySlug(@Param('slug') slug: string) {
        return await firstValueFrom(
            this.adminClient.send('external-api.findBySlug', slug)
        );
    }

    // API PERMISSION
    @Post('api-permission/create')
    async createApiPermission(
        @Body()
        body: {
            apiId: string;
            code: string;
            label: string;
            description: string;
            oauthScope: string;
            requiredForEndpoints: boolean;
            isRequired: boolean;
        }
    ) {
        return this.adminClient.send('api-permission.create', body);
    }

    @Get('api-permission/all')
    async findAllApiPermission() {
        return this.adminClient.send('api-permission.findAll', {});
    }

    @Get('api-permission/findbyId/:id')
    async findByIdApiPermission(@Param('id') id: string) {
        return this.adminClient.send('api-permission.findById', id);
    }

    @Get('api-permission/by-api/:apiId')
    async findByApiPermissionByApi(@Param('apiId') apiId: string) {
        return this.adminClient.send('api-permission.findByApiId', apiId);
    }

    @Patch('api-permission/update/:id')
    async updateApiPermission(@Param('id') id: string, @Body() updates: any) {
        return this.adminClient.send('api-permission.update', { id, updates });
    }

    @Delete('api-permission/delete/:id')
    async deleteApiPermission(@Param('id') id: string) {
        return this.adminClient.send('api-permission.delete', id);
    }

    // api endpoint
    @Post('api-endpoint/create')
    async createApiEndpoint(
        @Body()
        body: {
            apiId: string;
            endpointPath: string;
            method: string;
            description: string;
            requestSchema: Record<string, any>;
            responseSchema: Record<string, any>;
            rateLimit?: number;
            requiresAuth?: boolean;
            uniquePath: string;
            uniqueMethod: string;
        }
    ) {
        return this.adminClient.send('api-endpoint.create', body);
    }

    @Get('api-endpoint/all')
    async getAllApiEndpoints() {
        return this.adminClient.send('api-endpoint.findAll', {});
    }

    @Get('api-endpoint/:id')
    async getApiEndpointById(@Param('id') id: string) {
        return this.adminClient.send('api-endpoint.findById', id);
    }

    @Put('api-endpoint/update/:id')
    async updateApiEndpoint(@Param('id') id: string, @Body() updates: any) {
        return this.adminClient.send('api-endpoint.update', { id, updates });
    }

    @Get('api-endpoint/by-api/:apiId')
    async getApiEndpointsByApiId(@Param('apiId') apiId: string) {
        return this.adminClient.send('api-endpoint.findByApiId', apiId);
    }

    @Delete('api-endpoint/delete/:id')
    async deleteApiEndpoint(@Param('id') id: string) {
        return this.adminClient.send('api-endpoint.delete', id);
    }

    // WEB HOOK DELIVERY

    @Post('webhook-delivery/create')
    async createWebhookDelivery(
        @Body()
        body: {
            webhookId: string;
            eventId?: string;
            payload?: Record<string, any>;
            status: 'success' | 'failed' | 'pending';
            statusCode?: number;
            responseBody?: string;
            attemptCount?: number;
            nextRetryAt?: Date;
            completedAt?: Date;
        }
    ) {
        return this.adminClient.send('webhook-delivery.create', body);
    }

    @Get('webhook-delivery/all')
    async getAllWebhookDeliveries() {
        return this.adminClient.send('webhook-delivery.findAll', {});
    }

    @Get('webhook-delivery/:id')
    async getWebhookDeliveryById(@Param('id') id: string) {
        return this.adminClient.send('webhook-delivery.findOne', id);
    }

    @Put('webhook-delivery/update/:id')
    async updateWebhookDelivery(@Param('id') id: string, @Body() data: any) {
        return this.adminClient.send('webhook-delivery.update', { id, data });
    }

    @Delete('webhook-delivery/delete/:id')
    async deleteWebhookDelivery(@Param('id') id: string) {
        return this.adminClient.send('webhook-delivery.delete', id);
    }

    @Get('webhook-delivery/by-webhook/:webhookId')
    async getWebhookDeliveriesByWebhookId(
        @Param('webhookId') webhookId: string
    ) {
        return this.adminClient.send(
            'webhook-delivery.findByWebhookId',
            webhookId
        );
    }

    @Post('webhook-registration/create')
    async createWebhookRegistration(
        @Body()
        body: {
            name: string;
            source: string;
            eventType: string;
            endpointUrl: string;
            secretToken?: string;
            headers?: Record<string, any>;
            isActive?: boolean;
            failureCount?: number;
            lastTriggeredAt?: Date;
        }
    ) {
        return this.adminClient.send('webhook-registration.create', body);
    }

    @Get('webhook-registration/all')
    async getAllWebhookRegistrations() {
        return this.adminClient.send('webhook-registration.findAll', {});
    }

    @Get('webhook-registration/:id')
    async getWebhookRegistrationById(@Param('id') id: string) {
        return this.adminClient.send('webhook-registration.findOne', id);
    }

    @Put('webhook-registration/update/:id')
    async updateWebhookRegistration(
        @Param('id') id: string,
        @Body() data: any
    ) {
        return this.adminClient.send('webhook-registration.update', {
            id,
            data
        });
    }

    @Delete('webhook-registration/delete/:id')
    async deleteWebhookRegistration(@Param('id') id: string) {
        return this.adminClient.send('webhook-registration.delete', id);
    }

    @Post('callcenter-settings')
    async createCallCenterSettings(
        @Headers('authorization') auth: string,
        @Body() createCallCenterSettingDto: any,
        @UserId() userId?: string
    ) {
        console.log('API Gateway POST callcenter-settings', {
            auth,
            userId,
            createCallCenterSettingDto
        });

        // Validate required fields
        if (!userId) {
            return {
                success: false,
                message: 'userId is required',
                error: 'Invalid payload'
            };
        }

        if (!createCallCenterSettingDto.projectId) {
            return {
                success: false,
                message: 'projectId is required',
                error: 'Invalid payload'
            };
        }

        const result = await firstValueFrom(
            this.adminClient.send(
                'callcentersettings.create',
                this.withAuth(createCallCenterSettingDto, auth, userId)
            )
        );
        return result;
    }

    @Put('callcenter-settings/:id')
    async updateCallCenterSettings(
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @Body() updateCallCenterSettingDto: any, // Use frontend DTO here
        @UserId() userId?: string
    ) {
        console.log('API Gateway PUT callcenter-settings', {
            id,
            auth,
            userId,
            updateCallCenterSettingDto
        });

        const result = await firstValueFrom(
            this.adminClient.send(
                'callcentersettings.update',
                this.withAuth(
                    { ...updateCallCenterSettingDto, id: Number(id) },
                    auth,
                    userId
                )
            )
        );
        return result;
    }

    @Get('callcenter-settings/:projectId')
    async getCallCenterSettings(
        @Param('projectId') projectId: string,
        @Headers('authorization') auth: string,
        @UserId() userId?: string
    ) {
        console.log('API Gateway GET callcenter-settings', {
            projectId,
            userId,
            auth
        });

        if (!userId) {
            return {
                success: false,
                message: 'userId is required',
                error: 'Invalid payload'
            };
        }

        const result = await firstValueFrom(
            this.adminClient.send(
                'callcentersettings.get',
                this.withAuth({ projectId, userId }, auth, userId)
            )
        );
        return result;
    }

    //
    @Post('quick-solutions')
    async createQuickSolution(
        @Headers('authorization') auth: string,
        @Body() createQuickSolutionDto: any,
        @UserId() userId?: string
    ) {
        console.log('API Gateway POST quick-solutions', {
            auth,
            userId,
            createQuickSolutionDto
        });

        if (!userId) {
            return {
                success: false,
                message: 'userId is required',
                error: 'Invalid payload'
            };
        }

        const result = await firstValueFrom(
            this.adminClient.send(
                'quicksolution.create',
                this.withAuth(createQuickSolutionDto, auth, userId)
            )
        );
        return result;
    }

    @Get('quick-solutions/:projectId')
    async getAllQuickSolutions(
        @Param('projectId') projectId: string,
        @Headers('authorization') auth: string,
        @UserId() userId?: string
    ) {
        console.log('API Gateway GET quick-solutions', {
            projectId,
            userId,
            auth
        });

        if (!userId) {
            return {
                success: false,
                message: 'userId is required',
                error: 'Invalid payload'
            };
        }

        const result = await firstValueFrom(
            this.adminClient.send(
                'quicksolution.findAll',
                this.withAuth({ projectId, userId }, auth, userId)
            )
        );
        return result;
    }

    @Get('quick-solutions/:projectId/:id')
    async getQuickSolution(
        @Param('projectId') projectId: string,
        @Param('id') id: string,
        @Headers('authorization') auth: string,
        @UserId() userId?: string
    ) {
        console.log('API Gateway GET quick-solution by id', {
            projectId,
            id,
            userId,
            auth
        });

        if (!userId) {
            return {
                success: false,
                message: 'userId is required',
                error: 'Invalid payload'
            };
        }

        const result = await firstValueFrom(
            this.adminClient.send(
                'quicksolution.findOne',
                this.withAuth(
                    { id, projectId, userId },
                    auth,
                    userId
                )
            )
        );
        return result;
    }

    @Put('quick-solutions/:id')
    async updateQuickSolution(
        @Param('id') id: string,
        @Query('projectId') projectId: string,
        @Headers('authorization') auth: string,
        @Body() updateQuickSolutionDto: any,
        @UserId() userId?: string
    ) {
        console.log('API Gateway PUT quick-solutions', {
            id,
            projectId,
            auth,
            userId,
            updateQuickSolutionDto
        });

        if (!id) {
            return {
                success: false,
                message: 'Quick solution ID is required.',
                error: 'Missing id'
            };
        }

        if (!userId) {
            return {
                success: false,
                message: 'User ID is required.',
                error: 'Missing userId'
            };
        }

        if (!projectId) {
            return {
                success: false,
                message: 'Project ID is required.',
                error: 'Missing projectId'
            };
        }

        const result = await firstValueFrom(
            this.adminClient.send(
                'quicksolution.update',
                this.withAuth(
                    {
                        ...updateQuickSolutionDto,
                        id,
                        userId,
                        projectId
                    },
                    auth,
                    userId
                )
            )
        );

        return result;
    }

    @Delete('quick-solutions/:id')
    async deleteQuickSolution(
        @Param('id') id: string,
        @Query('projectId') projectId: string,
        @Headers('authorization') auth: string,
        @UserId() userId?: string
    ) {
        console.log('API Gateway DELETE quick-solutions', {
            id,
            projectId,
            auth,
            userId
        });

        // --- Field-specific validation ---
        if (!id) {
            return {
                success: false,
                message: 'Quick Solution ID is required.',
                error: 'Missing id'
            };
        }

        if (!userId) {
            return {
                success: false,
                message: 'User ID is required.',
                error: 'Missing userId'
            };
        }

        if (!projectId) {
            return {
                success: false,
                message: 'Project ID is required.',
                error: 'Missing projectId'
            };
        }

        // --- Send to microservice ---
        const result = await firstValueFrom(
            this.adminClient.send(
                'quicksolution.delete',
                this.withAuth(
                    {
                        id, // keep as string
                        userId,
                        projectId // keep as string
                    },
                    auth,
                    userId
                )
            )
        );

        return result;
    }

    //llm_models_get_by_api
    @Public()
    @Get('getLLMmodelsbyApi')
    async getModels(
        @Query('apiKey') apiKey: string,
        @Query('providerName') providerName: string
    ) {
        console.log({ apiKey, providerName });
        const result = await firstValueFrom(
            this.adminClient.send('llm_models_get_by_api', {
                apiKey,
                providerName
            })
        );
        return result;
    }

    //llm_price_scraper
    @Public()
    @Get('llm-model-prices')
    async getModelPrices(@Query('provider') provider: string) {
        console.log({ provider });
        const result = await firstValueFrom(
            this.adminClient.send('llm_price_scraper', {
                provider
            })
        );
        return result;
    }
}
