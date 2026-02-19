import {
    forwardRef,
    Inject,
    Injectable,
    Logger,
    NotFoundException
} from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { PlatformCredential } from '../../models/platform-credential.model';
import { SyncLog } from '../../models/sync-log.model';
import { InjectModel } from '@nestjs/sequelize';
import { ProductSyncService } from '../../products/product-sync.service';
import { Order } from '../../models/order.model';
import { Customer } from '../../models/customer.model';
import { OrderItem } from '../../models/order-item.model';
import { Product } from '../../models/product.model';

@Injectable()
export class WooCommerceService {
    private readonly logger = new Logger(WooCommerceService.name);

    constructor(
        @InjectModel(PlatformCredential)
        private readonly credentialModel: typeof PlatformCredential,

        @InjectModel(SyncLog)
        private readonly syncLogModel: typeof SyncLog,

        @InjectModel(Customer)
        private readonly customerModel: typeof Customer,

        @InjectModel(Order)
        private readonly orderModel: typeof Order,

        @InjectModel(OrderItem)
        private readonly orderItemModel: typeof OrderItem,

        @InjectModel(Product)
        private readonly productModel: typeof Product,

        private readonly httpService: HttpService,
        @Inject(forwardRef(() => ProductSyncService))
        private readonly productSyncService: ProductSyncService
    ) {}

