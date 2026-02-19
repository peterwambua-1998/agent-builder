import { Injectable } from '@nestjs/common';
import { SubscriptionInvoice } from './models/subscription-invoice.model';
import { Subscription } from '../subscriptions/models/subscription.model';
import { Subscriber } from '../subscribers/models/subscriber.model';
import type { CreateInvoiceDto } from './dto/create-invoice.dto';
import type { UpdateInvoiceDto } from './dto/update-invoice.dto';
import { Op } from 'sequelize';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class InvoicesService {
    constructor(
        @InjectModel(SubscriptionInvoice)
        private invoiceModel: typeof SubscriptionInvoice
    ) {}

    // Internal method used by SubscriptionsService to create invoices automatically
    async create(
        createInvoiceDto: CreateInvoiceDto,
        userId: string
    ): Promise<SubscriptionInvoice> {
        try {
            console.log('Creating invoice with data:', {
                ...createInvoiceDto,
                userId
            });

            // Generate invoice number
            const invoiceNumber = await this.generateInvoiceNumber();
            console.log('Generated invoice number:', invoiceNumber);

            // Prepare the data for creation
            const invoiceData = {
                ...createInvoiceDto,
                invoice_number: invoiceNumber,
                userId,
                // Ensure dates are properly formatted
                issue_date: new Date(createInvoiceDto.issue_date),
                due_date: new Date(createInvoiceDto.due_date),
                paid_date: createInvoiceDto.paid_date
                    ? new Date(createInvoiceDto.paid_date)
                    : null
            };

            console.log('Final invoice data before creation:', invoiceData);

            const invoice = await this.invoiceModel.create(invoiceData);
            console.log('Invoice created successfully:', invoice.toJSON());

            return invoice;
        } catch (error) {
            console.error('Error creating invoice:', error);
            console.error('Error details:', {
                message: error.message,
                stack: error.stack,
                sql: error.sql || 'No SQL available'
            });
            throw error;
        }
    }

    async findAll(
        page = 1,
        limit = 10,
        userId: string | undefined
    ): Promise<{ data: SubscriptionInvoice[]; total: number }> {
        const offset = (page - 1) * limit;
        const whereClause: any = {};

        // Add userId filter if provided
        if (userId) {
            whereClause.userId = userId;
        }

        const { count, rows } = await this.invoiceModel.findAndCountAll({
            where: whereClause,
            offset,
            limit,
            include: [
                {
                    model: Subscription,
                    as: 'subscription',
                    include: [{ model: Subscriber, as: 'subscriber' }]
                }
            ],
            order: [['createdAt', 'DESC']]
        });
        return { data: rows, total: count };
    }

    async findBySubscription(
        subscriptionId: number,
        userId: string | undefined
    ): Promise<SubscriptionInvoice[]> {
        const whereClause: any = { subscription_id: subscriptionId };

        if (userId) {
            whereClause.userId = userId;
        }

        return this.invoiceModel.findAll({
            where: whereClause,
            order: [['issue_date', 'DESC']]
        });
    }

    async findByStatus(
        status: string,
        userId: string | undefined
    ): Promise<SubscriptionInvoice[]> {
        const whereClause: any = { status };

        if (userId) {
            whereClause.userId = userId;
        }

        return this.invoiceModel.findAll({
            where: whereClause,
            include: [
                {
                    model: Subscription,
                    as: 'subscription',
                    include: [{ model: Subscriber, as: 'subscriber' }]
                }
            ],
            order: [['due_date', 'ASC']]
        });
    }

    async findOne(
        id: number,
        userId: string | undefined
    ): Promise<SubscriptionInvoice | null> {
        const whereClause: any = { id };

        if (userId) {
            whereClause.userId = userId;
        }

        return this.invoiceModel.findOne({
            where: whereClause,
            include: [
                {
                    model: Subscription,
                    as: 'subscription',
                    include: [{ model: Subscriber, as: 'subscriber' }]
                }
            ]
        });
    }

    async findByInvoiceNumber(
        invoiceNumber: string,
        userId: string | undefined
    ): Promise<SubscriptionInvoice | null> {
        const whereClause: any = { invoice_number: invoiceNumber };

        if (userId) {
            whereClause.userId = userId;
        }

        return this.invoiceModel.findOne({
            where: whereClause,
            include: [
                {
                    model: Subscription,
                    as: 'subscription',
                    include: [{ model: Subscriber, as: 'subscriber' }]
                }
            ]
        });
    }

    async update(
        id: number,
        updateInvoiceDto: UpdateInvoiceDto,
        userId: string
    ): Promise<SubscriptionInvoice | null> {
        const whereClause: any = { id };
        if (userId) {
            whereClause.userId = userId;
        }

        const [affectedCount] = await this.invoiceModel.update(
            updateInvoiceDto,
            {
                where: whereClause
            }
        );
        if (affectedCount === 0) {
            return null;
        }
        return this.findOne(id, userId);
    }

    async markAsPaid(
        id: number,
        userId: string
    ): Promise<SubscriptionInvoice | null> {
        const whereClause: any = { id };
        if (userId) {
            whereClause.userId = userId;
        }

        const [affectedCount] = await this.invoiceModel.update(
            {
                status: 'paid',
                paid_date: new Date()
            },
            { where: whereClause }
        );
        if (affectedCount === 0) {
            return null;
        }
        return this.findOne(id, userId);
    }

    async remove(id: number, userId: string): Promise<boolean> {
        const whereClause: any = { id };
        if (userId) {
            whereClause.userId = userId;
        }

        const affectedCount = await this.invoiceModel.destroy({
            where: whereClause
        });
        return affectedCount > 0;
    }

    private async generateInvoiceNumber(): Promise<string> {
        try {
            const date = new Date();
            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, '0');

            console.log('Generating invoice number for:', `${year}-${month}`);

            // Get the count of invoices for this month
            const count = await this.invoiceModel.count({
                where: {
                    invoice_number: {
                        [Op.like]: `INV-${year}${month}%`
                    }
                }
            });

            console.log('Found existing invoices count:', count);

            const sequence = String(count + 1).padStart(4, '0');
            const invoiceNumber = `INV-${year}${month}-${sequence}`;

            console.log('Generated invoice number:', invoiceNumber);
            return invoiceNumber;
        } catch (error) {
            console.error('Error generating invoice number:', error);
            throw error;
        }
    }
}
