export class UpdateAgentConfigDto {
    userId?: string; // Optional if userId can be updated
    projectId?: string; // Optional if projectId can be updated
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
