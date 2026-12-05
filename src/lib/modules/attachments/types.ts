/**
 * Entitas TaskAttachment murni selaras model TaskAttachment pada prisma/schema.prisma
 */
export interface TaskAttachment {
  id: string;
  taskId: string;
  fileName: string;
  fileSize: number;
  fileType: string;
  filePath: string;

  // Audit Timestamps
  createdAt: Date | string;
  updatedAt: Date | string;
  deletedAt: Date | string | null;

  // Actor Attribution
  createdBy: string | null;
  updatedBy: string | null;
  deletedBy: string | null;

  // UI Preview Helper (Prototype Stage 3)
  blobUrl?: string;
}

export interface CreateAttachmentDto {
  taskId: string;
  fileName: string;
  fileSize: number;
  fileType: string;
  fileBlob?: Blob;
}
