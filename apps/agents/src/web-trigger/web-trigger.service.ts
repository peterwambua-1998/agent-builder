import {
    Injectable,
    BadRequestException,
    NotFoundException,
    ForbiddenException
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { WebSession } from '../models/web-session.model';
import {
    WebTriggerConfigDto,
    CreateWebSessionDto,
    WebMessageDto
} from '../dto/web-trigger.dto';
import { v4 as uuidv4 } from 'uuid';

import { Agent } from '../models/agent.model';

@Injectable()
export class WebTriggerService {
    private readonly SESSION_EXPIRY_MINUTES = 60;

    constructor(
        @InjectModel(WebSession) private webSessionModel: typeof WebSession
    ) {}

    // ... (validateDomain and createSession remain same)
    /**
     * Validate domain origin for CORS
     */
    validateDomain(configuredDomain: string, requestDomain: string): boolean {
        // Normalize domains
        const normalized = (domain: string) =>
            domain
                .toLowerCase()
                .replace(/^https?:\/\//, '')
                .replace(/\/$/, '');

        const configured = normalized(configuredDomain);
        const request = normalized(requestDomain);

        // Exact match or wildcard subdomains
        return request === configured || request.endsWith(`.${configured}`);
    }

    /**
     * Create a new web session
     */
    async createSession(
        agentId: string,
        projectId: string,
        domain: string,
        userAgent?: string,
        ipAddress?: string
    ): Promise<WebSession> {
        const sessionId = `web_${uuidv4()}`;
        const expiresAt = new Date(
            Date.now() + this.SESSION_EXPIRY_MINUTES * 60 * 1000
        );

        const session = await this.webSessionModel.create({
            sessionId,
            agentId,
            projectId,
            domain,
            variables: {},
            messages: [],
            status: 'active',
            expiresAt,
            userAgent,
            ipAddress
        });

        return session;
    }
    /**
     * Get session by ID
     */
    async getSession(sessionId: string): Promise<WebSession> {
        const session = await this.webSessionModel.findOne({
            where: { sessionId },
            include: [Agent]
        });

        if (!session) {
            throw new NotFoundException(`Session ${sessionId} not found`);
        }

        // Check if session has expired
        if (session.expiresAt < new Date()) {
            session.status = 'abandoned';
            await session.save();
            throw new BadRequestException('Session has expired');
        }

        return session;
    }

    /**
     * Add message to session
     */
    async addMessage(
        sessionId: string,
        role: 'user' | 'bot',
        content: string,
        variableSnapshot?: Record<string, any>,
        type?: string
    ): Promise<WebSession> {
        console.log('message');

        const session = await this.getSession(sessionId);

        const message = {
            role,
            content,
            timestamp: new Date(),
            variableSnapshot: variableSnapshot || session.variables,
            type
        };

        let messages = Array.from(session.messages);
        messages.push(message);

        let row = await session.update(
            {
                messages,
                updatedAt: new Date()
            },
            {
                where: { id: sessionId }
            }
        );

        console.log('row==', JSON.stringify(row, null, 2));

        return session;
    }

    /**
     * Update session variables
     */
    async updateVariables(
        sessionId: string,
        variables: Record<string, any>
    ): Promise<WebSession> {
        const session = await this.getSession(sessionId);

        // Merge with existing variables
        const newVariables = {
            ...(typeof session.variables === 'object' ? session.variables : {}),
            ...variables
        };

        session.variables = newVariables;
        session.updatedAt = new Date();

        await session.save();
        return session;
    }

    /**
     * Get session messages
     */
    async getMessages(sessionId: string) {
        const session = await this.getSession(sessionId);
        return Array.isArray(session.messages) ? session.messages : [];
    }

    /**
     * Get session variables
     */
    async getVariables(sessionId: string): Promise<Record<string, any>> {
        const session = await this.getSession(sessionId);
        return typeof session.variables === 'object' ? session.variables : {};
    }

    /**
     * Close session
     */
    async closeSession(
        sessionId: string,
        status: 'completed' | 'abandoned' = 'completed'
    ): Promise<WebSession> {
        const session = await this.getSession(sessionId);
        session.status = status;
        session.updatedAt = new Date();
        await session.save();
        return session;
    }

    /**
     * Cleanup expired sessions (can be run periodically)
     */
    async cleanupExpiredSessions(): Promise<number> {
        const result = await this.webSessionModel.destroy({
            where: {
                expiresAt: { [require('sequelize').Op.lt]: new Date() },
                status: 'abandoned'
            }
        });

        return result;
    }

    /**
     * Get session analytics
     */
    async getSessionAnalytics(
        agentId: string,
        startDate?: Date,
        endDate?: Date
    ) {
        const where: any = { agentId };

        if (startDate || endDate) {
            where.createdAt = {};
            if (startDate)
                where.createdAt[require('sequelize').Op.gte] = startDate;
            if (endDate) where.createdAt[require('sequelize').Op.lte] = endDate;
        }

        const sessions = await this.webSessionModel.findAll({ where });

        return {
            totalSessions: sessions.length,
            activeSessions: sessions.filter((s) => s.status === 'active')
                .length,
            completedSessions: sessions.filter((s) => s.status === 'completed')
                .length,
            abandonedSessions: sessions.filter((s) => s.status === 'abandoned')
                .length,
            totalMessages: sessions.reduce((sum, s) => {
                const msgs = Array.isArray(s.messages) ? s.messages : [];
                return sum + msgs.length;
            }, 0),
            averageSessionDuration:
                this.calculateAverageSessionDuration(sessions)
        };
    }

    private calculateAverageSessionDuration(sessions: WebSession[]): number {
        if (sessions.length === 0) return 0;

        const totalDuration = sessions.reduce((sum, session) => {
            const duration =
                new Date(session.updatedAt).getTime() -
                new Date(session.createdAt).getTime();
            return sum + duration;
        }, 0);

        return Math.round(totalDuration / sessions.length / 1000); // in seconds
    }

    private checkLeadDataFromSystemVariables(sessionId: string, variables: Record<string, any>): void {
        try {
            
        } catch (error) {
            throw new Error(`Error checking lead data from system variables for session ${sessionId}: ${error.message}`);
            
        }
    }
}
