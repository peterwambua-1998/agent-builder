import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { Member } from './models/member.model';
import { User } from '../models/user.model';
import { MembersService } from './members.service';
import { MembersController } from './members.controller';
import { RolesModule } from '../roles/roles.module';
import { Role } from '../roles/models/role.model';
import { Permission } from '../permissions/models/permission.model';
import { MemberRole } from './models/member-role.model';
import { EmailService } from './email-settings.service';
import { HttpModule } from '@nestjs/axios';
import { Group } from '../groups/models/group.model';

@Module({
    imports: [
        SequelizeModule.forFeature([
            Member,
            MemberRole,
            User,
            Role,
            Permission,
            Group
        ]),
        HttpModule.register({
            timeout: 5000,
            maxRedirects: 5
        }),
        RolesModule
    ],
    providers: [MembersService, EmailService],
    controllers: [MembersController],
    exports: [MembersService, EmailService]
})
export class MembersModule {}
