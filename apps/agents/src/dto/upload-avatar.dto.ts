export class UploadAvatarDto {
    agentConfigId: string;
    fileData: string; // Base64 encoded file data
    fileName: string; // Original file name
}