    async pushProductWithVariants(data: {
        product: any;
        variants: any[];
        userId: string;
        projectId: string;
    }): Promise<any> {
        const { product, variants, userId, projectId } = data;

        const credential = await this.credentialModel.findOne({
            where: {
                userId,
                projectId,
                platform: 'woocommerce',
                isActive: true
            }
        });

        if (!credential) {
            throw new NotFoundException('WooCommerce credentials not found');
        }

        const { storeUrl, consumerKey, consumerSecret } =
            this.normalizeCredentials(credential);

        const attributesMap = new Map<string, Set<string>>();

        variants.forEach((variant) => {
            variant.VariantAttributeValues?.forEach((attrValue) => {
                const attrName =
                    attrValue.attribute.displayName ||
                    attrValue.attribute.attributeName;

                if (!attributesMap.has(attrName)) {
                    attributesMap.set(attrName, new Set());
                }

                const value =
                    attrValue.attributeOption?.displayName ||
                    attrValue.attributeOption?.value ||
                    attrValue.textValue ||
                    attrValue.numberValue?.toString() ||
                    '';

                if (value) {
                    attributesMap.get(attrName)!.add(value);
                }
            });
        });

        const hasAttributes = attributesMap.size > 0;
        const isVariable = variants.length > 1 && hasAttributes;

        if (variants.length > 1 && !hasAttributes) {
            this.logger.warn(
                `Product ${product.id} has ${variants.length} variants but no attributes. ` +
                    `Creating as simple product with first variant only.`
            );
        }

        const wooAttributes = Array.from(attributesMap.entries()).map(
            ([name, values]) => ({
                name,
                visible: true,
                variation: isVariable,
                options: Array.from(values)
            })
        );

        const images = [];
        if (product.ProductImages?.length > 0) {
            this.logger.debug(
                `Skipping ${product.ProductImages.length} images for product ${product.name} (localhost mode)`
            );
        }

        const totalStock = variants.reduce((sum, v) => {
            return sum + (v.totals?.available_quantity || 0);
        }, 0);

        const wooProductData = {
            name: product.name,
            slug: product.slug,
            type: isVariable ? 'variable' : 'simple',
            description: product.description || '',
            short_description: product.shortDescription || '',
            sku: isVariable ? undefined : variants[0]?.sku,
            regular_price: isVariable
                ? undefined
                : variants[0]?.priceAdjustment?.toString(),
            sale_price: isVariable
                ? undefined
                : product.discountPrice?.toString(),
            manage_stock: true,
            stock_quantity: totalStock,
            stock_status: totalStock > 0 ? 'instock' : 'outofstock',
            status: product.status === 'Available' ? 'publish' : 'draft',
            categories: product.categories?.map((cat) => ({ name: cat })) || [],
            tags: product.tags?.map((tag) => ({ name: tag })) || [],
            images,
            attributes: wooAttributes,
            weight: product.weight?.toString(),
            dimensions: product.dimensions
                ? {
                      length: product.dimensions.length?.toString(),
                      width: product.dimensions.width?.toString(),
                      height: product.dimensions.height?.toString()
                  }
                : undefined,
            meta_data: [
                { key: '_internal_product_id', value: product.id },
                { key: '_brand', value: product.brand || '' }
            ]
        };

        let wooId = product.platformIds?.woocommerce;

        if (!wooId) {
            const searchSku = isVariable
                ? product.productCode
                : variants[0]?.sku;

            if (searchSku) {
                const existingProductId = await this.findProductBySku(
                    storeUrl,
                    consumerKey,
                    consumerSecret,
                    searchSku
                );

                if (existingProductId) {
                    this.logger.log(
                        `Found existing WooCommerce product ${existingProductId} with SKU ${searchSku}. Will update instead of create.`
                    );
                    wooId = existingProductId;
                }
            }
        }

        const url = wooId
            ? `${storeUrl}/wp-json/wc/v3/products/${wooId}`
            : `${storeUrl}/wp-json/wc/v3/products`;
        const method = wooId ? 'put' : 'post';
        const fullUrl = `${url}?consumer_key=${consumerKey}&consumer_secret=${consumerSecret}`;

        try {
            this.logger.debug(
                `${wooId ? 'Updating' : 'Creating'} product in WooCommerce: ${product.name}`
            );
            this.logger.debug(
                `Product type: ${wooProductData.type}, Variants: ${variants.length}, Attributes: ${wooAttributes.length}`
            );

            const response = await firstValueFrom(
                this.httpService[method](fullUrl, wooProductData)
            );

            if (!response.data || response.data?.message) {
                throw new Error(
                    response.data?.message || 'Unknown WooCommerce error'
                );
            }

            const wooProductId = response.data.id;

            if (isVariable) {
                await this.syncVariations(
                    storeUrl,
                    consumerKey,
                    consumerSecret,
                    wooProductId,
                    variants,
                    product
                );
            }

            if (product.update) {
                await product.update({
                    platformIds: {
                        ...product.platformIds,
                        woocommerce: wooProductId
                    },
                    lastSyncAt: new Date()
                });
            }

            await this.syncLogModel.create({
                userId,
                projectId,
                platform: 'woocommerce',
                entityType: 'product',
                entityId: product.id,
                action: wooId ? 'update' : 'create',
                status: 'success',
                syncedAt: new Date()
            });

            await this.productSyncService.recordSync({
                userId,
                projectId,
                productId: product.id,
                platform: 'woocommerce',
                platformProductId: wooProductId.toString(),
                variantCount: variants.length
            });

            return {
                message: `Successfully ${wooId ? 'updated' : 'created'} product with ${variants.length} variant(s) in WooCommerce`,
                data: response.data,
                variantCount: variants.length
            };
        } catch (error: any) {
            const errorMessage = error.response?.data?.message || error.message;
            const errorDetails = error.response?.data || {};

            if (
                errorMessage.includes('duplicated SKU') ||
                errorMessage.includes('Invalid or duplicated SKU')
            ) {
                this.logger.warn(
                    `SKU conflict detected for product ${product.name}. Attempting to find and update existing product...`
                );

                const searchSku = isVariable
                    ? product.productCode
                    : variants[0]?.sku;

                if (searchSku) {
                    const existingProductId = await this.findProductBySku(
                        storeUrl,
                        consumerKey,
                        consumerSecret,
                        searchSku
                    );

                    if (existingProductId) {
                        this.logger.log(
                            `Found conflicting product ${existingProductId}. Retrying as update...`
                        );

                        const updateUrl = `${storeUrl}/wp-json/wc/v3/products/${existingProductId}?consumer_key=${consumerKey}&consumer_secret=${consumerSecret}`;

                        try {
                            const updateResponse = await firstValueFrom(
                                this.httpService.put(updateUrl, wooProductData)
                            );

                            const wooProductId = updateResponse.data.id;

                            if (isVariable) {
                                await this.syncVariations(
                                    storeUrl,
                                    consumerKey,
                                    consumerSecret,
                                    wooProductId,
                                    variants,
                                    product
                                );
                            }

                            if (product.update) {
                                await product.update({
                                    platformIds: {
                                        ...product.platformIds,
                                        woocommerce: wooProductId
                                    },
                                    lastSyncAt: new Date()
                                });
                            }

                            await this.syncLogModel.create({
                                userId,
                                projectId,
                                platform: 'woocommerce',
                                entityType: 'product',
                                entityId: product.id,
                                action: 'update',
                                status: 'success',
                                syncedAt: new Date()
                            });

                            return {
                                message: `Successfully updated existing product with ${variants.length} variant(s) in WooCommerce`,
                                data: updateResponse.data,
                                variantCount: variants.length
                            };
                        } catch (retryError: any) {
                            this.logger.error(
                                `Failed to update existing product: ${retryError.message}`
                            );
                        }
                    }
                }
            }

            this.logger.error(
                `WooCommerce push failed for product ${product.id}: ${errorMessage}`,
                JSON.stringify(
                    {
                        status: error.response?.status,
                        statusText: error.response?.statusText,
                        errorData: errorDetails,
                        productData: {
                            name: product.name,
                            type: wooProductData.type,
                            variantCount: variants.length,
                            attributeCount: wooAttributes.length,
                            hasAttributes,
                            sku: wooProductData.sku
                        }
                    },
                    null,
                    2
                )
            );

            await this.syncLogModel.create({
                userId,
                projectId,
                platform: 'woocommerce',
                entityType: 'product',
                entityId: product.id,
                action: wooId ? 'update' : 'create',
                status: 'failed',
                syncedAt: new Date(),
                error: `${errorMessage} - ${JSON.stringify(errorDetails)}`
            });

            await this.productSyncService.recordFailure({
                userId,
                projectId,
                productId: product.id,
                platform: 'woocommerce',
                error: errorMessage
            });

            throw new Error(`WooCommerce push failed: ${errorMessage}`);
        }
    }

