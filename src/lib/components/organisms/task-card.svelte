<script lang="ts">
  import Icon from '../atoms/icon.svelte';
  import Badge from '../atoms/badge.svelte';
  import type { Task, TaskQuadrant } from '../../modules/tasks/types';
  import { QUADRANT_DEFINITIONS } from '../../modules/tasks/types';
  import { formatToWIB } from '../../utils/date';
  import { playCompletionChime } from '../../utils/audio';

  interface Props {
    task: Task;
    ontogglecomplete?: (task: Task) => void;
    onedit?: (task: Task) => void;
    ondelete?: (task: Task) => void;
    onmovequadrant?: (task: Task, targetQuadrant: TaskQuadrant) => void;
    ontriggerconfetti?: (coordinateX: number, coordinateY: number) => void;
    class?: string;
  }

  const {
    task,
    ontogglecomplete,
    onedit,
    ondelete,
    onmovequadrant,
    ontriggerconfetti,
    class: customClass = ''
  }: Props = $props();

  let isMenuOpen = $state(false);
  let checkboxElement: HTMLButtonElement | null = $state(null);

  const isDone = $derived(task.status === 'DONE');
  const quadrantMeta = $derived(QUADRANT_DEFINITIONS[task.quadrant]);

  // Due Date status
  const dueDateMeta = $derived.by(() => {
    if (!task.dueDate) return null;
    const due = new Date(task.dueDate);
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);

    if (due < startOfToday && !isDone) {
      return { label: 'Terlambat (' + formatToWIB(task.dueDate) + ')', isOverdue: true };
    }
    if (due >= startOfToday && due <= endOfToday) {
      return { label: 'Hari Ini (' + formatToWIB(task.dueDate) + ')', isToday: true };
    }
    return { label: formatToWIB(task.dueDate), isNormal: true };
  });

  function handleToggle(event: MouseEvent) {
    event.stopPropagation();
    if (!isDone) {
      playCompletionChime();
      if (ontriggerconfetti && checkboxElement) {
        const rect = checkboxElement.getBoundingClientRect();
        ontriggerconfetti(rect.left + rect.width / 2, rect.top + rect.height / 2);
      }
    }
    if (ontogglecomplete) {
      ontogglecomplete(task);
    }
  }

  function handleDragStart(dragEvent: DragEvent) {
    if (dragEvent.dataTransfer) {
      dragEvent.dataTransfer.setData('text/plain', task.id);
      dragEvent.dataTransfer.effectAllowed = 'move';
    }
  }

  // Find image attachment if any
  const imageAttachment = $derived(
    task.attachments?.find((attachment) => attachment.fileType.startsWith('image/') && attachment.blobUrl)
  );
  const totalAttachments = $derived(task.attachments?.length || 0);
</script>

<div
  role="listitem"
  aria-label={task.title}
  draggable="true"
  ondragstart={handleDragStart}
  class="group relative flex flex-col p-3.5 bg-cream-surface border border-cream-border hover:border-maroon-300 rounded-xl shadow-2xs hover:shadow-sm transition-all duration-150 cursor-grab active:cursor-grabbing {isDone
    ? 'opacity-65 bg-cream-muted/50'
    : ''} {customClass}"
