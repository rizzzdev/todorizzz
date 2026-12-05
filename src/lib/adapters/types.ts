import type { TaskPort } from '../modules/tasks/port';
import type { TaskAttachmentPort } from '../modules/attachments/port';
import type { AuthPort } from '../modules/auth/port';
import type { FileStoragePort } from '../modules/storage/port';
import type { TaskLifecyclePort } from '../modules/lifecycle/port';

export type AdapterMode = 'indexeddb' | 'prisma';

/**
 * AppAdapters: Bundel seluruh port adapters aplikasi
 */
export interface AppAdapters {
  task: TaskPort;
  attachment: TaskAttachmentPort;
  auth: AuthPort;
  fileStorage: FileStoragePort;
  taskLifecycle: TaskLifecyclePort;
}
