import { NestFactory } from '@nestjs/core';
import { ProjectModule } from './project.module';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';

async function bootstrap() {
    const app = await NestFactory.createMicroservice<MicroserviceOptions>(
        ProjectModule,
        {
            transport: Transport.TCP,
            options: {
                host: process.env.PROJECT_SERVICE_HOST,
                port: 3006 // Default to 3005 if not set
            }
        }
    );
    await app.listen();
    console.log('Project Service is running on port 3006');
}
bootstrap();
