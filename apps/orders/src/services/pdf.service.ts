import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Order } from '../order/models/order.model';
import { OrderItem } from '../order/models/order-item.model';
import { Invoice } from '../invoices/models/invoice.model';
import { Client } from '../clients/clients.model';
import { Contact } from '../contacts/contacts.model';
import * as PDFDocument from 'pdfkit';
import { OrderTimeline } from '../order/models/order-timeline.model';

@Injectable()
export class PdfService {
    constructor(
        @InjectModel(Order)
        private orderModel: typeof Order,
        @InjectModel(OrderTimeline)
        private orderTimelineModel: typeof OrderTimeline
    ) {}

    async generateInvoicePdf(orderId: string, userId: string): Promise<Buffer> {
        // Fetch order with all related data
        const order = await this.orderModel.findByPk(orderId, {
            include: [
                {
                    model: Invoice,
                    as: 'invoices'
                },
                {
                    model: Client,
                    as: 'client',
                    include: [
                        {
                            model: Contact,
                            as: 'contacts'
                        }
                    ]
                },
                {
                    model: OrderItem,
                    as: 'orderItems'
                }
            ]
        });

        if (!order) {
            throw new NotFoundException(`Order with ID ${orderId} not found`);
        }

        if (!order.invoices || order.invoices.length === 0) {
            throw new NotFoundException('No invoice found for this order');
        }

        const invoice = order.invoices[0];
        const client = order.client;
        const contact = {};

        await this.orderTimelineModel.create({
            orderId: order.id,
            type: 'INVOICE_DOWNLOADED',
            title: 'Invoice was created',
            performedBy: userId,
            activityDate: new Date().toISOString()
        });

        return this.createInvoicePdf(order, invoice, client, contact);
    }

    async generateOrderPdf(orderId: string, userId: string): Promise<Buffer> {
        // Fetch order with all related data
        const order = await this.orderModel.findByPk(orderId, {
            include: [
                {
                    model: Client,
                    as: 'client',
                    include: [
                        {
                            model: Contact,
                            as: 'contacts'
                        }
                    ]
                },
                {
                    model: OrderItem,
                    as: 'orderItems'
                }
            ]
        });

        if (!order) {
            throw new NotFoundException(`Order with ID ${orderId} not found`);
        }

        const client = order.client;

        const contact: any = {};

        await this.orderTimelineModel.create({
            orderId: order.id,
            type: 'ORDER_DOWNLOADED',
            title: 'Order has been downloaded',
            performedBy: userId,
            activityDate: new Date().toISOString()
        });

        return this.createOrderPdf(order, contact);
    }

