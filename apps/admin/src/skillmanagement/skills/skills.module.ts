import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { Skill } from './models/skill.model';
import { SkillCategory } from '../skill-categories/models/skill-category.model';
import { SkillType } from '../skill-types/models/skill-type.model';
import { SkillsService } from './skills.service';
import { SkillsController } from './skills.controller';
// import { AuthModule } from "apps/orders/src/users/auth.module"

@Module({
    imports: [SequelizeModule.forFeature([Skill, SkillCategory, SkillType])],
    controllers: [SkillsController],
    providers: [SkillsService],
    exports: [SkillsService]
})
export class SkillsModule {}
