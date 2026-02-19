import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { Member } from '../members/models/member.model'; // Needed for GroupMember relation
import { Role } from '../roles/models/role.model'; // Needed for Group relation
import { GroupsController } from './groups.controller';
import { RolesModule } from '../roles/roles.module'; // Import RolesModule to use RolesService
import { MembersModule } from '../members/members.module'; // Import MembersModule to use MembersService
import { GroupMember } from './models/group-member.model';
import { GroupsService } from './groups.service';
import { Group } from './models/group.model';

@Module({
    imports: [
        SequelizeModule.forFeature([Group, GroupMember, Member, Role]),
        RolesModule,
        MembersModule
    ],
    providers: [GroupsService],
    controllers: [GroupsController],
    exports: [GroupsService] // Export service if other modules need to use it
})
export class GroupsModule {}
