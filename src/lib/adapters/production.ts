import type { AppAdapters } from './types';
import { PrismaTaskAdapter } from './tasks/prisma-task.adapter';
import { PrismaAttachmentAdapter } from './attachments/prisma-attachment.adapter';
import { PrismaAuthAdapter } from './auth/prisma-auth.adapter';
import { DiskFileStorageAdapter } from './storage/disk-file.adapter';
import { ServerTaskLifecycleAdapter } from './lifecycle/server-task-lifecycle.adapter';

/**
 * Bundel Adapter Produksi (Tahap 4 — PostgreSQL & Disk Storage on Bun 1.4+)
 */
export const productionAdapters: AppAdapters = {
  task: new PrismaTaskAdapter(),
  attachment: new PrismaAttachmentAdapter(),
  auth: new PrismaAuthAdapter(),
  fileStorage: new DiskFileStorageAdapter(),
  taskLifecycle: new ServerTaskLifecycleAdapter()
};
