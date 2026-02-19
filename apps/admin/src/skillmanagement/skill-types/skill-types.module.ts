import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { SkillType } from './models/skill-type.model';
import { SkillTypesService } from './skill-types.service';
import { SkillTypesController } from './skill-types.controller';
// import { AuthModule } from "apps/orders/src/users/auth.module"

@Module({
    imports: [SequelizeModule.forFeature([SkillType])],
    controllers: [SkillTypesController],
    providers: [SkillTypesService],
    exports: [SkillTypesService]
})
export class SkillTypesModule {}
