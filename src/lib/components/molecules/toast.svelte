<script lang="ts">
  import Icon from '../atoms/icon.svelte';
  import Button from '../atoms/button.svelte';
  import type { ToastItem } from './types';

  interface Props {
    toast: ToastItem;
    onclose: (id: string) => void;
  }

  const { toast, onclose }: Props = $props();

  let remaining = $state(100);
  let intervalId: ReturnType<typeof setInterval> | null = null;
  const step = 50; // ms

  $effect(() => {
    const duration = toast.durationMs || 5000;
    const decrement = (step / duration) * 100;
    intervalId = setInterval(() => {
      remaining -= decrement;
      if (remaining <= 0) {
        if (intervalId) clearInterval(intervalId);
        onclose(toast.id);
      }
    }, step);

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  });

  function handleAction() {
    if (toast.onAction) {
      toast.onAction();
    }
    onclose(toast.id);
  }
</script>

<div
  class="relative flex flex-col overflow-hidden bg-ink-primary text-cream-surface rounded-xl shadow-lg border border-cream-border/20 min-w-[300px] max-w-[420px] transition-all"
  role="alert"
>
  <div class="flex items-center justify-between gap-3 px-4 py-3">
    <div class="flex items-center gap-2.5">
      {#if toast.type === 'error'}
        <span class="text-rose-400 flex items-center">
          <Icon name="error" size="sm" />
        </span>
      {:else}
        <span class="text-emerald-400 flex items-center">
          <Icon name="check_circle" size="sm" />
        </span>
      {/if}
      <span class="text-sm font-medium">{toast.message}</span>
    </div>

    <div class="flex items-center gap-2">
      {#if toast.actionText}
        <button
          type="button"
          onclick={handleAction}
          class="px-2.5 py-1 text-xs font-bold text-amber-300 hover:text-amber-200 uppercase tracking-wider underline cursor-pointer"
        >
          {toast.actionText}
        </button>
      {/if}

      <button
        type="button"
        onclick={() => onclose(toast.id)}
        class="text-cream-muted hover:text-white p-1 rounded cursor-pointer"
        aria-label="Tutup"
      >
        <Icon name="close" size="sm" />
      </button>
    </div>
  </div>

  <!-- Countdown Progress Bar -->
  <div class="w-full h-1 bg-ink-secondary">
    <div
      class="h-full bg-maroon-300 transition-all duration-75"
      style="width: {Math.max(0, remaining)}%;"
    ></div>
  </div>
</div>
