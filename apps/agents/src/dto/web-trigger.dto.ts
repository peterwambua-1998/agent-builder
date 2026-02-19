export class WebTriggerConfigDto {
    domain: string;
    widgetPosition?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
    widgetColor?: string;
    widgetTitle?: string;
    embedToken?: string;
}

export class CreateWebSessionDto {
    agentId: string;
    domain: string;
    sessionId: string;
    userAgent?: string;
    ipAddress?: string;
}

export class WebMessageDto {
    sessionId: string;
    message?: string;
    agentId: string;
    projectId: string;
    type?: string;
}

export class WebSessionResponseDto {
    sessionId: string;
    agentId: string;
    domain: string;
    createdAt: Date;
    expiresAt: Date;
    status: 'active' | 'completed' | 'abandoned';
    variables: Record<string, any>;
}
