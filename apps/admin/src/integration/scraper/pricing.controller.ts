// src/pricing/pricing.controller.ts
import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { PricingService } from './pricing.service';

@Controller()
export class PricingController {
    constructor(private readonly pricingService: PricingService) {}

    @MessagePattern('llm_price_scraper')
    async getPricing(@Payload() data: { provider: string }) {
        console.log('provider', data);
        return this.pricingService.getPricing(data.provider);
    }
}
