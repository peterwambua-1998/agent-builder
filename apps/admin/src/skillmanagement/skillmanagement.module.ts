import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { SkillCategoriesModule } from './skill-categories/skill-categories.module';
import { SkillTypesModule } from './skill-types/skill-types.module';
import { SkillsModule } from './skills/skills.module';
import { TrainingRequirementsModule } from './training-requirements/training-requirements.module';
import { DatabaseModule } from '../database/database.module';

@Module({
    imports: [
        ConfigModule.forRoot({ envFilePath: '.env' }),
        DatabaseModule,
        SkillCategoriesModule,
        SkillTypesModule,
        SkillsModule,
        TrainingRequirementsModule
    ]
})
export class SkillManagementModule {}
