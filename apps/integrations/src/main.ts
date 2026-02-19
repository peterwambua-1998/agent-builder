import { NestFactory } from '@nestjs/core';
import { IntegrationsModule } from './integrations.module';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { ValidationPipe } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { getConnectionToken } from '@nestjs/sequelize';

async function bootstrap() {
    const app = await NestFactory.createMicroservice<MicroserviceOptions>(
        IntegrationsModule,
        {
            transport: Transport.TCP,
            options: {
                host: 'localhost',
                port: 3008
            }
        }
    );

    app.useGlobalPipes(
        new ValidationPipe({
            transform: true,
            whitelist: true,
            forbidNonWhitelisted: true
        })
    );

    //const sequelize = app.get(getConnectionToken());
    //await sequelize.sync({ force: true });

    await app.listen();
    console.log('Integrations Service is running on port 3008');
}
bootstrap();
