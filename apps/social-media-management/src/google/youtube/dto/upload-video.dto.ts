export interface UploadVideoDto {
    userId?: string;
    userEmail: string;
    filePath: string;
    title: string;
    description?: string;
    privacyStatus?: 'public' | 'private' | 'unlisted';
    tags?: string[];
}
