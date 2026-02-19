import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { getConnectionToken } from '@nestjs/sequelize';
import { Sequelize } from 'sequelize-typescript';
import { MainOrdersModule } from './main.orders.module';

async function bootstrap() {
    try {
        // Create as microservice instead of regular app
        const app = await NestFactory.createMicroservice<MicroserviceOptions>(
            MainOrdersModule,
            {
                transport: Transport.TCP,
                options: {
                    host: 'localhost',
                    port: 3010
                }
            }
        );

        // console.log('Bootstrap: Getting Sequelize connection...');
        const sequelize = app.get<Sequelize>(getConnectionToken());

        // Log registered models
        // console.log('Bootstrap: Registered models:', Object.keys(sequelize.models));

        // if (process.env.NODE_ENV === 'development') {
        //   console.log('Bootstrap: Development mode - syncing database...');
        //   await databaseSyncService.syncDatabase({ alter: true });
        //   console.log('Bootstrap: Database synced successfully');
        //   await databaseSyncService.checkDatabaseState();
        // }

        await app.listen();
        console.log('Orders service is listening on port 3010');
    } catch (error) {
        console.error('Bootstrap: Failed to start microservice:', error);
        console.error('Bootstrap: Error details:', {
            message: error.message,
            stack: error.stack,
            name: error.name
        });
        process.exit(1);
    }
}

bootstrap();
