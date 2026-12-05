import type { TaskLifecyclePort } from '../../modules/lifecycle/port';
import type { TaskLifecycleState } from '../../modules/lifecycle/types';
import type { ApiResponse } from '../../modules/common/types';

export class HttpTaskLifecycleAdapter implements TaskLifecyclePort {
  async startTask(name: string, onProgress?: (state: TaskLifecycleState) => void): Promise<ApiResponse<TaskLifecycleState>> {
    const response = await fetch('/api/tasks/export');
    const json = await response.json();
    return {
      success: true,
      data: {
        id: json.lifecycleTaskId || 'task_' + Math.random().toString(36).substring(2, 9),
        name,
        status: 'PROCESSING',
        progress: 0,
        startedAt: new Date().toISOString()
      }
    };
  }

  async getTaskStatus(id: string): Promise<ApiResponse<TaskLifecycleState | null>> {
    const response = await fetch(`/api/tasks/${id}`);
    if (!response.ok) return { success: false, data: null, error: 'Task tidak ditemukan' };
    const json = await response.json();
    return { success: true, data: json };
  }
}
