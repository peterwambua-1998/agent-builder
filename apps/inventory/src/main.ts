import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { InventoryModule } from './inventory.module';
import { getConnectionToken } from '@nestjs/sequelize';
import { Sequelize } from 'sequelize-typescript';

async function bootstrap() {
    try {
        console.log('Bootstrap: Creating Inventory microservice...');

        // Create as microservice instead of regular HTTP app
        const app = await NestFactory.createMicroservice<MicroserviceOptions>(
            InventoryModule,
            {
                transport: Transport.TCP,
                options: {
                    host: 'localhost',
                    port: 3009 // Use port 3002 as expected by your main app
                }
            }
        );

        const sequelize = app.get<Sequelize>(getConnectionToken());

        // if (process.env.NODE_ENV === 'development') {
        //   console.log('Bootstrap: Development mode - syncing database...');
        //   await sequelize.sync({ alter: true });
        //   console.log('Bootstrap: Database synced successfully');
        // }

        await app.listen();
        console.log(
            'Bootstrap: Inventory microservice is listening on port 3009'
        );
    } catch (error) {
        console.error(
            'Bootstrap: Failed to start Inventory microservice:',
            error
        );
        console.error('Bootstrap: Error details:', {
            message: error.message,
            stack: error.stack,
            name: error.name
        });
        process.exit(1);
    }
}

bootstrap();
