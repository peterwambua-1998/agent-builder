import { Controller, HttpStatus } from '@nestjs/common';
import { MessagePattern, RpcException } from '@nestjs/microservices';
import { SuppliersService } from './suppliers.service';
import { CreateProductSupplierDto } from './dto/create-product-supplier.dto';

@Controller()
export class SuppliersController {
    constructor(private readonly suppliersService: SuppliersService) {}

    @MessagePattern('smartpurchase.suppliers.create')
    async create(payload: any & { userId: string; authorization?: string }) {
        try {
            // Extract the userId and authorization from the flat payload
            const { userId, authorization, ...createSupplierDto } = payload;

            const result = await this.suppliersService.create(
                createSupplierDto,
                userId
            );
            return result;
        } catch (error) {
            // Transform service errors into proper RPC exceptions
            if (error.name === 'SequelizeValidationError') {
                throw new RpcException({
                    statusCode: HttpStatus.BAD_REQUEST,
                    message: `Validation failed: ${error.errors.map((e) => e.message).join(', ')}`
                });
            }

            if (error.name === 'SequelizeUniqueConstraintError') {
                throw new RpcException({
                    statusCode: HttpStatus.BAD_REQUEST,
                    message: 'Supplier with this information already exists'
                });
            }

            throw new RpcException({
                statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
                message: error.message || 'Failed to create supplier'
            });
        }
    }

    @MessagePattern('smartpurchase.suppliers.findAll')
    async findAll(payload: any & { userId: string; authorization?: string }) {
        try {
            // Extract the userId and authorization from the flat payload
            const { userId, authorization, ...rest } = payload;

            return await this.suppliersService.findAll(userId);
        } catch (error) {
            throw new RpcException({
                statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
                message: error.message || 'Failed to fetch suppliers'
            });
        }
    }

    @MessagePattern('smartpurchase.suppliers.findOne')
    async findOne(
        payload: any & { userId: string; authorization?: string; id: string }
    ) {
        try {
            // Extract the userId and authorization from the flat payload
            const { userId, authorization, id, ...rest } = payload;

            return await this.suppliersService.findOne(id, userId);
        } catch (error) {
            if (error.name === 'NotFoundException') {
                throw new RpcException({
                    statusCode: HttpStatus.NOT_FOUND,
                    message: error.message
                });
            }

            throw new RpcException({
                statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
                message: error.message || 'Failed to fetch supplier'
            });
        }
    }

    @MessagePattern('smartpurchase.suppliers.update')
    async update(
        payload: any & {
            userId: string;
            authorization?: string;
            id: string;
            [key: string]: any;
        }
    ) {
        try {
            // Extract the userId and authorization from the flat payload
            const { userId, authorization, id, ...updateData } = payload;

            return await this.suppliersService.update(id, updateData, userId);
        } catch (error) {
            if (error.name === 'NotFoundException') {
                throw new RpcException({
                    statusCode: HttpStatus.NOT_FOUND,
                    message: error.message
                });
            }

            if (error.name === 'SequelizeValidationError') {
                throw new RpcException({
                    statusCode: HttpStatus.BAD_REQUEST,
                    message: `Validation failed: ${error.errors.map((e) => e.message).join(', ')}`
                });
            }

            throw new RpcException({
                statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
                message: error.message || 'Failed to update supplier'
            });
        }
    }

    @MessagePattern('smartpurchase.suppliers.delete')
    async remove(
        payload: any & { userId: string; authorization?: string; id: string }
    ) {
        try {
            // Extract the userId and authorization from the flat payload
            const { userId, authorization, id, ...rest } = payload;

            await this.suppliersService.remove(id, userId);
            return { message: 'Supplier deleted successfully' };
        } catch (error) {
            if (error.name === 'NotFoundException') {
                throw new RpcException({
                    statusCode: HttpStatus.NOT_FOUND,
                    message: error.message
                });
            }

            throw new RpcException({
                statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
                message: error.message || 'Failed to delete supplier'
            });
        }
    }

    @MessagePattern('smartpurchase.suppliers.addProductSupplier')
    async addProductSupplier(
        payload: any & { userId: string; authorization?: string }
    ) {
        try {
            // Extract the userId and authorization from the flat payload
            const { userId, authorization, ...createProductSupplierDto } =
                payload;

            return await this.suppliersService.addProductSupplier(
                createProductSupplierDto,
                userId
            );
        } catch (error) {
            if (error.message?.includes('not found')) {
                throw new RpcException({
                    statusCode: HttpStatus.NOT_FOUND,
                    message: error.message
                });
            }

            if (error.name === 'SequelizeValidationError') {
                throw new RpcException({
                    statusCode: HttpStatus.BAD_REQUEST,
                    message: `Validation failed: ${error.errors.map((e) => e.message).join(', ')}`
                });
            }

            throw new RpcException({
                statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
                message:
                    error.message || 'Failed to add product supplier mapping'
            });
        }
    }

