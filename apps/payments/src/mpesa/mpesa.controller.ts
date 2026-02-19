import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { MpesaService } from './mpesa.service';
import { SetupMpesaDto } from './dto/setup-mpesa.dto';
import { InitiateSTKPushDto } from './dto/initiate-stk-push.dto';

@Controller()
export class MpesaController {
    constructor(private readonly mpesaService: MpesaService) {}

    @MessagePattern('mpesa.setup')
    async setupMpesa(
        @Payload()
        payload: {
            userId: string;
            projectId: string;
            setupMpesaDto: SetupMpesaDto;
        }
    ) {
        const { userId, projectId, setupMpesaDto } = payload;
        console.log('payload', payload);
        const data = await this.mpesaService.setupMpesa(
            userId,
            projectId,
            setupMpesaDto
        );
        return {
            status: 'success',
            message: 'M-Pesa configuration updated successfully',
            data
        };
    }

    @MessagePattern('mpesa.getConfig')
    async getMpesaConfig(
        @Payload() payload: { userId: string; projectId: string }
    ) {
        const { userId, projectId } = payload;
        const data = await this.mpesaService.getMpesaConfigs(userId, projectId);
        return {
            success: true,
            data
        };
    }

    @MessagePattern('mpesa.initiateSTKPush')
    async initiateSTKPush(
        @Payload()
        payload: {
            userId: string;
            projectId: string;
            initiateSTKPushDto: InitiateSTKPushDto;
        }
    ) {
        const { userId, projectId, initiateSTKPushDto } = payload;
        const data = await this.mpesaService.initiateSTKPush(
            userId,
            projectId,
            initiateSTKPushDto
        );
        return {
            status: 'success',
            message: data.message,
            data: {
                paymentId: data.paymentId,
                checkoutRequestId: data.checkoutRequestId,
                merchantRequestId: data.merchantRequestId
            }
        };
    }

    @MessagePattern('mpesa.handleStkCallback')
    async handleStkCallback(
        @Payload()
        payload: {
            userId: string;
            paymentId: string;
            callbackData: any;
        }
    ) {
        const { userId, paymentId, callbackData } = payload;
        return await this.mpesaService.handleStkCallback(
            userId,
            paymentId,
            callbackData
        );
    }

    @MessagePattern('mpesa.checkStkStatus')
    async checkStkStatus(
        @Payload() payload: { userId: string; paymentId: string }
    ) {
        const { userId, paymentId } = payload;
        return await this.mpesaService.checkStkStatus(userId, paymentId);
    }
@MessagePattern('mpesa.updateConfig')
async updateMpesaConfig(
    @Payload()
    payload: {
        userId: string;
        projectId: string;
        accountId: string;
        setupMpesaDto: SetupMpesaDto;
    }
) {
    const { userId, projectId, accountId, setupMpesaDto } = payload;
    const data = await this.mpesaService.updateMpesaConfig(
        userId,
        projectId,
        accountId,
        setupMpesaDto
    );
    return {
        status: 'success',
        message: 'M-Pesa configuration updated successfully',
        data
    };
}
@MessagePattern('mpesa.deleteConfig')
async deleteMpesa(
    @Payload()
    payload: {
        userId: string;
        projectId: string;
        accountId: string;
    }
) {
    const { userId, projectId, accountId } = payload;
    const data = await this.mpesaService.deleteMpesaConfig(
        userId,
        projectId,
        accountId
    );
    return {
        status: 'success',
        message: 'M-Pesa account deleted successfully',
        data
    };
}
}
