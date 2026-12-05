import { onDestroy } from 'svelte';

export type TaskProgressStatus = 'IDLE' | 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';

export interface TaskPollState {
  readonly taskId: string | null;
  readonly progress: number;
  readonly status: TaskProgressStatus;
  readonly message: string | null;
  readonly result: unknown;
  readonly error: string | null;
  readonly isPolling: boolean;
}

export function createTaskPoller(defaultIntervalMs: number = 1000) {
  let taskId = $state<string | null>(null);
  let progress = $state<number>(0);
  let status = $state<TaskProgressStatus>('IDLE');
  let message = $state<string | null>(null);
  let result = $state<unknown>(null);
  let error = $state<string | null>(null);
  let isPolling = $state<boolean>(false);

  let pollTimer: ReturnType<typeof setInterval> | null = null;

  async function checkProgress() {
    if (!taskId) return;

    try {
      const response = await fetch(`/api/tasks/${taskId}`);
      if (!response.ok) {
        if (response.status === 404) {
          error = 'Task tidak ditemukan';
          status = 'FAILED';
          stop();
          return;
        }
        throw new Error(`HTTP Error ${response.status}`);
      }

      const data = await response.json();
      progress = data.progress ?? 0;
      status = data.status ?? 'PROCESSING';
      message = data.message ?? null;
      result = data.result ?? null;

      if (status === 'COMPLETED' || status === 'FAILED') {
        if (status === 'FAILED') {
          error = data.error || 'Eksekusi task gagal';
        }
        stop();
      }
    } catch (pollError) {
      error = pollError instanceof Error ? pollError.message : 'Gagal menghubungi server';
      status = 'FAILED';
      stop();
    }
  }

  function start(newTaskId: string) {
    stop();
    taskId = newTaskId;
    progress = 0;
    status = 'PENDING';
    message = 'Memulai proses...';
    result = null;
    error = null;
    isPolling = true;

    // First immediate check
    checkProgress();
    pollTimer = setInterval(checkProgress, defaultIntervalMs);
  }

  function stop() {
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
    isPolling = false;
  }

  function reset() {
    stop();
    taskId = null;
    progress = 0;
    status = 'IDLE';
    message = null;
    result = null;
    error = null;
  }

  try {
    onDestroy(() => {
      stop();
    });
  } catch {
    // If instantiated outside of component lifecycle
  }

  return {
    get taskId() {
      return taskId;
    },
    get progress() {
      return progress;
    },
    get status() {
      return status;
    },
    get message() {
      return message;
    },
    get result() {
      return result;
    },
    get error() {
      return error;
    },
    get isPolling() {
      return isPolling;
    },
    start,
    stop,
    reset
  };
}
