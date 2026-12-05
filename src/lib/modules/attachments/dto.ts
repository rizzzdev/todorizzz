export interface CreateAttachmentInput {
  taskId: string;
  fileName: string;
  fileSize: number;
  fileType: string;
  fileBlob?: Blob;
}

export interface AttachmentFilterDto {
  taskId?: string;
  includeDeleted?: boolean;
}