    @MessagePattern('smartpurchase.suppliers.getAllProductSuppliers')
    async getAllProductSuppliers(
        payload: any & {
            userId: string;
            authorization?: string;
            supplier_id?: string;
            projectId: string;
        }
    ) {
        try {
            // Extract the userId, authorization, and other params from the flat payload
            const { userId, authorization, supplier_id, projectId, ...rest } =
                payload;

            return await this.suppliersService.getAllProductSuppliers(
                userId,
                supplier_id
            );
        } catch (error) {
            // Handle different types of errors appropriately
            if (error.message?.includes('not found')) {
                throw new RpcException({
                    statusCode: HttpStatus.NOT_FOUND,
                    message: error.message
                });
            }

            if (error.name === 'SequelizeValidationError') {
                throw new RpcException({
                    statusCode: HttpStatus.BAD_REQUEST,
                    message: `Validation failed: ${error.errors.map((e) => e.message).join(', ')}`
                });
            }

            throw new RpcException({
                statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
                message:
                    error.message || 'Failed to fetch all product suppliers'
            });
        }
    }

    // Message Patterns (Add these to your existing controller)

    @MessagePattern('smartpurchase.suppliers.getProductSupplierById')
    async getProductSupplierById(
        payload: any & {
            userId: string;
            authorization?: string;
            id: string;
            projectId: string;
        }
    ) {
        try {
            const { userId, authorization, id, projectId, ...rest } = payload;

            return await this.suppliersService.getProductSupplierById(
                id,
                userId
            );
        } catch (error) {
            if (error.message?.includes('not found')) {
                throw new RpcException({
                    statusCode: HttpStatus.NOT_FOUND,
                    message: error.message
                });
            }

            throw new RpcException({
                statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
                message: error.message || 'Failed to fetch product supplier'
            });
        }
    }

    @MessagePattern('smartpurchase.suppliers.updateProductSupplier')
    async updateProductSupplier(
        payload: any & {
            userId: string;
            authorization?: string;
            id: string;
            updateData: Partial<CreateProductSupplierDto>;
            projectId: string;
        }
    ) {
        try {
            const {
                userId,
                authorization,
                id,
                updateData,
                projectId,
                ...rest
            } = payload;

            return await this.suppliersService.updateProductSupplier(
                id,
                updateData,
                userId
            );
        } catch (error) {
            if (error.message?.includes('not found')) {
                throw new RpcException({
                    statusCode: HttpStatus.NOT_FOUND,
                    message: error.message
                });
            }

            if (error.name === 'SequelizeValidationError') {
                throw new RpcException({
                    statusCode: HttpStatus.BAD_REQUEST,
                    message: `Validation failed: ${error.errors.map((e) => e.message).join(', ')}`
                });
            }

            if (
                error.message?.includes('Validation failed') ||
                error.message?.includes('required')
            ) {
                throw new RpcException({
                    statusCode: HttpStatus.BAD_REQUEST,
                    message: error.message
                });
            }

            throw new RpcException({
                statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
                message: error.message || 'Failed to update product supplier'
            });
        }
    }

    @MessagePattern('smartpurchase.suppliers.deleteProductSupplier')
    async deleteProductSupplier(
        payload: any & {
            userId: string;
            authorization?: string;
            id: string;
            projectId: string;
        }
    ) {
        try {
            const { userId, authorization, id, projectId, ...rest } = payload;

            return await this.suppliersService.deleteProductSupplier(
                id,
                userId
            );
        } catch (error) {
            if (error.message?.includes('not found')) {
                throw new RpcException({
                    statusCode: HttpStatus.NOT_FOUND,
                    message: error.message
                });
            }

            if (error.message?.includes('referenced by other records')) {
                throw new RpcException({
                    statusCode: HttpStatus.BAD_REQUEST,
                    message: error.message
                });
            }

            throw new RpcException({
                statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
                message: error.message || 'Failed to delete product supplier'
            });
        }
    }

    @MessagePattern('smartpurchase.suppliers.getProductSuppliers')
    async getProductSuppliers(
        payload: any & {
            userId: string;
            authorization?: string;
            product_id: string;
        }
    ) {
        try {
            // Extract the userId and authorization from the flat payload
            const { userId, authorization, product_id, ...rest } = payload;

            return await this.suppliersService.getProductSuppliers(
                product_id,
                userId
            );
        } catch (error) {
            throw new RpcException({
                statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
                message: error.message || 'Failed to fetch product suppliers'
            });
        }
    }
}