    private createInvoicePdf(
        order: any,
        invoice: any,
        client: any,
        contact: any
    ): Promise<Buffer> {
        return new Promise((resolve, reject) => {
            try {
                const doc = new PDFDocument({ margin: 50 });
                const chunks: Buffer[] = [];

                doc.on('data', (chunk: Buffer) => chunks.push(chunk));
                doc.on('end', () => resolve(Buffer.concat(chunks)));
                doc.on('error', reject);

                // Header with company info
                doc.fontSize(20)
                    .fillColor('#4F46E5')
                    .text('INVOICE', 50, 50, { align: 'left' });

                doc.fontSize(10)
                    .fillColor('#666666')
                    .text('Koden Solutions', 400, 50, { align: 'right' })
                    .text('support@kodensolutions.com', 400, 65, {
                        align: 'right'
                    })
                    .text('www.dev.kodensolutions.com', 400, 80, {
                        align: 'right'
                    });

                // Invoice details
                doc.moveDown(2);
                doc.fontSize(12)
                    .fillColor('#333333')
                    .text(`Invoice Number: ${invoice.invoiceNumber}`, 50, 120)
                    .text(`Order Number: ${order.orderNumber}`, 50, 140)
                    .text(
                        `Invoice Date: ${new Date(invoice.invoiceDate).toLocaleDateString()}`,
                        50,
                        160
                    )
                    .text(
                        `Due Date: ${new Date(invoice.dueDate).toLocaleDateString()}`,
                        50,
                        180
                    );

                // Bill To section
                doc.fontSize(12)
                    .fillColor('#4F46E5')
                    .text('Bill To:', 50, 220)
                    .fontSize(10)
                    .fillColor('#333333')
                    .text(client?.businessName || 'N/A', 50, 240)
                    .text(contact?.name || 'N/A', 50, 255)
                    .text(contact?.email || 'N/A', 50, 270)
                    .text(contact?.phone || 'N/A', 50, 285);

                // Payment Status
                const statusColor =
                    invoice.paymentStatus === 'Paid'
                        ? '#10B981'
                        : invoice.paymentStatus === 'Partial'
                          ? '#F59E0B'
                          : '#EF4444';
                doc.fontSize(12)
                    .fillColor(statusColor)
                    .text(`Status: ${invoice.paymentStatus}`, 400, 220, {
                        align: 'right'
                    });

                // Line items table
                const tableTop = 350;
                const itemCodeX = 50;
                const descriptionX = 120;
                const quantityX = 300;
                const priceX = 370;
                const amountX = 470;

                // Table header
                doc.fontSize(10)
                    .fillColor('#4F46E5')
                    .text('Item', itemCodeX, tableTop)
                    .text('Description', descriptionX, tableTop)
                    .text('Qty', quantityX, tableTop)
                    .text('Price', priceX, tableTop)
                    .text('Amount', amountX, tableTop);

                // Draw line under header
                doc.strokeColor('#E5E7EB')
                    .lineWidth(1)
                    .moveTo(50, tableTop + 15)
                    .lineTo(550, tableTop + 15)
                    .stroke();

                // Table rows
                let currentY = tableTop + 25;
                doc.fontSize(9).fillColor('#333333');

                const orderItems = order.orderItems || [];
                orderItems.forEach((item: any, index: number) => {
                    const itemName =
                        item.variant?.name || item.product?.name || 'Product';
                    const quantity = parseFloat(item.quantity || 0);
                    const price = parseFloat(item.unitPrice || 0);
                    const amount = parseFloat(item.totalAmount || 0);

                    doc.text(`${index + 1}`, itemCodeX, currentY)
                        .text(itemName, descriptionX, currentY, { width: 170 })
                        .text(quantity.toFixed(2), quantityX, currentY)
                        .text(`KES ${price.toFixed(2)}`, priceX, currentY)
                        .text(`KES ${amount.toFixed(2)}`, amountX, currentY);

                    currentY += 25;
                });

                // Draw line above totals
                currentY += 10;
                doc.strokeColor('#E5E7EB')
                    .lineWidth(1)
                    .moveTo(50, currentY)
                    .lineTo(550, currentY)
                    .stroke();

                // Totals
                currentY += 20;
                const totalsX = 370;

                doc.fontSize(10)
                    .fillColor('#666666')
                    .text('Subtotal:', totalsX, currentY, {
                        width: 100,
                        align: 'right'
                    })
                    .text(
                        `KES ${parseFloat(invoice.subtotal || 0).toFixed(2)}`,
                        amountX,
                        currentY
                    );

                currentY += 20;
                doc.text('VAT:', totalsX, currentY, {
                    width: 100,
                    align: 'right'
                }).text(
                    `KES ${parseFloat(invoice.taxAmount || 0).toFixed(2)}`,
                    amountX,
                    currentY
                );

                currentY += 20;
                doc.text('Shipping:', totalsX, currentY, {
                    width: 100,
                    align: 'right'
                }).text(
                    `KES ${parseFloat(invoice.shippingAmount || 0).toFixed(2)}`,
                    amountX,
                    currentY
                );

                if (parseFloat(invoice.discountAmount || 0) > 0) {
                    currentY += 20;
                    doc.text('Discount:', totalsX, currentY, {
                        width: 100,
                        align: 'right'
                    }).text(
                        `-KES ${parseFloat(invoice.discountAmount || 0).toFixed(2)}`,
                        amountX,
                        currentY
                    );
                }

                // Draw line above total
                currentY += 10;
                doc.strokeColor('#4F46E5')
                    .lineWidth(2)
                    .moveTo(totalsX, currentY)
                    .lineTo(550, currentY)
                    .stroke();

                // Total
                currentY += 15;
                doc.fontSize(12)
                    .fillColor('#4F46E5')
                    .text('Total:', totalsX, currentY, {
                        width: 100,
                        align: 'right'
                    })
                    .text(
                        `KES ${parseFloat(invoice.totalAmount || 0).toFixed(2)}`,
                        amountX,
                        currentY
                    );

                // Notes section
                if (invoice.notes) {
                    currentY += 60;
                    doc.fontSize(10)
                        .fillColor('#4F46E5')
                        .text('Notes:', 50, currentY)
                        .fontSize(9)
                        .fillColor('#666666')
                        .text(invoice.notes, 50, currentY + 15, { width: 500 });
                }

                // Footer
                const footerY = 720;
                doc.fontSize(8)
                    .fillColor('#999999')
                    .text('Thank you for your business!', 50, footerY, {
                        align: 'center',
                        width: 500
                    })
                    .text(
                        'For any questions, please contact support@kodensolutions.com',
                        50,
                        footerY + 15,
                        { align: 'center', width: 500 }
                    );

                doc.end();
            } catch (error) {
                reject(error);
            }
        });
    }

