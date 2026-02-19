import { NestFactory } from '@nestjs/core';
import { ApiGatewayModule } from './api-gateway.module';
import { ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import { urlencoded, json, raw } from 'express';

async function bootstrap() {
    const app =
        await NestFactory.create<NestExpressApplication>(ApiGatewayModule, {
            rawBody: true, // Enable raw body parsing
        });
    
    app.enableCors({
        origin: '*',
        credentials: true
    });

    // Serve static files from uploads directory
    app.useStaticAssets(join(process.cwd(), 'uploads'), {
        prefix: '/uploads/'
    });

    // IMPORTANT: Configure middleware in the correct order
    // 1. Raw body for Stripe webhooks FIRST (before json parser)
    app.use('/stripe/webhook', raw({ type: 'application/json' }));
    
    // 2. Then JSON parser for all other routes
    app.use(json({ 
        limit: '500mb',
        verify: (req: any, res, buf) => {
            // Store raw body for all requests (backup)
            req.rawBody = buf;
        }
    }));
    
    app.use(urlencoded({ extended: true, limit: '500mb' }));

    await app.listen(process.env.port ?? 3000);
    console.log('API Gateway is running on port 3000');
}
bootstrap();