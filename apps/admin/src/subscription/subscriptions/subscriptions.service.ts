import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Subscription } from './models/subscription.model';
import { InvoicesService } from '../invoices/invoices.service';
import type { CreateSubscriptionDto } from './dto/create-subscription.dto';
import type { UpdateSubscriptionDto } from './dto/update-subscription.dto';
import type { CreateInvoiceDto } from '../invoices/dto/create-invoice.dto';
import { SubscriptionPlan } from '../subscription-plans/models/subscription-plan.model';

@Injectable()
export class SubscriptionsService {
    constructor(
        @InjectModel(Subscription)
        private subscriptionModel: typeof Subscription,
        @InjectModel(SubscriptionPlan)
        private planModel: typeof SubscriptionPlan,
        private readonly invoicesService: InvoicesService
    ) {}

    async create(
        createSubscriptionDto: CreateSubscriptionDto,
        userId: string
    ): Promise<Subscription> {
        console.log('=== SUBSCRIPTION CREATION STARTED ===');
        console.log('Input data:', {
            createSubscriptionDto,
            userId,
            timestamp: new Date().toISOString()
        });

        try {
            const startDate = new Date(
                createSubscriptionDto.start_date || new Date()
            );
            const billingFrequency =
                createSubscriptionDto.billing_frequency || 'monthly';

            console.log('Processing subscription parameters:', {
                startDate: startDate.toISOString(),
                billingFrequency,
                planId: createSubscriptionDto.plan_id,
                trialDays: createSubscriptionDto.trial_days
            });

            // Get the plan details first to validate and use for calculations
            console.log('Fetching subscription plan...');
            const plan = await this.planModel.findByPk(
                createSubscriptionDto.plan_id
            );
            if (!plan) {
                console.error(
                    'Subscription plan not found:',
                    createSubscriptionDto.plan_id
                );
                throw new Error('Subscription plan not found');
            }
            console.log('Plan fetched successfully:', {
                planId: plan.id,
                planName: plan.name
            });

            // Calculate next_billing_date and end_date based on billing frequency
            console.log('Calculating billing dates...');
            const { nextBillingDate, endDate } = this.calculateBillingDates(
                startDate,
                billingFrequency,
                createSubscriptionDto.trial_days
            );
            console.log('Billing dates calculated:', {
                nextBillingDate: nextBillingDate.toISOString(),
                endDate: endDate.toISOString()
            });

            // Determine initial status based on trial period
            const initialStatus =
                createSubscriptionDto.trial_days &&
                createSubscriptionDto.trial_days > 0
                    ? 'trial'
                    : 'active';
            console.log('Initial subscription status determined:', {
                status: initialStatus,
                hasTrialDays: !!(
                    createSubscriptionDto.trial_days &&
                    createSubscriptionDto.trial_days > 0
                )
            });

            // Prepare subscription data
            const subscriptionData = {
                ...createSubscriptionDto,
                userId,
                status: createSubscriptionDto.status || initialStatus,
                billing_frequency: billingFrequency,
                auto_renew: createSubscriptionDto.auto_renew ?? true,
                start_date: startDate.toISOString(),
                next_billing_date: nextBillingDate.toISOString(),
                end_date: endDate.toISOString()
            };
            console.log(
                'Final subscription data for creation:',
                subscriptionData
            );

            // Create the subscription
            console.log('Creating subscription in database...');
            const subscription =
                await this.subscriptionModel.create(subscriptionData);

            // IMPORTANT: Reload the subscription to get all properties populated
            const reloadedSubscription = await subscription.reload();

            console.log('✅ Subscription created successfully:', {
                subscriptionId: reloadedSubscription.id,
                subscriberId: reloadedSubscription.subscriber_id,
                planId: reloadedSubscription.plan_id,
                status: reloadedSubscription.status,
                billingFrequency: reloadedSubscription.billing_frequency,
                nextBillingDate: reloadedSubscription.next_billing_date,
                createdAt: reloadedSubscription.createdAt
            });

            // Always generate an invoice regardless of status
            console.log('=== INVOICE GENERATION STARTED ===');
            console.log(
                'Generating invoice for subscription:',
                reloadedSubscription.id
            );
            try {
                const generatedInvoice = await this.generateSubscriptionInvoice(
                    reloadedSubscription,
                    plan,
                    userId
                );
                console.log('✅ Invoice generated and saved successfully:', {
                    invoiceId: generatedInvoice.id,
                    invoiceNumber: generatedInvoice.invoice_number,
                    subscriptionId: generatedInvoice.subscription_id,
                    amount: generatedInvoice.amount,
                    totalAmount: generatedInvoice.total_amount,
                    status: generatedInvoice.status,
                    issueDate: generatedInvoice.issue_date,
                    dueDate: generatedInvoice.due_date
                });
                console.log('=== INVOICE GENERATION COMPLETED ===');
            } catch (invoiceError) {
                console.error('❌ INVOICE GENERATION FAILED:', invoiceError);
                console.error('Invoice error details:', {
                    message: invoiceError.message,
                    stack: invoiceError.stack,
                    subscriptionId: reloadedSubscription.id
                });
                // Re-throw to maintain existing behavior
                throw invoiceError;
            }

            console.log('=== SUBSCRIPTION CREATION COMPLETED SUCCESSFULLY ===');
            return reloadedSubscription;
        } catch (error) {
            console.error('❌ SUBSCRIPTION CREATION FAILED:', error);
            console.error('Error details:', {
                message: error.message,
                stack: error.stack,
                userId,
                inputData: createSubscriptionDto
            });
            throw error;
        }
    }

