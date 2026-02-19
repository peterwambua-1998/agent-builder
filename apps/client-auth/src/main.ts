import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { Logger } from '@nestjs/common';
import { ClientAuthModule } from './client-auth.module';

async function bootstrap() {
    const logger = new Logger('ClientAuthMicroservice');

    const app = await NestFactory.createMicroservice<MicroserviceOptions>(
        ClientAuthModule,
        {
            transport: Transport.TCP,
            options: {
                host: process.env.CLIENT_AUTH_SERVICE_HOST || '0.0.0.0',
                port: 3018
            }
        }
    );

    await app.listen();
    console.log(
        `Client Auth Microservice is running on port ${process.env.CLIENT_AUTH_SERVICE_PORT || 3018}`
    );
}

bootstrap();
