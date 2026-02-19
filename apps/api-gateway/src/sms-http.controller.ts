import {
    Controller,
    Get,
    Post,
    Put,
    Delete,
    Body,
    Param,
    Query,
    Request,
    Inject,
    UseGuards,
    Patch,
    BadRequestException
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { ApiTags, ApiOperation, ApiQuery } from '@nestjs/swagger';
import {
    CreateSmsProviderDto,
    UpdateSmsProviderDto,
    SendSmsDto
} from 'apps/integrations/src/sms/dto/sms-provider.dto';
import { Observable } from 'rxjs';
import { JwtAuthGuard } from './guards/jwt-auth.guard';

@Controller('sms')
@ApiTags('SMS Integration')
@UseGuards(JwtAuthGuard)
export class SmsHttpController {
    constructor(
        @Inject('INTEGRATIONS_SERVICE') private integrationsClient: ClientProxy
    ) {}

    @Post('providers')
    @ApiOperation({ summary: 'Create a new SMS provider configuration' })
    createProvider(
        @Body() dto: CreateSmsProviderDto,
        @Request() req
    ): Observable<any> {
        return this.integrationsClient.send('sms.provider.create', {
            ...dto,
            userId: req.user?.id
        });
    }

    @Get('providers')
    @ApiOperation({ summary: 'Get all SMS providers' })
    @ApiQuery({ name: 'active', required: false, type: Boolean })
    @ApiQuery({ name: 'projectId', required: false, type: String })
    getAllProviders(
        @Query('active') active?: boolean,
        @Query('projectId') projectId?: string
    ): Observable<any> {
        return this.integrationsClient.send('sms.provider.getAll', {
            active: active !== undefined ? active === true : undefined,
            projectId: projectId ?? undefined
        });
    }

    @Get('providers/:id')
    @ApiOperation({ summary: 'Get SMS provider by ID' })
    getProvider(@Param('id') id: string): Observable<any> {
        return this.integrationsClient.send('sms.provider.get', { id });
    }

    @Put('providers/:id')
    @ApiOperation({ summary: 'Update SMS provider configuration' })
    updateProvider(
        @Param('id') id: string,
        @Body() dto: UpdateSmsProviderDto,
        @Request() req
    ): Observable<any> {
        return this.integrationsClient.send('sms.provider.update', {
            id,
            ...dto,
            userId: req.user?.id
        });
    }

    @Patch('providers/:id/status')
    @ApiOperation({ summary: 'Toggle SMS provider active status' })
    toggleProviderStatus(
        @Param('id') id: string,
        @Body() body: { isActive: boolean },
        @Request() req
    ): Observable<any> {
        return this.integrationsClient.send('sms.provider.toggleStatus', {
            id,
            isActive: body.isActive,
            userId: req.user?.id
        });
    }

    @Post('providers/:id/primary')
    @ApiOperation({ summary: 'Set SMS provider as primary' })
    setPrimaryProvider(
        @Param('id') id: string,
        @Request() req
    ): Observable<any> {
        return this.integrationsClient.send('sms.provider.setPrimary', {
            id,
            userId: req.user?.id
        });
    }

    @Post('providers/:id/test')
    @ApiOperation({ summary: 'Test SMS provider configuration' })
    testProvider(
        @Param('id') id: string,
        @Body() body: any,
        @Request() req
    ): Observable<any> {
        // Accept both `phone_number` and `phoneNumber` to avoid frontend mismatch errors
        const phone_number = body.phone_number ?? body.phoneNumber;
        const message =
            body.message || 'This is a test message from your SMS provider.';

        if (!phone_number || typeof phone_number !== 'string') {
            throw new BadRequestException(
                `Invalid phone_number. Expected string but received: ${phone_number}`
            );
        }

        return this.integrationsClient.send('sms.provider.test', {
            id,
            phone_number,
            message,
            userId: req.user?.id
        });
    }

    @Delete('providers/:id')
    @ApiOperation({ summary: 'Delete SMS provider configuration' })
    deleteProvider(@Param('id') id: string): Observable<any> {
        return this.integrationsClient.send('sms.provider.delete', { id });
    }

    @Post('send')
    @ApiOperation({ summary: 'Send SMS message' })
    sendSms(@Body() dto: SendSmsDto, @Request() req): Observable<any> {
        return this.integrationsClient.send('sms.send', {
            ...dto,
            userId: req.user?.id
        });
    }

    @Get('logs')
    @ApiOperation({ summary: 'Get SMS logs' })
    @ApiQuery({ name: 'providerId', required: false })
    @ApiQuery({ name: 'status', required: false })
    @ApiQuery({ name: 'skip', required: false, type: Number })
    @ApiQuery({ name: 'take', required: false, type: Number })
    getSmsLogs(
        @Query('providerId') providerId?: string,
        @Query('status') status?: string,
        @Query('skip') skip?: number,
        @Query('take') take?: number
    ): Observable<any> {
        return this.integrationsClient.send('sms.logs.get', {
            provider_id: providerId,
            status,
            skip: skip || 0,
            take: take || 10
        });
    }
}
