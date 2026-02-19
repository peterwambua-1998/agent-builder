import { Controller, Logger } from '@nestjs/common';
import { MessagePattern, Payload, RpcException } from '@nestjs/microservices';
import { ProductsService } from './products.service';
import type { CreateProductDto } from './dto/create-product.dto';

@Controller()
export class ProductsController {
    private readonly logger = new Logger(ProductsController.name);

    constructor(private readonly productsService: ProductsService) {}

    @MessagePattern('crm.catalog.get_product_slots')
    async getProductSlots(@Payload() data: { productId: string, date: Date }) {
        this.logger.log(`Getting product slots for product ID: ${data.productId}`);
        return await this.productsService.findAvailableSlots(data.productId, data.date);
    }

    @MessagePattern('crm.catalog.get_products')
    async getAllProducts(
        @Payload() data: { projectId: string; userId: string }
    ) {
        console.log('getting products');

        return await this.productsService.getAllProducts(
            data.projectId,
            data.userId
        );
    }

    @MessagePattern('crm.catalog.create_product')
    async create(
        @Payload()
        data: {
            userId: string;
            projectId: string;
            dto: any;
        }
    ) {
        this.logger.log(
            `Creating product in project ${data.projectId} by user ${data.userId}`
        );
        return await this.productsService.create(data.userId, {
            ...data.dto,
            projectId: data.projectId
        });
    }

    @MessagePattern('crm.catalog.get_all_products')
    async findAll(
        @Payload() data: { projectId: string; userId?: string; query?: any }
    ) {
        const userId = data.userId ?? 'unknown';
        const query = data.query ?? {};

        console.log('query', query);

        console.log(query.status == undefined);
        console.log(typeof query.status);

        this.logger.log(
            `Getting all products for project ${data.projectId} by user ${userId} with query ${JSON.stringify(query)}`
        );

        return await this.productsService.findAll(
            data.projectId,
            userId,
            query
        );
    }

    @MessagePattern('crm.catalog.get_product_by_id')
    async findOne(@Payload() id: string) {
        console.log('id ==', id);

        this.logger.log(`Getting product by ID: ${id}`);
        return await this.productsService.findOne(id);
    }

    @MessagePattern('crm.catalog.update_product')
    async update(
        @Payload() data: { id: string; updateProductDto: any; userId: string }
    ) {
        console.log(data);

        if (!data || !data.id || !data.updateProductDto) {
            this.logger.error(
                'Invalid payload for update_product:',
                JSON.stringify(data)
            );
            throw new RpcException('Invalid payload: id and dto are required');
        }

        this.logger.log(
            `Updating product ID: ${data.id} with data: ${JSON.stringify(data.updateProductDto)}`
        );
        return await this.productsService.update(
            data.id,
            data.updateProductDto,
            data.userId
        );
    }

    @MessagePattern('crm.catalog.delete_product')
    async remove(@Payload() data: any) {
        this.logger.log(`Deleting product ID: ${data.id}`);
        return await this.productsService.remove(data.id);
    }

    // new

    @MessagePattern('find_products_by_ids')
    async findByIds(@Payload() data: { productIds: string[] }) {
        this.logger.log(
            `Finding products by IDs: ${JSON.stringify(data.productIds)}`
        );

        return await this.productsService.findProductsByIds(data.productIds);
    }

    // Add these two message pattern handlers to your ProductsController class
    @MessagePattern('update_product_woocommerce_data')
    async updateProductWooCommerceData(
        @Payload()
        data: {
            productId: string;
            woocommerceId: string;
            sku: string;
            lastSyncAt?: Date;
        }
    ) {
        this.logger.log(
            `Updating product ${data.productId} with WooCommerce data: ID=${data.woocommerceId}, SKU=${data.sku}`
        );

        try {
            return await this.productsService.updateProductWooCommerceData(
                data.productId,
                data.woocommerceId,
                data.sku,
                data.lastSyncAt
            );
        } catch (error) {
            this.logger.error(
                `Failed to update product ${data.productId} with WooCommerce data:`,
                error
            );
            throw new RpcException(
                `Failed to update product: ${error.message}`
            );
        }
    }

    @MessagePattern('find_product_by_sku')
    async findProductBySku(@Payload() data: { userId: string; sku: string }) {
        this.logger.log(
            `Finding product by SKU: ${data.sku} for user: ${data.userId}`
        );

        try {
            // Use the service method instead of direct model access
            return await this.productsService.findProductBySku(
                data.userId,
                data.sku
            );
        } catch (error) {
            this.logger.error(
                `Error finding product by SKU ${data.sku}:`,
                error
            );
            throw new RpcException(
                `Failed to find product by SKU: ${error.message}`
            );
        }
    }

    @MessagePattern('crm.catalog.book_slot')
    async bookSlot(
        @Payload()
        data: {
            slotId?: string;
            bookedBy?: string;
            productId?: string;
            startDate?: Date;
            endDate?: Date;
        }
    ) {
        this.logger.log(`Booking slot: ${data.slotId || 'lookup by date'}`);
        return await this.productsService.bookSlot(
            data.slotId,
            data.bookedBy,
            data.productId,
            data.startDate,
            data.endDate
        );
    }

    @MessagePattern('crm.catalog.check_slot_availability')
    async checkSlotAvailability(@Payload() data: { slotId: string }) {
        this.logger.log(`Checking availability for slot: ${data.slotId}`);
        return await this.productsService.checkSlotAvailability(data.slotId);
    }
}