    private calculateBillingDates(
        startDate: Date,
        billingFrequency: string,
        trialDays?: number
    ): { nextBillingDate: Date; endDate: Date } {
        console.log('Calculating billing dates with parameters:', {
            startDate: startDate.toISOString(),
            billingFrequency,
            trialDays
        });

        const nextBillingDate = new Date(startDate);
        const endDate = new Date(startDate);

        // If there's a trial period, add trial days to start date for next billing
        if (trialDays && trialDays > 0) {
            console.log('Adding trial days to billing date:', trialDays);
            nextBillingDate.setDate(nextBillingDate.getDate() + trialDays);
            console.log(
                'Next billing date after trial:',
                nextBillingDate.toISOString()
            );
        }

        // Calculate dates based on billing frequency
        if (billingFrequency === 'annual') {
            console.log('Processing annual billing frequency');
            if (trialDays && trialDays > 0) {
                // Next billing after trial ends
                endDate.setTime(nextBillingDate.getTime());
                endDate.setFullYear(endDate.getFullYear() + 1);
                console.log(
                    'Annual billing with trial - end date:',
                    endDate.toISOString()
                );
            } else {
                // No trial, billing starts immediately
                nextBillingDate.setFullYear(nextBillingDate.getFullYear() + 1);
                endDate.setFullYear(endDate.getFullYear() + 1);
                console.log(
                    'Annual billing without trial - next billing:',
                    nextBillingDate.toISOString(),
                    'end date:',
                    endDate.toISOString()
                );
            }
        } else {
            // For monthly billing (default)
            console.log('Processing monthly billing frequency');
            if (trialDays && trialDays > 0) {
                // Next billing after trial ends
                endDate.setTime(nextBillingDate.getTime());
                endDate.setMonth(endDate.getMonth() + 1);
                console.log(
                    'Monthly billing with trial - end date:',
                    endDate.toISOString()
                );
            } else {
                // No trial, billing starts immediately
                nextBillingDate.setMonth(nextBillingDate.getMonth() + 1);
                endDate.setMonth(endDate.getMonth() + 1);
                console.log(
                    'Monthly billing without trial - next billing:',
                    nextBillingDate.toISOString(),
                    'end date:',
                    endDate.toISOString()
                );
            }
        }

        const result = { nextBillingDate, endDate };
        console.log('Final calculated billing dates:', {
            nextBillingDate: result.nextBillingDate.toISOString(),
            endDate: result.endDate.toISOString()
        });
        return result;
    }

