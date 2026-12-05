import type { AppAdapters } from './adapters/types';
import { clientAdapters } from './adapters/client/index';

import { TaskRepository, TaskService } from './modules/tasks';
import { TaskAttachmentRepository, TaskAttachmentService } from './modules/attachments';
import { AuthRepository, AuthService } from './modules/auth';
import { FileStorageRepository, FileStorageService } from './modules/storage';
import { TaskLifecycleRepository, TaskLifecycleService } from './modules/lifecycle';

// 🔀 SWAP POINT — TAHAP 5 (productionAdapters di Server Bun 1.4+, clientAdapters di Browser UI Svelte 5)
let adapters: AppAdapters = clientAdapters;

if (typeof window === 'undefined') {
  const { productionAdapters } = await import('./adapters/production');
  adapters = productionAdapters;
}

export class AppContainer {
  // Repositories
  public readonly taskRepo: TaskRepository;
  public readonly attachmentRepo: TaskAttachmentRepository;
  public readonly authRepo: AuthRepository;
  public readonly fileStorageRepo: FileStorageRepository;
  public readonly taskLifecycleRepo: TaskLifecycleRepository;

  // Services
  public readonly taskService: TaskService;
  public readonly attachmentService: TaskAttachmentService;
  public readonly authService: AuthService;
  public readonly fileStorageService: FileStorageService;
  public readonly taskLifecycleService: TaskLifecycleService;

  constructor(currentAdapters: AppAdapters) {
    // 1. Injeksi Adapter ke Repositori
    this.taskRepo = new TaskRepository(currentAdapters.task);
    this.attachmentRepo = new TaskAttachmentRepository(currentAdapters.attachment);
    this.authRepo = new AuthRepository(currentAdapters.auth);
    this.fileStorageRepo = new FileStorageRepository(currentAdapters.fileStorage);
    this.taskLifecycleRepo = new TaskLifecycleRepository(currentAdapters.taskLifecycle);

    // 2. Injeksi Repositori ke Service
    this.taskService = new TaskService(this.taskRepo);
    this.attachmentService = new TaskAttachmentService(this.attachmentRepo);
    this.authService = new AuthService(this.authRepo);
    this.fileStorageService = new FileStorageService(this.fileStorageRepo);
    this.taskLifecycleService = new TaskLifecycleService(this.taskLifecycleRepo);
  }
}

/**
 * Singleton Container Aplikasi
 */
export const container = new AppContainer(adapters);
