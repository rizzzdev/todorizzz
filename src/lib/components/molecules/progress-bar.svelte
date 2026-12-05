<script lang="ts">
  import type { LifecycleStatus } from '../../modules/lifecycle/types';

  interface Props {
    progress: number; // 0 to 100
    status?: LifecycleStatus;
    title?: string;
    message?: string;
    class?: string;
  }

  const {
    progress,
    status = 'PROCESSING',
    title = 'Proses Latar Belakang',
    message,
    class: customClass = ''
  }: Props = $props();

  const statusColors: Record<LifecycleStatus, string> = {
    PENDING: 'bg-cream-muted text-ink-secondary',
    PROCESSING: 'bg-maroon-800 text-white',
    COMPLETED: 'bg-emerald-600 text-white',
    FAILED: 'bg-rose-600 text-white'
  };
</script>

<div
  class="flex flex-col gap-2 p-4 bg-cream-surface border border-cream-border rounded-xl shadow-xs {customClass}"
>
  <div class="flex items-center justify-between text-xs font-medium">
    <span class="font-semibold text-ink-primary">{title}</span>
    <span
      class="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider {statusColors[status]}"
    >
      {status} ({progress}%)
    </span>
  </div>

  <!-- Progress Track -->
  <div class="w-full h-2 bg-cream-muted rounded-full overflow-hidden">
    <div
      class="h-full bg-maroon-800 transition-all duration-300 ease-out rounded-full"
      style="width: {Math.min(100, Math.max(0, progress))}%;"
    ></div>
  </div>

  {#if message}
    <p class="text-xs text-ink-muted">{message}</p>
  {/if}
</div>
