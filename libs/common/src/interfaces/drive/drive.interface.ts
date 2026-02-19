export interface DriveWebhookHeaders {
    'x-goog-channel-id': string;
    'x-goog-resource-state': string;
    'x-goog-resource-id': string;
    'x-goog-channel-expiration': string;
}

export interface DriveChannelInfo {
    channelId: string;
    userId: string;
    projectId: string;
    resourceId?: string;
    expiration: Date;
}

export interface DriveChangeNotification {
    userId: string;
    channelId: string;
    resourceId: string;
    resourceState: string;
    receivedAt: string;
}

export interface GoogleDriveConfig {
    clientId: string;
    clientSecret: string;
    redirectUri: string;
    scopes: string[];
}
