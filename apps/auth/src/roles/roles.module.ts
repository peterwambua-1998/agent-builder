import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { Role } from './models/role.model';
import { RolePermission } from './models/role-permission.model';
import { RolesService } from './roles.service';
import { RolesController } from './roles.controller';
import { PermissionsModule } from '../permissions/permissions.module';
import { Permission } from '../permissions/models/permission.model';
import { NavigationMenu } from '../navigation-menu/navigation-menu.model';
import { PermissionsService } from '../permissions/permissions.service';
import { RoleNavigationMenuPermission } from './models/role-navigation-menu-permission.model';

@Module({
    imports: [
        SequelizeModule.forFeature([
            Role,
            RolePermission,
            Permission,
            NavigationMenu,
            RoleNavigationMenuPermission
        ]),
        PermissionsModule,
        ClientsModule.register([
            {
                name: 'ADMIN_SERVICE',
                transport: Transport.TCP,
                options: { host: 'localhost', port: 3012 }
            }
        ])
    ],
    providers: [RolesService, PermissionsService],
    controllers: [RolesController],
    exports: [RolesService]
})
export class RolesModule {}
