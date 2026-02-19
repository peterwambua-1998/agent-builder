import {
    IsString,
    IsEmail,
    IsOptional,
    IsEnum,
    IsArray,
    IsNumber,
    IsDate,
    IsUUID,
    IsObject
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { LeadSource, LeadStatus, LeadPriority } from '../models/lead.model';

export class CreateLeadDto {
    @ApiProperty()
    @IsUUID()
    @IsOptional()
    clientId?: string;

    @ApiProperty()
    @IsUUID()
    @IsOptional()
    contactId?: string;

    @ApiProperty()
    @IsOptional()
    isNewClient?: boolean;

    // For existing client selection
    @ApiPropertyOptional()
    @IsOptional()
    @IsUUID()
    existingClientId?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsUUID()
    existingContactId?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsObject()
    clientData?: {
        businessName: string;
        clientType: string;
        taxId?: string;
        industry?: string;
        website?: string;
        paymentTerms?: string;
        status?: string;
    };

    @ApiPropertyOptional()
    @IsOptional()
    @IsObject()
    contactData?: {
        name: string;
        email: string;
        phone: string;
        physicalAddress?: string;
        position?: string;
        department?: string;
        decisionMaker?: boolean;
        preferredContactChannel?: string;
    };

    // For new contact on existing client
    @ApiPropertyOptional()
    @IsOptional()
    @IsObject()
    newContactData?: {
        name: string;
        email: string;
        phone: string;
        physicalAddress?: string;
        position?: string;
        department?: string;
    };

    @ApiProperty({ enum: LeadSource })
    @IsEnum(LeadSource)
    source: LeadSource;

    @ApiPropertyOptional()
    @IsOptional()
    @IsObject()
    sourceMetadata?: Record<string, any>;

    @ApiPropertyOptional({ enum: LeadStatus })
    @IsOptional()
    @IsEnum(LeadStatus)
    status?: LeadStatus;

    @ApiPropertyOptional({ enum: LeadPriority })
    @IsOptional()
    @IsEnum(LeadPriority)
    priority?: LeadPriority;

    @ApiPropertyOptional()
    @IsOptional()
    @IsNumber()
    budget?: number;

    @ApiPropertyOptional()
    @IsOptional()
    @IsNumber()
    score?: number;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    authority?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    need?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsDate()
    @Type(() => Date)
    timeline?: Date;

    @ApiPropertyOptional()
    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    tags?: string[];

    @ApiPropertyOptional()
    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    products?: string[];

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    notes?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsUUID()
    assignedTo?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    communicationChannel?: string;
}

// import {
//   IsString,
//   IsEmail,
//   IsOptional,
//   IsEnum,
//   IsArray,
//   IsNumber,
//   IsUUID,
//   IsObject,
// } from 'class-validator';
// import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
// import { LeadSource, LeadStatus, LeadPriority, ClassificationStatus } from '../models/lead.model';

// export class CreateLeadDto {
//   @ApiProperty()
//   @IsString()
//   firstName: string;

//   @ApiProperty()
//   @IsString()
//   lastName: string;

//   @ApiProperty()
//   @IsEmail()
//   email: string;

//   @ApiPropertyOptional()
//   @IsOptional()
//   @IsString()
//   phone?: string;

//   @ApiPropertyOptional()
//   @IsOptional()
//   @IsString()
//   company?: string;

//   @ApiPropertyOptional()
//   @IsOptional()
//   @IsString()
//   jobTitle?: string;

//   @ApiProperty({ enum: LeadSource })
//   @IsEnum(LeadSource)
//   source: LeadSource;

//   @ApiPropertyOptional()
//   @IsOptional()
//   @IsObject()
//   sourceMetadata?: Record<string, any>;

//   @ApiPropertyOptional({ enum: LeadStatus })
//   @IsOptional()
//   @IsEnum(LeadStatus)
//   status?: LeadStatus;

//   @ApiPropertyOptional({ enum: LeadPriority })
//   @IsOptional()
//   @IsEnum(LeadPriority)
//   priority?: LeadPriority;

//   // Classification fields (completed during creation)
//   @ApiPropertyOptional({ enum: ClassificationStatus })
//   @IsOptional()
//   @IsEnum(ClassificationStatus)
//   classificationStatus?: ClassificationStatus;

//   // @ApiPropertyOptional()
//   // @IsOptional()
//   // @IsObject()
//   // classificationData?: {
//   //   targetAudience?: string;
//   //   productFit?: string;
//   //   urgencyLevel?: string;
//   //   decisionMakingLevel?: string;
//   //   notes?: string;
//   // };

//   // Basic BANT fields (detailed qualification done by member later)

//   @ApiPropertyOptional()
//   @IsOptional()
//   @IsArray()
//   @IsString({ each: true })
//   tags?: string[];

//   @ApiPropertyOptional()
//   @IsOptional()
//   @IsArray()
//   @IsString({ each: true })
//   products?: string[];

//   @ApiPropertyOptional()
//   @IsOptional()
//   @IsString()
//   notes?: string;

//   @ApiPropertyOptional()
//   @IsOptional()
//   @IsUUID()
//   assignedTo?: string;

//   @ApiPropertyOptional()
//   @IsOptional()
//   @IsObject()
//   customFields?: Record<string, any>;

//   @ApiPropertyOptional()
//   @IsOptional()
//   @IsString()
//   communicationChannel?: string;
// }
