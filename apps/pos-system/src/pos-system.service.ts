import { Injectable } from '@nestjs/common';

@Injectable()
export class PosSystemService {
    getHello(): string {
        return 'Hello World!';
    }
}
