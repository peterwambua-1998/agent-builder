export const WEBHOOK_REGISTRATION_SEED = [
    {
        name: 'Outlook Mail Webhook',
        source: 'outlook',
        eventType: 'outlook_mail_webhook',
        endpointUrl:
            'https://1990099ce349.ngrok-free.app/integrations/outlook/webhook',
        secretToken: 'super-secret-token', // could be used for signature validation
        headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer your-verification-token'
        },
        isActive: true,
        failureCount: 0,
        lastTriggeredAt: null
    },
    {
        name: 'Google Pub/Sub Topic Webhook',
        source: 'google',
        eventType: 'google_pub_sub_topic',
        endpointUrl: 'projects/savanah-461107/topics/gmail-watch',
        secretToken: 'super-secret-token',
        headers: {
            'Content-Type': 'application/json'
        },
        isActive: true,
        failureCount: 0,
        lastTriggeredAt: null
    }
];
