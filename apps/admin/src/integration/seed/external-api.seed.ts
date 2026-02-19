import { ApiCategory, AuthMethod } from '../database-models/external_api.model';

export const EXTERNAL_API_SEED = [
    {
        name: 'Gmail',
        slug: 'gmail',
        provider: 'Google',
        description: 'Gmail API for accessing user emails.',
        category: ApiCategory.WORKFLOW,
        base_url: 'https://gmail.googleapis.com',
        auth_method: AuthMethod.OAUTH2,
        documentation_url: 'https://developers.google.com/gmail/api',
        config: JSON.stringify({
            redirect_url: 'http://localhost:3000/integrations/google/callback/'
        }),
        is_active: true,
        icon_url: 'https://gmail.com/icon.png'
    },
    {
        name: 'YouTube',
        slug: 'youtube',
        provider: 'Google',
        description: 'YouTube API for accessing video content.',
        category: ApiCategory.WORKFLOW,
        base_url: 'https://youtube.googleapis.com',
        auth_method: AuthMethod.OAUTH2,
        documentation_url: 'https://developers.google.com/youtube/api',
        config: JSON.stringify({
            redirect_url: 'http://localhost:3000/integrations/google/callback/'
        }),
        is_active: true,
        icon_url: 'https://youtube.com/icon.png'
    },
    {
        name: 'Google Sheets',
        slug: 'google_sheets',
        provider: 'Google',
        description: 'Google Sheets API for accessing spreadsheet data.',
        category: ApiCategory.WORKFLOW,
        base_url: 'https://sheets.googleapis.com',
        auth_method: AuthMethod.OAUTH2,
        documentation_url: 'https://developers.google.com/sheets/api',
        config: JSON.stringify({
            redirect_url: 'https://yourapp.com/auth/callback'
        }),
        is_active: true,
        icon_url: 'https://sheets.google.com/icon.png'
    },
    {
        name: 'Telegram',
        slug: 'telegram',
        provider: 'Telegram',
        description: 'Telegram API for accessing Telegram bot features.',
        category: ApiCategory.WORKFLOW,
        base_url: 'https://api.telegram.org',
        auth_method: AuthMethod.OAUTH2,
        documentation_url: 'https://core.telegram.org/bots/api',
        config: JSON.stringify({}),
        is_active: true,
        icon_url: 'https://telegram.org/icon.png'
    },
    {
        name: 'TikTok',
        slug: 'tiktok',
        provider: 'TikTok',
        description: 'TikTok API for accessing user videos and data.',
        category: ApiCategory.WORKFLOW,
        base_url: 'https://open.tiktokapis.com',
        auth_method: AuthMethod.OAUTH2,
        documentation_url: 'https://developers.tiktok.com/doc/login-kit-web',
        config: JSON.stringify({
            redirect_url:
                'https://db2e6cedd10d.ngrok-free.app/integrations/tiktok/redirect'
        }),
        is_active: true,
        icon_url: 'https://tiktok.com/icon.png'
    },
    {
        name: 'Slack',
        slug: 'slack',
        provider: 'Slack',
        description: 'Slack API for accessing workspace data and messages.',
        category: ApiCategory.WORKFLOW,
        base_url: 'https://slack.com/api',
        auth_method: AuthMethod.OAUTH2,
        documentation_url: 'https://api.slack.com/',
        config: JSON.stringify({
            redirect_url:
                'https://redirectmeto.com/http://localhost:3000/integrations/slack/redirect'
        }),
        is_active: true,
        icon_url: 'https://slack.com/icon.png'
    },
    {
        name: 'Discord Authorization',
        slug: 'discord_auth',
        provider: 'Discord',
        description: 'Discord API for accessing server data and messages.',
        category: ApiCategory.WORKFLOW,
        base_url: 'https://discord.com/api',
        auth_method: AuthMethod.OAUTH2,
        documentation_url: 'https://discord.com/developers/docs/intro',
        config: JSON.stringify({
            redirect_url: 'http://localhost:3000/integrations/discord/callback'
        }),
        is_active: true,
        icon_url: 'https://discord.com/icon.png'
    },
    {
        name: 'Discord Bot',
        slug: 'discord_bot',
        provider: 'Discord',
        description: 'Discord Bot API for accessing server data and messages.',
        category: ApiCategory.WORKFLOW,
        base_url: 'https://discord.com/api',
        auth_method: AuthMethod.OAUTH2,
        documentation_url: 'https://discord.com/developers/docs/intro',
        config: JSON.stringify({}),
        is_active: true,
        icon_url: 'https://discord.com/icon.png'
    },
    {
        name: 'Outlook',
        slug: 'outlook',
        provider: 'Microsoft',
        description: 'Outlook API for accessing user emails and calendar.',
        category: ApiCategory.WORKFLOW,
        base_url: 'https://graph.microsoft.com',
        auth_method: AuthMethod.OAUTH2,
        documentation_url:
            'https://docs.microsoft.com/en-us/graph/api/overview',
        config: JSON.stringify({
            redirect_url: 'http://localhost:3000/integrations/outlook/redirect'
        }),
        is_active: true,
        icon_url: 'https://outlook.com/icon.png'
    },
    {
        name: 'YouTube Self Auth',
        slug: 'youtube_self',
        provider: 'Google',
        description: 'YouTube API for accessing video content with self auth.',
        category: ApiCategory.WORKFLOW,
        base_url: 'https://youtube.googleapis.com',
        auth_method: AuthMethod.OAUTH2,
        documentation_url: 'https://developers.google.com/youtube/api',
        config: JSON.stringify({
            redirect_url:
                'http://localhost:3000/integrations/youtube/self/callback'
        }),
        is_active: true,
        icon_url: 'https://youtube.com/icon.png'
    },
    {
        name: 'Langchain Models',
        slug: 'ai',
        provider: 'LANGCHAIN',
        description: 'Langchain Models for AI integrations.',
        category: ApiCategory.AI_KB,
        base_url: 'https://api.langchain.com',
        auth_method: AuthMethod.OAUTH2,
        documentation_url:
            'https://python.langchain.com/docs/get_started/introduction.html',
        config: JSON.stringify({}),
        is_active: true,
        icon_url: 'https://langchain.com/icon.png'
    }
];
