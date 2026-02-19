import {
    Controller,
    Get,
    Post,
    Put,
    Delete,
    Body,
    Param,
    Inject,
    ParseUUIDPipe,
    UseGuards,
    Headers,
    BadRequestException,
    UsePipes,
    ValidationPipe,
    Query
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { UserId } from './decorators/user.decorator';
import {
    CreateSalesTaxDto,
    CreatePODiscountDto,
    UpdatePODiscountDto,
    CreatePOShippingDto,
    UpdatePOShippingDto,
    CreatePOTaxDto,
    UpdatePOTaxDto,
    CreateSalesDiscountDto,
    UpdateSalesDiscountDto,
    CreateSalesShippingDto,
    UpdateSalesShippingDto,
    UpdateSalesTaxDto
} from 'apps/admin/src/sales-po-config';
import { auth } from 'google-auth-library';
import { string } from 'zod';

// Import DTOs

@Controller('po-sales')
@UseGuards(JwtAuthGuard)
export class POSalesGatewayController {
    constructor(@Inject('ADMIN_SERVICE') private adminClient: ClientProxy) {}

    private withAuth(data: any = {}, authorization?: string, userId?: string) {
        return { ...data, authorization, userId };
    }

    private validateRequiredParams(userId?: string, projectId?: string) {
        if (!userId) {
            throw new BadRequestException('User ID is required');
        }
    }

    // ==================== PO DISCOUNT ENDPOINTS ====================

    @Post('po/discounts')
    @UsePipes(new ValidationPipe({ transform: true }))
    async createPODiscount(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() createPODiscountDto: CreatePODiscountDto
    ) {
        this.validateRequiredParams(userId);
        return firstValueFrom(
            this.adminClient.send(
                'po.discount.create',
                this.withAuth({ ...createPODiscountDto }, auth, userId)
            )
        );
    }

    @Get('po/discounts')
    async findAllPODiscounts(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Query('projectId') projectId: string
    ) {
        this.validateRequiredParams(userId, projectId);
        return firstValueFrom(
            this.adminClient.send(
                'po.discount.findAll',
                this.withAuth({ projectId }, auth, userId)
            )
        );
    }

    @Get('po/discounts/:id')
    async findOnePODiscount(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Param('id', ParseUUIDPipe) id: string
    ) {
        this.validateRequiredParams(userId);
        return firstValueFrom(
            this.adminClient.send(
                'po.discount.findOne',
                this.withAuth({ id }, auth, userId)
            )
        );
    }

    @Put('po/discounts/:id')
    @UsePipes(new ValidationPipe({ transform: true }))
    async updatePODiscount(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Param('id', ParseUUIDPipe) id: string,
        @Body() updatePODiscountDto: UpdatePODiscountDto
    ) {
        this.validateRequiredParams(userId);
        return firstValueFrom(
            this.adminClient.send(
                'po.discount.update',
                this.withAuth({ id, ...updatePODiscountDto }, auth, userId)
            )
        );
    }

    @Delete('po/discounts/:id')
    async deletePODiscount(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Param('id', ParseUUIDPipe) id: string,
        @Query('projectId') projectId: string
    ) {
        this.validateRequiredParams(userId, projectId);
        return firstValueFrom(
            this.adminClient.send(
                'po.discount.delete',
                this.withAuth({ id, projectId }, auth, userId)
            )
        );
    }

    // ==================== PO SHIPPING ENDPOINTS ====================

    @Post('po/shipping')
    @UsePipes(new ValidationPipe({ transform: true }))
    async createPOShipping(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() createPOShippingDto: CreatePOShippingDto
    ) {
        this.validateRequiredParams(userId);
        return firstValueFrom(
            this.adminClient.send(
                'po.shipping.create',
                this.withAuth({ ...createPOShippingDto }, auth, userId)
            )
        );
    }

    @Get('po/shipping')
    async findAllPOShipping(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Query('projectId') projectId: string
    ) {
        this.validateRequiredParams(userId, projectId);
        return firstValueFrom(
            this.adminClient.send(
                'po.shipping.findAll',
                this.withAuth({ projectId }, auth, userId)
            )
        );
    }

    @Get('po/shipping/:id')
    async findOnePOShipping(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Param('id', ParseUUIDPipe) id: string
    ) {
        this.validateRequiredParams(userId);
        return firstValueFrom(
            this.adminClient.send(
                'po.shipping.findOne',
                this.withAuth({ id }, auth, userId)
            )
        );
    }

    @Put('po/shipping/:id')
    @UsePipes(new ValidationPipe({ transform: true }))
    async updatePOShipping(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Param('id', ParseUUIDPipe) id: string,
        @Body() updatePOShippingDto: UpdatePOShippingDto
    ) {
        this.validateRequiredParams(userId);
        return firstValueFrom(
            this.adminClient.send(
                'po.shipping.update',
                this.withAuth({ id, ...updatePOShippingDto }, auth, userId)
            )
        );
    }

    @Delete('po/shipping/:id')
    async deletePOShipping(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Param('id', ParseUUIDPipe) id: string,
        @Query('projectId') projectId: string
    ) {
        this.validateRequiredParams(userId, projectId);
        return firstValueFrom(
            this.adminClient.send(
                'po.shipping.delete',
                this.withAuth({ id, projectId }, auth, userId)
            )
        );
    }

    // ==================== PO TAX ENDPOINTS ====================

    @Post('po/taxes')
    @UsePipes(new ValidationPipe({ transform: true }))
    async createPOTax(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() createPOTaxDto: CreatePOTaxDto
    ) {
        this.validateRequiredParams(userId);
        return firstValueFrom(
            this.adminClient.send(
                'po.tax.create',
                this.withAuth({ ...createPOTaxDto }, auth, userId)
            )
        );
    }

    @Get('po/taxes')
    async findAllPOTaxes(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Query('projectId') projectId: string
    ) {
        this.validateRequiredParams(userId, projectId);
        return firstValueFrom(
            this.adminClient.send(
                'po.tax.findAll',
                this.withAuth({ projectId }, auth, userId)
            )
        );
    }

    @Get('po/taxes/:id')
    async findOnePOTax(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Param('id', ParseUUIDPipe) id: string
    ) {
        this.validateRequiredParams(userId);
        return firstValueFrom(
            this.adminClient.send(
                'po.tax.findOne',
                this.withAuth({ id }, auth, userId)
            )
        );
    }

    @Put('po/taxes/:id')
    @UsePipes(new ValidationPipe({ transform: true }))
    async updatePOTax(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Param('id', ParseUUIDPipe) id: string,
        @Body() updatePOTaxDto: UpdatePOTaxDto
    ) {
        this.validateRequiredParams(userId);
        return firstValueFrom(
            this.adminClient.send(
                'po.tax.update',
                this.withAuth({ id, ...updatePOTaxDto }, auth, userId)
            )
        );
    }

    @Delete('po/taxes/:id')
    async deletePOTax(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Param('id', ParseUUIDPipe) id: string,
        @Query('projectId') projectId: string
    ) {
        this.validateRequiredParams(userId, projectId);
        return firstValueFrom(
            this.adminClient.send(
                'po.tax.delete',
                this.withAuth({ id, projectId }, auth, userId)
            )
        );
    }

    // ==================== SALES DISCOUNT ENDPOINTS ====================

    @Post('sales/discounts')
    @UsePipes(new ValidationPipe({ transform: true }))
    async createSalesDiscount(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() createSalesDiscountDto: CreateSalesDiscountDto
    ) {
        this.validateRequiredParams(userId);
        return firstValueFrom(
            this.adminClient.send(
                'sales.discount.create',
                this.withAuth({ ...createSalesDiscountDto }, auth, userId)
            )
        );
    }

    @Get('sales/discounts')
    async findAllSalesDiscounts(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Query('projectId') projectId: string
    ) {
        this.validateRequiredParams(userId, projectId);
        return firstValueFrom(
            this.adminClient.send(
                'sales.discount.findAll',
                this.withAuth({ projectId }, auth, userId)
            )
        );
    }

    @Get('sales/discounts/:id')
    async findOneSalesDiscount(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Param('id', ParseUUIDPipe) id: string
    ) {
        this.validateRequiredParams(userId);
        return firstValueFrom(
            this.adminClient.send(
                'sales.discount.findOne',
                this.withAuth({ id }, auth, userId)
            )
        );
    }

    @Put('sales/discounts/:id')
    @UsePipes(new ValidationPipe({ transform: true }))
    async updateSalesDiscount(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Param('id', ParseUUIDPipe) id: string,
        @Body() updateSalesDiscountDto: UpdateSalesDiscountDto
    ) {
        this.validateRequiredParams(userId);
        return firstValueFrom(
            this.adminClient.send(
                'sales.discount.update',
                this.withAuth({ id, ...updateSalesDiscountDto }, auth, userId)
            )
        );
    }

    @Delete('sales/discounts/:id')
    async deleteSalesDiscount(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Param('id', ParseUUIDPipe) id: string,
        @Query('projectId') projectId: string
    ) {
        this.validateRequiredParams(userId, projectId);
        return firstValueFrom(
            this.adminClient.send(
                'sales.discount.delete',
                this.withAuth({ id, projectId }, auth, userId)
            )
        );
    }

    // ==================== SALES SHIPPING ENDPOINTS ====================

    @Post('sales/shipping')
    @UsePipes(new ValidationPipe({ transform: true }))
    async createSalesShipping(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() createSalesShippingDto: CreateSalesShippingDto
    ) {
        this.validateRequiredParams(userId);
        return firstValueFrom(
            this.adminClient.send(
                'sales.shipping.create',
                this.withAuth({ ...createSalesShippingDto }, auth, userId)
            )
        );
    }

    @Get('sales/shipping')
    async findAllSalesShipping(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Query('projectId') projectId: string
    ) {
        this.validateRequiredParams(userId, projectId);
        return firstValueFrom(
            this.adminClient.send(
                'sales.shipping.findAll',
                this.withAuth({ projectId }, auth, userId)
            )
        );
    }

    @Get('sales/shipping/:id')
    async findOneSalesShipping(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Param('id', ParseUUIDPipe) id: string
    ) {
        this.validateRequiredParams(userId);
        return firstValueFrom(
            this.adminClient.send(
                'sales.shipping.findOne',
                this.withAuth({ id }, auth, userId)
            )
        );
    }

    @Put('sales/shipping/:id')
    @UsePipes(new ValidationPipe({ transform: true }))
    async updateSalesShipping(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Param('id', ParseUUIDPipe) id: string,
        @Body() updateSalesShippingDto: UpdateSalesShippingDto
    ) {
        this.validateRequiredParams(userId);
        return firstValueFrom(
            this.adminClient.send(
                'sales.shipping.update',
                this.withAuth({ id, ...updateSalesShippingDto }, auth, userId)
            )
        );
    }

    @Delete('sales/shipping/:id')
    async deleteSalesShipping(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Param('id', ParseUUIDPipe) id: string,
        @Query('projectId') projectId: string
    ) {
        this.validateRequiredParams(userId, projectId);
        return firstValueFrom(
            this.adminClient.send(
                'sales.shipping.delete',
                this.withAuth({ id, projectId }, auth, userId)
            )
        );
    }

    // ==================== SALES TAX ENDPOINTS ====================

    @Post('sales/taxes')
    @UsePipes(new ValidationPipe({ transform: true }))
    async createSalesTax(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() createSalesTaxDto: CreateSalesTaxDto
    ) {
        this.validateRequiredParams(userId);
        return firstValueFrom(
            this.adminClient.send(
                'sales.tax.create',
                this.withAuth({ ...createSalesTaxDto }, auth, userId)
            )
        );
    }

    @Get('sales/taxes')
    async findAllSalesTaxes(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Query('projectId') projectId: string
    ) {
        this.validateRequiredParams(userId, projectId);
        return firstValueFrom(
            this.adminClient.send(
                'sales.tax.findAll',
                this.withAuth({ projectId }, auth, userId)
            )
        );
    }

    @Get('sales/taxes/:id')
    async findOneSalesTax(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Param('id', ParseUUIDPipe) id: string
    ) {
        this.validateRequiredParams(userId);
        return firstValueFrom(
            this.adminClient.send(
                'sales.tax.findOne',
                this.withAuth({ id }, auth, userId)
            )
        );
    }

    @Put('sales/taxes/:id')
    @UsePipes(new ValidationPipe({ transform: true }))
    async updateSalesTax(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Param('id', ParseUUIDPipe) id: string,
        @Body() updateSalesTaxDto: UpdateSalesTaxDto
    ) {
        this.validateRequiredParams(userId);
        return firstValueFrom(
            this.adminClient.send(
                'sales.tax.update',
                this.withAuth({ id, ...updateSalesTaxDto }, auth, userId)
            )
        );
    }

    @Delete('sales/taxes/:id')
    async deleteSalesTax(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Param('id', ParseUUIDPipe) id: string,
        @Query('projectId') projectId: string
    ) {
        this.validateRequiredParams(userId, projectId);
        return firstValueFrom(
            this.adminClient.send(
                'sales.tax.delete',
                this.withAuth({ id, projectId }, auth, userId)
            )
        );
    }
}
