import { NestFactory } from '@nestjs/core';
import { WorkshiftsModule } from './workshifts.module';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';

async function bootstrap() {
    const app = await NestFactory.createMicroservice<MicroserviceOptions>(
        WorkshiftsModule,
        {
            transport: Transport.TCP, // Default to TCP if not set
            options: {
                host: 'localhost',
                port: 3013
            }
        }
    );
    await app.listen();
    console.log('Workshifts Service is running on port 3013');
}
bootstrap();
