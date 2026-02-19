import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { PaypalService } from './paypal.service';
import { InitiatePaypalPaymentDto } from './dto/initiate-payment.dto';
import { SetupPaypalDto } from './dto/setup-paypal.dto';

@Controller()
export class PaypalController {
    constructor(private readonly paypalService: PaypalService) { }

    @MessagePattern('paypal.setup')
    async setupPaypalMicroservice(payload: {
        userId: string;
        projectId: string;
        setupPaypalDto: SetupPaypalDto;
    }) {
        try {
            const { userId, projectId, setupPaypalDto } = payload;
            const data = await this.paypalService.setupPaypal(
                userId,
                projectId,
                setupPaypalDto
            );
            return {
                status: 'success',
                message: 'PayPal configuration updated successfully',
                data
            };
        } catch (error: any) {
            console.error('💥 paypal.setup microservice error:', error);
            return {
                status: 'error',
                message: error.message || 'Internal server error',
                error: error.response?.data || error.message
            };
        }
    }

    @MessagePattern('paypal.getConfig')
    async getPaypalConfigMicroservice(payload: {
        userId: string;
        projectId: string;
    }) {
        try {
            const { userId, projectId } = payload;
            const data = await this.paypalService.getPaypalConfigs(
                userId,
                projectId
            );


            console.log('paypal data', JSON.stringify(data, null, 2))
            return {
                success: true,
                status: 'success', // Changed from 'success: true' for consistency
                data
            };
        } catch (error: any) {
            console.error('💥 paypal.getConfig microservice error:', error);
            return {
                success: false,
                status: 'error',
                message: error.message || 'Internal server error',
                error: error.response?.data || error.message
            };
        }
    }

    @MessagePattern('paypal.initiatePayment')
    async initiatePaymentMicroservice(payload: {
        userId: string;
        projectId: string;
        initiatePaymentDto: InitiatePaypalPaymentDto;
    }) {
        try {
            const { userId, projectId, initiatePaymentDto } = payload;
            const data = await this.paypalService.initiatePayment(
                userId,
                projectId,
                initiatePaymentDto
            );
            return {
                status: 'success',
                message: 'Payment initiated successfully',
                data
            };
        } catch (error: any) {
            console.error(
                '💥 paypal.initiatePayment microservice error:',
                error
            );
            return {
                status: 'error',
                message: error.message || 'Internal server error',
                error: error.response?.data || error.message
            };
        }
    }

    @MessagePattern('paypal.handleWebhook')
    async handleWebhookMicroservice(payload: {
        userId: string;
        paymentId: string;
        headers: any;
        rawBody: string;
    }) {
        try {
            const { userId, paymentId, headers, rawBody } = payload;
            await this.paypalService.handleWebhook(
                userId,
                paymentId,
                headers,
                rawBody
            );
            return {
                status: 'success',
                message: 'Webhook processed successfully'
            };
        } catch (error: any) {
            console.error('💥 paypal.handleWebhook microservice error:', error);
            return {
                status: 'error',
                message: error.message || 'Internal server error',
                error: error.response?.data || error.message
            };
        }
    }

    @MessagePattern('paypal.capturePayment')
    async capturePaymentMicroservice(payload: {
        userId: string;
        paymentId: string;
    }) {
        try {
            const { userId, paymentId } = payload;
            const data = await this.paypalService.capturePayment(
                userId,
                paymentId
            );
            return {
                status: 'success',
                message: 'Payment captured successfully',
                data
            };
        } catch (error: any) {
            console.error(
                '💥 paypal.capturePayment microservice error:',
                error
            );
            return {
                status: 'error',
                message: error.message || 'Internal server error',
                error: error.response?.data || error.message
            };
        }
    }

    @MessagePattern('paypal.verifyOrder')
    async verifyOrderMicroservice(payload: { orderId: string }) {
        try {
            const { orderId } = payload;
            const data = await this.paypalService.verifyOrder(orderId);
            return {
                status: 'success',
                message: 'Order verified successfully',
                data
            };
        } catch (error: any) {
            console.error('💥 paypal.verifyOrder microservice error:', error);
            return {
                status: 'error',
                message: error.message || 'Internal server error',
                error: error.response?.data || error.message
            };
        }
    }


    @MessagePattern('paypal.checkPaymentStatus')
    async checkPaymentStatusMicroservice(payload: {
        userId: string;
        paymentId: string;
    }) {
        try {
            const { userId, paymentId } = payload;
            const data = await this.paypalService.checkPaymentStatus(
                userId,
                paymentId
            );
            return {
                status: 'success',
                data
            };
        } catch (error: any) {
            console.error(
                '💥 paypal.checkPaymentStatus microservice error:',
                error
            );
            return {
                status: 'error',
                message: error.message || 'Internal server error',
                error: error.response?.data || error.message
            };
        }
    }

