import {
    IsBoolean,
    IsEmail,
    IsNotEmpty,
    IsOptional,
    IsString,
    IsUUID,
    IsPhoneNumber,
    IsIn,
    IsArray
} from 'class-validator';

export class CreateMemberDto {
    @IsOptional() // Make it optional as it's added in gateway/controller
    @IsUUID()
    userId?: string;

    @IsEmail()
    @IsNotEmpty()
    email: string;

    @IsNotEmpty()
    @IsString()
    firstName: string;

    @IsNotEmpty()
    @IsString()
    lastName: string;

    @IsOptional()
    @IsBoolean()
    isActive?: boolean;

    @IsNotEmpty()
    @IsString()
    @IsPhoneNumber() // 'ZZ' for any country, or specify a region like 'US'
    phoneNumber: string;

    @IsOptional()
    @IsString()
    region?: string;

    // @IsOptional()
    // @IsString()
    // department?: string;

    @IsOptional()
    @IsString()
    password?: string; // This will be hashed by the service, auto-generated if not provided

    @IsOptional()
    @IsUUID()
    skillTypeId?: string;

    @IsOptional()
    @IsUUID()
    skillId?: string;

    @IsOptional()
    @IsUUID()
    roleId?: string;

    @IsOptional()
    @IsString()
    domainKnowledge?: string;

    @IsOptional()
    @IsString()
    trainingStatus?: string;

    @IsOptional()
    @IsString()
    @IsIn(['basic', 'intermediate', 'advanced', 'expert'])
    proficiencyLevel?: 'basic' | 'intermediate' | 'advanced' | 'expert';

    // New fields from payload
    @IsOptional()
    @IsString()
    designationId?: string;

    @IsOptional()
    @IsString()
    departmentId?: string;

    @IsOptional()
    @IsUUID()
    projectId?: string;

    @IsOptional()
    @IsString()
    title?: string;
}

export class UpdateMemberDto {
    @IsOptional()
    @IsEmail()
    email?: string;

    @IsOptional()
    @IsString()
    firstName?: string;

    @IsOptional()
    @IsString()
    lastName?: string;

    @IsOptional()
    @IsBoolean()
    isActive?: boolean;

    @IsOptional()
    @IsString()
    @IsPhoneNumber()
    phoneNumber?: string;

    @IsOptional()
    @IsString()
    region?: string;

    @IsOptional()
    @IsString()
    department?: string;

    // Password should not be updated directly via this DTO for security reasons.
    // A separate "change password" flow is usually better.
    // @IsOptional()
    // @IsString()
    // password?: string;

    @IsOptional()
    @IsUUID()
    skillTypeId?: string;

    @IsOptional()
    @IsArray()
    @IsUUID('4', { each: true }) // validates each element in the array
    skillId?: string[];

    @IsOptional()
    @IsUUID()
    roleId?: string;

    @IsOptional()
    @IsString()
    domainKnowledge?: string;

    @IsOptional()
    @IsString()
    trainingStatus?: string;

    @IsOptional()
    @IsString()
    @IsIn(['basic', 'intermediate', 'advanced', 'expert'])
    proficiencyLevel?: 'basic' | 'intermediate' | 'advanced' | 'expert';

    // New fields from payload
    @IsOptional()
    @IsString()
    designationId?: string;

    @IsOptional()
    @IsString()
    departmentId?: string;

    @IsOptional()
    @IsUUID()
    projectId?: string;

    @IsOptional()
    @IsString()
    title?: string;
}

export class AssignRoleToMemberDto {
    @IsNotEmpty()
    @IsUUID()
    roleId: string;
}
