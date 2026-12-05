import type { AppAdapters } from '../types';
import { HttpTaskAdapter } from './http-task.adapter';
import { HttpAttachmentAdapter } from './http-attachment.adapter';
import { HttpAuthAdapter } from './http-auth.adapter';
import { HttpFileStorageAdapter } from './http-file.adapter';
import { HttpTaskLifecycleAdapter } from './http-task-lifecycle.adapter';

export const clientAdapters: AppAdapters = {
  task: new HttpTaskAdapter(),
  attachment: new HttpAttachmentAdapter(),
  auth: new HttpAuthAdapter(),
  fileStorage: new HttpFileStorageAdapter(),
  taskLifecycle: new HttpTaskLifecycleAdapter()
};

export {
  HttpTaskAdapter,
  HttpAttachmentAdapter,
  HttpAuthAdapter,
  HttpFileStorageAdapter,
  HttpTaskLifecycleAdapter
};
