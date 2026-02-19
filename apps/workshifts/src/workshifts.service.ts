import { Injectable } from '@nestjs/common';

@Injectable()
export class WorkshiftsService {
    getHello(): string {
        return 'Hello World!';
    }
}
