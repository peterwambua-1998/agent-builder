import {
    Controller,
    Post,
    Body,
    HttpCode,
    HttpStatus,
    Inject,
    UseGuards,
    Req,
    BadRequestException
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { ClientJwtAuthGuard } from './guards/client-jwt-auth.guard';

@Controller('client-auth')
export class ClientAuthGatewayController {
    constructor(
        @Inject('CLIENT_AUTH_SERVICE')
        private readonly clientAuthService: ClientProxy
    ) {}

    @Post('request-code')
    @HttpCode(HttpStatus.OK)
    async requestVerificationCode(@Body() body: { email: string }) {
        try {
            if (!body.email) {
                throw new BadRequestException('Email is required');
            }

            const result = await firstValueFrom(
                this.clientAuthService.send('client-auth.sendCode', {
                    email: body.email
                })
            );

            return result;
        } catch (error) {
            throw error;
        }
    }

    @Post('verify')
    @HttpCode(HttpStatus.OK)
    async verifyCode(@Body() body: { email: string; code: string }) {
        try {
            if (!body.email || !body.code) {
                throw new BadRequestException('Email and code are required');
            }

            const result = await firstValueFrom(
                this.clientAuthService.send('client-auth.verifyCode', {
                    email: body.email,
                    code: body.code
                })
            );

            return result;
        } catch (error) {
            throw error;
        }
    }

    @Post('logout')
    @UseGuards(ClientJwtAuthGuard)
    @HttpCode(HttpStatus.OK)
    async logout(@Req() req: any) {
        try {
            const token = req.headers.authorization?.substring(7);

            const result = await firstValueFrom(
                this.clientAuthService.send('client-auth.logout', { token })
            );

            return result;
        } catch (error) {
            throw error;
        }
    }
}
