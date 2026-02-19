import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { CatalogModule } from './catalog.module';
import { Sequelize } from 'sequelize-typescript';

async function bootstrap() {
    try {
        console.log('Bootstrap: Creating Catalog microservice...');
        const app = await NestFactory.createMicroservice<MicroserviceOptions>(
            CatalogModule,
            {
                transport: Transport.TCP,
                options: {
                    host: 'localhost',
                    port: 3004 // must match the AppModule client config
                }
            }
        );

        // Get Sequelize instance and sync database
        // Get Sequelize instance and sync database
        // const sequelize = app.get<Sequelize>(Sequelize);
        // await sequelize.sync({ alter: true }); // or force: true to drop & recreate
        await app.listen();
        console.log('Catalog microservice is listening on port 3004');
    } catch (error) {
        console.error(
            'Bootstrap: Failed to start Catalog microservice:',
            error
        );
        process.exit(1);
    }
}

bootstrap();
