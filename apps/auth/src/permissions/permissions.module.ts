import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { Permission } from './models/permission.model';
import { PermissionsService } from './permissions.service';
import { PermissionsController } from './permissions.controller';

@Module({
    imports: [SequelizeModule.forFeature([Permission])],
    providers: [PermissionsService],
    controllers: [PermissionsController],
    exports: [PermissionsService] // Export service if other modules need to use it
})
export class PermissionsModule {}
