import { PartialType } from '@nestjs/swagger';
import { CreateCallCenterSettingDto } from './create-callcenter-setting.dto';

export class UpdateCallCenterSettingDto extends PartialType(
    CreateCallCenterSettingDto
) {}
