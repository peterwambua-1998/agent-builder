import { NestFactory } from '@nestjs/core';
import { TicketServiceModule } from './ticket-service.module';
import { Transport } from '@nestjs/microservices';
import { ValidationPipe } from '@nestjs/common';
import { Ticket } from './tickets/models';
import { getConnectionToken } from '@nestjs/sequelize';

async function bootstrap() {
    const app = await NestFactory.createMicroservice(TicketServiceModule, {
        transport: Transport.TCP,
        options: {
            host: 'localhost',
            port: 3017
        }
    });

    app.useGlobalPipes(
        new ValidationPipe({
            transform: true,
            whitelist: true,
            forbidNonWhitelisted: true
        })
    );
    await app.listen();


   //const sequelize = app.get(getConnectionToken());
   //await sequelize.sync({ force: true });

    console.log('Ticket Service  is listening on port 3017');
}
bootstrap();
