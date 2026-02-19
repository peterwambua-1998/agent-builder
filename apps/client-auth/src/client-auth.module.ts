import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { SequelizeModule } from '@nestjs/sequelize';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ClientAuthController } from './client-auth.controller';
import { ClientAuthService } from './client-auth.service';
import { EmailService } from './services/email.service';
import { ClientVerificationCode } from './models/verification-code.model';
import { ClientSession } from './models/client-session.model';
import { ClientJwtStrategy } from './strategies/client-jwt.strategy';
import { DatabaseModule } from './database/database.module';
import { MicroserviceLoggingModule } from '@app/common/logging/microservice-logging.module';

@Module({
    imports: [
        ConfigModule.forRoot({
            isGlobal: true,
            envFilePath: '.env'
        }),
        MicroserviceLoggingModule,
        DatabaseModule,
        SequelizeModule.forFeature([ClientVerificationCode, ClientSession]),
        PassportModule,
        JwtModule.registerAsync({
            imports: [ConfigModule],
            useFactory: async (configService: ConfigService) => ({
                secret: configService.get('JWT_CLIENT_SECRET'),
                signOptions: { expiresIn: '24h' }
            }),
            inject: [ConfigService]
        })
    ],
    controllers: [ClientAuthController],
    providers: [ClientAuthService, EmailService, ClientJwtStrategy]
})
export class ClientAuthModule {}
