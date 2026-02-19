import { NestFactory } from '@nestjs/core';
import { Transport, MicroserviceOptions } from '@nestjs/microservices';
import { SocialMediaManagementModule } from './social-media-management.module';
import { getConnectionToken } from '@nestjs/sequelize';

async function bootstrap() {
    const port = process.env.SOCIAL_MEDIA_SERVICE_PORT || 3003;
    const app = await NestFactory.createMicroservice<MicroserviceOptions>(
        SocialMediaManagementModule,
        {
            transport: Transport.TCP,
            options: {
                host: process.env.SOCIAL_MEDIA_SERVICE_HOST || 'localhost',
                port: parseInt(port.toString())
            }
        }
    );

    // const sequelize = app.get(getConnectionToken());
    // await sequelize.sync({ force: true });

    await app.listen();
    console.log(
        `Social Media Management microservice is listening on port ${port}`
    );
}
bootstrap();
