import { IsString, IsOptional, IsNumber, IsBoolean, IsUUID } from 'class-validator';

// =========================================================
// TRUNK DTOs
// =========================================================

export class CreateTrunkDto {
    // The user creating this trunk
    @IsUUID()
    userId: string;

    // The project this trunk belongs to
    @IsUUID()
    projectId: string;

    // e.g. 'twilio_main', 'safaricom_backup'
    @IsString()
    trunkName: string;

    // e.g. 'kodensolutions.pstn.twilio.com'
    @IsString()
    sipServer: string;

    @IsOptional()
    @IsNumber()
    sipPort?: number;                       // default 5060

    @IsOptional()
    @IsString()
    authType?: string;                      // 'credentials' | 'ip'

    @IsOptional()
    @IsString()
    username?: string;

    @IsOptional()
    @IsString()
    password?: string;

    @IsOptional()
    @IsString()
    transport?: string;                     // 'udp' | 'tcp' | 'tls'

    @IsOptional()
    @IsString()
    codecs?: string;                        // 'ulaw' | 'ulaw,alaw' | 'ulaw,alaw,opus'

    @IsOptional()
    @IsString()
    fromDomain?: string;                    // e.g. 'kodensolutions.pstn.twilio.com'

    @IsOptional()
    @IsString()
    fromNumber?: string;                    // e.g. '+19785033847'

    @IsOptional()
    @IsBoolean()
    isPrimary?: boolean;                    // make this the default outbound trunk

    @IsOptional()
    @IsString()
    sipProviderId?: string;                 // optional link to sip_providers
}

export class UpdateTrunkDto {
    @IsOptional()
    @IsString()
    trunkName?: string;

    @IsOptional()
    @IsString()
    sipServer?: string;

    @IsOptional()
    @IsNumber()
    sipPort?: number;

    @IsOptional()
    @IsString()
    username?: string;

    @IsOptional()
    @IsString()
    password?: string;

    @IsOptional()
    @IsString()
    transport?: string;

    @IsOptional()
    @IsString()
    codecs?: string;

    @IsOptional()
    @IsString()
    fromDomain?: string;

    @IsOptional()
    @IsString()
    fromNumber?: string;

    @IsOptional()
    @IsBoolean()
    isPrimary?: boolean;

    @IsOptional()
    @IsString()
    status?: string;                        // 'active' | 'disabled'
}

// =========================================================
// DID DTOs
// =========================================================

export class AddDidDto {
    // The phone number to add, e.g. '+19785033847'
    @IsString()
    phoneNumber: string;

    // Where inbound calls go: 'extension' | 'ivr' | 'queue'
    @IsOptional()
    @IsString()
    inboundRoute?: string;

    // Target for the route
    @IsOptional()
    @IsString()
    routeTarget?: string;
}