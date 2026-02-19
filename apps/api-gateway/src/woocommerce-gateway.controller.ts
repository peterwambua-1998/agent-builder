// import {
//   Controller,
//   Get,
//   Post,
//   Body,
//   Patch,
//   Param,
//   Delete,
//   HttpCode,
//   HttpStatus,
//   UseGuards,
//   Query,
//   HttpException,
//   Req,
//   Inject,
//   Headers,
//   BadRequestException,
// } from "@nestjs/common"
// import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from "@nestjs/swagger"
// import type { ClientProxy } from "@nestjs/microservices"
// import { firstValueFrom } from "rxjs"
// import { JwtAuthGuard } from "./guards/jwt-auth.guard"
// import { Public } from "./decorators/user.decorator"

// @ApiTags("WooCommerce SaaS API")
// @Controller()
// @UseGuards(JwtAuthGuard)
// export class WoocommerceGatewayController {
//   logger: any
//   constructor(
//     @Inject('INTEGRATIONS_SERVICE') // This must match the name from ClientsModule.register()
//     private readonly woocommerceClient: ClientProxy
//   ) {}

//   // Helper to format successful responses
//   private successResponse(data: any, message: string = "Operation completed successfully") {
//     return {
//       success: true,
//       message,
//       data,
//       timestamp: new Date().toISOString()
//     }
//   }

//   // Helper to format error responses
//   private errorResponse(message: string, error?: any, statusCode: number = HttpStatus.INTERNAL_SERVER_ERROR) {
//     return {
//       success: false,
//       message,
//       error,
//       statusCode,
//       timestamp: new Date().toISOString()
//     }
//   }

//   // Helper to build payload with authorization and userId
//   private withAuth(data: any = {}, req: any) {
//     const userId = req.user?.id || req.user?.sub
//     if (!userId) {
//       throw new HttpException(
//         this.errorResponse("User ID not found in request", "UNAUTHORIZED", HttpStatus.UNAUTHORIZED),
//         HttpStatus.UNAUTHORIZED
//       )
//     }
//     return { ...data, userId: userId.toString(), authorization: req.headers?.authorization }
//   }

//   // Helper to build payload with userId only (for authenticated requests)
//   private withUserId(data: any = {}, req: any) {
//     // Debug logging
//     console.log('Request user object:', req.user)
//     console.log('Available user properties:', Object.keys(req.user || {}))

//     const userId = req.user?.id || req.user?.sub
//     if (!userId) {
//       console.error('User ID not found. Request user:', req.user)
//       throw new HttpException(
//         this.errorResponse("User ID not found in request", "UNAUTHORIZED", HttpStatus.UNAUTHORIZED),
//         HttpStatus.UNAUTHORIZED
//       )
//     }

//     console.log('Using userId:', userId, 'type:', typeof userId)
//     return { ...data, userId: userId.toString() }
//   }

//   // Helper to handle microservice responses
//   private async handleMicroserviceResponse(observable: any, successMessage: string = "Operation completed successfully") {
//     try {
//       const response = (await firstValueFrom(observable)) as {
//         error?: any
//         message?: string
//         statusCode?: number
//         success?: boolean
//         [key: string]: any
//       }

//       if (response?.error || response?.success === false) {
//         throw new HttpException(
//           this.errorResponse(
//             response.message || "An error occurred",
//             response.error,
//             response.statusCode || HttpStatus.INTERNAL_SERVER_ERROR
//           ),
//           response.statusCode || HttpStatus.INTERNAL_SERVER_ERROR,
//         )
//       }

//       return this.successResponse(response, successMessage)
//     } catch (error) {
//       if (error instanceof HttpException) {
//         throw error
//       }
//       console.error('Microservice error:', error)
//       throw new HttpException(
//         this.errorResponse(
//           error.message || "Internal server error",
//           "MICROSERVICE_ERROR",
//           HttpStatus.INTERNAL_SERVER_ERROR
//         ),
//         HttpStatus.INTERNAL_SERVER_ERROR,
//       )
//     }
//   }

//   // ==================== WOOCOMMERCE STORES ====================

//   @Post("woocommerce")
//   @ApiOperation({ summary: "Connect WooCommerce store" })
//   @ApiResponse({ status: 201, description: "Store connected successfully" })
//   @ApiResponse({ status: 400, description: "Invalid store credentials" })
//   async createStore(@Req() req: any, @Body() createWoocommerceStoreDto: any) {
//     const response = this.woocommerceClient.send("woocommerce.create", this.withUserId(createWoocommerceStoreDto, req))
//     return this.handleMicroserviceResponse(response, "Store connected successfully")
//   }

//   @Get("woocommerce")
//   @ApiOperation({ summary: "Get all connected stores" })
//   @ApiResponse({ status: 200, description: "Stores retrieved successfully" })
//   async findAllStores(@Req() req: any) {
//     const response = this.woocommerceClient.send("woocommerce.findAllByUser", this.withUserId({}, req))
//     return this.handleMicroserviceResponse(response, "Stores retrieved successfully")
//   }

//   // @Get("woocommerce/:id")
//   // @ApiOperation({ summary: "Get store by ID" })
//   // @ApiResponse({ status: 200, description: "Store retrieved successfully" })
//   // @ApiResponse({ status: 404, description: "Store not found" })
//   // async findOneStore(@Param("id") id: string, @Req() req: any) {
//   //   const response = this.woocommerceClient.send("woocommerce.findOne", this.withUserId({ id }, req))
//   //   return this.handleMicroserviceResponse(response, "Store retrieved successfully")
//   // }

//   @Get("woocommerce/:userId")
// @ApiOperation({ summary: "Get store by User ID" })
// @ApiResponse({ status: 200, description: "Store retrieved successfully" })
// @ApiResponse({ status: 404, description: "Store not found" })
// async findOneStore(@Param("userId") userId: string) {
//   const response = this.woocommerceClient.send("woocommerce.findOneByUser", { userId });
//   return this.handleMicroserviceResponse(response, "Store retrieved successfully");
// }

// //  @Post("woocommerce/:storeId")
// //   async handleWooWebhook(
// //     @Param("storeId") storeId: string,
// //     @Body() payload: any,
// //     @Headers("x-wc-webhook-topic") topic: string,
// //   ) {
// //     this.logger.log(`📦 Incoming WooCommerce webhook for store ${storeId}: ${topic}`);

// //     // Forward to microservice
// //     return this.woocommerceClient.send("woocommerce.webhook", {
// //       storeId,
// //       topic,
// //       payload,
// //     });
// //   }

