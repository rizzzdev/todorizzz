import type { TaskLifecycleRepository } from './repository';
import type { TaskLifecycleState } from './types';
import type { ApiResponse } from '../common/types';

export class TaskLifecycleService {
  constructor(private readonly repo: TaskLifecycleRepository) {}

  async startTask(name: string, onProgress?: (state: TaskLifecycleState) => void): Promise<ApiResponse<TaskLifecycleState>> {
    return this.repo.startTask(name, onProgress);
  }

  async getTaskStatus(id: string): Promise<ApiResponse<TaskLifecycleState | null>> {
    return this.repo.getTaskStatus(id);
  }
}