    private async generateSubscriptionInvoice(
        subscription: Subscription,
        plan: any,
        userId: string
    ) {
        console.log('--- Invoice Generation Process Started ---');
        console.log('Generating invoice for subscription:', {
            subscriptionId: subscription.id,
            subscriptionStatus: subscription.status,
            billingFrequency: subscription.billing_frequency,
            nextBillingDate: subscription.next_billing_date
        });

        const now = new Date();
        console.log('Current timestamp:', now.toISOString());

        // Determine invoice status and dates based on subscription status
        let invoiceStatus: string;
        let issueDate: Date;
        let dueDate: Date;

        if (subscription.status === 'trial') {
            console.log('Processing trial subscription invoice...');
            // For trial subscriptions, create a future invoice
            invoiceStatus = 'pending';
            issueDate = new Date(subscription.next_billing_date);
            dueDate = new Date(subscription.next_billing_date);
            // Add grace period for payment (e.g., 7 days)
            dueDate.setDate(dueDate.getDate() + 7);
            console.log('Trial subscription invoice details:', {
                status: invoiceStatus,
                issueDate: issueDate.toISOString(),
                dueDate: dueDate.toISOString()
            });
        } else {
            console.log('Processing active subscription invoice...');
            // For active subscriptions, create immediate invoice
            invoiceStatus = 'sent';
            issueDate = now;
            dueDate = new Date(subscription.next_billing_date);

            // Validate dueDate before using
            if (isNaN(dueDate.getTime())) {
                console.error(
                    'Invalid next_billing_date:',
                    subscription.next_billing_date
                );
                // Set default due date to 30 days from now
                dueDate = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
                console.log(
                    'Using default due date (30 days from now):',
                    dueDate.toISOString()
                );
            }

            console.log('Active subscription invoice details:', {
                status: invoiceStatus,
                issueDate: issueDate.toISOString(),
                dueDate: dueDate.toISOString()
            });
        }

        // Calculate amounts based on billing frequency and plan
        console.log('Calculating invoice amounts...');
        const baseAmount = this.calculatePlanAmount(
            plan,
            subscription.billing_frequency
        );
        const taxRate = plan.tax_rate || 0.1; // Use plan tax rate or default 10%
        const taxAmount = baseAmount * taxRate;
        const totalAmount = baseAmount + taxAmount;

        console.log('Invoice amounts calculated:', {
            baseAmount,
            taxRate,
            taxAmount,
            totalAmount,
            currency: plan.currency || 'USD'
        });

        const createInvoiceDto: CreateInvoiceDto = {
            subscription_id: subscription.id,
            amount: baseAmount,
            tax_amount: taxAmount,
            total_amount: totalAmount,
            currency: plan.currency || 'USD',
            status: invoiceStatus,
            issue_date: issueDate.toISOString(),
            due_date: dueDate.toISOString(),
            payment_method_id: subscription.payment_method_id
        };

        console.log('Final invoice data to be created:', createInvoiceDto);

        try {
            console.log('Calling InvoicesService.create()...');
            const invoice = await this.invoicesService.create(
                createInvoiceDto,
                userId
            );
            console.log(
                '✅ Invoice created and saved to database successfully:',
                {
                    invoiceId: invoice.id,
                    invoiceNumber: invoice.invoice_number,
                    subscriptionId: invoice.subscription_id,
                    amount: invoice.amount,
                    taxAmount: invoice.tax_amount,
                    totalAmount: invoice.total_amount,
                    status: invoice.status,
                    currency: invoice.currency,
                    issueDate: invoice.issue_date,
                    dueDate: invoice.due_date,
                    createdAt: invoice.createdAt,
                    updatedAt: invoice.updatedAt
                }
            );

            console.log(
                `✅ Invoice ${invoice.invoice_number} created and persisted for subscription ${subscription.id}`
            );
            console.log('--- Invoice Generation Process Completed ---');
            return invoice;
        } catch (error) {
            console.error(
                '❌ Failed to create and save invoice to database:',
                error
            );
            console.error('Invoice creation error details:', {
                message: error.message,
                stack: error.stack,
                subscriptionId: subscription.id,
                invoiceData: createInvoiceDto
            });
            throw new Error(
                `Subscription created but invoice generation failed: ${error.message}`
            );
        }
    }