//   @Patch("woocommerce/:id")
//   @ApiOperation({ summary: "Update store connection" })
//   @ApiResponse({ status: 200, description: "Store updated successfully" })
//   @ApiResponse({ status: 404, description: "Store not found" })
//   async updateStore(@Param("id") id: string, @Req() req: any, @Body() updateWoocommerceStoreDto: any) {
//     const response = this.woocommerceClient.send(
//       "woocommerce.update",
//       this.withUserId({ id, updateWoocommerceStoreDto }, req),
//     )
//     return this.handleMicroserviceResponse(response, "Store updated successfully")
//   }

//   @Delete("woocommerce/:id")
//   @HttpCode(HttpStatus.NO_CONTENT)
//   @ApiOperation({ summary: "Remove store connection" })
//   @ApiResponse({ status: 204, description: "Store removed successfully" })
//   @ApiResponse({ status: 404, description: "Store not found" })
//   async removeStore(@Param("id") id: string, @Req() req: any) {
//     const response = this.woocommerceClient.send("woocommerce.remove", this.withUserId({ id }, req))
//     await this.handleMicroserviceResponse(response, "Store removed successfully")
//   }

//   @Public()
//   @Post("woocommerce/test-connection")
//   @ApiOperation({ summary: "Test store connection" })
//   @ApiResponse({ status: 200, description: "Connection test completed" })
//   async testConnection(@Body() createWoocommerceStoreDto: any) {
//     const response = this.woocommerceClient.send("woocommerce.testConnection", createWoocommerceStoreDto)
//     return this.handleMicroserviceResponse(response, "Connection test completed successfully")
//   }

//   // @Public()
//   // @Post("stores/:storeId/webhooks/product")
//   // @ApiOperation({ summary: "Handle product webhook" })
//   // @ApiResponse({ status: 200, description: "Webhook processed successfully" })
//   // async handleProductWebhook(
//   //   @Param("storeId") storeId: string,
//   //   @Body() payload: any,
//   //   @Headers("x-wc-webhook-topic") topic: string,
//   //   @Headers("x-wc-webhook-source") source: string,
//   // ) {
//   //   this.logger.log(`Received product webhook: ${topic} from ${source}`);

//   //   const response = this.woocommerceClient.send("products.handleWebhook", {
//   //     storeId,
//   //     topic,
//   //     source,
//   //     payload,
//   //   });

//   //   return this.handleMicroserviceResponse(response, "Webhook processed successfully");
//   // }

//   // ==================== PRODUCTS ====================
//   @Post("stores/:storeId/products/sync")
//   @ApiOperation({ summary: "Sync products from WooCommerce" })
//   @ApiResponse({ status: 200, description: "Products synced successfully" })
//   async syncProducts(@Param("storeId") storeId: string, @Req() req: any) {
//     const response = this.woocommerceClient.send("products.sync", this.withUserId({ storeId }, req))
//     return this.handleMicroserviceResponse(response, "Products synced successfully")
//   }

//   @Get("stores/:storeId/products")
//   @ApiOperation({ summary: "Get all products with variants and media" })
//   @ApiQuery({ name: "search", required: false, description: "Search products by name or SKU" })
//   @ApiQuery({ name: "category", required: false, description: "Filter by category" })
//   @ApiQuery({ name: "status", required: false, description: "Filter by status" })
//   @ApiQuery({ name: "type", required: false, description: "Filter by product type" })
//   @ApiResponse({ status: 200, description: "Products retrieved successfully" })
//   async findAllProducts(
//     @Param("storeId") storeId: string,
//     @Query("search") search: string,
//     @Query("category") category: string,
//     @Query("status") status: string,
//     @Query("type") type: string,
//     @Req() req: any,
//   ) {
//     const response = this.woocommerceClient.send(
//       "products.findAll",
//       this.withUserId({ storeId, search, category, status, type }, req),
//     )
//     return this.handleMicroserviceResponse(response, "Products retrieved successfully")
//   }

//   @Get("stores/:storeId/products/:id")
//   @ApiOperation({ summary: "Get product by ID with full details" })
//   @ApiResponse({ status: 200, description: "Product retrieved successfully" })
//   async findOneProduct(@Param("id") id: string, @Param("storeId") storeId: string, @Req() req: any) {
//     const response = this.woocommerceClient.send("products.findOne", this.withUserId({ id: +id, storeId }, req))
//     return this.handleMicroserviceResponse(response, "Product retrieved successfully")
//   }

//   @Post("stores/:storeId/products")
//   @ApiOperation({ summary: "Create new product with variants" })
//   @ApiResponse({ status: 201, description: "Product created successfully" })
//   async createProduct(@Param("storeId") storeId: string, createProductDto: any, @Req() req: any) {
//     const response = this.woocommerceClient.send(
//       "products.create",
//       this.withUserId({ storeId, ...createProductDto }, req),
//     )
//     return this.handleMicroserviceResponse(response, "Product created successfully")
//   }

//   @Patch("stores/:storeId/products/:id")
//   @ApiOperation({ summary: "Update product" })
//   @ApiResponse({ status: 200, description: "Product updated successfully" })
//   async updateProduct(
//     @Param("id") id: string,
//     @Param("storeId") storeId: string,
//     updateProductDto: any,
//     @Req() req: any,
//   ) {
//     const response = this.woocommerceClient.send(
//       "products.update",
//       this.withUserId({ id: +id, storeId, updateProductDto }, req),
//     )
//     return this.handleMicroserviceResponse(response, "Product updated successfully")
//   }

//   @Delete("stores/:storeId/products/:id")
//   @HttpCode(HttpStatus.NO_CONTENT)
//   @ApiOperation({ summary: "Delete product" })
//   @ApiResponse({ status: 204, description: "Product deleted successfully" })
//   async removeProduct(@Param("id") id: string, @Param("storeId") storeId: string, @Req() req: any) {
//     const response = this.woocommerceClient.send("products.remove", this.withUserId({ id: +id, storeId }, req))
//     await this.handleMicroserviceResponse(response, "Product deleted successfully")
//   }

//  // ==================== PRODUCT VARIANTS ====================
//  @Get("stores/:storeId/products/:productId/variants")
//   @ApiOperation({ summary: "Get product variants" })
//   @ApiResponse({ status: 200, description: "Variants retrieved successfully" })
//   async getProductVariants(@Param("storeId") storeId: string, @Param("productId") productId: string, @Req() req: any) {
//     this.logger.log(`📥 getProductVariants() called with: storeId=${storeId}, productId=${productId}`)

//     if (!storeId || !productId) {
//       this.logger.warn("Missing storeId or productId")
//       throw new BadRequestException("storeId and productId are required")
//     }

//     // Convert productId to number if your microservice expects it as a number
//     const payload = this.withUserId(
//       {
//         storeId,
//         productId: productId, // Keep as string since service expects string
//       },
//       req,
//     )

//     this.logger.log("📤 Payload to microservice:", payload)
//     const response = this.woocommerceClient.send("products.getVariants", payload)
//     return this.handleMicroserviceResponse(response, "Variants retrieved successfully")
//   }

