import { Controller } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { ReturnsService } from './returns.service';
import type { CreateReturnDto } from './dto/create-return.dto';

@Controller()
export class ReturnsController {
    constructor(private readonly returnsService: ReturnsService) {}

    @MessagePattern('crm.orders.returns.create')
    async createReturn(data: {
        orderId: string;
        createReturnDto: CreateReturnDto;
        userId: string;
    }) {
        try {
            const returnRecord = await this.returnsService.createReturn(
                data.orderId,
                data.createReturnDto,
                data.userId
            );
            return {
                success: true,
                message: `Return ${returnRecord.returnNumber} created successfully. ${returnRecord.returnItems.length} items will be returned to inventory.`,
                data: { return: returnRecord },
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            return {
                success: false,
                message: `Failed to create return for order ${data.orderId}`,
                error: error.message,
                timestamp: new Date().toISOString()
            };
        }
    }

    @MessagePattern('crm.orders.returns.findForOrder')
    async findReturnsForOrder(data: { orderId: string }) {
        try {
            const returns = await this.returnsService.findReturnsForOrder(
                data.orderId
            );
            const totalItems = returns.reduce(
                (sum, ret) => sum + ret.returnItems.length,
                0
            );

            return {
                success: true,
                message: `Retrieved ${returns.length} returns for order (${totalItems} total items returned)`,
                data: {
                    returns,
                    summary: {
                        returnCount: returns.length,
                        totalItemsReturned: totalItems
                    }
                },
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            return {
                success: false,
                message: `Failed to retrieve returns for order ${data.orderId}`,
                error: error.message,
                timestamp: new Date().toISOString()
            };
        }
    }

    @MessagePattern('crm.orders.returns.findAll')
    async findAllReturns(data: { projectId: string; userId: string }) {
        try {
            const returns = await this.returnsService.findAllReturns(
                data.projectId,
                data.userId
            );
            const totalItems = returns.reduce(
                (sum, ret) => sum + ret.returnItems.length,
                0
            );

            return {
                success: true,
                message: `Retrieved ${returns.length} returns (${totalItems} total items returned)`,
                data: {
                    returns,
                    summary: {
                        returnCount: returns.length,
                        totalItemsReturned: totalItems
                    }
                },
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            return {
                success: false,
                message: `Failed to retrieve returns for project ${data.projectId}`,
                error: error.message,
                timestamp: new Date().toISOString()
            };
        }
    }

    @MessagePattern('crm.orders.returns.findById')
    async findReturnById(data: { returnId: string }) {
        try {
            const returnRecord = await this.returnsService.findReturnById(
                data.returnId
            );

            return {
                success: true,
                message: `Retrieved return ${returnRecord.returnNumber}`,
                data: {
                    return: returnRecord
                },
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            return {
                success: false,
                message: `Failed to retrieve return ${data.returnId}`,
                error: error.message,
                timestamp: new Date().toISOString()
            };
        }
    }

    @MessagePattern('crm.orders.returns.approve')
    async approveReturn(data: { returnId: string; userId: string }) {
        try {
            const returnRecord = await this.returnsService.approveReturn(
                data.returnId,
                data.userId
            );

            return {
                success: true,
                message: `Return ${returnRecord.returnNumber} approved successfully. ${returnRecord.returnItems.length} items returned to inventory.`,
                data: {
                    return: returnRecord
                },
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            return {
                success: false,
                message: `Failed to approve return ${data.returnId}`,
                error: error.message,
                timestamp: new Date().toISOString()
            };
        }
    }

    @MessagePattern('crm.orders.returns.reject')
    async rejectReturn(data: {
        returnId: string;
        userId: string;
        rejectionReason?: string;
    }) {
        try {
            const returnRecord = await this.returnsService.rejectReturn(
                data.returnId,
                data.userId,
                data.rejectionReason
            );

            return {
                success: true,
                message: `Return ${returnRecord.returnNumber} rejected successfully.`,
                data: {
                    return: returnRecord
                },
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            return {
                success: false,
                message: `Failed to reject return ${data.returnId}`,
                error: error.message,
                timestamp: new Date().toISOString()
            };
        }
    }
}
