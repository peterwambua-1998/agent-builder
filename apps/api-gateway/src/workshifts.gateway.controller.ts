import {
    Controller,
    Get,
    Post,
    Patch,
    Delete,
    Body,
    Param,
    Query,
    Inject,
    ParseUUIDPipe,
    ParseIntPipe,
    UseInterceptors,
    UploadedFile,
    BadRequestException,
    UseGuards,
    Headers,
    Put,
    Req
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { FileInterceptor } from '@nestjs/platform-express';
import { firstValueFrom } from 'rxjs';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { UserId } from './decorators/user.decorator';
import { Public } from 'apps/orders/src/common/decorators/public.decorator';

@Controller('work-shifts')
@UseGuards(JwtAuthGuard)
export class WorkShiftsGatewayController {
    constructor(
        @Inject('WORKSHIFTS_SERVICE') private workShiftsClient: ClientProxy
    ) {}

    private withAuth(data: any = {}, authorization?: string, userId?: string) {
        return { ...data, authorization, userId };
    }

    @Post('shifts')
    async createShift(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Body() createShiftDto: any
    ) {
        if (!userId) throw new BadRequestException('User ID is required');

        return this.workShiftsClient.send(
            'workshifts.shifts.create',
            this.withAuth(createShiftDto, auth, userId)
        );
    }

    @Get('shifts')
    async findAllShifts(
        @Headers('authorization') auth: string,
        @UserId() userId: string
    ) {
        return this.workShiftsClient.send(
            'workshifts.shifts.findAll',
            this.withAuth({}, auth, userId)
        );
    }

    @Get('shifts/:id')
    async findOneShift(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Param('id') id: string
    ) {
        return this.workShiftsClient.send(
            'workshifts.shifts.findOne',
            this.withAuth({ id }, auth, userId)
        );
    }

    @Patch('shifts/:id')
    async updateShift(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Param('id') id: string,
        @Body() updateShiftDto: any
    ) {
        return this.workShiftsClient.send(
            'workshifts.shifts.update',
            this.withAuth({ id, updateShiftDto }, auth, userId)
        );
    }

    @Delete('shifts/:id')
    async removeShift(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Param('id') id: string
    ) {
        return this.workShiftsClient.send(
            'workshifts.shifts.remove',
            this.withAuth({ id }, auth, userId)
        );
    }

    @Post('shifts/:id/assign-agents')
    async assignAgentsToShift(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Param('id') id: string,
        @Body() data: { agentIds: string[] }
    ) {
        return this.workShiftsClient.send(
            'workshifts.shifts.assignAgents',
            this.withAuth(
                { shiftId: id, agentIds: data.agentIds },
                auth,
                userId
            )
        );
    }

    @Delete('shifts/:id/unassign-agents')
    async unassignAgentsFromShift(
        @Headers('authorization') auth: string,
        @UserId() userId: string,
        @Param('id') id: string,
        @Body() data: { agentIds: string[] }
    ) {
        return this.workShiftsClient.send(
            'workshifts.shifts.unassignAgents',
            this.withAuth(
                { shiftId: id, agentIds: data.agentIds },
                auth,
                userId
            )
        );
    }
}
