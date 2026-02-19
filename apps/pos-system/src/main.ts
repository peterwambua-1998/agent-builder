import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { PosModule } from './pos-system.module';

async function bootstrap() {
    const app = await NestFactory.createMicroservice<MicroserviceOptions>(
        PosModule,
        {
            transport: Transport.TCP, // Default to TCP if not set
            options: {
                host: 'localhost',
                port: 3014
            }
        }
    );
    await app.listen();
    console.log('POS Service is running on port 3014');
}
bootstrap();
