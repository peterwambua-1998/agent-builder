import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { DatabaseModule } from './database/database.module';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { PassportModule } from '@nestjs/passport';
import { JwtModule } from '@nestjs/jwt';
import { SequelizeModule } from '@nestjs/sequelize';
import { User } from './models/user.model';
import { JwtStrategy } from './strategies/jwt.strategy';
import { MembersModule } from './members/members.module';
import { PermissionsModule } from './permissions/permissions.module';
import { RolesModule } from './roles/roles.module';
import { GroupsModule } from './groups/groups.module';
import { DepartmentsModule } from './departments/departments.module';
import { DesignationsModule } from './designation/designation.module';
import { Member } from './members/models/member.model';
import { ServiceDowntime } from 'apps/api-gateway/src/health-monitor/service-downtime.model';
import { AuthHealthController } from './auth-health.controller';
import { GoogleAuthService } from './auth.service.google';
import { GoogleStrategy } from './strategies/google.strategy';
import { MicroserviceLoggingModule } from '@app/common/logging/microservice-logging.module';

@Module({
    imports: [
        ConfigModule.forRoot({
            isGlobal: true,
            envFilePath: '.env'
        }),

        DatabaseModule,
        MicroserviceLoggingModule,

        PassportModule.register({ defaultStrategy: 'jwt' }),

        JwtModule.registerAsync({
            imports: [ConfigModule],
            inject: [ConfigService],
            useFactory: (config: ConfigService) => ({
                secret: config.get('JWT_SECRET') || 'defaultSecret',
                signOptions: { expiresIn: '7d' }
            })
        }),

        SequelizeModule.forFeature([User, Member, ServiceDowntime]),

        MembersModule,
        RolesModule,
        PermissionsModule,
        GroupsModule,
        DepartmentsModule,
        DesignationsModule
    ],

    controllers: [AuthController, AuthHealthController],

    providers: [AuthService, GoogleAuthService, JwtStrategy]
})
export class AuthModule {}
