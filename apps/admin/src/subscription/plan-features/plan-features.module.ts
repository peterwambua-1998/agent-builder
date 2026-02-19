import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { PlanFeaturesService } from './plan-features.service';
import { PlanFeaturesController } from './plan-features.controller';
import { PlanFeature } from './models/plan-feature.model';
import { PlanFeatureValue } from './models/plan-feature-value.model';

@Module({
    imports: [SequelizeModule.forFeature([PlanFeature, PlanFeatureValue])],
    controllers: [PlanFeaturesController],
    providers: [PlanFeaturesService],
    exports: [PlanFeaturesService]
})
export class PlanFeaturesModule {}
