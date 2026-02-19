export const API_PERMISSION_SEED = {
    gmail: [
        {
            code: 'profile',
            label: 'View Profile',
            description: 'Allows viewing the user’s basic profile information',
            oauthScope: 'https://www.googleapis.com/auth/userinfo.profile',
            requiredForEndpoints: true,
            isRequired: true
        },
        {
            code: 'email',
            label: 'View Email Address',
            description: 'Allows viewing the user’s email address',
            oauthScope: 'https://www.googleapis.com/auth/userinfo.email',
            requiredForEndpoints: true,
            isRequired: true
        },
        {
            code: 'read_emails',
            label: 'Read Emails',
            description: 'Allows reading emails from the user’s Gmail account',
            oauthScope: 'https://www.googleapis.com/auth/gmail.readonly',
            requiredForEndpoints: true,
            isRequired: true
        },
        {
            code: 'send_emails',
            label: 'Send Emails',
            description: 'Allows sending emails on behalf of the user',
            oauthScope: 'https://www.googleapis.com/auth/gmail.send',
            requiredForEndpoints: false,
            isRequired: false
        }
    ],

    youtube: [
        {
            code: 'view_channels',
            label: 'View YouTube Channels',
            description:
                'Read basic info about YouTube channels linked to the user',
            oauthScope: 'https://www.googleapis.com/auth/youtube.readonly',
            requiredForEndpoints: true,
            isRequired: true
        },
        {
            code: 'manage_videos',
            label: 'Manage YouTube Videos',
            description:
                'Allows uploading, updating and deleting YouTube videos',
            oauthScope: 'https://www.googleapis.com/auth/youtube.upload',
            requiredForEndpoints: false,
            isRequired: false
        },
        {
            code: 'view_analytics',
            label: 'View YouTube Analytics',
            description:
                'Allows reading YouTube Analytics reports for the user’s channel',
            oauthScope: 'https://www.googleapis.com/auth/yt-analytics.readonly',
            requiredForEndpoints: false,
            isRequired: false
        }
    ],

    google_sheets: [
        {
            code: 'read_sheets',
            label: 'Read Google Sheets',
            description:
                'Allows reading data from spreadsheets the user has access to',
            oauthScope: 'https://www.googleapis.com/auth/spreadsheets.readonly',
            requiredForEndpoints: true,
            isRequired: true
        },
        {
            code: 'write_sheets',
            label: 'Write to Google Sheets',
            description:
                'Allows creating, updating, and deleting data in spreadsheets',
            oauthScope: 'https://www.googleapis.com/auth/spreadsheets',
            requiredForEndpoints: false,
            isRequired: false
        },
        {
            code: 'drive_metadata',
            label: 'View Drive Metadata',
            description: 'Allows listing spreadsheets available to the user',
            oauthScope:
                'https://www.googleapis.com/auth/drive.metadata.readonly',
            requiredForEndpoints: false,
            isRequired: false
        }
    ],

    slack: [
        {
            code: 'channels_read',
            label: 'View Public Channels',
            description:
                'Read information about public channels in a workspace',
            oauthScope: 'channels:read',
            requiredForEndpoints: true,
            isRequired: true
        },
        {
            code: 'chat_write',
            label: 'Send Messages',
            description: 'Send messages as the user or bot',
            oauthScope: 'chat:write',
            requiredForEndpoints: false,
            isRequired: false
        },
        {
            code: 'users_read',
            label: 'View Workspace Users',
            description:
                'Read basic information about members of the workspace',
            oauthScope: 'users:read',
            requiredForEndpoints: false,
            isRequired: false
        }
    ],

    discord_auth: [
        {
            code: 'identify',
            label: 'Identify User',
            description:
                'Allows identifying the user and getting their basic profile data',
            oauthScope: 'identify',
            requiredForEndpoints: true,
            isRequired: true
        },
        {
            code: 'guilds',
            label: 'View Guilds',
            description: 'Get a list of guilds (servers) the user is in',
            oauthScope: 'guilds',
            requiredForEndpoints: true,
            isRequired: true
        },
        {
            code: 'bot',
            label: 'Add Bot to Guild',
            description: 'Allows adding the bot to a server during OAuth2 flow',
            oauthScope: 'bot',
            requiredForEndpoints: false,
            isRequired: false
        }
    ],
    discord_bot: [
        {
            code: 'guilds',
            label: 'Guilds',
            description:
                'Receive events about guilds (servers) the bot is in (required to see server list, names, and basic metadata)',
            oauthScope: 'Guilds',
            requiredForEndpoints: true,
            isRequired: true
        },
        {
            code: 'guild_messages',
            label: 'Guild Messages',
            description:
                'Receive message events from guild text channels (needed for message-based features)',
            oauthScope: 'GuildMessages',
            requiredForEndpoints: true,
            isRequired: true
        },
        {
            code: 'message_content',
            label: 'Message Content',
            description:
                'Read the content of messages in guild channels (needed if bot reacts to message text)',
            oauthScope: 'MessageContent',
            requiredForEndpoints: true,
            isRequired: true
        },
        {
            code: 'guild_members',
            label: 'Guild Members',
            description:
                'Receive member join, leave, and update events (required for membership-based features)',
            oauthScope: 'GuildMembers',
            requiredForEndpoints: false,
            isRequired: true
        }
    ],

    tiktok: [
        {
            code: 'user_info_basic',
            label: 'View TikTok Profile Info',
            description: 'Get user’s profile info like username, avatar, bio',
            oauthScope: 'user.info.basic',
            requiredForEndpoints: true,
            isRequired: true
        },
        {
            code: 'video_list',
            label: 'View Videos',
            description: 'Get the list of videos uploaded by the user',
            oauthScope: 'video.list',
            requiredForEndpoints: false,
            isRequired: false
        },
        {
            code: 'video_upload',
            label: 'Upload Videos',
            description: 'Upload new videos to the user’s TikTok account',
            oauthScope: 'video.upload',
            requiredForEndpoints: false,
            isRequired: false
        }
    ],

    outlook: [
        {
            code: 'profile',
            label: 'View Profile',
            description:
                'Allows reading user profile data from Microsoft Graph',
            oauthScope: 'https://graph.microsoft.com/User.Read',
            requiredForEndpoints: true,
            isRequired: true
        },
        {
            code: 'email',
            label: 'Read Emails',
            description: 'Read user email via Microsoft Graph',
            oauthScope: 'https://graph.microsoft.com/Mail.Read',
            requiredForEndpoints: true,
            isRequired: true
        },
        {
            code: 'send_mail',
            label: 'Send Emails',
            description: 'Send email on behalf of the user',
            oauthScope: 'https://graph.microsoft.com/Mail.Send',
            requiredForEndpoints: false,
            isRequired: false
        },
        {
            code: 'calendars_read',
            label: 'Read Calendar',
            description: 'Read user’s calendar events',
            oauthScope: 'https://graph.microsoft.com/Calendars.Read',
            requiredForEndpoints: false,
            isRequired: false
        }
    ],
    youtube_self: [
        {
            code: 'read_comments',
            label: 'Read Comments',
            description: 'Allows reading comments on the user’s YouTube videos',
            oauthScope: 'https://www.googleapis.com/auth/youtube.force-ssl',
            requiredForEndpoints: true,
            isRequired: true
        }
    ]
};
