import { PartialType } from '@nestjs/swagger';
import { CreateTrainingRequirementDto } from './create-training-requirement.dto';

export class UpdateTrainingRequirementDto extends PartialType(
    CreateTrainingRequirementDto
) {}
