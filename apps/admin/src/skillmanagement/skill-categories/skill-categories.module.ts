import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { SkillCategory } from './models/skill-category.model';
import { SkillCategoriesService } from './skill-categories.service';
import { SkillCategoriesController } from './skill-categories.controller';
// import { AuthModule } from "apps/orders/src/users/auth.module"

@Module({
    imports: [SequelizeModule.forFeature([SkillCategory])],
    controllers: [SkillCategoriesController],
    providers: [SkillCategoriesService],
    exports: [SkillCategoriesService]
})
export class SkillCategoriesModule {}
