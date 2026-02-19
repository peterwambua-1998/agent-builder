import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { CommerceModule } from './commerce.module';

async function bootstrap() {
    const app = await NestFactory.createMicroservice<MicroserviceOptions>(
        CommerceModule,
        {
            transport: Transport.TCP,
            options: {
                host: 'localhost',
                port: 3016
            }
        }
    );
    await app.listen();
    console.log('Commerce Service is running on port 3016');
}
bootstrap();