//   @Post("stores/:storeId/products/:productId/variants")
//   @ApiOperation({ summary: "Create product variant" })
//   @ApiResponse({ status: 201, description: "Variant created successfully" })
//   async createProductVariant(
//     @Param("storeId") storeId: string,
//     @Param("productId") productId: string,
//     @Body() createVariantDto: any,
//     @Req() req: any,
//   ) {
//     const payload = this.withUserId(
//       {
//         storeId,
//         productId: productId, // Keep as string
//         ...createVariantDto,
//       },
//       req,
//     )

//     const response = this.woocommerceClient.send("products.createVariant", payload)
//     return this.handleMicroserviceResponse(response, "Variant created successfully")
//   }

//   @Patch("stores/:storeId/products/:productId/variants/:variantId")
//   @ApiOperation({ summary: "Update product variant" })
//   @ApiResponse({ status: 200, description: "Variant updated successfully" })
//   async updateProductVariant(
//     @Param("storeId") storeId: string,
//     @Param("productId") productId: string,
//     @Param("variantId") variantId: string,
//     @Body() updateVariantDto: any,
//     @Req() req: any,
//   ) {
//     const payload = this.withUserId(
//       {
//         storeId,
//         productId: productId, // Keep as string
//         variantId: variantId, // Keep as string
//         updateVariantDto,
//       },
//       req,
//     )

//     const response = this.woocommerceClient.send("products.updateVariant", payload)
//     return this.handleMicroserviceResponse(response, "Variant updated successfully")
//   }

//   @Delete("stores/:storeId/products/:productId/variants/:variantId")
//   @HttpCode(HttpStatus.NO_CONTENT)
//   @ApiOperation({ summary: "Delete product variant" })
//   @ApiResponse({ status: 204, description: "Variant deleted successfully" })
//   async removeProductVariant(
//     @Param("storeId") storeId: string,
//     @Param("productId") productId: string,
//     @Param("variantId") variantId: string,
//     @Req() req: any,
//   ) {
//     const payload = this.withUserId(
//       {
//         storeId,
//         productId: productId, // Keep as string
//         variantId: variantId, // Keep as string
//       },
//       req,
//     )

//     const response = this.woocommerceClient.send("products.removeVariant", payload)
//     await this.handleMicroserviceResponse(response, "Variant deleted successfully")
//   }

//   // ==================== INVENTORY MANAGEMENT ====================
//   @Get("stores/:storeId/inventory/stock-levels")
//   @ApiOperation({ summary: "Get stock levels for all products and variants" })
//   @ApiQuery({ name: "productIds", required: false, description: "Comma-separated product IDs" })
//   @ApiQuery({ name: "location", required: false, description: "Filter by location" })
//   @ApiResponse({ status: 200, description: "Stock levels retrieved successfully" })
//   async getStockLevels(
//     @Param("storeId") storeId: string,
//     @Query("productIds") productIds: string,
//     @Query("location") location: string,
//     @Req() req: any,
//   ) {
//     const productIdArray = productIds ? productIds.split(",").map((id) => Number.parseInt(id)) : undefined
//     const response = this.woocommerceClient.send(
//       "inventory.getStockLevels",
//       this.withUserId({ storeId, productIds: productIdArray, location }, req),
//     )
//     return this.handleMicroserviceResponse(response, "Stock levels retrieved successfully")
//   }

// @Post("stores/:storeId/inventory/update-stock")
// @ApiOperation({ summary: "Update product stock levels" })
// @ApiResponse({ status: 200, description: "Stock updated successfully" })
// async updateStock(
//   @Param("storeId") storeId: string,
//   @Body() updateStockDto: {
//     productId: string;
//     quantity: number;
//     operation: "set" | "add" | "subtract";
//     reason?: string;
//   },
//   @Req() req: any,
// ) {
//   const response = this.woocommerceClient.send(
//     "inventory.updateStock",
//     this.withUserId({ storeId, ...updateStockDto }, req),
//   )
//   return this.handleMicroserviceResponse(response, "Stock updated successfully")
// }

//   @Get("stores/:storeId/inventory/locations")
//   @ApiOperation({ summary: "Get inventory locations" })
//   @ApiResponse({ status: 200, description: "Locations retrieved successfully" })
//   async getInventoryLocations(@Param("storeId") storeId: string, @Req() req: any) {
//     const response = this.woocommerceClient.send("inventory.getLocations", this.withUserId({ storeId }, req))
//     return this.handleMicroserviceResponse(response, "Locations retrieved successfully")
//   }

//   @Post("stores/:storeId/inventory/locations")
//   @ApiOperation({ summary: "Create inventory location" })
//   @ApiResponse({ status: 201, description: "Location created successfully" })
//   async createInventoryLocation(@Param("storeId") storeId: string, createLocationDto: any, @Req() req: any) {
//     const response = this.woocommerceClient.send(
//       "inventory.createLocation",
//       this.withUserId({ storeId, ...createLocationDto }, req),
//     )
//     return this.handleMicroserviceResponse(response, "Location created successfully")
//   }

//   @Get("stores/:storeId/inventory/low-stock-alerts")
//   @ApiOperation({ summary: "Get low stock alerts" })
//   @ApiResponse({ status: 200, description: "Low stock alerts retrieved successfully" })
//   async getLowStockAlerts(@Param("storeId") storeId: string, @Req() req: any) {
//     const response = this.woocommerceClient.send("inventory.getLowStockAlerts", this.withUserId({ storeId }, req))
//     return this.handleMicroserviceResponse(response, "Low stock alerts retrieved successfully")
//   }

//   @Get("stores/:storeId/inventory/out-of-stock")
//   @ApiOperation({ summary: "Get out of stock products" })
//   @ApiResponse({ status: 200, description: "Out of stock products retrieved successfully" })
//   async getOutOfStockProducts(@Param("storeId") storeId: string, @Req() req: any) {
//     const response = this.woocommerceClient.send("inventory.getOutOfStockProducts", this.withUserId({ storeId }, req))
//     return this.handleMicroserviceResponse(response, "Out of stock products retrieved successfully")
//   }

//   // ==================== ORDERS ====================
//   @Post("stores/:storeId/orders/sync")
//   @ApiOperation({ summary: "Sync orders from WooCommerce" })
//   @ApiResponse({ status: 200, description: "Orders synced successfully" })
//   async syncOrders(@Param("storeId") storeId: string, @Req() req: any) {
//     const response = this.woocommerceClient.send("orders.sync", this.withUserId({ storeId }, req))
//     return this.handleMicroserviceResponse(response, "Orders synced successfully")
//   }

