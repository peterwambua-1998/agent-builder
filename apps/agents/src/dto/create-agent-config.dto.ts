export class CreateAgentConfigDto {
    agentId: string; // Agent ID is required to create a config for it
    userId: string;
    projectId: string;
    agentAvatar?: string;
    chatIcon?: string;
    primaryColor?: string;
    secondaryColor?: string;
    interfaceWidth?: string;
    messageBubbleStyle?: string;
    fontSize?: string;
    headerTitle?: string;
    messageDelaySeconds?: number;
    displayType?: string;
}
