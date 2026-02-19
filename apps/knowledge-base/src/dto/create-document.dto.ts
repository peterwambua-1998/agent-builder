// create-document.dto.ts
export interface CreateDocumentDto {
    dataSourceId: string;
    type: string;
    textSource?: string;
    documentUrl?: string;
    webUrl?: string;
    videoUrl?: string;
    audioUrl?: string;
    imageUrl?: string;
}

export class CreateDataSourceDto {
    title: string;
    fileId?: string;
    pageToken?: string;
    lastRevisionId?: string;
    status?: 'pending' | 'processed' | 'failed';
    jobId?: number;
    projectId: string;
    userId: string;
}