//   @Get("stores/:storeId/orders")
//   @ApiOperation({ summary: "Get all orders with full details" })
//   @ApiQuery({ name: "status", required: false, description: "Filter by order status" })
//   @ApiQuery({ name: "search", required: false, description: "Search orders by customer name/email" })
//   @ApiQuery({ name: "dateFrom", required: false, description: "Filter from date" })
//   @ApiQuery({ name: "dateTo", required: false, description: "Filter to date" })
//   @ApiResponse({ status: 200, description: "Orders retrieved successfully" })
//   async findAllOrders(
//     @Param("storeId") storeId: string,
//     @Query("status") status: string,
//     @Query("search") search: string,
//     @Query("dateFrom") dateFrom: string,
//     @Query("dateTo") dateTo: string,
//     @Req() req: any,
//   ) {
//     const response = this.woocommerceClient.send(
//       "orders.findAll",
//       this.withUserId({ storeId, status, search, dateFrom, dateTo }, req),
//     )
//     return this.handleMicroserviceResponse(response, "Orders retrieved successfully")
//   }

//   @Get("stores/:storeId/orders/:id")
//   @ApiOperation({ summary: "Get order by ID with full details" })
//   @ApiResponse({ status: 200, description: "Order retrieved successfully" })
//   async findOneOrder(@Param("storeId") storeId: string, @Param("id") id: string, @Req() req: any) {
//     const response = this.woocommerceClient.send("orders.findOne", this.withUserId({ id: +id, storeId }, req))
//     return this.handleMicroserviceResponse(response, "Order retrieved successfully")
//   }

//   @Patch("stores/:storeId/orders/:id")
//   @ApiOperation({ summary: "Update order" })
//   @ApiResponse({ status: 200, description: "Order updated successfully" })
//   async updateOrder(@Param("storeId") storeId: string, @Param("id") id: string, updateOrderDto: any, @Req() req: any) {
//     const response = this.woocommerceClient.send(
//       "orders.update",
//       this.withUserId({ id: +id, storeId, updateOrderDto }, req),
//     )
//     return this.handleMicroserviceResponse(response, "Order updated successfully")
//   }

//   @Get("stores/:storeId/orders/stats")
//   @ApiOperation({ summary: "Get order statistics" })
//   @ApiResponse({ status: 200, description: "Order statistics retrieved successfully" })
//   async getOrderStats(@Param("storeId") storeId: string, @Req() req: any) {
//     const response = this.woocommerceClient.send("orders.getStats", this.withUserId({ storeId }, req))
//     return this.handleMicroserviceResponse(response, "Order statistics retrieved successfully")
//   }

//   // ==================== CUSTOMERS ====================
//   @Post("stores/:storeId/customers/sync")
//   @ApiOperation({ summary: "Sync customers from WooCommerce" })
//   @ApiResponse({ status: 200, description: "Customers synced successfully" })
//   async syncCustomers(@Param("storeId") storeId: string, @Req() req: any) {
//     const response = this.woocommerceClient.send("customers.sync", this.withUserId({ storeId }, req))
//     return this.handleMicroserviceResponse(response, "Customers synced successfully")
//   }

//   @Get("stores/:storeId/customers")
//   @ApiOperation({ summary: "Get all customers with full profiles" })
//   @ApiQuery({ name: "search", required: false, description: "Search customers by name or email" })
//   @ApiQuery({ name: "segment", required: false, description: "Filter by customer segment" })
//   @ApiResponse({ status: 200, description: "Customers retrieved successfully" })
//   async findAllCustomers(
//     @Param("storeId") storeId: string,
//     @Query("search") search: string,
//     @Query("segment") segment: string,
//     @Req() req: any,
//   ) {
//     const response = this.woocommerceClient.send(
//       "customers.findAll",
//       this.withUserId({ storeId, search, segment }, req),
//     )
//     return this.handleMicroserviceResponse(response, "Customers retrieved successfully")
//   }

//   @Get("stores/:storeId/customers/:id")
//   @ApiOperation({ summary: "Get customer by ID with full profile and history" })
//   @ApiResponse({ status: 200, description: "Customer retrieved successfully" })
//   async findOneCustomer(@Param("id") id: string, @Param("storeId") storeId: string, @Req() req: any) {
//     const response = this.woocommerceClient.send("customers.findOne", this.withUserId({ id: +id, storeId }, req))
//     return this.handleMicroserviceResponse(response, "Customer retrieved successfully")
//   }

//   @Patch("stores/:storeId/customers/:id")
//   @ApiOperation({ summary: "Update customer profile" })
//   @ApiResponse({ status: 200, description: "Customer updated successfully" })
//   async updateCustomer(
//     @Param("id") id: string,
//     @Param("storeId") storeId: string,
//     updateCustomerDto: any,
//     @Req() req: any,
//   ) {
//     const response = this.woocommerceClient.send(
//       "customers.update",
//       this.withUserId({ id: +id, storeId, updateCustomerDto }, req),
//     )
//     return this.handleMicroserviceResponse(response, "Customer updated successfully")
//   }

//   @Get("stores/:storeId/customers/:id/orders")
//   @ApiOperation({ summary: "Get customer order history" })
//   @ApiResponse({ status: 200, description: "Customer orders retrieved successfully" })
//   async getCustomerOrders(@Param("id") id: string, @Param("storeId") storeId: string, @Req() req: any) {
//     const response = this.woocommerceClient.send(
//       "customers.getOrders",
//       this.withUserId({ customerId: +id, storeId }, req),
//     )
//     return this.handleMicroserviceResponse(response, "Customer orders retrieved successfully")
//   }

//   @Get("stores/:storeId/customers/stats")
//   @ApiOperation({ summary: "Get customer statistics" })
//   @ApiResponse({ status: 200, description: "Customer statistics retrieved successfully" })
//   async getCustomerStats(@Param("storeId") storeId: string, @Req() req: any) {
//     const response = this.woocommerceClient.send("customers.getStats", this.withUserId({ storeId }, req))
//     return this.handleMicroserviceResponse(response, "Customer statistics retrieved successfully")
//   }

//   // ==================== PAYMENTS ====================
//   @Get("stores/:storeId/payments")
//   @ApiOperation({ summary: "Get all payments" })
//   @ApiQuery({ name: "status", required: false, description: "Filter by payment status" })
//   @ApiQuery({ name: "method", required: false, description: "Filter by payment method" })
//   @ApiQuery({ name: "dateFrom", required: false, description: "Filter from date" })
//   @ApiQuery({ name: "dateTo", required: false, description: "Filter to date" })
//   @ApiResponse({ status: 200, description: "Payments retrieved successfully" })
//   async findAllPayments(
//     @Param("storeId") storeId: string,
//     @Query("status") status: string,
//     @Query("method") method: string,
//     @Query("dateFrom") dateFrom: string,
//     @Query("dateTo") dateTo: string,
//     @Req() req: any,
//   ) {
//     const response = this.woocommerceClient.send(
//       "payments.findAll",
//       this.withUserId({ storeId, status, method, dateFrom, dateTo }, req),
//     )
//     return this.handleMicroserviceResponse(response, "Payments retrieved successfully")
//   }

