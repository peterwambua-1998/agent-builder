import { NestFactory } from '@nestjs/core';
import { AgentsModule } from './agents.module';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { ValidationPipe } from '@nestjs/common';
import { urlencoded, json } from 'express';

async function bootstrap() {
    // Create hybrid application (HTTP + TCP)
    const app = await NestFactory.create(AgentsModule);

    // Enable body parsers
    app.use(json({ limit: '50mb' }));
    app.use(urlencoded({ extended: true, limit: '50mb' }));

    // Enable CORS for web trigger
    app.enableCors({
        origin: '*', // In production, this should be restricted to configured domains
        methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
        credentials: true
    });

    // Connect Microservice transport
    app.connectMicroservice<MicroserviceOptions>({
        transport: Transport.TCP,
        options: {
            host: 'localhost',
            port: 3007
        }
    });

    app.useGlobalPipes(new ValidationPipe());

    await app.startAllMicroservices();
    await app.listen(3027);
    console.log('Agents Service is running on port 3027 (HTTP) & 3007 (TCP)');
}
bootstrap();