>
  <div class="flex items-start gap-2.5">
    <!-- Satisfying Interactive Checkbox -->
    <button
      bind:this={checkboxElement}
      type="button"
      onclick={handleToggle}
      class="mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center transition-all duration-200 cursor-pointer shrink-0 {isDone
        ? 'bg-emerald-600 border-emerald-600 text-white scale-105'
        : 'border-cream-border-focus hover:border-maroon-800 bg-cream-surface'}"
      aria-label={isDone ? 'Tandai belum selesai' : 'Tandai selesai'}
    >
      {#if isDone}
        <Icon name="check" size="sm" class="text-white font-bold" />
      {/if}
    </button>

    <!-- Task Content Area -->
    <div
      role="button"
      tabindex="0"
      onclick={() => onedit && onedit(task)}
      onkeydown={(keyboardEvent) => keyboardEvent.key === 'Enter' && onedit && onedit(task)}
      class="flex-1 min-w-0 text-left cursor-pointer"
    >
      <a
        href="/tasks/{task.id}"
        onclick={(mouseEvent) => mouseEvent.stopPropagation()}
        class="text-sm font-semibold text-ink-primary hover:text-maroon-800 leading-snug transition-colors hover:underline block {isDone
          ? 'line-through text-ink-muted'
          : ''}"
      >
        {task.title}
      </a>

      {#if task.description}
        <p class="text-xs text-ink-secondary line-clamp-2 mt-1 leading-relaxed">
          {task.description}
        </p>
      {/if}

      <!-- Attachment Thumbnail or Count Badge -->
      {#if imageAttachment}
        <div class="mt-2 relative inline-block">
          <img
            src={imageAttachment.blobUrl}
            alt={imageAttachment.fileName}
            class="h-16 w-24 object-cover rounded-lg border border-cream-border"
          />
        </div>
      {:else if totalAttachments > 0}
        <div class="mt-2 inline-flex items-center gap-1 text-[11px] text-ink-muted bg-cream-muted px-2 py-0.5 rounded border border-cream-border">
          <Icon name="attachment" size="sm" />
          <span>{totalAttachments} Berkas</span>
        </div>
      {/if}

      <!-- Footer Tags (Due date, Quadrant tag, etc.) -->
      <div class="flex flex-wrap items-center gap-1.5 mt-2.5">
        {#if dueDateMeta}
          <span
            class="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded {dueDateMeta.isOverdue
              ? 'bg-rose-50 text-rose-700 border border-rose-200'
              : dueDateMeta.isToday
                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                : 'bg-cream-muted text-ink-secondary border border-cream-border'}"
          >
            <Icon name="schedule" size="sm" />
            <span>{dueDateMeta.label}</span>
          </span>
        {/if}
      </div>
    </div>

    <!-- Quick Move / Action Dropdown Trigger -->
    <div class="relative shrink-0">
      <button
        type="button"
        onclick={(mouseEvent) => {
          mouseEvent.stopPropagation();
          isMenuOpen = !isMenuOpen;
        }}
        class="p-1 text-ink-muted hover:text-ink-primary hover:bg-cream-muted rounded-md transition-colors cursor-pointer"
        aria-label="Opsi tugas"
      >
        <Icon name="more_vert" size="sm" />
      </button>

      {#if isMenuOpen}
        <!-- Backdrop to close -->
        <div
          role="button"
          tabindex="0"
          onclick={() => (isMenuOpen = false)}
          onkeydown={(keyboardEvent) => keyboardEvent.key === 'Escape' && (isMenuOpen = false)}
          class="fixed inset-0 z-40"
          aria-label="Tutup menu"
        ></div>

        <!-- Dropdown Menu -->
        <div
          class="absolute right-0 top-full mt-1 w-48 bg-cream-surface border border-cream-border rounded-xl shadow-lg z-50 py-1.5 text-xs text-ink-primary"
        >
          <div class="px-3 py-1 font-semibold text-[10px] uppercase tracking-wider text-ink-muted border-b border-cream-border">
            Pindahkan Kuadran
          </div>
          {#each (['DO_FIRST', 'SCHEDULE', 'DELEGATE', 'ELIMINATE'] as TaskQuadrant[]) as targetQuadrantItem}
            {#if targetQuadrantItem !== task.quadrant}
              <button
                type="button"
                onclick={() => {
                  isMenuOpen = false;
                  if (onmovequadrant) onmovequadrant(task, targetQuadrantItem);
                }}
                class="w-full text-left px-3 py-1.5 hover:bg-cream-muted flex items-center gap-2 cursor-pointer"
              >
                <span class="w-2 h-2 rounded-full {QUADRANT_DEFINITIONS[targetQuadrantItem].accentClass}"></span>
                <span>{QUADRANT_DEFINITIONS[targetQuadrantItem].title}</span>
              </button>
            {/if}
          {/each}

          <a
            href="/tasks/{task.id}"
            class="w-full text-left px-3 py-1.5 hover:bg-cream-muted flex items-center gap-2 cursor-pointer text-ink-primary"
          >
            <Icon name="visibility" size="sm" />
            <span>Lihat Detail Tugas</span>
          </a>

          <button
            type="button"
            onclick={() => {
              isMenuOpen = false;
              if (onedit) onedit(task);
            }}
            class="w-full text-left px-3 py-1.5 hover:bg-cream-muted flex items-center gap-2 cursor-pointer"
          >
            <Icon name="edit" size="sm" />
            <span>Edit Detail</span>
          </button>

          <button
            type="button"
            onclick={() => {
              isMenuOpen = false;
              if (ondelete) ondelete(task);
            }}
            class="w-full text-left px-3 py-1.5 text-rose-700 hover:bg-rose-50 flex items-center gap-2 cursor-pointer"
          >
            <Icon name="delete" size="sm" />
            <span>Arsipkan / Hapus</span>
          </button>
        </div>
      {/if}
    </div>
  </div>
</div>
