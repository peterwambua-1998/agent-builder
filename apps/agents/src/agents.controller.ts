import { Controller } from '@nestjs/common';
import { AgentsService } from './agents.service';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { UpdateAgentDto, AgentResponseDto } from './dto/agents.dto';
import { EmailService } from './services/email.service';

@Controller()
export class AgentsController {
    constructor(
        private readonly agentsService: AgentsService,
        private readonly emailService: EmailService
    ) {}

    @MessagePattern('agents.mailQrCode')
    async mailQrCode(
        @Payload()
        data: {
            to: string;
            subject: string;
            body: string;
            isHtml?: boolean;
            qrCodeImage?: string;
        }
    ): Promise<{ success: boolean }> {
        const result = await this.emailService.sendEmail(data);
        return { success: result.success };
    }

    @MessagePattern('agents.findAll')
    async findAll(
        @Payload() data: { userId: string; projectId: string }
    ): Promise<AgentResponseDto[]> {
        return this.agentsService.findAll(data.userId, data.projectId);
    }

    @MessagePattern('agents.findOne')
    async findOne(@Payload() data: { id: string }): Promise<AgentResponseDto> {
        return this.agentsService.findOne(data.id);
    }

    @MessagePattern('agents.create')
    async create(@Payload() createAgentDto: any): Promise<AgentResponseDto> {
        return this.agentsService.create(createAgentDto);
    }

    @MessagePattern('agents.update')
    async update(
        @Payload() data: { id: string; updateAgentDto: UpdateAgentDto }
    ): Promise<AgentResponseDto> {
        return this.agentsService.update(data.id, data.updateAgentDto);
    }

    @MessagePattern('agents.remove')
    async remove(@Payload() data: { id: string }): Promise<any> {
        return this.agentsService.remove(data.id);
    }

    @MessagePattern('agents.config')
    async getConfig(@Payload() data: { id: string }): Promise<any> {
        return this.agentsService.getConfig(data.id);
    }

    @MessagePattern('agents.updateMessageDelay')
    async updateMessageDelay(
        @Payload() data: { agentId: string; messageDelaySeconds: number }
    ): Promise<{ success: boolean; messageDelaySeconds: number }> {
        return this.agentsService.updateMessageDelay(
            data.agentId,
            data.messageDelaySeconds
        );
    }

    @MessagePattern('save_audio_flow')
    async saveAudioFlow(
        @Payload() file: Express.Multer.File
    ): Promise<{ path: string }> {
        return this.agentsService.saveAudioFlow(file);
    }

    @MessagePattern('save_image_flow')
    async saveImageFlow(
        @Payload() file: Express.Multer.File
    ): Promise<{ path: string }> {
        return this.agentsService.saveImageFlow(file);
    }

    @MessagePattern('save_video_flow')
    async saveVideoFlow(
        @Payload() file: Express.Multer.File
    ): Promise<{ path: string }> {
        return this.agentsService.saveVideoFlow(file);
    }

    @MessagePattern('get_settings')
    async getSettings(@Payload() data: { agentId: string }): Promise<any> {
        console.log('agentId', data.agentId);
        let response = await this.agentsService.getSettings(data.agentId);
        console.log('response', response);
        return response;
    }

    @MessagePattern('update_settings')
    async updateSettings(
        @Payload() data: { agentId: string; updateDto: any }
    ): Promise<any> {
        return this.agentsService.updateSettings(data.agentId, data.updateDto);
    }

    @MessagePattern('ask_model')
    async askModel(@Payload() data: any): Promise<any> {
        return this.agentsService.askModel(data);
    }

    @MessagePattern('agents.syncVariables')
    async syncVariables(@Payload() data: any) {
        console.log('Received syncVariables data:', data);
        return this.agentsService.syncVariables(data);
    }

    @MessagePattern('agents.createShortLink')
    async createShortLink(
        @Payload() data: { url: string }
    ): Promise<{ shortUrl: string }> {
        return this.agentsService.createShortLink(data.url);
    }

    @MessagePattern('agents.triggerCheckout')
    async triggerCheckout(
        @Payload()
        data: {
            sessionId: string;
            projectId: string;
            agentId: string;
        }
    ): Promise<{ success: boolean }> {
        const result = await this.agentsService.triggerCheckout(
            data.agentId,
            data.projectId,
            data.sessionId
        );
        return { success: result.success };
    }
}
