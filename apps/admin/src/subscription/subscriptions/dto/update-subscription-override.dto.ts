import { PartialType } from '@nestjs/swagger';
import { CreateSubscriptionOverrideDto } from './create-subscription-override.dto';

export class UpdateSubscriptionOverrideDto extends PartialType(
    CreateSubscriptionOverrideDto
) {}
