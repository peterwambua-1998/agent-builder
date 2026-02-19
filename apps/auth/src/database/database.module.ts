import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { SequelizeModule, SequelizeModuleOptions } from '@nestjs/sequelize';
import { User } from '../models/user.model';
import { Member } from '../members/models/member.model';
import { Role } from '../roles/models/role.model';
import { Permission } from '../permissions/models/permission.model';
import { RolePermission } from '../roles/models/role-permission.model';
import { GroupMember } from '../groups/models/group-member.model';
import { Department } from '../departments/models/department.model';
import { NavigationMenu } from '../navigation-menu/navigation-menu.model';
import { MemberRole } from '../members/models/member-role.model';
import { Group } from '../groups/models/group.model';
import { RoleNavigationMenuPermission } from '../roles/models/role-navigation-menu-permission.model';
import { Designation } from '../designation/models/designation.model';

@Module({
    imports: [
        SequelizeModule.forRootAsync({
            imports: [ConfigModule],
            useFactory: (configService: ConfigService) => {
                const config = {
                    dialect: 'postgres' as const,
                    host: configService.get('AUTH_DB_HOST'),
                    port: configService.get('AUTH_DB_PORT'),
                    username: configService.get('AUTH_DB_USERNAME'),
                    password: configService.get('AUTH_DB_PASSWORD'),
                    database: configService.get('AUTH_DB_NAME'),
                    models: [
                        User,
                        Member,
                        Role,
                        Permission,
                        MemberRole,
                        RolePermission,
                        Group,
                        GroupMember,
                        Department,
                        NavigationMenu,
                        RoleNavigationMenuPermission,
                        Designation
                    ],
                    autoLoadModels: true,
                    synchronize: true,
                    logging: false
                } as any;

                console.log({
                    host: config.host,
                    port: config.port,
                    username: config.username,
                    database: config.database,
                    modelsCount: config.models.length
                });
                return config;
            },
            inject: [ConfigService]
        })
    ],
    exports: [SequelizeModule]
})
export class DatabaseModule {}
