import { NestFactory } from '@nestjs/core';
import { AuthModule } from './auth.module';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { getConnectionToken } from '@nestjs/sequelize';

async function bootstrap() {
    const app = await NestFactory.createMicroservice<MicroserviceOptions>(
        AuthModule,
        {
            transport: Transport.TCP, // Default to TCP if not set
            options: {
                host: process.env.AUTH_SERVICE_HOST || 'localhost',
                port: 3001
            }
        }
    );
    //const sequelize = app.get(getConnectionToken());
    //await sequelize.sync({ force: true });
    await app.listen();
    console.log('Auth Service is running on port 3001');
    // Uncomment the following line if you want to enable CORS
    // await app.enableCors();
    // Uncomment the following line if you want to enable global prefix
    // app.setGlobalPrefix('api/auth');
    // Uncomment the following line if you want to enable global pipes
    // app.useGlobalPipes(new ValidationPipe());
    // Uncomment the following line if you want to enable global filters
    // app.useGlobalFilters(new HttpExceptionFilter());
    // Uncomment the following line if you want to enable global interceptors
    // app.useGlobalInterceptors(new LoggingInterceptor());
    // Uncomment the following line if you want to enable global guards
    // app.useGlobalGuards(new AuthGuard());
}

void bootstrap().then((r: void) => {
    console.log(r);
});
