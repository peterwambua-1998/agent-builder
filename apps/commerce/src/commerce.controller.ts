import { Controller, Get } from '@nestjs/common';
import { CommerceService } from './commerce.service';

@Controller()
export class CommerceController {
    constructor(private readonly commerceService: CommerceService) {}

    @Get()
    getHello(): string {
        return this.commerceService.getHello();
    }
}
