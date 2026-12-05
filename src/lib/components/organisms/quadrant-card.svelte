<script lang="ts">
  import Icon from '../atoms/icon.svelte';
  import Badge from '../atoms/badge.svelte';
  import TaskCard from './task-card.svelte';
  import type { Task, TaskQuadrant } from '../../modules/tasks/types';
  import { QUADRANT_DEFINITIONS } from '../../modules/tasks/types';

  interface Props {
    quadrant: TaskQuadrant;
    tasks: Task[];
    onquickadd?: (quadrant: TaskQuadrant, title: string) => void;
    ontogglecomplete?: (task: Task) => void;
    onedit?: (task: Task) => void;
    ondelete?: (task: Task) => void;
    onmovequadrant?: (task: Task, targetQuadrant: TaskQuadrant) => void;
    ondroptask?: (taskId: string, targetQuadrant: TaskQuadrant) => void;
    ontriggerconfetti?: (coordinateX: number, coordinateY: number) => void;
    class?: string;
  }

  const {
    quadrant,
    tasks = [],
    onquickadd,
    ontogglecomplete,
    onedit,
    ondelete,
    onmovequadrant,
    ondroptask,
    ontriggerconfetti,
    class: customClass = ''
  }: Props = $props();

  const meta = $derived(QUADRANT_DEFINITIONS[quadrant]);
  let isDragOver = $state(false);
  let quickTitle = $state('');
  let isAdding = $state(false);

  function handleQuickSubmit(event: SubmitEvent | KeyboardEvent) {
    if (event instanceof KeyboardEvent && event.key !== 'Enter') return;
    event.preventDefault();
    if (!quickTitle.trim()) return;

    if (onquickadd) {
      onquickadd(quadrant, quickTitle.trim());
    }
    quickTitle = '';
    isAdding = false;
  }

  function handleDragOver(dragEvent: DragEvent) {
    dragEvent.preventDefault();
    isDragOver = true;
  }

  function handleDragLeave() {
    isDragOver = false;
  }

  function handleDrop(dropEvent: DragEvent) {
    dropEvent.preventDefault();
    isDragOver = false;
    if (dropEvent.dataTransfer) {
      const taskId = dropEvent.dataTransfer.getData('text/plain');
      if (taskId && ondroptask) {
        ondroptask(taskId, quadrant);
      }
    }
  }

  const activeCount = $derived(tasks.filter((taskItem) => taskItem.status !== 'DONE').length);
</script>

<div
  role="region"
  aria-label={meta.title}
  ondragover={handleDragOver}
  ondragleave={handleDragLeave}
  ondrop={handleDrop}
  class="flex flex-col h-full rounded-2xl border transition-all duration-200 {meta.borderClass} {meta.bgClass} {isDragOver
    ? 'ring-2 ring-maroon-800 scale-[1.01]'
    : ''} {customClass}"
>
  <!-- Quadrant Header -->
  <div class="flex items-center justify-between p-4 border-b {meta.borderClass} bg-cream-surface/60 rounded-t-2xl">
    <div class="flex items-center gap-2.5">
      <div class="w-8 h-8 rounded-lg flex items-center justify-center {meta.accentClass}">
        <Icon name={meta.icon} size="sm" />
      </div>
      <div class="flex flex-col">
        <div class="flex items-center gap-2">
          <h3 class="font-bold text-sm text-ink-primary leading-tight">
            {meta.title}
          </h3>
          <span class="px-2 py-0.2 text-[10px] font-bold rounded-full {meta.badgeClass}">
            {activeCount}
          </span>
        </div>

        <!-- Sumbu Eisenhower Badges (Super Intuitif di Mobile & Desktop) -->
        <div class="flex flex-wrap items-center gap-1.5 mt-1">
          <!-- Sumbu Kepentingan -->
          <span
            class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider {quadrant === 'DO_FIRST' || quadrant === 'SCHEDULE'
              ? 'bg-maroon-100 text-maroon-800 border border-maroon-200'
              : 'bg-cream-surface text-ink-muted border border-cream-border'}"
          >
            <Icon name={quadrant === 'DO_FIRST' || quadrant === 'SCHEDULE' ? 'star' : 'remove_circle_outline'} size="sm" class="text-[11px]" />
            <span>{quadrant === 'DO_FIRST' || quadrant === 'SCHEDULE' ? 'Penting' : 'Tidak Penting'}</span>
          </span>

          <!-- Sumbu Urgensi -->
          <span
            class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider {quadrant === 'DO_FIRST' || quadrant === 'DELEGATE'
              ? 'bg-rose-100 text-rose-800 border border-rose-200'
              : 'bg-cream-surface text-ink-muted border border-cream-border'}"
          >
            <Icon name={quadrant === 'DO_FIRST' || quadrant === 'DELEGATE' ? 'bolt' : 'schedule'} size="sm" class="text-[11px]" />
            <span>{quadrant === 'DO_FIRST' || quadrant === 'DELEGATE' ? 'Mendesak' : 'Tidak Mendesak'}</span>
          </span>
        </div>
      </div>
    </div>

    <!-- Quick Add Toggle Button -->
    <button
      type="button"
      onclick={() => (isAdding = !isAdding)}
      class="p-1.5 text-ink-secondary hover:text-ink-primary hover:bg-cream-surface rounded-lg transition-colors cursor-pointer"
      title="Tambah tugas cepat"
    >
      <Icon name={isAdding ? 'close' : 'add'} size="sm" />
    </button>
  </div>

  <!-- Inline Quick-Add Input -->
  {#if isAdding}
    <div class="p-3 bg-cream-surface/80 border-b {meta.borderClass}">
      <form onsubmit={handleQuickSubmit} class="flex items-center gap-2">
        <input
          type="text"
          name="quick_title"
          bind:value={quickTitle}
          placeholder="Ketik tugas lalu tekan Enter..."
          class="w-full px-3 py-1.5 text-xs bg-cream-surface border border-cream-border rounded-lg text-ink-primary focus:outline-none focus:ring-1 focus:ring-maroon-800 placeholder:text-ink-muted"
          onkeydown={(keyboardEvent) => keyboardEvent.key === 'Escape' && (isAdding = false)}
        />
        <button
          type="submit"
          class="px-2.5 py-1.5 bg-maroon-800 text-white rounded-lg text-xs font-semibold hover:bg-maroon-900 cursor-pointer shrink-0"
        >
          Simpan
        </button>
      </form>
    </div>
  {/if}

  <!-- Task Cards Container -->
  <div class="flex-1 p-3 overflow-y-auto max-h-[540px] flex flex-col gap-2.5">
    {#if tasks.length === 0}
      <!-- Empty State inside Quadrant -->
      <div
        class="h-44 flex flex-col items-center justify-center p-4 border-2 border-dashed {meta.borderClass} rounded-xl text-center bg-cream-surface/30"
      >
        <Icon name="inbox" size="lg" class="text-ink-muted/60 mb-1" />
        <p class="text-xs font-medium text-ink-secondary">Belum ada tugas di kuadran ini</p>
        <p class="text-[10px] text-ink-muted mt-0.5">Tarik tugas ke sini atau gunakan tombol tambah</p>
      </div>
    {:else}
      {#each tasks as task (task.id)}
        <TaskCard
          {task}
          {ontogglecomplete}
          {onedit}
          {ondelete}
          {onmovequadrant}
          {ontriggerconfetti}
        />
      {/each}
    {/if}
  </div>
</div>