    /**
     * Microservice message pattern to initiate the PayPal Partner Onboarding flow.
     */
    @MessagePattern('paypal.startPaypalOnboarding')
    async startPaypalOnboardingMicroservice(payload: {
        userId: string;
        projectId: string;
        returnUrl: string;
    }) {
        try {
            const { userId, projectId, returnUrl } = payload;
            const data = await this.paypalService.startPaypalOnboarding(
                userId,
                projectId,
                returnUrl
            );
            return {
                status: 'success',
                message: 'PayPal onboarding initiated successfully',
                data
            };
        } catch (error: any) {
            console.error(
                '💥 paypal.startPaypalOnboarding microservice error:',
                error
            );
            return {
                status: 'error',
                message: error.message || 'Internal server error',
                error: error.response?.data || error.message
            };
        }
    }

    /**
     * Microservice message pattern to handle the PayPal OAuth callback.
     */
@MessagePattern('paypal.handlePaypalCallback')
async handlePaypalCallbackMicroservice(payload: any) {
  try {
    console.log('📩 handlePaypalCallbackMicroservice: Method called');
    console.log('📩 handlePaypalCallbackMicroservice: Full payload:', JSON.stringify(payload, null, 2));

    const merchantTrackingId = payload.merchantId || payload.merchantTrackingId;
    const merchantIdInPayPal = payload.merchantIdInPayPal;
    const authCode = payload.code;  // PayPal sends the authorization code as 'code'
    const sharedId = payload.sharedId;

    console.log('🏷️ handlePaypalCallbackMicroservice: Merchant Tracking ID:', merchantTrackingId);
    console.log('🏪 handlePaypalCallbackMicroservice: PayPal Merchant ID:', merchantIdInPayPal);
    console.log('🔐 handlePaypalCallbackMicroservice: Auth Code:', authCode ? `${authCode.substring(0, 20)}...` : 'Not provided');
    console.log('🆔 handlePaypalCallbackMicroservice: Shared ID:', sharedId);
    console.log('📋 handlePaypalCallbackMicroservice: Other payload fields:', {
      productIntentId: payload.productIntentId,
      isEmailConfirmed: payload.isEmailConfirmed,
      accountStatus: payload.accountStatus,
      permissionsGranted: payload.permissionsGranted,
      consentStatus: payload.consentStatus,
      riskStatus: payload.riskStatus
    });

    if (!merchantTrackingId || !merchantIdInPayPal) {
      console.error('❌ handlePaypalCallbackMicroservice: Missing required parameters');
      console.error('❌ handlePaypalCallbackMicroservice: Available keys:', Object.keys(payload));
      throw new Error('Missing merchant tracking id or PayPal merchant id');
    }

    console.log('🔄 handlePaypalCallbackMicroservice: Calling PayPal service');
    const data = await this.paypalService.handlePaypalCallback(
      merchantTrackingId,
      merchantIdInPayPal,
      authCode,  // Pass the auth code
      sharedId   // Pass the shared ID
    );

    console.log('✅ handlePaypalCallbackMicroservice: Service call completed');
    console.log('📤 handlePaypalCallbackMicroservice: Result:', JSON.stringify(data, null, 2));

    return {
      status: 'success',
      message: 'PayPal account connected successfully',
      data,
    };
  } catch (error: any) {
    console.error('❌ handlePaypalCallbackMicroservice: Error occurred');
    console.error('❌ handlePaypalCallbackMicroservice: Error message:', error.message);
    console.error('❌ handlePaypalCallbackMicroservice: Error stack:', error.stack);

    return {
      status: 'error',
      message: error.message || 'Internal server error',
      error: error.response?.data || error.message,
    };
  }
}
    @MessagePattern('paypal.updateConfig')
    async updatePaypalConfig(
        @Payload()
        payload: {
            userId: string;
            projectId: string;
            accountId: string;
            setupPaypalDto: SetupPaypalDto;
        }
    ) {
        const { userId, projectId, accountId, setupPaypalDto } = payload;
        const data = await this.paypalService.updatePaypalConfig(
            userId,
            projectId,
            accountId,
            setupPaypalDto
        );
        return {
            status: 'success',
            message: 'Paypal configuration updated successfully',
            data
        };
    }

    @MessagePattern('paypal.deleteConfig')
    async deletePaypal(
        @Payload()
        payload: {
            userId: string;
            projectId: string;
            accountId: string;
        }
    ) {
        const { userId, projectId, accountId } = payload;
        const data = await this.paypalService.deletePaypalConfig(
            userId,
            projectId,
            accountId
        );
        return {
            status: 'success',
            message: 'Paypal account deleted successfully',
            data
        };
    }

}