    private calculatePlanAmount(plan: any, billingFrequency: string): number {
        console.log('Calculating plan amount for:', {
            planId: plan.id,
            billingFrequency,
            planPrices: {
                monthlyPrice: plan.monthly_price,
                annualPrice: plan.annual_price,
                genericPrice: plan.price || plan.amount
            }
        });

        let amount = 0;

        // If plan has specific pricing for billing frequency, use it
        if (billingFrequency === 'annual' && plan.annual_price) {
            amount = plan.annual_price;
            console.log('Using annual price:', amount);
        } else if (billingFrequency === 'monthly' && plan.monthly_price) {
            amount = plan.monthly_price;
            console.log('Using monthly price:', amount);
        } else {
            // Fallback to generic price/amount field
            amount = plan.price || plan.amount || 0;
            console.log('Using fallback price:', amount);
        }

        console.log('Final calculated plan amount:', amount);
        return amount;
    }

    // Method to generate invoice for subscription renewals (can be called by a cron job)
    async generateRenewalInvoice(
        subscriptionId: number,
        userId: string
    ): Promise<void> {
        console.log('=== RENEWAL INVOICE GENERATION STARTED ===');
        console.log(
            'Generating renewal invoice for subscription:',
            subscriptionId
        );

        const subscription = await this.findOne(subscriptionId, userId);
        if (!subscription) {
            console.error(
                'Subscription not found for renewal invoice:',
                subscriptionId
            );
            throw new Error('Subscription not found');
        }

        console.log('Subscription found for renewal:', {
            id: subscription.id,
            status: subscription.status,
            planId: subscription.plan_id
        });

        const plan = await this.planModel.findByPk(subscription.plan_id);
        if (!plan) {
            console.error(
                'Subscription plan not found for renewal:',
                subscription.plan_id
            );
            throw new Error('Subscription plan not found');
        }

        console.log('Plan found for renewal:', {
            id: plan.id,
            name: plan.name
        });

        await this.generateSubscriptionInvoice(subscription, plan, userId);
        console.log('=== RENEWAL INVOICE GENERATION COMPLETED ===');
    }

    // Enhanced upgrade method with proper invoice generation
    async upgrade(
        id: number,
        newPlanId: number,
        userId?: string
    ): Promise<Subscription | null> {
        console.log('=== SUBSCRIPTION UPGRADE STARTED ===');
        console.log('Upgrade parameters:', {
            subscriptionId: id,
            newPlanId,
            userId
        });

        const whereClause: any = { id };
        if (userId) {
            whereClause.userId = userId;
        }

        // Get current subscription and new plan
        const currentSubscription = await this.findOne(id, userId);
        if (!currentSubscription) {
            console.error('Current subscription not found for upgrade:', id);
            return null;
        }

        console.log('Current subscription found:', {
            id: currentSubscription.id,
            currentPlanId: currentSubscription.plan_id,
            status: currentSubscription.status
        });

        const newPlan = await this.planModel.findByPk(newPlanId);
        if (!newPlan) {
            console.error('New subscription plan not found:', newPlanId);
            throw new Error('New subscription plan not found');
        }

        console.log('New plan found:', {
            id: newPlan.id,
            name: newPlan.name
        });

        // Update subscription with new plan
        console.log('Updating subscription with new plan...');
        const [affectedCount] = await this.subscriptionModel.update(
            {
                plan_id: newPlanId,
                // Reset billing date for upgraded plan
                next_billing_date: new Date().toISOString()
            },
            { where: whereClause }
        );

        if (affectedCount === 0) {
            console.error('Failed to update subscription - no rows affected');
            return null;
        }

        console.log('✅ Subscription updated successfully');

        // Get updated subscription
        const updatedSubscription = await this.findOne(id, userId);
        if (updatedSubscription) {
            console.log('Updated subscription retrieved:', {
                id: updatedSubscription.id,
                newPlanId: updatedSubscription.plan_id
            });

            // Generate prorated invoice for the upgrade
            console.log('Generating upgrade invoice...');
            await this.generateUpgradeInvoice(
                currentSubscription,
                updatedSubscription,
                newPlan,
                userId || ''
            );
        }

        console.log('=== SUBSCRIPTION UPGRADE COMPLETED ===');
        return updatedSubscription;
    }

