import {
    Injectable,
    Logger,
    InternalServerErrorException,
    NotFoundException,
    BadRequestException
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import * as crypto from 'crypto';

@Injectable()
export class AdminCredentialsService {
    private readonly logger = new Logger(AdminCredentialsService.name);

    constructor(private readonly httpService: HttpService) {
        this.setupHttpInterceptors();
    }

    private readonly BASE_URL = `${process.env.ADMIN_SERVER_URL || 'http://localhost:8080'}/api/integrations`;

    /**
     * Setup HTTP request/response interceptors for comprehensive logging
     */
    private setupHttpInterceptors(): void {
        // Request interceptor
        this.httpService.axiosRef.interceptors.request.use(
            (config) => {
                this.logger.log(
                    `🚀 Making API request to: ${config.method?.toUpperCase()} ${config.url}`
                );
                this.logger.debug(
                    `Request config: ${JSON.stringify({
                        baseURL: config.baseURL,
                        timeout: config.timeout,
                        headers: config.headers
                            ? Object.keys(config.headers)
                            : []
                    })}`
                );
                return config;
            },
            (error) => {
                this.logger.error(
                    '❌ Request interceptor error:',
                    error.message
                );
                return Promise.reject(error);
            }
        );

        // Response interceptor
        this.httpService.axiosRef.interceptors.response.use(
            (response) => {
                this.logger.log(
                    `✅ API response from ${response.config.url}: ${response.status} ${response.statusText}`
                );
                this.logger.debug(
                    `Response data keys: ${response.data ? Object.keys(response.data) : 'No data'}`
                );
                return response;
            },
            (error) => {
                const url = error.config?.url || 'unknown';
                if (error.code === 'ECONNREFUSED') {
                    this.logger.error(
                        `🚫 API connection refused to ${url} - Server may be down`
                    );
                } else if (error.code === 'ETIMEDOUT') {
                    this.logger.error(`⏰ API request timeout to ${url}`);
                } else if (error.code === 'ENOTFOUND') {
                    this.logger.error(`🔍 DNS resolution failed for ${url}`);
                } else if (error.response) {
                    this.logger.error(
                        `❌ API error ${error.response.status}: ${error.response.statusText} for ${url}`
                    );
                    this.logger.debug(
                        `Error response data: ${JSON.stringify(error.response.data)}`
                    );
                } else {
                    this.logger.error(`❌ Network/API error: ${error.message}`);
                }
                return Promise.reject(error);
            }
        );
    }

    /**
     * Test API connection health
     */
    async checkApiConnection(): Promise<{
        connected: boolean;
        error?: string;
        responseTime?: number;
    }> {
        const startTime = Date.now();
        try {
            this.logger.log('🔍 Testing API connection...');

            // Test with a lightweight endpoint
            const response = await firstValueFrom(
                this.httpService.get(`${this.BASE_URL}/health`, {
                    timeout: 5000,
                    validateStatus: (status) => status < 500
                })
            );

            const responseTime = Date.now() - startTime;
            this.logger.log(`✅ API connection successful (${responseTime}ms)`);
            return { connected: true, responseTime };
        } catch (err: any) {
            const responseTime = Date.now() - startTime;
            let error = 'Unknown error';

            if (err.code === 'ECONNREFUSED') {
                error = 'API server not running or connection refused';
            } else if (err.code === 'ETIMEDOUT') {
                error = 'Connection timeout';
            } else if (err.code === 'ENOTFOUND') {
                error = 'DNS resolution failed - check URL';
            } else {
                error = err.message || 'Connection failed';
            }

            this.logger.error(
                `❌ API connection failed: ${error} (${responseTime}ms)`
            );
            return { connected: false, error, responseTime };
        }
    }

    async getCredentials<T extends Record<string, string>>(
        slug: string,
        typeMap: Record<keyof T, string>
    ): Promise<T> {
        try {
            this.logger.log(`🔑 Fetching credentials for slug: ${slug}`);
            this.logger.debug(
                `Credential types requested: ${Object.values(typeMap).join(', ')}`
            );

            const response = await firstValueFrom(
                this.httpService.get(
                    `${this.BASE_URL}/api-credentials/by-slug/${slug}`
                )
            );
            this.logger.log(`📊 Retrieved ${response.data}`);

            const credentials = response.data as Array<{
                credentialType: string;
                credentialValue: string;
            }>;
            this.logger.log(
                `📊 Retrieved ${credentials?.length || 0} credentials for slug: ${slug}`
            );

            if (credentials) {
                this.logger.debug(
                    `Available credential types: ${credentials.map((c) => c.credentialType).join(', ')}`
                );
            }

            const result = {} as T;
            for (const key in typeMap) {
                const match = credentials.find(
                    (c) => c.credentialType === typeMap[key]
                );
                if (!match?.credentialValue) {
                    this.logger.error(
                        `❌ ${slug} credential "${typeMap[key]}" is missing from available types`
                    );
                    throw new NotFoundException(
                        `${slug} credential "${typeMap[key]}" is missing.`
                    );
                }
                result[key] = match.credentialValue as T[typeof key];
                this.logger.debug(
                    `✅ Found credential: ${key} -> ${typeMap[key]}`
                );
            }

            this.logger.log(
                `✅ Successfully retrieved all ${Object.keys(typeMap).length} credentials for slug: ${slug}`
            );
            return result;
        } catch (err: any) {
            this.logger.error(
                `❌ Failed to fetch credentials for slug: ${slug}`,
                err.stack
            );

            if (err instanceof NotFoundException) {
                throw err;
            }

            throw new InternalServerErrorException(
                `Failed to fetch credentials for slug: ${slug}`
            );
        }
    }

    async getScopesFromAdmin(slug: string): Promise<string[]> {
        try {
            this.logger.log(`🔐 Fetching scopes for slug: ${slug}`);

            const response = await firstValueFrom(
                this.httpService.get(
                    `${this.BASE_URL}/api-permissions/by-slug/${slug}/scopes`
                )
            );

            const scopes = response.data as string[];
            this.logger.log(
                `📋 Retrieved ${scopes?.length || 0} scopes for slug: ${slug}`
            );
            this.logger.debug(`Scopes: ${scopes?.join(', ') || 'None'}`);

            return scopes;
        } catch (err: any) {
            this.logger.error(
                `❌ Failed to fetch scopes for slug: ${slug}`,
                err.stack
            );
            throw new InternalServerErrorException(
                `Failed to fetch scopes for slug: ${slug}`
            );
        }
    }

    async getRedirectUriFromAdmin(slug: string): Promise<string> {
        try {
            this.logger.log(`🔗 Fetching redirect URI for slug: ${slug}`);

            const response = await firstValueFrom(
                this.httpService.get(
                    `${this.BASE_URL}/external-apis/by-slug/${slug}`
                )
            );

            const externalApi = response.data;
            this.logger.debug(
                `External API raw response: ${JSON.stringify(externalApi)}`
            );

            if (!externalApi || !externalApi.config) {
                throw new Error(
                    `External API config missing for slug: ${slug}`
                );
            }

            // Handle both cases: config might be a string (JSON) or already an object
            let config: any;
            if (typeof externalApi.config === 'string') {
                this.logger.debug(`Config is a string, parsing JSON...`);
                config = JSON.parse(externalApi.config);
            } else {
                this.logger.debug(`Config is already an object.`);
                config = externalApi.config;
            }

            const redirectUri = config.redirect_url;
            if (!redirectUri) {
                throw new Error(
                    `redirect_url not found in config for slug: ${slug}`
                );
            }

            this.logger.log(
                `✅ Retrieved redirect URI for slug: ${slug} -> ${redirectUri}`
            );
            return redirectUri;
        } catch (err: any) {
            this.logger.error(
                `❌ Failed to fetch redirect URI for slug: ${slug}`,
                err.stack || err.message
            );
            throw new InternalServerErrorException(
                `Failed to fetch redirect URI for slug: ${slug}`
            );
        }
    }

    async getCredentialsFromAdmin(slug: string) {
        try {
            this.logger.log(
                `🚀 Starting comprehensive credential fetch for slug: ${slug}`
            );

            const [creds, redirectUri, scopesAPI] = await Promise.all([
                this.getCredentials<{ clientId: string; clientSecret: string }>(
                    slug,
                    { clientId: 'client_id', clientSecret: 'client_secret' }
                ),
                this.getRedirectUriFromAdmin(slug),
                this.getScopesFromAdmin(slug)
            ]);

            if (!redirectUri) {
                this.logger.error(
                    `❌ ${slug} OAuth2 redirect URI is missing or empty`
                );
                throw new NotFoundException(
                    `${slug} OAuth2 redirect URI is missing.`
                );
            }

            const result = {
                clientId: creds.clientId,
                clientSecret: creds.clientSecret,
                redirectUri,
                scopesAPI
            };

            this.logger.log(
                `✅ Successfully retrieved all credentials for slug: ${slug}`
            );
            this.logger.debug(
                `Credential summary: clientId=${!!result.clientId}, clientSecret=${!!result.clientSecret}, redirectUri=${!!result.redirectUri}, scopes=${result.scopesAPI?.length || 0}`
            );

            return result;
        } catch (err: any) {
            this.logger.error(
                `❌ Failed to fetch credentials from admin for slug: ${slug}`,
                err.stack
            );
            throw new InternalServerErrorException(
                `Failed to fetch credentials from admin for slug: ${slug}`
            );
        }
    }

    async getTelegramCredentialsFromAdmin(slug: string) {
        try {
            this.logger.log(
                `📱 Fetching Telegram credentials for slug: ${slug}`
            );

            const { apiHash, apiId } = await this.getCredentials(slug, {
                apiHash: 'apiHash',
                apiId: 'apiId'
            });

            const numericApiId = Number(apiId);
            if (isNaN(numericApiId)) {
                this.logger.error(
                    `❌ Invalid apiId format for slug ${slug}: ${apiId}`
                );
                throw new BadRequestException(
                    `Invalid apiId format for slug ${slug}`
                );
            }

            this.logger.log(
                `✅ Successfully retrieved Telegram credentials for slug: ${slug}`
            );
            this.logger.debug(
                `Telegram creds: apiId=${numericApiId}, apiHash=${!!apiHash}`
            );

            return { apiHash, apiId: numericApiId };
        } catch (err: any) {
            this.logger.error(
                `❌ Failed to fetch Telegram credentials for slug: ${slug}`,
                err.stack
            );
            throw new InternalServerErrorException(
                `Failed to fetch Telegram credentials for slug: ${slug}`
            );
        }
    }

    async getDiscordAuthCredentialsFromAdmin(provider: string) {
        try {
            this.logger.log(
                `🎮 Fetching Discord auth credentials for provider: ${provider}`
            );

            const [redirect_url, cred, scope] = await Promise.all([
                this.getRedirectUriFromAdmin(provider),
                this.getCredentials<{ clientId: string; clientSecret: string }>(
                    provider,
                    { clientId: 'client_id', clientSecret: 'client_secret' }
                ),
                this.getScopesFromAdmin(provider)
            ]);

            if (!redirect_url) {
                this.logger.error(
                    `❌ ${provider} OAuth2 redirect URI is missing`
                );
                throw new NotFoundException(
                    `${provider} OAuth2 redirect URI is missing.`
                );
            }

            const result = {
                clientId: cred.clientId,
                clientSecret: cred.clientSecret,
                redirectUri: redirect_url,
                scopesAPI: scope
            };

            this.logger.log(
                `✅ Successfully retrieved Discord auth credentials for provider: ${provider}`
            );
            this.logger.debug(
                `Discord auth summary: clientId=${!!result.clientId}, clientSecret=${!!result.clientSecret}, redirectUri=${!!result.redirectUri}, scopes=${result.scopesAPI?.length || 0}`
            );

            return result;
        } catch (err: any) {
            this.logger.error(
                `❌ Failed to fetch Discord auth credentials for provider: ${provider}`,
                err.stack
            );
            throw new InternalServerErrorException(
                `Failed to fetch Discord auth credentials for provider: ${provider}`
            );
        }
    }

    async getDiscordBotCredentialsFromAdmin(provider: string) {
        try {
            this.logger.log(
                `🤖 Fetching Discord bot credentials for provider: ${provider}`
            );

            const [cred, scope] = await Promise.all([
                this.getCredentials<{ token: string }>(provider, {
                    token: 'token'
                }),
                this.getScopesFromAdmin(provider)
            ]);

            this.logger.log(
                `✅ Successfully retrieved Discord bot credentials for provider: ${provider}`
            );
            this.logger.debug(
                `Discord bot summary: token=${!!cred.token}, scopes=${scope?.length || 0}`
            );

            return { token: cred.token, scope };
        } catch (err: any) {
            this.logger.error(
                `❌ Failed to fetch Discord bot credentials for provider: ${provider}`,
                err.stack
            );
            throw new InternalServerErrorException(
                `Failed to fetch Discord bot credentials for provider: ${provider}`
            );
        }
    }

    async getGeneralSetting(userId: string, adminClient: ClientProxy) {
        try {
            this.logger.log(`⚙️ Fetching general settings for user: ${userId}`);

            const generalSetting = await firstValueFrom(
                adminClient.send('generalsettings.findActive', { userId })
            );

            if (!generalSetting.success) {
                this.logger.error(
                    `❌ General settings for user ${userId} not found: ${generalSetting.error}`
                );
                throw new NotFoundException(
                    `General settings for user ${userId} not found, ${generalSetting.error}`
                );
            }

            this.logger.log(
                `✅ Successfully retrieved general settings for user: ${userId}`
            );
            this.logger.debug(
                `General settings success: ${generalSetting.success}`
            );

            return generalSetting;
        } catch (err: any) {
            this.logger.error(
                `❌ Failed to fetch general settings for user ${userId}`,
                err.stack
            );
            throw new InternalServerErrorException(
                `Failed to fetch general settings for user ${userId}`
            );
        }
    }

    async getWebhookByEventType(adminClient: ClientProxy, eventType: string) {
        try {
            this.logger.log(`🪝 Fetching webhook by event type: ${eventType}`);

            const webhook = await firstValueFrom(
                adminClient.send(
                    'webhook-registration.findByEventType',
                    eventType
                )
            );

            if (!webhook) {
                this.logger.error(
                    `❌ Webhook with event type ${eventType} not found`
                );
                throw new NotFoundException(
                    `Webhook with event type ${eventType} not found`
                );
            }

            this.logger.log(
                `✅ Successfully retrieved webhook for event type: ${eventType}`
            );
            this.logger.debug(`Webhook data: ${JSON.stringify(webhook)}`);

            return webhook;
        } catch (err: any) {
            this.logger.error(
                `❌ Failed to fetch webhook by event type: ${eventType}`,
                err.stack
            );
            throw new InternalServerErrorException(
                `Failed to fetch webhook by event type: ${eventType}`
            );
        }
    }

    /**
     * Comprehensive service status check
     */
    async getServiceStatus(): Promise<{
        apiConnection: {
            connected: boolean;
            error?: string;
            responseTime?: number;
        };
        baseUrl: string;
        timestamp: string;
    }> {
        this.logger.log('📊 Performing comprehensive service status check...');

        const apiConnection = await this.checkApiConnection();

        const status = {
            apiConnection,
            baseUrl: this.BASE_URL,
            timestamp: new Date().toISOString()
        };

        this.logger.log(
            `📋 Service status: API ${apiConnection.connected ? 'Connected' : 'Disconnected'}`
        );

        return status;
    }
}
