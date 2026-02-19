export interface AddCommentDto {
    videoId: string;
    commentText: string;
    userId: string;
}

export interface DeleteCommentDto {
    commentId: string;
    userId: string;
}
