import {
    Controller,
    Post,
    Get,
    Put,
    Delete,
    Param,
    Body,
    Headers,
    HttpException,
    HttpStatus,
    BadRequestException,
    Res
} from '@nestjs/common';
import { Response } from 'express';
import * as fs from 'fs';
import * as path from 'path';
import { WebTriggerService } from './web-trigger.service';
import { WorkflowEngineService } from '../services/workflow-engine.service';
import { WebMessageDto, WebTriggerConfigDto } from '../dto/web-trigger.dto';

@Controller('agent')
export class WebTriggerController {
    constructor(
        private readonly webTriggerService: WebTriggerService,
        private readonly workflowEngineService: WorkflowEngineService
    ) {}

    /**
     * Create a new web session
     * POST /agent/:agentId/web-session
     */
    @Post(':agentId/web-session')
    async createWebSession(
        @Param('agentId') agentId: string,
        @Headers('origin') origin: string,
        @Headers('user-agent') userAgent: string,
        @Body('projectId') projectId: string
    ) {
        if (!origin) {
            throw new BadRequestException('Origin header is required');
        }

        try {
            const session = await this.webTriggerService.createSession(
                agentId,
                projectId,
                origin,
                userAgent
            );

            return {
                sessionId: session.sessionId,
                agentId: session.agentId,
                projectId: session.projectId,
                domain: session.domain,
                createdAt: session.createdAt,
                expiresAt: session.expiresAt,
                status: session.status
            };
        } catch (error) {
            throw new HttpException(
                `Failed to create session: ${error.message}`,
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }

    /**
     * Get session details
     * GET /agent/:agentId/web-session/:sessionId
     */
    @Get(':agentId/web-session/:sessionId')
    async getSession(
        @Param('agentId') agentId: string,
        @Param('sessionId') sessionId: string
    ) {
        try {
            const session = await this.webTriggerService.getSession(sessionId);

            return {
                sessionId: session.sessionId,
                agentId: session.agentId,
                domain: session.domain,
                status: session.status,
                variables: session.variables || {},
                messageCount: Array.isArray(session.messages)
                    ? session.messages.length
                    : 0,
                createdAt: session.createdAt,
                expiresAt: session.expiresAt
            };
        } catch (error) {
            throw new HttpException(error.message, HttpStatus.NOT_FOUND);
        }
    }

    /**
     * Process web message - now with workflow execution
     * POST /agents/:agentId/web-message
     */
    @Post(':agentId/web-message')
    async processWebMessage(
        @Param('agentId') agentId: string,
        @Body() messageDto: WebMessageDto,
        @Headers('origin') origin: string
    ) {
        if (!origin || !messageDto.sessionId) {
            throw new BadRequestException(
                'Missing required fields: origin, sessionId'
            );
        }

        try {
            // Get session
            const session = await this.webTriggerService.getSession(
                messageDto.sessionId
            );

            console.log('messageDto', messageDto);

            // Verify domain matches
            if (
                !this.webTriggerService.validateDomain(session.domain, origin)
            ) {
                throw new HttpException(
                    'Origin does not match configured domain',
                    HttpStatus.FORBIDDEN
                );
            }

            // Store user message only if provided (not for start trigger)
            if (messageDto.message) {
                await this.webTriggerService.addMessage(
                    messageDto.sessionId,
                    'user',
                    messageDto.message
                );
            }

            // Prepare execution context
            const systemState = session.variables._system || {
                currentNodeId: null,
                componentIndex: 0,
                status: 'idle',
                waitingFor: null
            };

            // Execute workflow
            const result = await this.workflowEngineService.executeWorkflow(
                agentId,
                messageDto.projectId,
                messageDto.sessionId,
                session.variables,
                systemState,
                messageDto.message || '', // Pass empty string if undefined
                session.userId
            );

            console.log();

            // Store bot messages
            for (const message of result.messages) {
                if (message.role === 'bot') {
                    await this.webTriggerService.addMessage(
                        messageDto.sessionId,
                        'bot',
                        typeof message.content === 'string'
                            ? message.content
                            : JSON.stringify(message.content),
                        undefined,
                        messageDto.type
                    );
                }
            }

            // Update session variables and state
            const updatedVariables = {
                ...result.variables,
                _system: result.systemState
            };

            await this.webTriggerService.updateVariables(
                messageDto.sessionId,
                updatedVariables
            );

            return {
                success: true,
                messages: result.messages,
                isWaiting: result.systemState.status === 'waiting_for_input',
                waitingFor: result.systemState.waitingFor,
                waitingData: result.systemState.waitingData,
                variables: result.variables
            };
        } catch (error) {
            if (error.status) {
                throw error;
            }
            console.error('Workflow execution error:', error);
            throw new HttpException(
                `Failed to process message: ${error.message}`,
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }

    /**
     * Get session messages
     * GET /agents/:agentId/web-session/:sessionId/messages
     */
    @Get(':agentId/web-session/:sessionId/messages')
    async getMessages(
        @Param('agentId') agentId: string,
        @Param('sessionId') sessionId: string
    ) {
        try {
            const messages =
                await this.webTriggerService.getMessages(sessionId);
            const session = await this.webTriggerService.getSession(sessionId); // Fetch full session to get variables

            console.log(messages);

            return {
                sessionId,
                messageCount: messages.length,
                messages,
                variables: session.variables || {}
            };
        } catch (error) {
            throw new HttpException(error.message, HttpStatus.NOT_FOUND);
        }
    }

    /**
     * Update session variables
     * PUT /agents/:agentId/web-session/:sessionId/variables
     */
    @Put(':agentId/web-session/:sessionId/variables')
    async updateVariables(
        @Param('agentId') agentId: string,
        @Param('sessionId') sessionId: string,
        @Body() variables: Record<string, any>
    ) {
        try {
            const session = await this.webTriggerService.updateVariables(
                sessionId,
                variables
            );

            return {
                sessionId: session.sessionId,
                variables: session.variables || {}
            };
        } catch (error) {
            throw new HttpException(error.message, HttpStatus.NOT_FOUND);
        }
    }

    /**
     * Close session
     * POST /agents/:agentId/web-session/:sessionId/close
     */
    @Post(':agentId/web-session/:sessionId/close')
    async closeSession(
        @Param('agentId') agentId: string,
        @Param('sessionId') sessionId: string,
        @Body('status') status?: 'completed' | 'abandoned'
    ) {
        try {
            const session = await this.webTriggerService.closeSession(
                sessionId,
                status || 'completed'
            );

            return {
                sessionId: session.sessionId,
                status: session.status
            };
        } catch (error) {
            throw new HttpException(error.message, HttpStatus.NOT_FOUND);
        }
    }

    /**
     * Get session analytics
     * GET /agents/:agentId/web-analytics
     */
    @Get(':agentId/web-analytics')
    async getAnalytics(@Param('agentId') agentId: string) {
        try {
            const analytics =
                await this.webTriggerService.getSessionAnalytics(agentId);
            return analytics;
        } catch (error) {
            throw new HttpException(
                error.message,
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }

    /**
     * Serve embed script from frontend
     * GET /agents/:agentId/embed.js
     */
    @Get(':agentId/embed.js')
    async getEmbedScript(
        @Param('agentId') agentId: string,
        @Res() res: Response
    ) {
        try {
            // Read embed.js from backend assets directory
            // Handle both standard structure (../assets) and webpack bundle (./assets)
            const path = require('path');
            const fs = require('fs');

            let embedPath = path.join(__dirname, '../assets/embed.js');

            if (!fs.existsSync(embedPath)) {
                embedPath = path.join(__dirname, 'assets/embed.js');
            }

            const embedScript = fs.readFileSync(embedPath, 'utf-8');

            // Replace agentId placeholder in the script
            const populatedScript = embedScript.replace(
                "const agentId = scriptTag?.dataset.agentId || '';",
                `const agentId = '${agentId}';`
            );

            res.setHeader(
                'Content-Type',
                'application/javascript; charset=utf-8'
            );
            res.setHeader('Cache-Control', 'public, max-age=3600');
            res.setHeader('Access-Control-Allow-Origin', '*');
            res.send(populatedScript);
        } catch (error) {
            console.error('Failed to serve embed script:', error);
            throw new HttpException(
                'Failed to load embed script',
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }

    /**
     * Get embed configuration
     * GET /agents/:agentId/embed-config
     */
    @Get(':agentId/embed-config')
    async getEmbedConfig(@Param('agentId') agentId: string) {
        return {
            agentId,
            embedUrl: `/agents/${agentId}/embed.js`,
            apiEndpoint: `/agents/${agentId}`,
            version: '1.0.0',
            documentation: {
                basic: `<script src="${process.env.API_URL || 'https://your-domain'}/agents/${agentId}/embed.js" data-agent-id="${agentId}" async></script>`,
                customized: `<script src="${process.env.API_URL || 'https://your-domain'}/agents/${agentId}/embed.js" data-agent-id="${agentId}" data-position="bottom-left" data-color="%23FF5733" data-title="Support" async></script>`
            }
        };
    }
}
