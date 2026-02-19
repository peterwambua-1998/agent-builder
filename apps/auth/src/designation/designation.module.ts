import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { User } from '../models/user.model';
import { Member } from '../members/models/member.model';
import { DesignationsController } from './desgnation.controller';
import { DesignationsService } from './designation.service';
import { Designation } from './models/designation.model';

@Module({
    imports: [SequelizeModule.forFeature([Designation])],
    controllers: [DesignationsController],
    providers: [DesignationsService],
    exports: [DesignationsService, SequelizeModule]
})
export class DesignationsModule {}