//   @Get("stores/:storeId/payments/:id")
//   @ApiOperation({ summary: "Get payment by ID" })
//   @ApiResponse({ status: 200, description: "Payment retrieved successfully" })
//   async findOnePayment(@Param("storeId") storeId: string, @Param("id") id: string, @Req() req: any) {
//     const response = this.woocommerceClient.send("payments.findOne", this.withUserId({ id: +id, storeId }, req))
//     return this.handleMicroserviceResponse(response, "Payment retrieved successfully")
//   }

//   @Post("stores/:storeId/payments/refund")
//   @ApiOperation({ summary: "Process payment refund" })
//   @ApiResponse({ status: 200, description: "Refund processed successfully" })
//   async processRefund(
//     @Param("storeId") storeId: string,
//     refundDto: {
//       paymentId: number
//       amount?: number
//       reason?: string
//       refundType: "full" | "partial"
//     },
//     @Req() req: any,
//   ) {
//     const response = this.woocommerceClient.send(
//       "payments.processRefund",
//       this.withUserId({ storeId, ...refundDto }, req),
//     )
//     return this.handleMicroserviceResponse(response, "Refund processed successfully")
//   }

//   @Get("stores/:storeId/payments/stats")
//   @ApiOperation({ summary: "Get payment statistics" })
//   @ApiResponse({ status: 200, description: "Payment statistics retrieved successfully" })
//   async getPaymentStats(@Param("storeId") storeId: string, @Req() req: any) {
//     const response = this.woocommerceClient.send("payments.getStats", this.withUserId({ storeId }, req))
//     return this.handleMicroserviceResponse(response, "Payment statistics retrieved successfully")
//   }

//   // ==================== SALES TRANSACTIONS ====================
//   @Get("stores/:storeId/sales/transactions")
//   @ApiOperation({ summary: "Get sales transactions" })
//   @ApiQuery({ name: "dateFrom", required: false, description: "Filter from date" })
//   @ApiQuery({ name: "dateTo", required: false, description: "Filter to date" })
//   @ApiQuery({ name: "transactionType", required: false, description: "Filter by transaction type" })
//   @ApiQuery({ name: "status", required: false, description: "Filter by status" })
//   @ApiResponse({ status: 200, description: "Sales transactions retrieved successfully" })
//   async getSalesTransactions(
//     @Param("storeId") storeId: string,
//     @Query("dateFrom") dateFrom: string,
//     @Query("dateTo") dateTo: string,
//     @Query("transactionType") transactionType: string,
//     @Query("status") status: string,
//     @Req() req: any,
//   ) {
//     const response = this.woocommerceClient.send(
//       "sales.getTransactions",
//       this.withUserId({ storeId, dateFrom, dateTo, transactionType, status }, req),
//     )
//     return this.handleMicroserviceResponse(response, "Sales transactions retrieved successfully")
//   }

//   @Get("stores/:storeId/sales/report")
//   @ApiOperation({ summary: "Get sales report" })
//   @ApiQuery({ name: "dateFrom", required: false, description: "Filter from date" })
//   @ApiQuery({ name: "dateTo", required: false, description: "Filter to date" })
//   @ApiQuery({ name: "groupBy", required: false, description: "Group by day/week/month" })
//   @ApiResponse({ status: 200, description: "Sales report retrieved successfully" })
//   async getSalesReport(
//     @Param("storeId") storeId: string,
//     @Query("dateFrom") dateFrom: string,
//     @Query("dateTo") dateTo: string,
//     @Query("groupBy") groupBy: "day" | "week" | "month",
//     @Req() req: any,
//   ) {
//     const response = this.woocommerceClient.send(
//       "sales.getSalesReport",
//       this.withUserId({ storeId, dateFrom, dateTo, groupBy }, req),
//     )
//     return this.handleMicroserviceResponse(response, "Sales report retrieved successfully")
//   }

//   @Get("stores/:storeId/sales/top-products")
//   @ApiOperation({ summary: "Get top selling products" })
//   @ApiQuery({ name: "dateFrom", required: false, description: "Filter from date" })
//   @ApiQuery({ name: "dateTo", required: false, description: "Filter to date" })
//   @ApiQuery({ name: "limit", required: false, description: "Number of products to return" })
//   @ApiResponse({ status: 200, description: "Top products retrieved successfully" })
//   async getTopProducts(
//     @Param("storeId") storeId: string,
//     @Query("dateFrom") dateFrom: string,
//     @Query("dateTo") dateTo: string,
//     @Query("limit") limit: string,
//     @Req() req: any,
//   ) {
//     const response = this.woocommerceClient.send(
//       "sales.getTopProducts",
//       this.withUserId({ storeId, dateFrom, dateTo, limit: limit ? +limit : 10 }, req),
//     )
//     return this.handleMicroserviceResponse(response, "Top products retrieved successfully")
//   }

//   @Get("stores/:storeId/sales/revenue-trends")
//   @ApiOperation({ summary: "Get revenue trends" })
//   @ApiQuery({ name: "period", required: false, description: "Period: 7d, 30d, 90d, 1y" })
//   @ApiResponse({ status: 200, description: "Revenue trends retrieved successfully" })
//   async getRevenueTrends(
//     @Param("storeId") storeId: string,
//     @Query("period") period: "7d" | "30d" | "90d" | "1y",
//     @Req() req: any,
//   ) {
//     const response = this.woocommerceClient.send("sales.getRevenueTrends", this.withUserId({ storeId, period }, req))
//     return this.handleMicroserviceResponse(response, "Revenue trends retrieved successfully")
//   }

//   // ==================== ANALYTICS ====================
//   @Get("stores/:storeId/analytics/dashboard")
//   @ApiOperation({ summary: "Get comprehensive dashboard statistics" })
//   @ApiResponse({ status: 200, description: "Dashboard statistics retrieved successfully" })
//   async getDashboardStats(@Param("storeId") storeId: string, @Req() req: any) {
//     const response = this.woocommerceClient.send("analytics.getDashboardStats", this.withUserId({ storeId }, req))
//     return this.handleMicroserviceResponse(response, "Dashboard statistics retrieved successfully")
//   }

//   @Get("stores/:storeId/analytics/customer-insights")
//   @ApiOperation({ summary: "Get customer insights and segmentation" })
//   @ApiResponse({ status: 200, description: "Customer insights retrieved successfully" })
//   async getCustomerInsights(@Param("storeId") storeId: string, @Req() req: any) {
//     const response = this.woocommerceClient.send("analytics.getCustomerInsights", this.withUserId({ storeId }, req))
//     return this.handleMicroserviceResponse(response, "Customer insights retrieved successfully")
//   }

