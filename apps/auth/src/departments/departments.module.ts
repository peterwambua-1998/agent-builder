import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { DepartmentsService } from './departments.service';
import { DepartmentsController } from './departments.controller';
import { Department } from './models/department.model';

@Module({
    imports: [SequelizeModule.forFeature([Department])],
    controllers: [DepartmentsController],
    providers: [DepartmentsService],
    exports: [DepartmentsService] // Export the service if it needs to be used by other modules
})
export class DepartmentsModule {}