    private async generateUpgradeInvoice(
        oldSubscription: Subscription,
        newSubscription: Subscription,
        newPlan: any,
        userId: string
    ) {
        console.log('--- Upgrade Invoice Generation Started ---');
        console.log('Generating upgrade invoice:', {
            oldSubscriptionId: oldSubscription.id,
            oldPlanId: oldSubscription.plan_id,
            newSubscriptionId: newSubscription.id,
            newPlanId: newSubscription.plan_id
        });

        const now = new Date();

        // Calculate prorated amount (simplified - you might want more complex logic)
        const newAmount = this.calculatePlanAmount(
            newPlan,
            newSubscription.billing_frequency
        );
        const oldPlan = await this.planModel.findByPk(oldSubscription.plan_id);
        const oldAmount = oldPlan
            ? this.calculatePlanAmount(
                  oldPlan,
                  oldSubscription.billing_frequency
              )
            : 0;

        const proratedAmount = Math.max(0, newAmount - oldAmount); // Only charge difference if upgrade

        console.log('Upgrade amount calculation:', {
            newAmount,
            oldAmount,
            proratedAmount
        });

        if (proratedAmount > 0) {
            console.log(
                'Creating upgrade invoice for prorated amount:',
                proratedAmount
            );

            const taxRate = newPlan.tax_rate || 0.1;
            const taxAmount = proratedAmount * taxRate;
            const totalAmount = proratedAmount + taxAmount;

            const createInvoiceDto: CreateInvoiceDto = {
                subscription_id: newSubscription.id,
                amount: proratedAmount,
                tax_amount: taxAmount,
                total_amount: totalAmount,
                currency: newPlan.currency || 'USD',
                status: 'sent',
                issue_date: now.toISOString(),
                due_date: new Date(
                    Date.now() + 7 * 24 * 60 * 60 * 1000
                ).toISOString(), // 7 days from now
                payment_method_id: newSubscription.payment_method_id
            };

            console.log('Upgrade invoice data:', createInvoiceDto);

            const upgradeInvoice = await this.invoicesService.create(
                createInvoiceDto,
                userId
            );
            console.log('✅ Upgrade invoice created successfully:', {
                invoiceId: upgradeInvoice.id,
                invoiceNumber: upgradeInvoice.invoice_number,
                amount: upgradeInvoice.total_amount
            });
        } else {
            console.log(
                'No upgrade invoice needed - prorated amount is 0 or negative'
            );
        }

        console.log('--- Upgrade Invoice Generation Completed ---');
    }