//   // ==================== SYNC OPERATIONS ====================
//   @Post("stores/:storeId/sync")
//   @ApiOperation({ summary: "Sync all store data" })
//   @ApiResponse({ status: 200, description: "Store data synced successfully" })
//   async syncStore(@Param("storeId") storeId: string, syncStoreDto: any, @Req() req: any) {
//     const response = this.woocommerceClient.send(
//       "sync.syncStore",
//       this.withUserId(
//         {
//           storeId,
//           syncTypes: syncStoreDto.syncTypes || ["products", "orders", "customers", "payments"],
//         },
//         req,
//       ),
//     )
//     return this.handleMicroserviceResponse(response, "Store data synced successfully")
//   }

//   @Get("stores/:storeId/sync/logs")
//   @ApiOperation({ summary: "Get sync logs" })
//   @ApiQuery({ name: "limit", required: false, description: "Number of logs to retrieve" })
//   @ApiResponse({ status: 200, description: "Sync logs retrieved successfully" })
//   async getSyncLogs(@Param("storeId") storeId: string, @Query("limit") limit: string, @Req() req: any) {
//     const response = this.woocommerceClient.send(
//       "sync.getSyncLogs",
//       this.withUserId({ storeId, limit: limit ? +limit : 50 }, req),
//     )
//     return this.handleMicroserviceResponse(response, "Sync logs retrieved successfully")
//   }

//   // ==================== WEBHOOKS ====================
//   @Public()
//   @Post("stores/:storeId/webhooks/payment")
//   @ApiOperation({ summary: "Handle payment webhook" })
//   @ApiResponse({ status: 200, description: "Webhook processed successfully" })
//   async handlePaymentWebhook(@Param("storeId") storeId: string, webhookData: any) {
//     const response = this.woocommerceClient.send("payments.handleWebhook", { storeId, ...webhookData })
//     return this.handleMicroserviceResponse(response, "Webhook processed successfully")
//   }

//   @Public()
//   @Post("stores/:storeId/webhooks/order")
//   @ApiOperation({ summary: "Handle order webhook" })
//   @ApiResponse({ status: 200, description: "Webhook processed successfully" })
//   async handleOrderWebhook(@Param("storeId") storeId: string, webhookData: any) {
//     const response = this.woocommerceClient.send("orders.handleWebhook", { storeId, ...webhookData })
//     return this.handleMicroserviceResponse(response, "Webhook processed successfully")
//   }

// @Public()
// @Post("webhooks/product")
// async handleProductWebhook(
//   @Body() webhookData: any,
//   @Req() req: any,
// ) {
//   // WooCommerce sets the event type in the header
//   const topic = req.headers["x-wc-webhook-topic"] ?? "product.created";

//   const response = this.woocommerceClient.send(
//     "woocommerce.webhook.product",
//     this.withUserId(
//       {
//         topic,
//         payload: webhookData,
//       },
//       req, // attaches userId if present
//     ),
//   );

//   return this.handleMicroserviceResponse(response, "Webhook processed successfully");
// }

// }

