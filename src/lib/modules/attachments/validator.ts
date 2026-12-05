import { z } from 'zod';

export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

export const ALLOWED_FILE_TYPES = [
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'application/pdf',
  'text/plain',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
];

export const createAttachmentSchema = z.object({
  taskId: z.string().min(1, 'Task ID wajib disertakan'),
  fileName: z.string().min(1, 'Nama file wajib ada').max(255),
  fileSize: z.number().int().max(MAX_FILE_SIZE, 'Ukuran file maksimal 10 MB'),
  fileType: z
    .string()
    .refine((fileTypeString) => ALLOWED_FILE_TYPES.includes(fileTypeString) || fileTypeString.startsWith('image/'), {
      message: 'Tipe file tidak didukung (.png, .jpg, .webp, .pdf, .txt, .docx)'
    })
});
