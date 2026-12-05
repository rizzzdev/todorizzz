import type { TaskLifecyclePort } from './port';
import type { TaskLifecycleState } from './types';
import type { ApiResponse } from '../common/types';

export class TaskLifecycleRepository {
  constructor(private readonly adapter: TaskLifecyclePort) {}

  async startTask(name: string, onProgress?: (state: TaskLifecycleState) => void): Promise<ApiResponse<TaskLifecycleState>> {
    return this.adapter.startTask(name, onProgress);
  }

  async getTaskStatus(id: string): Promise<ApiResponse<TaskLifecycleState | null>> {
    return this.adapter.getTaskStatus(id);
  }
}