    // Method to handle trial-to-active conversion
    async convertTrialToActive(
        subscriptionId: number,
        userId: string
    ): Promise<Subscription | null> {
        console.log('=== TRIAL TO ACTIVE CONVERSION STARTED ===');
        console.log('Converting trial subscription to active:', {
            subscriptionId,
            userId
        });

        const subscription = await this.findOne(subscriptionId, userId);
        if (!subscription || subscription.status !== 'trial') {
            console.error('Subscription not found or not in trial status:', {
                found: !!subscription,
                status: subscription?.status
            });
            return null;
        }

        console.log('Trial subscription found:', {
            id: subscription.id,
            currentStatus: subscription.status
        });

        // Update subscription status
        const [affectedCount] = await this.subscriptionModel.update(
            {
                status: 'active'
            },
            { where: { id: subscriptionId, userId } }
        );

        if (affectedCount === 0) {
            console.error(
                'Failed to update subscription status - no rows affected'
            );
            return null;
        }

        console.log('✅ Subscription status updated to active');

        // Update any pending invoices to 'sent' status
        console.log('Updating pending invoices to sent status...');
        const pendingInvoices = await this.invoicesService.findBySubscription(
            subscriptionId,
            userId
        );
        console.log('Found invoices for subscription:', pendingInvoices.length);

        for (const invoice of pendingInvoices) {
            if (invoice.status === 'pending') {
                console.log('Updating pending invoice to sent:', {
                    invoiceId: invoice.id,
                    invoiceNumber: invoice.invoice_number
                });
                await this.invoicesService.update(
                    invoice.id,
                    { status: 'sent' },
                    userId
                );
                console.log('✅ Invoice status updated to sent');
            }
        }

        const updatedSubscription = await this.findOne(subscriptionId, userId);
        console.log('=== TRIAL TO ACTIVE CONVERSION COMPLETED ===');
        return updatedSubscription;
    }

    // Your existing methods remain the same
    async findAll(
        page = 1,
        limit = 10,
        userId?: string
    ): Promise<{ data: Subscription[]; total: number }> {
        const offset = (page - 1) * limit;
        const whereClause: any = {};

        if (userId) {
            whereClause.userId = userId;
        }

        const { count, rows } = await this.subscriptionModel.findAndCountAll({
            where: whereClause,
            offset,
            limit,
            order: [['createdAt', 'DESC']]
        });

        return { data: rows, total: count };
    }

    async findBySubscriber(
        subscriberId: number,
        page = 1,
        limit = 10,
        userId?: string
    ): Promise<{ data: Subscription[]; total: number }> {
        const offset = (page - 1) * limit;
        const whereClause: any = { subscriber_id: subscriberId };

        if (userId) {
            whereClause.userId = userId;
        }

        const { count, rows } = await this.subscriptionModel.findAndCountAll({
            where: whereClause,
            offset,
            limit,
            order: [['createdAt', 'DESC']]
        });

        return { data: rows, total: count };
    }

    async findByStatus(
        status: string,
        page = 1,
        limit = 10,
        userId?: string
    ): Promise<{ data: Subscription[]; total: number }> {
        const offset = (page - 1) * limit;
        const whereClause: any = { status };

        if (userId) {
            whereClause.userId = userId;
        }

        const { count, rows } = await this.subscriptionModel.findAndCountAll({
            where: whereClause,
            offset,
            limit,
            order: [['createdAt', 'DESC']]
        });

        return { data: rows, total: count };
    }

    async findOne(id: number, userId?: string): Promise<Subscription | null> {
        const whereClause: any = { id };

        if (userId) {
            whereClause.userId = userId;
        }

        return this.subscriptionModel.findOne({
            where: whereClause
        });
    }

    async update(
        id: number,
        updateSubscriptionDto: UpdateSubscriptionDto,
        userId: string
    ): Promise<Subscription | null> {
        const [affectedCount] = await this.subscriptionModel.update(
            updateSubscriptionDto,
            {
                where: { id, userId }
            }
        );

        if (affectedCount === 0) {
            return null;
        }

        return this.findOne(id, userId);
    }

    async cancel(
        id: number,
        reason?: string,
        userId?: string
    ): Promise<Subscription | null> {
        const updateData: any = {
            status: 'canceled',
            end_date: new Date().toISOString()
        };

        if (reason) {
            updateData.cancellation_reason = reason;
        }

        const whereClause: any = { id };
        if (userId) {
            whereClause.userId = userId;
        }

        const [affectedCount] = await this.subscriptionModel.update(
            updateData,
            {
                where: whereClause
            }
        );

        if (affectedCount === 0) {
            return null;
        }

        return this.findOne(id, userId);
    }

    async remove(id: number, userId: string): Promise<boolean> {
        const affectedCount = await this.subscriptionModel.destroy({
            where: { id, userId }
        });

        return affectedCount > 0;
    }
}
