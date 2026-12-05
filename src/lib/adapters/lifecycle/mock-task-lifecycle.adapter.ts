import type { TaskLifecyclePort } from '../../modules/lifecycle/port';
import type { TaskLifecycleState } from '../../modules/lifecycle/types';
import type { ApiResponse } from '../../modules/common/types';

export class MockTaskLifecycleAdapter implements TaskLifecyclePort {
  private activeTasks = new Map<string, TaskLifecycleState>();

  async startTask(
    name: string,
    onProgress?: (state: TaskLifecycleState) => void
  ): Promise<ApiResponse<TaskLifecycleState>> {
    const id = 'task_job_' + Math.random().toString(36).substring(2, 9);
    const now = new Date().toISOString();

    const state: TaskLifecycleState = {
      id,
      name,
      progress: 0,
      status: 'PENDING',
      message: 'Menyiapkan proses...',
      startedAt: now
    };

    this.activeTasks.set(id, state);
    if (onProgress) onProgress({ ...state });

    // Simulate async progress via setInterval
    let currentProgress = 0;
    const interval = setInterval(() => {
      currentProgress += 20;
      if (currentProgress < 100) {
        state.status = 'PROCESSING';
        state.progress = currentProgress;
        state.message = `Memproses data (${currentProgress}%)...`;
      } else {
        state.status = 'COMPLETED';
        state.progress = 100;
        state.message = 'Proses berhasil diselesaikan!';
        state.completedAt = new Date().toISOString();
        clearInterval(interval);
      }
      this.activeTasks.set(id, { ...state });
      if (onProgress) onProgress({ ...state });
    }, 400);

    return { success: true, data: state, message: 'Tugas latar belakang dimulai' };
  }

  async getTaskStatus(id: string): Promise<ApiResponse<TaskLifecycleState | null>> {
    const state = this.activeTasks.get(id);
    return { success: true, data: state || null };
  }
}
