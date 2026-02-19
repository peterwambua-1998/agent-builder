import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { TrainingRequirement } from './models/training-requirement.model';
import { TrainingRequirementsService } from './training-requirements.service';
import { TrainingRequirementsController } from './training-requirements.controller';

@Module({
    imports: [SequelizeModule.forFeature([TrainingRequirement])],
    controllers: [TrainingRequirementsController],
    providers: [TrainingRequirementsService],
    exports: [TrainingRequirementsService]
})
export class TrainingRequirementsModule {}
