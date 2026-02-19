import { NestFactory } from '@nestjs/core';
import { PaymentsModule } from './payments.module';
import { Transport } from '@nestjs/microservices';

async function bootstrap() {
    const app = await NestFactory.createMicroservice(PaymentsModule, {
        transport: Transport.TCP,
        options: {
            host: process.env.PAYMENTS_SERVICE_HOST,
            port: process.env.PAYMENTS_SERVICE_PORT // Default to 3005 if not set
        }
    });
    await app.listen();
    console.log('Payments Service is running on port 3011');
}
bootstrap();
