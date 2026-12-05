import type { TaskLifecyclePort } from '../../modules/lifecycle/port';
import type { TaskLifecycleState } from '../../modules/lifecycle/types';
import type { ApiResponse } from '../../modules/common/types';

export class ServerTaskLifecycleAdapter implements TaskLifecyclePort {
  private activeTasks = new Map<string, TaskLifecycleState>();

  async startTask(
    name: string,
    onProgress?: (state: TaskLifecycleState) => void
  ): Promise<ApiResponse<TaskLifecycleState>> {
    const randomId = Array.from(crypto.getRandomValues(new Uint8Array(8)))
      .map((byteItem) => byteItem.toString(16).padStart(2, '0'))
      .join('');
    const id = 'task_job_' + randomId;
    const now = new Date().toISOString();

    const state: TaskLifecycleState = {
      id,
      name,
      progress: 0,
      status: 'PENDING',
      message: 'Menyiapkan proses di server...',
      startedAt: now
    };

    this.activeTasks.set(id, state);
    if (onProgress) onProgress({ ...state });

    // Simulasi proses asinkron latar belakang di server
    let currentProgress = 0;
    const interval = setInterval(() => {
      currentProgress += 20;
      if (currentProgress < 100) {
        state.status = 'PROCESSING';
        state.progress = currentProgress;
        state.message = `Memproses data server (${currentProgress}%)...`;
      } else {
        state.status = 'COMPLETED';
        state.progress = 100;
        state.message = 'Proses server berhasil diselesaikan!';
        state.completedAt = new Date().toISOString();
        clearInterval(interval);
      }
      this.activeTasks.set(id, { ...state });
      if (onProgress) onProgress({ ...state });
    }, 400);

    return { success: true, data: state, message: 'Tugas latar belakang server dimulai' };
  }

  async getTaskStatus(id: string): Promise<ApiResponse<TaskLifecycleState | null>> {
    const state = this.activeTasks.get(id);
    return { success: true, data: state || null };
  }
}