    private createOrderPdf(order: any, contact: any): Promise<Buffer> {
        return new Promise((resolve, reject) => {
            try {
                const doc = new PDFDocument({ margin: 50 });
                const chunks: Buffer[] = [];

                doc.on('data', (chunk: Buffer) => chunks.push(chunk));
                doc.on('end', () => resolve(Buffer.concat(chunks)));
                doc.on('error', reject);

                // Header with company info
                doc.fontSize(20)
                    .fillColor('#4F46E5')
                    .text('ORDER CONFIRMATION', 50, 50, { align: 'left' });

                doc.fontSize(10)
                    .fillColor('#666666')
                    .text('Koden Solutions', 400, 50, { align: 'right' })
                    .text('support@kodensolutions.com', 400, 65, {
                        align: 'right'
                    })
                    .text('www.dev.kodensolutions.com', 400, 80, {
                        align: 'right'
                    });

                // Order details
                doc.moveDown(2);
                doc.fontSize(12)
                    .fillColor('#333333')
                    .text(`Order Number: ${order.orderNumber}`, 50, 120)
                    .text(
                        `Order Date: ${new Date(order.orderDate).toLocaleDateString()}`,
                        50,
                        140
                    )
                    .text(`Status: ${order.status}`, 50, 160)
                    .text(`Payment Status: ${order.paymentStatus}`, 50, 180);

                // Ship To section
                doc.fontSize(12)
                    .fillColor('#4F46E5')
                    .text('Ship To:', 50, 220)
                    .fontSize(10)
                    .fillColor('#333333')
                    .text(contact?.name || 'N/A', 50, 255)
                    .text(contact?.email || 'N/A', 50, 270)
                    .text(contact?.phone || 'N/A', 50, 285);

                // Shipping details if available
                if (order.shippingDetails) {
                    const shipping = order.shippingDetails;
                    let shippingY = 305;
                    if (shipping.town) {
                        doc.text(`Town: ${shipping.town}`, 50, shippingY);
                        shippingY += 15;
                    }
                    if (shipping.estate) {
                        doc.text(`Estate: ${shipping.estate}`, 50, shippingY);
                        shippingY += 15;
                    }
                    if (shipping.houseNo) {
                        doc.text(
                            `House No: ${shipping.houseNo}`,
                            50,
                            shippingY
                        );
                    }
                }

                // Line items table
                const tableTop = 380;
                const itemCodeX = 50;
                const descriptionX = 120;
                const quantityX = 300;
                const priceX = 370;
                const amountX = 470;

                // Table header
                doc.fontSize(10)
                    .fillColor('#4F46E5')
                    .text('Item', itemCodeX, tableTop)
                    .text('Description', descriptionX, tableTop)
                    .text('Qty', quantityX, tableTop)
                    .text('Price', priceX, tableTop)
                    .text('Amount', amountX, tableTop);

                // Draw line under header
                doc.strokeColor('#E5E7EB')
                    .lineWidth(1)
                    .moveTo(50, tableTop + 15)
                    .lineTo(550, tableTop + 15)
                    .stroke();

                // Table rows
                let currentY = tableTop + 25;
                doc.fontSize(9).fillColor('#333333');

                const orderItems = order.orderItems || [];
                orderItems.forEach((item: any, index: number) => {
                    const itemName =
                        item.variant?.name || item.product?.name || 'Product';
                    const quantity = parseFloat(item.quantity || 0);
                    const price = parseFloat(item.unitPrice || 0);
                    const amount = parseFloat(item.totalAmount || 0);

                    doc.text(`${index + 1}`, itemCodeX, currentY)
                        .text(itemName, descriptionX, currentY, { width: 170 })
                        .text(quantity.toFixed(2), quantityX, currentY)
                        .text(`KES ${price.toFixed(2)}`, priceX, currentY)
                        .text(`KES ${amount.toFixed(2)}`, amountX, currentY);

                    currentY += 25;
                });

                // Draw line above totals
                currentY += 10;
                doc.strokeColor('#E5E7EB')
                    .lineWidth(1)
                    .moveTo(50, currentY)
                    .lineTo(550, currentY)
                    .stroke();

                // Totals
                currentY += 20;
                const totalsX = 370;

                doc.fontSize(10)
                    .fillColor('#666666')
                    .text('Subtotal:', totalsX, currentY, {
                        width: 100,
                        align: 'right'
                    })
                    .text(
                        `KES ${parseFloat(order.subtotal || 0).toFixed(2)}`,
                        amountX,
                        currentY
                    );

                currentY += 20;
                doc.text('VAT:', totalsX, currentY, {
                    width: 100,
                    align: 'right'
                }).text(
                    `KES ${parseFloat(order.vatAmount || 0).toFixed(2)}`,
                    amountX,
                    currentY
                );

                currentY += 20;
                doc.text('Shipping:', totalsX, currentY, {
                    width: 100,
                    align: 'right'
                }).text(
                    `KES ${parseFloat(order.shippingAmount || 0).toFixed(2)}`,
                    amountX,
                    currentY
                );

                if (parseFloat(order.discountAmount || 0) > 0) {
                    currentY += 20;
                    doc.text('Discount:', totalsX, currentY, {
                        width: 100,
                        align: 'right'
                    }).text(
                        `-KES ${parseFloat(order.discountAmount || 0).toFixed(2)}`,
                        amountX,
                        currentY
                    );
                }

                // Draw line above total
                currentY += 10;
                doc.strokeColor('#4F46E5')
                    .lineWidth(2)
                    .moveTo(totalsX, currentY)
                    .lineTo(550, currentY)
                    .stroke();

                // Total
                currentY += 15;
                doc.fontSize(12)
                    .fillColor('#4F46E5')
                    .text('Total:', totalsX, currentY, {
                        width: 100,
                        align: 'right'
                    })
                    .text(
                        `KES ${parseFloat(order.totalAmount || 0).toFixed(2)}`,
                        amountX,
                        currentY
                    );

                // Notes section
                if (order.notes) {
                    currentY += 60;
                    doc.fontSize(10)
                        .fillColor('#4F46E5')
                        .text('Notes:', 50, currentY)
                        .fontSize(9)
                        .fillColor('#666666')
                        .text(order.notes, 50, currentY + 15, { width: 500 });
                }

                // Footer
                const footerY = 720;
                doc.fontSize(8)
                    .fillColor('#999999')
                    .text('Thank you for your order!', 50, footerY, {
                        align: 'center',
                        width: 500
                    })
                    .text(
                        'For any questions, please contact support@kodensolutions.com',
                        50,
                        footerY + 15,
                        { align: 'center', width: 500 }
                    );

                doc.end();
            } catch (error) {
                reject(error);
            }
        });
    }
}
