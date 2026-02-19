import { Controller, Get } from '@nestjs/common';
import { SocialMediaManagementService } from './social-media-management.service';

@Controller()
export class SocialMediaManagementController {
    constructor(
        private readonly socialMediaManagementService: SocialMediaManagementService
    ) {}

    @Get()
    getHello(): string {
        return this.socialMediaManagementService.getHello();
    }
}
