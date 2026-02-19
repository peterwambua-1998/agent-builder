import { Controller, Get } from '@nestjs/common';
import { WorkshiftsService } from './workshifts.service';

@Controller()
export class WorkshiftsController {
    constructor(private readonly workshiftsService: WorkshiftsService) {}

    @Get()
    getHello(): string {
        return this.workshiftsService.getHello();
    }
}