    private normalizeCredentials(cred: any) {
        return {
            storeUrl: cred.storeUrl || cred.url,
            consumerKey: cred.consumerKey || cred.apiKey,
            consumerSecret: cred.consumerSecret || cred.apiSecret
        };
    }

    private isValidApiResponse(response: any): boolean {
        return response?.data && typeof response.data === 'object';
    }

    async testConnection(
        userId: string,
        projectId: string,
        credentials: any
    ): Promise<boolean> {
        try {
            const { storeUrl, consumerKey, consumerSecret } =
                this.normalizeCredentials(credentials);

            if (!consumerKey || !consumerSecret || !storeUrl) {
                return false;
            }

            const basicApiUrl = `${storeUrl}/wp-json/`;
            try {
                const basicResponse = await firstValueFrom(
                    this.httpService.get(basicApiUrl, {
                        headers: {
                            'User-Agent': 'WooCommerce-NestJS-Service/1.0',
                            Accept: 'application/json'
                        },
                        timeout: 10000,
                        validateStatus: (status) => status < 500
                    })
                );
                if (
                    basicResponse.status !== 200 ||
                    !this.isValidApiResponse(basicResponse)
                ) {
                    return false;
                }
            } catch (basicError) {
                return false;
            }

            const productsUrl = `${storeUrl}/wp-json/wc/v3/products?per_page=1&consumer_key=${consumerKey}&consumer_secret=${consumerSecret}`;
            try {
                const response = await firstValueFrom(
                    this.httpService.get(productsUrl, {
                        headers: {
                            'User-Agent': 'WooCommerce-NestJS-Service/1.0',
                            Accept: 'application/json'
                        },
                        timeout: 15000,
                        validateStatus: (status) => status < 600
                    })
                );

                if (
                    response.status === 200 &&
                    this.isValidApiResponse(response)
                ) {
                    return true;
                } else {
                    return false;
                }
            } catch (error) {
                return false;
            }
        } catch (error) {
            return false;
        }
    }

    async syncProducts(userId: string, projectId: string): Promise<any> {
        const credential = await this.credentialModel.findOne({
            where: {
                userId,
                projectId,
                platform: 'woocommerce',
                isActive: true
            }
        });
        if (!credential)
            throw new NotFoundException('WooCommerce credentials not found');

        const { storeUrl, consumerKey, consumerSecret } =
            this.normalizeCredentials(credential);
        const url = `${storeUrl}/wp-json/wc/v3/products?per_page=100&consumer_key=${consumerKey}&consumer_secret=${consumerSecret}`;

        const response = await firstValueFrom(this.httpService.get(url));
        const wooProducts = response.data;

        for (const wooProduct of wooProducts) {
            await this.syncLogModel.create({
                userId,
                projectId,
                platform: 'woocommerce',
                entityType: 'product',
                entityId: wooProduct.id,
                action: 'sync',
                status: 'success',
                syncedAt: new Date()
            });

            // Record in ProductSync table
            await this.productSyncService.recordSync({
                userId,
                projectId,
                productId: wooProduct.id,
                platform: 'woocommerce',
                platformProductId: wooProduct.id.toString(),
                variantCount: wooProduct.variations?.length || 0
            });
        }

        return {
            synced: wooProducts.length,
            total: wooProducts.length,
            products: wooProducts
        };
    }

