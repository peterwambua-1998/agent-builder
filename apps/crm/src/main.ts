import { NestFactory } from '@nestjs/core';
import { CrmModule } from './crm.module';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';

async function bootstrap() {
    const app = await NestFactory.createMicroservice<MicroserviceOptions>(
        CrmModule,
        {
            transport: Transport.TCP, // Default to TCP if not set
            options: {
                host: 'localhost',
                port: 3003
            }
        }
    );
    await app.listen();
    console.log('CRM Service is running on port 3003');
}
bootstrap();
