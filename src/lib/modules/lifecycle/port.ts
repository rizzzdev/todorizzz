import type { ApiResponse } from '../common/types';
import type { TaskLifecycleState } from './types';

export interface TaskLifecyclePort {
  startTask(name: string, onProgress?: (state: TaskLifecycleState) => void): Promise<ApiResponse<TaskLifecycleState>>;
  getTaskStatus(id: string): Promise<ApiResponse<TaskLifecycleState | null>>;
}