    async pushProduct(
        userId: string,
        projectId: string,
        product: any
    ): Promise<any> {
        const credential = await this.credentialModel.findOne({
            where: {
                userId,
                projectId,
                platform: 'woocommerce',
                isActive: true
            }
        });
        if (!credential)
            throw new NotFoundException('WooCommerce credentials not found');

        const wooProductData = {
            name: product.name,
            sku: product.sku,
            description: product.description,
            regular_price: product.regularPrice?.toString(),
            sale_price: product.salePrice?.toString(),
            stock_quantity: product.stockQuantity,
            manage_stock: true,
            status: product.status === 'active' ? 'publish' : 'draft',
            categories:
                product.categories?.map((cat: any) =>
                    typeof cat === 'object' && cat.id
                        ? { id: cat.id }
                        : { name: cat }
                ) || [],
            tags:
                product.tags?.map((tag: any) =>
                    typeof tag === 'object' && tag.id
                        ? { id: tag.id }
                        : { name: tag }
                ) || []
        };

        const wooId = product.platformIds?.woocommerce;
        const url = wooId
            ? `${credential.storeUrl}/wp-json/wc/v3/products/${wooId}`
            : `${credential.storeUrl}/wp-json/wc/v3/products`;

        const method = wooId ? 'put' : 'post';
        const fullUrl = `${url}?consumer_key=${credential.apiKey}&consumer_secret=${credential.apiSecret}`;

        try {
            const response = await firstValueFrom(
                this.httpService[method](fullUrl, wooProductData)
            );

            if (!response.data || response.data?.message) {
                throw new Error(
                    response.data?.message || 'Unknown WooCommerce error'
                );
            }

            if (product.update) {
                await product.update({
                    platformIds: {
                        ...product.platformIds,
                        woocommerce: response.data.id
                    },
                    lastSyncAt: new Date()
                });
            }

            await this.syncLogModel.create({
                userId,
                projectId,
                platform: 'woocommerce',
                entityType: 'product',
                entityId: product.id,
                action: wooId ? 'update' : 'create',
                status: 'success',
                syncedAt: new Date()
            });

            return response.data;
        } catch (error: any) {
            await this.syncLogModel.create({
                userId,
                projectId,
                platform: 'woocommerce',
                entityType: 'product',
                entityId: product.id,
                action: wooId ? 'update' : 'create',
                status: 'failed',
                syncedAt: new Date(),
                error: error.message
            });
            throw new Error(`WooCommerce push failed: ${error.message}`);
        }
    }

    private async findProductBySku(
        storeUrl: string,
        consumerKey: string,
        consumerSecret: string,
        sku: string
    ): Promise<number | null> {
        try {
            const url = `${storeUrl}/wp-json/wc/v3/products?sku=${encodeURIComponent(sku)}&consumer_key=${consumerKey}&consumer_secret=${consumerSecret}`;
            const response = await firstValueFrom(this.httpService.get(url));

            if (response.data && response.data.length > 0) {
                this.logger.log(
                    `Found existing product with SKU ${sku}: ID ${response.data[0].id}`
                );
                return response.data[0].id;
            }

            return null;
        } catch (error: any) {
            this.logger.warn(
                `Error searching for product by SKU ${sku}: ${error.message}`
            );
            return null;
        }
    }

