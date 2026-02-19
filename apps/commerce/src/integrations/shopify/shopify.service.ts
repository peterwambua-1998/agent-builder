import {
    forwardRef,
    Inject,
    Injectable,
    Logger,
    NotFoundException
} from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { PlatformCredential } from '../../models/platform-credential.model';
import { SyncLog } from '../../models/sync-log.model';
import { InjectModel } from '@nestjs/sequelize';
import { ProductSyncService } from '../../products/product-sync.service';
import { Order } from '../../models/order.model';
import { Customer } from '../../models/customer.model';
import { OrderItem } from '../../models/order-item.model';
import { Product } from '../../models/product.model';
import { AbandonedCart } from '../../models/abandoned-cart.model';

@Injectable()
export class ShopifyService {
    private readonly logger = new Logger(ShopifyService.name);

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

        @InjectModel(AbandonedCart)
        private readonly abandonedCartModel: typeof AbandonedCart,

        private readonly httpService: HttpService,

        @Inject(forwardRef(() => ProductSyncService))
        private readonly productSyncService: ProductSyncService,

        @Inject('CRM_SERVICE')
        private readonly crmClient: ClientProxy
    ) {}

    async pushProductWithVariants(data: {
        product: any;
        variants: any[];
        userId: string;
        projectId: string;
    }): Promise<any> {
        const { product, variants, userId, projectId } = data;

        const credential = await this.credentialModel.findOne({
            where: { userId, projectId, platform: 'shopify', isActive: true }
        });

        if (!credential) {
            throw new NotFoundException('Shopify credentials not found');
        }

        const primarySku = variants[0]?.sku || product.sku;

        const existingProduct = await this.findExistingProduct(
            credential,
            primarySku,
            product.name
        );

        const shopifyId = product.platformIds?.shopify || existingProduct?.id;
        const isUpdate = !!shopifyId;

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

        if (variants.length > 1 && !hasAttributes) {
            this.logger.warn(
                `Product ${product.id} has ${variants.length} variants but no attributes. ` +
                    `Creating with generic variant names.`
            );
        }

        const options: any[] = Array.from(attributesMap.entries()).map(
            ([name, values]) => ({
                name,
                values: Array.from(values)
            })
        );

        if (options.length === 0 && variants.length > 1) {
            options.push({
                name: 'Variant',
                values: variants.map((v) => v.name || 'Default')
            });
        }

        const images: Array<{ src: string }> = [];
        if (product.ProductImages?.length > 0) {
            for (const img of product.ProductImages) {
                const imageUrl = this.constructImageUrl(
                    img.imageUrl,
                    credential.storeUrl
                );
                if (imageUrl) {
                    images.push({ src: imageUrl });
                }
            }
            if (images.length === 0) {
                this.logger.debug(
                    `Skipping ${product.ProductImages.length} images for product ${product.name} (localhost mode)`
                );
            }
        }

        const shopifyProductData = {
            product: {
                title: product.name,
                body_html: product.description,
                vendor: product.brand || 'Default',
                product_type: 'Physical',
                status: product.status === 'Available' ? 'active' : 'draft',
                tags: product.tags?.join(', ') || '',
                ...(options.length > 0 && { options }),
                ...(images.length > 0 && { images }),
                variants: variants.map((variant) => {
                    const price = variant.priceAdjustment
                        ? Number.parseFloat(variant.priceAdjustment.toString())
                        : Number.parseFloat(
                              product.basePrice?.toString() || '0'
                          );

                    const compareAtPrice = variant.compareAtPrice
                        ? Number.parseFloat(variant.compareAtPrice.toString())
                        : product.discountPrice
                          ? Number.parseFloat(
                                product.basePrice?.toString() || '0'
                            )
                          : null;

                    const baseWeight = Number.parseFloat(
                        product.weight?.toString() || '0'
                    );
                    const weightAdj = Number.parseFloat(
                        variant.weightAdjustment?.toString() || '0'
                    );
                    const totalWeight = baseWeight + weightAdj;

                    const stockQuantity =
                        variant.totals?.available_quantity || 0;

                    const variantData: any = {
                        sku: variant.sku,
                        price: price.toFixed(2),
                        inventory_quantity: stockQuantity,
                        inventory_management: 'shopify',
                        weight: totalWeight,
                        weight_unit: product.weightUnit || 'kg'
                    };

                    if (compareAtPrice && compareAtPrice > price) {
                        variantData.compare_at_price =
                            compareAtPrice.toFixed(2);
                    }

                    if (hasAttributes) {
                        variant.VariantAttributeValues?.forEach(
                            (attrValue, attrIndex) => {
                                const value =
                                    attrValue.attributeOption?.displayName ||
                                    attrValue.attributeOption?.value ||
                                    attrValue.textValue ||
                                    attrValue.numberValue?.toString() ||
                                    '';

                                if (attrIndex === 0)
                                    variantData.option1 = value;
                                else if (attrIndex === 1)
                                    variantData.option2 = value;
                                else if (attrIndex === 2)
                                    variantData.option3 = value;
                            }
                        );
                    } else if (variants.length > 1) {
                        variantData.option1 = variant.name || 'Default';
                    }

                    return variantData;
                })
            }
        };

        const url = isUpdate
            ? `https://${credential.storeUrl}/admin/api/2024-01/products/${shopifyId}.json`
            : `https://${credential.storeUrl}/admin/api/2024-01/products.json`;

        const method = isUpdate ? 'put' : 'post';

        try {
            // this.logger.log(
            //     `${isUpdate ? 'Updating existing' : 'Creating new'} product in Shopify: ${product.name}`
            // );
            // if (isUpdate) {
            //     this.logger.log(`Shopify Product ID: ${shopifyId}`);
            // }
            // this.logger.debug(
            //     `Product type: ${variants.length > 1 ? 'variable' : 'simple'}, Variants: ${variants.length}, Attributes: ${attributesMap.size}`
            // );

            const response = await firstValueFrom(
                this.httpService[method](url, shopifyProductData, {
                    headers: {
                        'X-Shopify-Access-Token': credential.accessToken,
                        'Content-Type': 'application/json'
                    }
                })
            );

            if (product.update) {
                await product.update({
                    platformIds: {
                        ...product.platformIds,
                        shopify: response.data.product.id
                    },
                    lastSyncAt: new Date()
                });
            }

            await this.syncLogModel.create({
                userId,
                projectId,
                platform: 'shopify',
                entityType: 'product',
                entityId: product.id,
                action: isUpdate ? 'update' : 'create',
                status: 'success',
                syncedAt: new Date()
            });

            await this.productSyncService.recordSync({
                userId,
                projectId,
                productId: product.id,
                platform: 'shopify',
                platformProductId: response.data.product.id.toString(),
                variantCount: variants.length
            });

            return {
                message: `Successfully ${isUpdate ? 'updated' : 'created'} product with ${variants.length} variant(s) in Shopify`,
                data: response.data.product,
                variantCount: variants.length,
                wasUpdated: isUpdate,
                shopifyId: response.data.product.id
            };
        } catch (error: any) {
            const errorMessage =
                error.response?.data?.errors ||
                error.response?.data?.message ||
                error.message;
            const errorDetails = error.response?.data || {};

            this.logger.error(
                `Shopify push failed for product ${product.id}: ${JSON.stringify(errorMessage)}`,
                JSON.stringify(
                    {
                        status: error.response?.status,
                        statusText: error.response?.statusText,
                        errorData: errorDetails,
                        productData: {
                            name: product.name,
                            variantCount: variants.length,
                            attributeCount: attributesMap.size,
                            hasAttributes,
                            shopifyId,
                            isUpdate
                        }
                    },
                    null,
                    2
                )
            );

            await this.syncLogModel.create({
                userId,
                projectId,
                platform: 'shopify',
                entityType: 'product',
                entityId: product.id,
                action: isUpdate ? 'update' : 'create',
                status: 'failed',
                syncedAt: new Date(),
                error: `${JSON.stringify(errorMessage)} - ${JSON.stringify(errorDetails)}`
            });

            await this.productSyncService.recordFailure({
                userId,
                projectId,
                productId: product.id,
                platform: 'shopify',
                error: JSON.stringify(errorMessage)
            });

            throw new Error(
                `Shopify push failed: ${JSON.stringify(errorMessage)}`
            );
        }
    }

    private constructImageUrl(
        imageUrl: string,
        storeUrl: string
    ): string | null {
        try {
            if (
                imageUrl.startsWith('http://') ||
                imageUrl.startsWith('https://')
            ) {
                return imageUrl;
            }

            if (
                imageUrl.includes('localhost') ||
                imageUrl.includes('127.0.0.1')
            ) {
                return null;
            }

            if (imageUrl.startsWith('/')) {
                this.logger.debug(`Skipping local image path: ${imageUrl}`);
                return null;
            }

            this.logger.warn(`Unexpected image URL format: ${imageUrl}`);
            return null;
        } catch (error) {
            this.logger.warn(
                `Failed to construct image URL for ${imageUrl}: ${error.message}`
            );
            return null;
        }
    }

    async testConnection(
        userId: string,
        projectId: string,
        credentials: any
    ): Promise<boolean> {
        try {
            const url = `https://${credentials.storeUrl}/admin/api/2024-01/shop.json`;

            const response = await firstValueFrom(
                this.httpService.get(url, {
                    headers: {
                        'X-Shopify-Access-Token': credentials.accessToken
                    },
                    timeout: 10000
                })
            );

            return response.status === 200;
        } catch (error) {
            this.logger.error(
                `Shopify connection test failed: ${error.message}`
            );
            return false;
        }
    }

    private async findExistingProduct(
        credential: any,
        sku: string,
        title: string
    ): Promise<{ id: number; variants: any[] } | null> {
        try {
            const skuSearchUrl = `https://${credential.storeUrl}/admin/api/2024-01/products.json?fields=id,title,variants&limit=1`;

            const titleSearchUrl = `https://${credential.storeUrl}/admin/api/2024-01/products.json?title=${encodeURIComponent(title)}&fields=id,title,variants&limit=250`;

            const response = await firstValueFrom(
                this.httpService.get(titleSearchUrl, {
                    headers: {
                        'X-Shopify-Access-Token': credential.accessToken
                    }
                })
            );

            const products = response.data.products;

            if (!products || products.length === 0) {
                return null;
            }

            for (const product of products) {
                const matchingVariant = product.variants?.find(
                    (v: any) => v.sku === sku
                );
                if (matchingVariant) {
                    this.logger.log(
                        `Found existing product in Shopify: ID ${product.id}, Title: ${product.title}`
                    );
                    return { id: product.id, variants: product.variants };
                }
            }

            const exactTitleMatch = products.find(
                (p: any) => p.title.toLowerCase() === title.toLowerCase()
            );
            if (exactTitleMatch) {
                this.logger.log(
                    `Found existing product by title in Shopify: ID ${exactTitleMatch.id}`
                );
                return {
                    id: exactTitleMatch.id,
                    variants: exactTitleMatch.variants
                };
            }

            return null;
        } catch (error) {
            this.logger.warn(
                `Error searching for existing product: ${error.message}`
            );
            return null;
        }
    }

    async pushProduct(
        userId: string,
        projectId: string,
        productId: string
    ): Promise<any> {
        const credential = await this.credentialModel.findOne({
            where: { userId, projectId, platform: 'shopify', isActive: true }
        });

        if (!credential) {
            throw new NotFoundException('Shopify credentials not found');
        }

        const productResponse = await this.httpService
            .get(`https://your-catalog-microservice-url/products/${productId}`)
            .toPromise();

        if (!productResponse) {
            throw new NotFoundException(
                'Failed to fetch product from catalog service'
            );
        }

        const product = productResponse.data;

        if (!product) {
            throw new NotFoundException('Product not found');
        }

        const existingProduct = await this.findExistingProduct(
            credential,
            product.sku,
            product.name
        );

        const shopifyId = product.platformIds?.shopify || existingProduct?.id;
        const isUpdate = !!shopifyId;

        const url = isUpdate
            ? `https://${credential.storeUrl}/admin/api/2024-01/products/${shopifyId}.json`
            : `https://${credential.storeUrl}/admin/api/2024-01/products.json`;

        const shopifyProductData = {
            product: {
                title: product.name,
                body_html: product.description,
                vendor: 'Default',
                product_type: 'Physical',
                status: product.status === 'active' ? 'active' : 'draft',
                variants: [
                    {
                        sku: product.sku,
                        price: product.price?.toString(),
                        compare_at_price: product.regularPrice?.toString(),
                        inventory_quantity: product.stockQuantity,
                        inventory_management: 'shopify'
                    }
                ]
            }
        };

        const method = isUpdate ? 'put' : 'post';

        const response = await firstValueFrom(
            this.httpService[method](url, shopifyProductData, {
                headers: {
                    'X-Shopify-Access-Token': credential.accessToken,
                    'Content-Type': 'application/json'
                }
            })
        );

        await this.syncLogModel.create({
            userId,
            projectId,
            platform: 'shopify',
            entityType: 'product',
            entityId: product.id,
            action: isUpdate ? 'update' : 'create',
            status: 'success',
            syncedAt: new Date()
        });

        return {
            ...response.data.product,
            wasUpdated: isUpdate
        };
    }

    async syncProducts(userId: string, projectId: string): Promise<any> {
        const credential = await this.credentialModel.findOne({
            where: { userId, projectId, platform: 'shopify', isActive: true }
        });

        if (!credential)
            throw new NotFoundException('Shopify credentials not found');

        const url = `https://${credential.storeUrl}/admin/api/2024-01/products.json?limit=250`;

        const response = await firstValueFrom(
            this.httpService.get(url, {
                headers: {
                    'X-Shopify-Access-Token': credential.accessToken
                }
            })
        );

        const shopifyProducts = response.data.products;

        for (const shopifyProduct of shopifyProducts) {
            await this.syncLogModel.create({
                userId,
                projectId,
                platform: 'shopify',
                entityType: 'product',
                entityId: shopifyProduct.id,
                action: 'sync',
                status: 'success',
                syncedAt: new Date()
            });

            await this.productSyncService.recordSync({
                userId,
                projectId,
                productId: shopifyProduct.id,
                platform: 'shopify',
                platformProductId: shopifyProduct.id.toString(),
                variantCount: shopifyProduct.variants?.length || 0
            });
        }

        return {
            synced: shopifyProducts.length,
            total: shopifyProducts.length,
            products: shopifyProducts
        };
    }

    async syncOrders(
        userId: string,
        projectId: string,
        dto?: any
    ): Promise<{ synced: number; total: number }> {
        const credential = await this.credentialModel.findOne({
            where: { userId, projectId, platform: 'shopify', isActive: true }
        });

        if (!credential) {
            throw new NotFoundException('Shopify credentials not found');
        }

        let url = `https://${credential.storeUrl}/admin/api/2024-01/orders.json?limit=250&status=any`;

        if (dto?.startDate) {
            url += `&created_at_min=${dto.startDate}`;
        }
        if (dto?.endDate) {
            url += `&created_at_max=${dto.endDate}`;
        }

        const response = await firstValueFrom(
            this.httpService.get(url, {
                headers: {
                    'X-Shopify-Access-Token': credential.accessToken
                }
            })
        );

        const shopifyOrders = response.data.orders;
        const syncedOrders: any[] = [];

        for (const shopifyOrder of shopifyOrders) {
            try {
                // Customer
                const [customer] = await this.customerModel.upsert({
                    userId,
                    projectId,
                    email: shopifyOrder.email,
                    firstName: shopifyOrder.customer?.first_name,
                    lastName: shopifyOrder.customer?.last_name,
                    phone: shopifyOrder.customer?.phone,
                    platformIds: { shopify: shopifyOrder.customer?.id }
                });

                // Order
                let order = await this.orderModel.findOne({
                    where: {
                        userId,
                        projectId,
                        orderNumber:
                            shopifyOrder.order_number?.toString() ||
                            shopifyOrder.name
                    }
                });

                const isUpdate = !!order;

                if (order) {
                    order = await order.update({
                        customerId: customer.id,
                        status: this.mapShopifyStatus(
                            shopifyOrder.financial_status,
                            shopifyOrder.fulfillment_status
                        ),
                        platform: 'shopify',
                        platformOrderId: shopifyOrder.id.toString(),
                        subtotal:
                            Number.parseFloat(shopifyOrder.subtotal_price) || 0,
                        tax: Number.parseFloat(shopifyOrder.total_tax) || 0,
                        shipping: Number.parseFloat(
                            shopifyOrder.total_shipping_price_set?.shop_money
                                ?.amount || '0'
                        ),
                        total: Number.parseFloat(shopifyOrder.total_price) || 0,
                        shippingAddress: shopifyOrder.shipping_address,
                        billingAddress: shopifyOrder.billing_address,
                        orderDate: new Date(shopifyOrder.created_at)
                    });
                } else {
                    order = await this.orderModel.create({
                        userId,
                        projectId,
                        orderNumber:
                            shopifyOrder.order_number?.toString() ||
                            shopifyOrder.name,
                        customerId: customer.id,
                        status: this.mapShopifyStatus(
                            shopifyOrder.financial_status,
                            shopifyOrder.fulfillment_status
                        ),
                        platform: 'shopify',
                        platformOrderId: shopifyOrder.id.toString(),
                        subtotal:
                            Number.parseFloat(shopifyOrder.subtotal_price) || 0,
                        tax: Number.parseFloat(shopifyOrder.total_tax) || 0,
                        shipping: Number.parseFloat(
                            shopifyOrder.total_shipping_price_set?.shop_money
                                ?.amount || '0'
                        ),
                        total: Number.parseFloat(shopifyOrder.total_price) || 0,
                        shippingAddress: shopifyOrder.shipping_address,
                        billingAddress: shopifyOrder.billing_address,
                        orderDate: new Date(shopifyOrder.created_at)
                    });
                }

                // Deduplicate order items
                for (const lineItem of shopifyOrder.line_items) {
                    const existingItem = await this.orderItemModel.findOne({
                        where: {
                            userId,
                            projectId,
                            orderId: order.id,
                            sku: lineItem.sku,
                            productName: lineItem.name
                        }
                    });

                    if (existingItem) {
                        await existingItem.update({
                            quantity: lineItem.quantity,
                            price: Number.parseFloat(lineItem.price),
                            total:
                                Number.parseFloat(lineItem.price) *
                                lineItem.quantity
                        });
                    } else {
                        await this.orderItemModel.create({
                            userId,
                            projectId,
                            orderId: order.id,
                            productName: lineItem.name,
                            sku: lineItem.sku,
                            quantity: lineItem.quantity,
                            price: Number.parseFloat(lineItem.price),
                            total:
                                Number.parseFloat(lineItem.price) *
                                lineItem.quantity
                        });
                    }
                }

                // Log successful sync
                await this.syncLogModel.create({
                    userId,
                    projectId,
                    platform: 'shopify',
                    entityType: 'order',
                    entityId: order.id,
                    action: isUpdate ? 'update' : 'create',
                    status: 'success',
                    syncedAt: new Date()
                });

                syncedOrders.push(order);
            } catch (error) {
                this.logger.error(
                    `Failed to sync Shopify order ${shopifyOrder.id}: ${error.message}`
                );

                // Log failed sync
                await this.syncLogModel.create({
                    userId,
                    projectId,
                    platform: 'shopify',
                    entityType: 'order',
                    entityId: shopifyOrder.id.toString(),
                    action: 'sync',
                    status: 'failed',
                    syncedAt: new Date(),
                    error: error.message
                });
            }
        }

        return { synced: syncedOrders.length, total: shopifyOrders.length };
    }

    async syncInventory(
        userId: string,
        projectId: string
    ): Promise<{ synced: number; total: number }> {
        const credential = await this.credentialModel.findOne({
            where: { userId, projectId, platform: 'shopify', isActive: true }
        });

        if (!credential) {
            throw new NotFoundException('Shopify credentials not found');
        }

        const url = `https://${credential.storeUrl}/admin/api/2024-01/products.json?limit=250&fields=id,title,variants`;

        const response = await firstValueFrom(
            this.httpService.get(url, {
                headers: {
                    'X-Shopify-Access-Token': credential.accessToken
                }
            })
        );

        const shopifyProducts = response.data.products;
        const { Op } = require('sequelize');
        let syncedCount = 0;

        for (const shopifyProduct of shopifyProducts) {
            try {
                // this.logger.debug(
                //     `Incoming Shopify product:\n${JSON.stringify(shopifyProduct, null, 2)}`
                // );

                const variantSkus = shopifyProduct.variants
                    .map((v: any) => v.sku)
                    .filter(Boolean);

                if (variantSkus.length === 0) {
                    this.logger.warn(
                        `Shopify product "${shopifyProduct.title}" has no SKUs, skipping`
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
                    const matchingVariant = shopifyProduct.variants.find(
                        (v: any) => v.sku === product.sku
                    );

                    if (matchingVariant) {
                        await product.update({
                            stockQuantity:
                                matchingVariant.inventory_quantity || 0,
                            lastSyncAt: new Date(),
                            platformIds: {
                                ...(product.platformIds as any),
                                shopify: shopifyProduct.id
                            }
                        });

                        await this.syncLogModel.create({
                            userId,
                            projectId,
                            platform: 'shopify',
                            entityType: 'inventory',
                            entityId: product.id,
                            action: 'sync',
                            status: 'success',
                            syncedAt: new Date()
                        });

                        syncedCount++;
                        this.logger.log(
                            `Updated inventory for SKU ${product.sku}: ${matchingVariant.inventory_quantity}`
                        );
                    }
                }

                // Create local products if none exist
                const existingSkus = products.map((p) => p.sku);
                const missingVariants = shopifyProduct.variants.filter(
                    (v) => v.sku && !existingSkus.includes(v.sku)
                );

                for (const variant of missingVariants) {
                    const newProduct = await this.productModel.create({
                        userId,
                        projectId,

                        // 🔹 Core product info
                        name: shopifyProduct.title, // from product.title
                        description: shopifyProduct.body_html || null, // optional, only if you request `body_html` in API
                        sku: variant.sku || `shopify-${variant.id}`, // fallback if SKU missing
                        platform: 'shopify', // <-- ✅ explicitly mark platform

                        // 🔹 Pricing
                        basePrice: parseFloat(variant.price || '0'),
                        compareAtPrice: parseFloat(
                            variant.compare_at_price || '0'
                        ),

                        // 🔹 Inventory
                        stockQuantity: variant.inventory_quantity ?? 0,
                        barcode: variant.barcode || null,
                        status:
                            (variant.inventory_quantity ?? 0) > 0
                                ? 'Available'
                                : 'Out of Stock',

                        // 🔹 Weight
                        weight: parseFloat(variant.weight || '0'),
                        weightUnit: variant.weight_unit || 'kg',

                        // 🔹 Shopify IDs
                        platformIds: {
                            shopifyProductId: shopifyProduct.id,
                            shopifyVariantId: variant.id,
                            shopifyInventoryItemId: variant.inventory_item_id
                        },

                        // 🔹 Metadata
                        lastSyncAt: new Date()
                    });

                    await this.syncLogModel.create({
                        userId,
                        projectId,
                        platform: 'shopify',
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
                    // this.logger.warn(
                    //     `No local products created or updated for Shopify product "${shopifyProduct.title}" with SKUs: ${variantSkus.join(', ')}`
                    // );
                }
            } catch (error) {
                this.logger.error(
                    `Failed to sync inventory for Shopify product ${shopifyProduct.id}: ${error.message}`
                );

                await this.syncLogModel.create({
                    userId,
                    projectId,
                    platform: 'shopify',
                    entityType: 'inventory',
                    entityId: shopifyProduct.id.toString(),
                    action: 'sync',
                    status: 'failed',
                    syncedAt: new Date(),
                    error: error.message
                });
            }
        }

        return { synced: syncedCount, total: shopifyProducts.length };
    }

    /**
     * Sync abandoned checkouts (carts) from Shopify
     * These are carts where customers added items but didn't complete purchase
     */

async syncAbandonedCarts(
    userId: string,
    projectId: string,
    dto?: { startDate?: string; endDate?: string }
): Promise<{ synced: number; total: number; leadsCreated: number }> {
    this.logger.log(`[START] Sync abandoned carts for project ${projectId}`);

    const credential = await this.credentialModel.findOne({
        where: { userId, projectId, platform: 'shopify', isActive: true }
    });

    if (!credential) {
        throw new NotFoundException('Shopify credentials not found');
    }

    const syncedCarts: any[] = [];
    let totalProcessed = 0;
    let leadsCreated = 0;
    let hasNextPage = true;
    let url = `https://${credential.storeUrl}/admin/api/2024-01/checkouts.json?limit=250`;

    if (dto?.startDate) {
        url += `&created_at_min=${encodeURIComponent(new Date(dto.startDate).toISOString())}`;
    }
    if (dto?.endDate) {
        url += `&created_at_max=${encodeURIComponent(new Date(dto.endDate).toISOString())}`;
    }

    while (hasNextPage && url) {
        try {
            const response = await firstValueFrom(
                this.httpService.get(url, {
                    headers: {
                        'X-Shopify-Access-Token': credential.accessToken,
                        'Content-Type': 'application/json'
                    }
                })
            );

            const carts: any[] = response.data?.checkouts ?? [];
            totalProcessed += carts.length;

            for (const cart of carts) {
                if (!cart.id) continue;

                try {
                    let customer: any = null;
                    if (cart.email && cart.customer?.id) {
                        const [upsertedCustomer] = await this.customerModel.upsert({
                            userId,
                            projectId,
                            email: cart.email,
                            firstName: cart.customer.first_name,
                            lastName: cart.customer.last_name,
                            phone: cart.customer.phone,
                            platform: 'shopify',
                            platformCustomerId: cart.customer.id.toString()
                        });
                        customer = upsertedCustomer;
                    }

                    const abandonedCartData = {
                        userId,
                        projectId,
                        platform: 'shopify',
                        platformCartId: cart.id.toString(),
                        customerId: customer?.id ?? null,
                        email: cart.email ?? null,
                        customerFirstName: cart.customer?.first_name ?? cart.shipping_address?.first_name ?? null,
                        customerLastName: cart.customer?.last_name ?? cart.shipping_address?.last_name ?? null,
                        subtotal: Number(cart.subtotal_price || 0),
                        tax: Number(cart.total_tax || 0),
                        total: Number(cart.total_price || 0),
                        currency: cart.currency ?? cart.presentment_currency ?? 'USD',
                        items: (cart.line_items || []).map((item: any) => ({
                            productId: item.product_id,
                            variantId: item.variant_id,
                            title: item.title,
                            variantTitle: item.variant_title,
                            sku: item.sku,
                            quantity: item.quantity,
                            price: Number(item.price || 0),
                            total: Number(item.line_price || 0)
                        })),
                        abandonedAt: new Date(cart.created_at),
                        recoveryUrl: cart.abandoned_checkout_url ?? null,
                        completedAt: cart.completed_at ? new Date(cart.completed_at) : null,
                        shippingAddress: cart.shipping_address ? {
                            firstName: cart.shipping_address.first_name,
                            lastName: cart.shipping_address.last_name,
                            address1: cart.shipping_address.address1,
                            address2: cart.shipping_address.address2,
                            city: cart.shipping_address.city,
                            province: cart.shipping_address.province,
                            country: cart.shipping_address.country,
                            zip: cart.shipping_address.zip,
                            phone: cart.shipping_address.phone
                        } : null,
                        billingAddress: cart.billing_address ? {
                            firstName: cart.billing_address.first_name,
                            lastName: cart.billing_address.last_name,
                            address1: cart.billing_address.address1,
                            address2: cart.billing_address.address2,
                            city: cart.billing_address.city,
                            province: cart.billing_address.province,
                            country: cart.billing_address.country,
                            zip: cart.billing_address.zip,
                            phone: cart.billing_address.phone
                        } : null,
                        note: cart.note ?? null,
                        referringSite: cart.referring_site ?? null,
                        landingSite: cart.landing_site ?? null,
                        status: cart.completed_at ? 'recovered' : 'abandoned',
                        recoveryAttempts: 0
                    };

                    // Check if cart already exists in DB
                    const existingCart = await this.abandonedCartModel.findOne({
                        where: { platformCartId: abandonedCartData.platformCartId }
                    });

                    const [abandonedCart] = await this.abandonedCartModel.upsert(
                        abandonedCartData,
                        { conflictFields: ['platformCartId'], returning: true }
                    );

                    // ✅ Create lead only for abandoned (not completed) carts with email
                  if (cart.email && !cart.completed_at) {
    // Check if lead already exists for this specific cart
    const existingLeadResponse = await firstValueFrom(
        this.crmClient.send('leads.findByCartId', {
            projectId,
            cartId: cart.id.toString()
        })
    );


    const leadExistsForCart = existingLeadResponse?.success && existingLeadResponse.data;

                        if (!leadExistsForCart) {
        //  Prepare enriched cart data with ALL fields needed
        const enrichedCartData = {
            platformCartId: cart.id.toString(),
            email: cart.email,
            customerFirstName: cart.customer?.first_name ?? cart.shipping_address?.first_name ?? null,
            customerLastName: cart.customer?.last_name ?? cart.shipping_address?.last_name ?? null,
            customerId: customer?.id,
            customer: cart.customer, // Include full customer object
            subtotal: abandonedCartData.subtotal,
            tax: abandonedCartData.tax,
            total: abandonedCartData.total,
            currency: abandonedCartData.currency,
            presentment_currency: cart.presentment_currency,
            items: abandonedCartData.items, // Already mapped items
            shippingAddress: abandonedCartData.shippingAddress, // Already mapped
            billingAddress: abandonedCartData.billingAddress, // Already mapped
            recoveryUrl: abandonedCartData.recoveryUrl,
            landingSite: abandonedCartData.landingSite,
            referringSite: abandonedCartData.referringSite,
            abandonedAt: abandonedCartData.abandonedAt
        };

        const leadCreated = await this.createLeadFromAbandonedCart(
            enrichedCartData,
            userId,
            projectId,
            null
        );

        if (leadCreated) {
            leadsCreated++;
        }
    } else {
        this.logger.log(
            `⏭️ Lead already exists for cart ${cart.id} - skipping`
        );
    }

                        
                    } else if (cart.completed_at) {
                        this.logger.log(`⏭️ Cart ${cart.id} is completed/recovered - skipping lead creation`);
                    }

                    await this.syncLogModel.create({
                        userId,
                        projectId,
                        platform: 'shopify',
                        entityType: 'checkouts',
                        entityId: abandonedCart.id,
                        action: existingCart ? 'update' : 'create',
                        status: 'success',
                        syncedAt: new Date()
                    });

                    syncedCarts.push(abandonedCart);
                } catch (cartError) {
                    this.logger.error(`Failed to sync cart ${cart.id}: ${cartError.message}`);
                    await this.syncLogModel.create({
                        userId,
                        projectId,
                        platform: 'shopify',
                        entityType: 'checkouts',
                        entityId: cart.id.toString(),
                        action: 'error',
                        status: 'failed',
                        error: cartError.message,
                        syncedAt: new Date()
                    });
                }
            }

            // Pagination
            const linkHeader = response.headers?.link;
            if (linkHeader?.includes('rel="next"')) {
                const match = linkHeader.match(/<([^>]+)>;\s*rel="next"/);
                url = match?.[1] ?? null;
                hasNextPage = !!url;
            } else {
                hasNextPage = false;
            }
        } catch (error) {
            this.logger.error(`Shopify API fetch failed: ${error.message}`);
            hasNextPage = false;
        }
    }

    this.logger.log(
        `[COMPLETE] Synced ${syncedCarts.length}/${totalProcessed} carts, Created ${leadsCreated} new leads`
    );
    
    return { 
        synced: syncedCarts.length, 
        total: totalProcessed,
        leadsCreated 
    };
}

    /**
     * Create or update lead from abandoned cart
     */
private async createLeadFromAbandonedCart(
    cart: any,
    userId: string,
    projectId: string,
    existingLead?: any
): Promise<boolean> {
    console.log('🟢 [START] createLeadFromAbandonedCart() CALLED');

    try {
        if (!cart || !cart.email) {
            this.logger.warn('⚠️ Cart missing required data (email)');
            return false;
        }

        const firstName =
            cart.customerFirstName ||
            cart.customer?.first_name ||
            cart.shippingAddress?.firstName ||
            'Unknown';

        const lastName =
            cart.customerLastName ||
            cart.customer?.last_name ||
            cart.shippingAddress?.lastName ||
            'Customer';

        const phone =
            cart.customer?.phone ||
            cart.shippingAddress?.phone ||
            cart.billingAddress?.phone ||
            null;

        const address = cart.shippingAddress || {};
        const cartValue = parseFloat(cart.total?.toString() || '0').toFixed(2);
        const currency = cart.currency || cart.presentment_currency || 'USD';

        const items = cart.items || [];
        const products = items
            .map((i: any) => i.productId || i.product_id)
            .filter(Boolean);

        const productNotes = items.length > 0 
            ? items.map((i: any) => {
                const title = i.title || 'Unnamed Product';
                const qty = i.quantity || 1;
                const price = Number(i.price || 0).toFixed(2);
                return `${title} (x${qty}) - ${currency} ${price}`;
              }).join(', ')
            : 'No products';

        // ✅ FIX: Build physical address properly
        const physicalAddressParts = [
            address.address1,
            address.address2,
            address.city,
            address.province,
            address.country,
            address.zip
        ].filter(Boolean);
        
        const physicalAddress = physicalAddressParts.length > 0 
            ? physicalAddressParts.join(', ') 
            : null;

        // ✅ FIX: Use the correct field names that match your create method
        const createLeadDto = {
            projectId,
            email: cart.email,
            firstName,
            lastName,
            phone,
            source: 'CART',
            status: 'NEW',
            priority: 'HIGH',
            category: 'WARM',
            notes: `Abandoned cart worth ${currency} ${cartValue}. Products: ${productNotes}. ${cart.recoveryUrl ? `Recovery URL: ${cart.recoveryUrl}` : 'No recovery URL'}`,
            tags: ['abandoned_cart', 'ecommerce', 'shopify'],
            products,
            sourceMetadata: {
                cartId: cart.platformCartId,
                shopifyCustomerId: cart.customerId,
                cartValue,
                currency,
                subtotal: cart.subtotal?.toString(),
                tax: cart.tax?.toString(),
                total: cart.total?.toString(),
                recoveryUrl: cart.recoveryUrl,
                landingPage: cart.landingSite,
                referringSite: cart.referringSite,
                abandonedAt: cart.abandonedAt,
                shippingAddress: cart.shippingAddress ? {
                    address1: cart.shippingAddress.address1,
                    address2: cart.shippingAddress.address2,
                    city: cart.shippingAddress.city,
                    province: cart.shippingAddress.province,
                    country: cart.shippingAddress.country,
                    zip: cart.shippingAddress.zip,
                    phone: cart.shippingAddress.phone
                } : null,
                items
            },
            // ✅ CRITICAL FIX: Use isNewContact instead of isNewClient
            isNewContact: true,
            // ✅ CRITICAL FIX: contactData structure must match what create method expects
            contactData: {
                name: `${firstName} ${lastName}`.trim(),
                email: cart.email,
                phone: phone || undefined, // Don't send null, send undefined
                physicalAddress: physicalAddress || undefined,
                position: 'Customer',
                department: undefined,
                source: 'lead',
                projectId
            }
        };

        console.log('📋 Lead DTO:', JSON.stringify(createLeadDto, null, 2));
        console.log(`📩 Creating new lead for ${cart.email} - Cart ID: ${cart.platformCartId}`);
        
        const result = await firstValueFrom(
            this.crmClient.send('leads.create', {
                dto: createLeadDto,
                userId,
                projectId
            })
        );

        if (result?.success) {
            this.logger.log(
                `✅ Successfully created lead from cart ${cart.platformCartId} - Lead ID: ${result.data?.id || 'N/A'}`
            );
            console.log('🟣 [END] createLeadFromAbandonedCart() - SUCCESS');
            return true;
        } else {
            this.logger.error(`❌ Failed to create lead: ${result?.error || 'Unknown error'}`);
            console.log('🟣 [END] createLeadFromAbandonedCart() - FAILED');
            return false;
        }
    } catch (error) {
        this.logger.error(`❌ Exception creating lead from abandoned cart: ${error.message}`);
        console.log('🔴 Error stack:', error.stack);
        console.log('🟣 [END] createLeadFromAbandonedCart() - EXCEPTION');
        return false;
    }
}

    /**
     * Get abandoned cart recovery stats
     */
    async getAbandonedCartStats(
        userId: string,
        projectId: string,
        days = 30
    ): Promise<any> {}

    /**
     * Send abandoned cart recovery email
     */
    async sendCartRecoveryEmail(
        userId: string,
        projectId: string,
        platformCartId: string
    ): Promise<any> {}

    private mapShopifyStatus(
        financialStatus: string,
        fulfillmentStatus: string
    ): string {
        if (fulfillmentStatus === 'fulfilled') return 'completed';
        if (fulfillmentStatus === 'partial') return 'processing';
        if (financialStatus === 'paid') return 'processing';
        if (financialStatus === 'pending') return 'pending';
        return 'pending';
    }
}
