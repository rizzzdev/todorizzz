export type LifecycleStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';

export interface TaskLifecycleState {
  id: string;
  name: string;
  progress: number; // 0 to 100
  status: LifecycleStatus;
  message?: string;
  startedAt: Date | string;
  completedAt?: Date | string | null;
}