import {
    Controller,
    Get,
    Post,
    Body,
    Patch,
    Param,
    Delete,
    HttpCode,
    HttpStatus,
    UseGuards,
    Query,
    HttpException,
    Req,
    Inject,
    Put,
    Logger
} from '@nestjs/common';
import type { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { Public } from './decorators/user.decorator';

@Controller()
@UseGuards(JwtAuthGuard)
export class WoocommerceGatewayController {
    //  private readonly logger = new Logger(WoocommerceService.name);

    constructor(
        @Inject('INTEGRATIONS_SERVICE') // This must match the name from ClientsModule.register()
        private readonly woocommerceClient: ClientProxy
    ) {}

    // Helper to format successful responses
    private successResponse(
        data: any,
        message: string = 'Operation completed successfully'
    ) {
        return {
            success: true,
            message,
            data,
            timestamp: new Date().toISOString()
        };
    }

    // Helper to format error responses
    private errorResponse(
        message: string,
        error?: any,
        statusCode: number = HttpStatus.INTERNAL_SERVER_ERROR
    ) {
        return {
            success: false,
            message,
            error,
            statusCode,
            timestamp: new Date().toISOString()
        };
    }

    // Helper to build payload with authorization and userId
    private withAuth(data: any = {}, req: any) {
        const userId = req.user?.id || req.user?.sub;
        if (!userId) {
            throw new HttpException(
                this.errorResponse(
                    'User ID not found in request',
                    'UNAUTHORIZED',
                    HttpStatus.UNAUTHORIZED
                ),
                HttpStatus.UNAUTHORIZED
            );
        }
        return {
            ...data,
            userId: userId.toString(),
            authorization: req.headers?.authorization
        };
    }

    // Helper to build payload with userId only (for authenticated requests)
    private withUserId(data: any = {}, req: any) {
        // Debug logging
        console.log('Request user object:', req.user);
        console.log('Available user properties:', Object.keys(req.user || {}));

        const userId = req.user?.id || req.user?.sub;
        if (!userId) {
            console.error('User ID not found. Request user:', req.user);
            throw new HttpException(
                this.errorResponse(
                    'User ID not found in request',
                    'UNAUTHORIZED',
                    HttpStatus.UNAUTHORIZED
                ),
                HttpStatus.UNAUTHORIZED
            );
        }

        console.log('Using userId:', userId, 'type:', typeof userId);
        return { ...data, userId: userId.toString() };
    }

    // Helper to handle microservice responses
    private async handleMicroserviceResponse(
        observable: any,
        successMessage: string = 'Operation completed successfully'
    ) {
        try {
            const response = (await firstValueFrom(observable)) as {
                error?: any;
                message?: string;
                statusCode?: number;
                success?: boolean;
                [key: string]: any;
            };

            if (response?.error || response?.success === false) {
                throw new HttpException(
                    this.errorResponse(
                        response.message || 'An error occurred',
                        response.error,
                        response.statusCode || HttpStatus.INTERNAL_SERVER_ERROR
                    ),
                    response.statusCode || HttpStatus.INTERNAL_SERVER_ERROR
                );
            }

            return this.successResponse(response, successMessage);
        } catch (error) {
            if (error instanceof HttpException) {
                throw error;
            }
            console.error('Microservice error:', error);
            throw new HttpException(
                this.errorResponse(
                    error.message || 'Internal server error',
                    'MICROSERVICE_ERROR',
                    HttpStatus.INTERNAL_SERVER_ERROR
                ),
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }

    // ==================== WOOCOMMERCE STORES ====================

    @Post('woocommerce')
    async createStore(@Req() req: any, @Body() createWoocommerceStoreDto: any) {
        const response = this.woocommerceClient.send(
            'woocommerce.create',
            this.withUserId(createWoocommerceStoreDto, req)
        );
        return this.handleMicroserviceResponse(
            response,
            'Store connected successfully'
        );
    }
    @Get('woocommerce/user/store')
    async findUserStore(@Req() req: any) {
        const response = this.woocommerceClient.send(
            'woocommerce.findOneByUser',
            this.withUserId({}, req)
        );
        return this.handleMicroserviceResponse(
            response,
            'Store retrieved successfully'
        );
    }

    @Get('woocommerce')
    async findAllStores(@Req() req: any) {
        const response = this.woocommerceClient.send(
            'woocommerce.findAllByUser',
            this.withUserId({}, req)
        );
        return this.handleMicroserviceResponse(
            response,
            'Stores retrieved successfully'
        );
    }

    // @Get("woocommerce/:id")
    // async findStore(@Req() req: any, @Param("id") id: string) {
    //   const response = this.woocommerceClient.send("woocommerce.findOne", this.withUserId({ id }, req))
    //   return this.handleMicroserviceResponse(response, "Store retrieved successfully")
    // }

    @Patch('woocommerce') // REMOVE :id parameter
    async updateStore(@Req() req: any, @Body() updateWoocommerceStoreDto: any) {
        try {
            const response = this.woocommerceClient.send(
                'woocommerce.update',
                this.withUserId(updateWoocommerceStoreDto, req)
            );
            return this.handleMicroserviceResponse(
                response,
                'Store updated successfully'
            );
        } catch (error) {
            console.error('❌ Gateway error updating store:', error);
            throw error;
        }
    }

    @Delete('woocommerce') // REMOVE :id parameter
    @HttpCode(HttpStatus.OK)
    async removeStore(@Req() req: any) {
        const response = this.woocommerceClient.send(
            'woocommerce.remove',
            this.withUserId({}, req)
        );
        return this.handleMicroserviceResponse(
            response,
            'Store removed successfully'
        );
    }
    @Post('woocommerce/test-connection')
    async testConnection(@Body() credentials: any) {
        const response = this.woocommerceClient.send(
            'woocommerce.testConnection',
            credentials
        );
        return this.handleMicroserviceResponse(
            response,
            'Connection test completed'
        );
    }

    // ==================== PRODUCT OPERATIONS ====================
    @Post('woocommerce/products/push')
    async pushProduct(@Req() req: any, @Body() body: any) {
        try {
            console.log('🔍 Full request body received:', body);
            console.log('🔍 Request user object:', req.user);

            // Get userId with validation
            const userId = req.user?.id || req.user?.sub;
            if (!userId) {
                throw new HttpException(
                    this.errorResponse(
                        'User ID not found in request',
                        'UNAUTHORIZED'
                    ),
                    HttpStatus.UNAUTHORIZED
                );
            }

            // Validate that we have some product data
            if (!body || Object.keys(body).length === 0) {
                throw new HttpException(
                    this.errorResponse(
                        'Product data is required in request body',
                        'VALIDATION_ERROR'
                    ),
                    HttpStatus.BAD_REQUEST
                );
            }

            // Use the entire body as productData
            const payload = {
                userId: userId.toString(),
                productData: body
            };

            console.log(
                '👉 Final payload before send:',
                JSON.stringify(payload, null, 2)
            );

            const response = this.woocommerceClient.send(
                'woocommerce.pushProduct',
                payload
            );
            return this.handleMicroserviceResponse(
                response,
                'Product pushed successfully'
            );
        } catch (error) {
            console.error('💥 Error in pushProduct gateway:', error);
            throw error;
        }
    }

    @Post('woocommerce/products/update/:woocommerceId')
    async updateProduct(
        @Req() req: any,
        @Param('woocommerceId') woocommerceId: string,
        @Body() productData: any
    ) {
        try {
            console.log('🔍 Full request body received:', productData);
            console.log('🔍 Request user object:', req.user);

            // Get userId with validation
            const userId = req.user?.id || req.user?.sub;
            if (!userId) {
                throw new HttpException(
                    this.errorResponse(
                        'User ID not found in request',
                        'UNAUTHORIZED'
                    ),
                    HttpStatus.UNAUTHORIZED
                );
            }

            // Validate product data
            if (!productData || Object.keys(productData).length === 0) {
                throw new HttpException(
                    this.errorResponse(
                        'Product data is required in request body',
                        'VALIDATION_ERROR'
                    ),
                    HttpStatus.BAD_REQUEST
                );
            }

            if (!woocommerceId) {
                throw new HttpException(
                    this.errorResponse(
                        'WooCommerce product ID is required in URL params',
                        'VALIDATION_ERROR'
                    ),
                    HttpStatus.BAD_REQUEST
                );
            }

            const payload = {
                userId: userId.toString(),
                woocommerceId,
                productData
            };

            console.log(
                '👉 Final payload before send:',
                JSON.stringify(payload, null, 2)
            );

            const response = this.woocommerceClient.send(
                'woocommerce.updateProduct',
                payload
            );
            return this.handleMicroserviceResponse(
                response,
                'Product updated successfully'
            );
        } catch (error) {
            console.error('💥 Error in updateProduct gateway:', error);
            throw error;
        }
    }

    @Post('woocommerce/products/bulk-push')
    async bulkPushProducts(
        @Req() req: any,
        @Body() data: { productIds: string[] }
    ) {
        try {
            console.log('🔍 Full request body received:', data);
            console.log('🔍 Request user object:', req.user);

            // Get userId with validation
            const userId = req.user?.id || req.user?.sub;
            if (!userId) {
                throw new HttpException(
                    this.errorResponse(
                        'User ID not found in request',
                        'UNAUTHORIZED'
                    ),
                    HttpStatus.UNAUTHORIZED
                );
            }

            // Validate productIds
            if (
                !data?.productIds ||
                !Array.isArray(data.productIds) ||
                data.productIds.length === 0
            ) {
                throw new HttpException(
                    this.errorResponse(
                        'At least one product ID is required',
                        'VALIDATION_ERROR'
                    ),
                    HttpStatus.BAD_REQUEST
                );
            }

            const payload = {
                userId: userId.toString(),
                productIds: data.productIds
            };

            console.log(
                '👉 Final payload before send:',
                JSON.stringify(payload, null, 2)
            );

            const response = this.woocommerceClient.send(
                'woocommerce.bulkPushProducts',
                payload
            );
            return this.handleMicroserviceResponse(
                response,
                'Bulk push completed successfully'
            );
        } catch (error) {
            console.error('💥 Error in bulkPushProducts gateway:', error);
            throw error;
        }
    }

    @Post('woocommerce/sync/stock')
    async syncStock(@Req() req: any, @Body() data?: { productIds?: string[] }) {
        try {
            console.log('🔍 Full request body received:', data);
            console.log('🔍 Request user object:', req.user);

            // Get userId with validation
            const userId = req.user?.id || req.user?.sub;
            if (!userId) {
                throw new HttpException(
                    this.errorResponse(
                        'User ID not found in request',
                        'UNAUTHORIZED'
                    ),
                    HttpStatus.UNAUTHORIZED
                );
            }

            const payload = {
                userId: userId.toString(),
                productIds: data?.productIds || []
            };

            console.log(
                '👉 Final payload before send:',
                JSON.stringify(payload, null, 2)
            );

            const response = this.woocommerceClient.send(
                'woocommerce.syncStock',
                payload
            );
            return this.handleMicroserviceResponse(
                response,
                'Stock sync completed successfully'
            );
        } catch (error) {
            console.error('💥 Error in syncStock gateway:', error);
            throw error;
        }
    }

    // ==================== WEBHOOK HANDLERS ====================

    @Post('woocommerce/webhook')
    @Public()
    async handleWebhook(
        @Body()
        webhookData: {
            storeId: string;
            userId?: string;
            topic?: string;
            payload: any;
        }
    ) {
        const response = this.woocommerceClient.send(
            'woocommerce.webhook',
            webhookData
        );
        return this.handleMicroserviceResponse(
            response,
            'Webhook processed successfully'
        );
    }

    @Post('woocommerce/webhook/product')
    @Public()
    async handleProductWebhook(
        @Body()
        webhookData: {
            storeId: string;
            userId?: string;
            topic?: string;
            payload?: any;
        }
    ) {
        const response = this.woocommerceClient.send(
            'woocommerce.webhook.product',
            webhookData
        );
        return this.handleMicroserviceResponse(
            response,
            'Product webhook processed successfully'
        );
    }

    // ==================== PRODUCT SYNC UTILITIES ====================

    @Get('woocommerce/products')
    async getProducts(@Req() req: any, @Query() params: any) {
        const response = this.woocommerceClient.send(
            'woocommerce.getProducts',
            this.withUserId({ params }, req)
        );
        return this.handleMicroserviceResponse(
            response,
            'Products retrieved successfully'
        );
    }

    @Get('woocommerce/products/:woocommerceId')
    async getProductById(
        @Req() req: any,
        @Param('woocommerceId') woocommerceId: string
    ) {
        const response = this.woocommerceClient.send(
            'woocommerce.getProductById',
            this.withUserId({ woocommerceId }, req)
        );
        return this.handleMicroserviceResponse(
            response,
            'Product retrieved successfully'
        );
    }

    @Delete('woocommerce/products/:woocommerceId')
    async deleteProduct(
        @Req() req: any,
        @Param('woocommerceId') woocommerceId: string,
        @Query('force') force?: boolean
    ) {
        const response = this.woocommerceClient.send(
            'woocommerce.deleteProduct',
            this.withUserId({ woocommerceId, force }, req)
        );
        return this.handleMicroserviceResponse(
            response,
            'Product deleted successfully'
        );
    }

    // ==================== CATEGORY OPERATIONS ====================

    @Get('woocommerce/categories')
    async getCategories(@Req() req: any, @Query() params: any) {
        const response = this.woocommerceClient.send(
            'woocommerce.getCategories',
            this.withUserId({ params }, req)
        );
        return this.handleMicroserviceResponse(
            response,
            'Categories retrieved successfully'
        );
    }

    @Post('woocommerce/categories')
    async createCategory(@Req() req: any, @Body() categoryData: any) {
        const response = this.woocommerceClient.send(
            'woocommerce.createCategory',
            this.withUserId({ categoryData }, req)
        );
        return this.handleMicroserviceResponse(
            response,
            'Category created successfully'
        );
    }
    // ==================== ORDER OPERATIONS ====================

    @Get('woocommerce/orders')
    async getOrders(@Req() req: any, @Query() params: any) {
        const payload = this.withUserId({ params }, req);

        // 🔍 Debug logs
        console.log('📦 Payload being sent to woocommerce.getOrders:');
        console.log(JSON.stringify(payload, null, 2));

        const response = this.woocommerceClient.send(
            'woocommerce.getOrders',
            payload
        );

        return this.handleMicroserviceResponse(
            response,
            'Orders retrieved successfully'
        );
    }

    @Get('woocommerce/orders/:orderId')
    async getOrderById(@Req() req: any, @Param('orderId') orderId: string) {
        const response = this.woocommerceClient.send(
            'woocommerce.getOrderById',
            this.withUserId({ orderId }, req)
        );
        return this.handleMicroserviceResponse(
            response,
            'Order retrieved successfully'
        );
    }

    @Get('woocommerce/orders/status/:status')
    async getOrdersByStatus(
        @Req() req: any,
        @Param('status') status: string,
        @Query() params: any
    ) {
        const response = this.woocommerceClient.send(
            'woocommerce.getOrdersByStatus',
            this.withUserId({ status, params }, req)
        );
        return this.handleMicroserviceResponse(
            response,
            `${status} orders retrieved successfully`
        );
    }

    // ==================== SALES & REPORTS ====================

    @Get('woocommerce/reports/sales')
    async getSalesReport(@Req() req: any, @Query() params: any) {
        const response = this.woocommerceClient.send(
            'woocommerce.getSalesReport',
            this.withUserId({ params }, req)
        );
        return this.handleMicroserviceResponse(
            response,
            'Sales report retrieved successfully'
        );
    }

    @Get('woocommerce/reports/top-sellers')
    async getTopSellers(@Req() req: any, @Query() params: any) {
        const response = this.woocommerceClient.send(
            'woocommerce.getTopSellers',
            this.withUserId({ params }, req)
        );
        return this.handleMicroserviceResponse(
            response,
            'Top sellers retrieved successfully'
        );
    }

    // ==================== STOCK REPORTS ====================

    @Get('woocommerce/reports/stock')
    async getStockReport(@Req() req: any) {
        const response = this.woocommerceClient.send(
            'woocommerce.getStockReport',
            this.withUserId({}, req)
        );
        return this.handleMicroserviceResponse(
            response,
            'Stock report retrieved successfully'
        );
    }

    @Get('woocommerce/reports/low-stock')
    async getLowStockProducts(
        @Req() req: any,
        @Query('threshold') threshold?: number
    ) {
        const response = this.woocommerceClient.send(
            'woocommerce.getLowStockProducts',
            this.withUserId({ threshold }, req)
        );
        return this.handleMicroserviceResponse(
            response,
            'Low stock products retrieved successfully'
        );
    }

    @Get('woocommerce/reports/out-of-stock')
    async getOutOfStockProducts(@Req() req: any) {
        const response = this.woocommerceClient.send(
            'woocommerce.getOutOfStockProducts',
            this.withUserId({}, req)
        );
        return this.handleMicroserviceResponse(
            response,
            'Out of stock products retrieved successfully'
        );
    }
}
