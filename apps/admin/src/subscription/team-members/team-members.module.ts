import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { TeamMembersService } from './team-members.service';
import { TeamMembersController } from './team-members.controller';
import { SubscriberTeamMember } from './models/subscriber-team-member.model';
import { ProjectPermission } from './models/project-permission.model';

@Module({
    imports: [
        SequelizeModule.forFeature([SubscriberTeamMember, ProjectPermission])
    ],
    controllers: [TeamMembersController],
    providers: [TeamMembersService],
    exports: [TeamMembersService]
})
export class TeamMembersModule {}