    private async syncVariations(
        storeUrl: string,
        consumerKey: string,
        consumerSecret: string,
        wooProductId: number,
        variants: any[],
        product: any
    ): Promise<void> {
        for (const variant of variants) {
            try {
                const variantAttributes =
                    variant.VariantAttributeValues?.map((attrValue) => {
                        const attrName =
                            attrValue.attribute.displayName ||
                            attrValue.attribute.attributeName;
                        const value =
                            attrValue.attributeOption?.displayName ||
                            attrValue.attributeOption?.value ||
                            attrValue.textValue ||
                            attrValue.numberValue?.toString() ||
                            '';

                        return {
                            name: attrName,
                            option: value
                        };
                    }) || [];

                if (variantAttributes.length === 0) {
                    this.logger.warn(
                        `Skipping variant ${variant.sku} - no attributes defined`
                    );
                    continue;
                }

                const stockQuantity = variant.totals?.available_quantity || 0;

                const variantImage = undefined;

                if (variant.images && variant.images.length > 0) {
                    this.logger.debug(
                        `Skipping image for variant ${variant.sku} (localhost mode)`
                    );
                }

                const variationData = {
                    sku: variant.sku,
                    regular_price: variant.priceAdjustment?.toString(),
                    sale_price: product.discountPrice?.toString(),
                    manage_stock: true,
                    stock_quantity: stockQuantity,
                    stock_status: stockQuantity > 0 ? 'instock' : 'outofstock',
                    weight: variant.weightAdjustment?.toString(),
                    attributes: variantAttributes,
                    image: variantImage,
                    meta_data: [
                        { key: '_internal_variant_id', value: variant.id },
                        {
                            key: '_low_stock_threshold',
                            value: variant.lowStockThreshold?.toString() || '5'
                        }
                    ]
                };

                const wooVariationId = variant.platformIds?.woocommerce;

                const variationUrl = wooVariationId
                    ? `${storeUrl}/wp-json/wc/v3/products/${wooProductId}/variations/${wooVariationId}`
                    : `${storeUrl}/wp-json/wc/v3/products/${wooProductId}/variations`;

                const method = wooVariationId ? 'put' : 'post';
                const fullUrl = `${variationUrl}?consumer_key=${consumerKey}&consumer_secret=${consumerSecret}`;

                const response = await firstValueFrom(
                    this.httpService[method](fullUrl, variationData)
                );

                if (variant.update) {
                    await variant.update({
                        platformIds: {
                            ...variant.platformIds,
                            woocommerce: response.data.id
                        },
                        lastSyncAt: new Date()
                    });
                }

                this.logger.log(
                    `Successfully synced variation ${variant.sku} to WooCommerce`
                );
            } catch (error: any) {
                const errorMessage =
                    error.response?.data?.message || error.message;
                const errorDetails = error.response?.data || {};

                this.logger.error(
                    `Failed to sync variation ${variant.sku}: ${errorMessage}`,
                    JSON.stringify(
                        {
                            status: error.response?.status,
                            errorData: errorDetails,
                            variantData: {
                                sku: variant.sku,
                                attributeCount:
                                    variant.VariantAttributeValues?.length || 0
                            }
                        },
                        null,
                        2
                    )
                );
                throw error;
            }
        }
    }

