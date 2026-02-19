import { Controller, Get } from '@nestjs/common';
import { PosSystemService } from './pos-system.service';

@Controller()
export class PosSystemController {
    constructor(private readonly posSystemService: PosSystemService) {}

    @Get()
    getHello(): string {
        return this.posSystemService.getHello();
    }
}
