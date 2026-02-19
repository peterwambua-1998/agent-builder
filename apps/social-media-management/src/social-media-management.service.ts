import { Injectable } from '@nestjs/common';

@Injectable()
export class SocialMediaManagementService {
    getHello(): string {
        return 'Hello World!';
    }
}