    async syncOrders(
        userId: string,
        projectId: string,
        dto?: any
    ): Promise<{ synced: number; total: number }> {
        const credential = await this.credentialModel.findOne({
            where: {
                userId,
                projectId,
                platform: 'woocommerce',
                isActive: true
            }
        });

        if (!credential) {
            throw new NotFoundException('WooCommerce credentials not found');
        }

        let url = `${credential.storeUrl}/wp-json/wc/v3/orders?per_page=100&consumer_key=${credential.apiKey}&consumer_secret=${credential.apiSecret}`;

        // Add date filters if provided
        if (dto?.startDate) {
            url += `&after=${dto.startDate}`;
        }
        if (dto?.endDate) {
            url += `&before=${dto.endDate}`;
        }

        const response = await firstValueFrom(this.httpService.get(url));
        const wooOrders = response.data;
        const syncedOrders: any[] = [];

        for (const wooOrder of wooOrders) {
            try {
                // Find or create customer
                const [customer] = await this.customerModel.upsert({
                    userId,
                    projectId,
                    email: wooOrder.billing.email,
                    firstName: wooOrder.billing.first_name,
                    lastName: wooOrder.billing.last_name,
                    phone: wooOrder.billing.phone,
                    platformIds: { woocommerce: wooOrder.customer_id }
                });

                // Check if order already exists by (userId, projectId, orderNumber)
                let order = await this.orderModel.findOne({
                    where: { userId, projectId, orderNumber: wooOrder.number }
                });

                const isUpdate = !!order;

                if (order) {
                    // Update existing order
                    order = await order.update({
                        customerId: customer.id,
                        status: this.mapWooStatus(wooOrder.status),
                        platform: 'woocommerce',
                        platformOrderId: wooOrder.id.toString(),
                        subtotal:
                            Number.parseFloat(wooOrder.total) -
                            Number.parseFloat(wooOrder.total_tax) -
                            Number.parseFloat(wooOrder.shipping_total),
                        tax: Number.parseFloat(wooOrder.total_tax),
                        shipping: Number.parseFloat(wooOrder.shipping_total),
                        total: Number.parseFloat(wooOrder.total),
                        shippingAddress: wooOrder.shipping,
                        billingAddress: wooOrder.billing,
                        orderDate: new Date(wooOrder.date_created)
                    });
                } else {
                    // Create new order
                    order = await this.orderModel.create({
                        userId,
                        projectId,
                        orderNumber: wooOrder.number,
                        customerId: customer.id,
                        status: this.mapWooStatus(wooOrder.status),
                        platform: 'woocommerce',
                        platformOrderId: wooOrder.id.toString(),
                        subtotal:
                            Number.parseFloat(wooOrder.total) -
                            Number.parseFloat(wooOrder.total_tax) -
                            Number.parseFloat(wooOrder.shipping_total),
                        tax: Number.parseFloat(wooOrder.total_tax),
                        shipping: Number.parseFloat(wooOrder.shipping_total),
                        total: Number.parseFloat(wooOrder.total),
                        shippingAddress: wooOrder.shipping,
                        billingAddress: wooOrder.billing,
                        orderDate: new Date(wooOrder.date_created)
                    });
                }

                // Sync order items (insert only if not already there)
                for (const lineItem of wooOrder.line_items) {
                    const existingItem = await this.orderItemModel.findOne({
                        where: {
                            userId,
                            projectId,
                            orderId: order.id,
                            sku: lineItem.sku || null,
                            productName: lineItem.name
                        }
                    });

                    if (!existingItem) {
                        await this.orderItemModel.create({
                            userId,
                            projectId,
                            orderId: order.id,
                            productName: lineItem.name,
                            sku: lineItem.sku,
                            quantity: lineItem.quantity,
                            price: Number.parseFloat(lineItem.price),
                            total: Number.parseFloat(lineItem.total)
                        });
                    }
                }

                // Log successful sync
                await this.syncLogModel.create({
                    userId,
                    projectId,
                    platform: 'woocommerce',
                    entityType: 'order',
                    entityId: order.id,
                    action: isUpdate ? 'update' : 'create',
                    status: 'success',
                    syncedAt: new Date()
                });

                syncedOrders.push(order);
            } catch (error) {
                this.logger.error(
                    `Failed to sync WooCommerce order ${wooOrder.id}: ${error.message}`
                );

                // Log failed sync
                await this.syncLogModel.create({
                    userId,
                    projectId,
                    platform: 'woocommerce',
                    entityType: 'order',
                    entityId: wooOrder.id.toString(),
                    action: 'sync',
                    status: 'failed',
                    syncedAt: new Date(),
                    error: error.message
                });
            }
        }

        return { synced: syncedOrders.length, total: wooOrders.length };
    }
    async syncInventory(
        userId: string,
        projectId: string
    ): Promise<{ synced: number; total: number }> {
        const credential = await this.credentialModel.findOne({
            where: {
                userId,
                projectId,
                platform: 'woocommerce',
                isActive: true
            }
        });

        if (!credential) {
            throw new NotFoundException('WooCommerce credentials not found');
        }

        const url = `${credential.storeUrl}/wp-json/wc/v3/products?per_page=100`;

        const response = await firstValueFrom(
            this.httpService.get(url, {
                params: {
                    consumer_key: credential.apiKey,
                    consumer_secret: credential.apiSecret
                }
            })
        );

        const wooProducts = response.data;
        const { Op } = require('sequelize');
        let syncedCount = 0;

        for (const wooProduct of wooProducts) {
            try {
                // this.logger.debug(
                //     `Incoming WooCommerce product:\n${JSON.stringify(wooProduct, null, 2)}`
                // );

                // Handle both simple and variable products
                const variants =
                    wooProduct.type === 'variable'
                        ? wooProduct.variations
                        : [wooProduct];
                const variantSkus = variants
                    .map((v: any) => v.sku)
                    .filter(Boolean);

                if (variantSkus.length === 0 && wooProduct.sku) {
                    variantSkus.push(wooProduct.sku);
                }

                if (variantSkus.length === 0) {
                    this.logger.warn(
                        `WooCommerce product "${wooProduct.name}" has no SKUs, skipping`
                    );
                    continue;
                }

                const products = await this.productModel.findAll({
                    where: {
                        userId,
                        projectId,
                        sku: { [Op.in]: variantSkus }
                    }
                });

                // Update existing products
                for (const product of products) {
                    const matchingVariant =
                        variants.find((v: any) => v.sku === product.sku) ||
                        (wooProduct.sku === product.sku ? wooProduct : null);

                    if (matchingVariant) {
                        await product.update({
                            stockQuantity: matchingVariant.stock_quantity || 0,
                            lastSyncAt: new Date(),
                            platformIds: {
                                ...(product.platformIds as any),
                                woocommerce: wooProduct.id
                            }
                        });

                        await this.syncLogModel.create({
                            userId,
                            projectId,
                            platform: 'woocommerce',
                            entityType: 'inventory',
                            entityId: product.id,
                            action: 'sync',
                            status: 'success',
                            syncedAt: new Date()
                        });

                        syncedCount++;
                        this.logger.log(
                            `Updated inventory for SKU ${product.sku}: ${matchingVariant.stock_quantity}`
                        );
                    }
                }

                // Create local products if none exist
                const existingSkus = products.map((p) => p.sku);
                const missingVariants = variants.filter(
                    (v) => v.sku && !existingSkus.includes(v.sku)
                );

                // Also check if the main product SKU is missing
                if (wooProduct.sku && !existingSkus.includes(wooProduct.sku)) {
                    missingVariants.push(wooProduct);
                }

                for (const variant of missingVariants) {
                    const newProduct = await this.productModel.create({
                        userId,
                        projectId,

                        // 🔹 Core product info
                        name: wooProduct.name,
                        description:
                            wooProduct.description ||
                            wooProduct.short_description ||
                            null,
                        sku:
                            variant.sku ||
                            `woocommerce-${variant.id || wooProduct.id}`,
                        platform: 'woocommerce',

                        // 🔹 Pricing
                        basePrice: parseFloat(
                            variant.price || wooProduct.price || '0'
                        ),
                        compareAtPrice: parseFloat(
                            variant.regular_price ||
                                wooProduct.regular_price ||
                                '0'
                        ),

                        // 🔹 Inventory
                        stockQuantity:
                            variant.stock_quantity ??
                            wooProduct.stock_quantity ??
                            0,
                        barcode: variant.barcode || null,
                        status:
                            (variant.stock_quantity ??
                                wooProduct.stock_quantity ??
                                0) > 0
                                ? 'Available'
                                : 'Out of Stock',

                        // 🔹 Weight
                        weight: parseFloat(
                            variant.weight || wooProduct.weight || '0'
                        ),
                        weightUnit: wooProduct.weight_unit || 'kg',

                        // 🔹 WooCommerce IDs
                        platformIds: {
                            woocommerceProductId: wooProduct.id,
                            woocommerceVariantId: variant.id || null
                        },

                        // 🔹 Metadata
                        lastSyncAt: new Date()
                    });

                    await this.syncLogModel.create({
                        userId,
                        projectId,
                        platform: 'woocommerce',
                        entityType: 'inventory',
                        entityId: newProduct.id,
                        action: 'create',
                        status: 'success',
                        syncedAt: new Date()
                    });

                    syncedCount++;
                    this.logger.log(
                        `Created local product for SKU ${variant.sku}`
                    );
                }

                // Warn if all variants have no matching SKUs
                if (products.length === 0 && missingVariants.length === 0) {
                    this.logger.warn(
                        `No local products created or updated for WooCommerce product "${wooProduct.name}" with SKUs: ${variantSkus.join(', ')}`
                    );
                }
            } catch (error) {
                this.logger.error(
                    `Failed to sync inventory for WooCommerce product ${wooProduct.id}: ${error.message}`
                );

                await this.syncLogModel.create({
                    userId,
                    projectId,
                    platform: 'woocommerce',
                    entityType: 'inventory',
                    entityId: wooProduct.id.toString(),
                    action: 'sync',
                    status: 'failed',
                    syncedAt: new Date(),
                    error: error.message
                });
            }
        }

        return { synced: syncedCount, total: wooProducts.length };
    }

    async syncAbandonedCarts(
        userId: string,
        projectId: string,
        dto?: { startDate?: string; endDate?: string }
    ): Promise<{ synced: number; total: number }> {
        const credential = await this.credentialModel.findOne({
            where: {
                userId,
                projectId,
                platform: 'woocommerce',
                isActive: true
            }
        });

        if (!credential) {
            throw new NotFoundException('WooCommerce credentials not found');
        }

        let url = `${credential.storeUrl}/wp-json/wc/v3/orders?per_page=100&consumer_key=${credential.apiKey}&consumer_secret=${credential.apiSecret}`;

        // Optional date filters
        if (dto?.startDate) url += `&after=${dto.startDate}`;
        if (dto?.endDate) url += `&before=${dto.endDate}`;

        const response = await firstValueFrom(this.httpService.get(url));
        const wooOrders = response.data;
        const syncedCarts: any[] = [];

        // Filter "abandoned" — i.e. unpaid or pending orders
        const abandonedOrders = wooOrders.filter((order: any) =>
            ['pending', 'failed', 'on-hold'].includes(order.status)
        );

        for (const wooOrder of abandonedOrders) {
            try {
                // --- Upsert Customer ---
                const [customer] = await this.customerModel.upsert({
                    userId,
                    projectId,
                    email: wooOrder.billing?.email,
                    firstName: wooOrder.billing?.first_name,
                    lastName: wooOrder.billing?.last_name,
                    phone: wooOrder.billing?.phone,
                    platformIds: { woocommerce: wooOrder.customer_id }
                });

                // --- Prepare Abandoned Cart Data ---
                const abandonedCartData = {
                    userId,
                    projectId,
                    platform: 'woocommerce',
                    platformCartId: wooOrder.id.toString(),
                    customerId: customer?.id,
                    email: wooOrder.billing?.email,
                    customerFirstName: wooOrder.billing?.first_name,
                    customerLastName: wooOrder.billing?.last_name,
                    subtotal:
                        Number.parseFloat(wooOrder.total) -
                        Number.parseFloat(wooOrder.total_tax) -
                        Number.parseFloat(wooOrder.shipping_total),
                    tax: Number.parseFloat(wooOrder.total_tax),
                    total: Number.parseFloat(wooOrder.total),
                    currency: wooOrder.currency,
                    items: wooOrder.line_items.map((item: any) => ({
                        productId: item.product_id,
                        variantId: item.variation_id,
                        title: item.name,
                        sku: item.sku,
                        quantity: item.quantity,
                        price: Number.parseFloat(item.price),
                        total: Number.parseFloat(item.total)
                    })),
                    createdAt: new Date(wooOrder.date_created),
                    updatedAt: new Date(wooOrder.date_modified),
                    abandonedAt: new Date(wooOrder.date_modified),
                    completedAt: null,
                    recoveryUrl: null, // WooCommerce doesn’t provide this by default
                    shippingAddress: wooOrder.shipping,
                    note: wooOrder.customer_note
                };

                // --- Save Sync Log ---
                await this.syncLogModel.create({
                    userId,
                    projectId,
                    platform: 'woocommerce',
                    entityType: 'abandoned_cart',
                    entityId: wooOrder.id.toString(),
                    action: 'sync',
                    status: 'success',
                    syncedAt: new Date()
                });

                syncedCarts.push(abandonedCartData);

                this.logger.log(
                    `Synced WooCommerce abandoned cart ${wooOrder.id} - ${wooOrder.billing?.email || 'No email'}`
                );
            } catch (error) {
                this.logger.error(
                    `Failed to sync WooCommerce abandoned cart ${wooOrder.id}: ${error.message}`
                );
                await this.syncLogModel.create({
                    userId,
                    projectId,
                    platform: 'woocommerce',
                    entityType: 'abandoned_cart',
                    entityId: wooOrder.id.toString(),
                    action: 'sync',
                    status: 'failed',
                    syncedAt: new Date(),
                    error: error.message
                });
            }
        }

        return { synced: syncedCarts.length, total: abandonedOrders.length };
    }

    private mapWooStatus(status: string): string {
        const statusMap: Record<string, string> = {
            completed: 'completed',
            processing: 'processing',
            'on-hold': 'pending',
            pending: 'pending',
            cancelled: 'cancelled',
            refunded: 'refunded',
            failed: 'failed'
        };
        return statusMap[status] || 'pending';
    }
}
