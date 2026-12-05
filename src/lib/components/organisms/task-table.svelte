<script lang="ts">
  import Icon from '../atoms/icon.svelte';
  import Badge from '../atoms/badge.svelte';
  import Button from '../atoms/button.svelte';
  import type { Task, TaskQuadrant } from '../../modules/tasks/types';
  import { QUADRANT_DEFINITIONS } from '../../modules/tasks/types';
  import { formatToWIB } from '../../utils/date';
  import { playCompletionChime } from '../../utils/audio';

  interface Props {
    tasks: Task[];
    isLoading?: boolean;
    error?: string | null;
    ontogglecomplete?: (task: Task) => void;
    onedit?: (task: Task) => void;
    ondelete?: (task: Task) => void;
    onretry?: () => void;
    oncreatefirst?: () => void;
  }

  const {
    tasks = [],
    isLoading = false,
    error = null,
    ontogglecomplete,
    onedit,
    ondelete,
    onretry,
    oncreatefirst
  }: Props = $props();

  const statusLabels: Record<string, { label: string; variant: 'todo' | 'in_progress' | 'done' | 'cancelled' }> = {
    TODO: { label: 'Belum Selesai', variant: 'todo' },
    IN_PROGRESS: { label: 'Sedang Berjalan', variant: 'in_progress' },
    DONE: { label: 'Selesai', variant: 'done' },
    CANCELLED: { label: 'Dibatalkan', variant: 'cancelled' }
  };
</script>

<div class="w-full bg-cream-surface border border-cream-border rounded-2xl overflow-hidden shadow-xs">
  <!-- 1. ERROR STATE -->
  {#if error}
    <div class="flex flex-col items-center justify-center p-12 text-center">
      <div class="w-12 h-12 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center mb-3">
        <Icon name="error" size="lg" />
      </div>
      <h3 class="text-base font-bold text-ink-primary">Gagal Memuat Data</h3>
      <p class="text-xs text-ink-muted mt-1 max-w-sm">{error}</p>
      {#if onretry}
        <div class="mt-4">
          <Button variant="secondary" size="sm" icon="refresh" onclick={onretry}>
            Coba Lagi
          </Button>
        </div>
      {/if}
    </div>

  <!-- 2. LOADING STATE (Shimmer Skeleton) -->
  {:else if isLoading}
    <div class="p-6 flex flex-col gap-3">
      {#each Array(5) as _}
        <div class="flex items-center gap-4 py-3 border-b border-cream-border last:border-0">
          <div class="w-5 h-5 rounded bg-cream-muted animate-shimmer shrink-0"></div>
          <div class="flex-1 flex flex-col gap-2">
            <div class="w-1/3 h-4 rounded bg-cream-muted animate-shimmer"></div>
            <div class="w-2/3 h-3 rounded bg-cream-muted animate-shimmer"></div>
          </div>
          <div class="w-24 h-6 rounded-full bg-cream-muted animate-shimmer shrink-0"></div>
          <div class="w-20 h-6 rounded bg-cream-muted animate-shimmer shrink-0"></div>
        </div>
      {/each}
    </div>

  <!-- 3. EMPTY STATE -->
  {:else if tasks.length === 0}
    <div class="flex flex-col items-center justify-center p-14 text-center">
      <div class="w-16 h-16 rounded-full bg-maroon-50 text-maroon-800 flex items-center justify-center mb-3">
        <Icon name="assignment_add" size="xl" />
      </div>
      <h3 class="text-base font-bold text-ink-primary">Belum Ada Tugas Tersedia</h3>
      <p class="text-xs text-ink-muted mt-1 max-w-sm leading-relaxed">
        Daftar tugas Anda masih kosong atau tidak ada tugas yang cocok dengan filter pencarian saat ini.
      </p>
      {#if oncreatefirst}
        <div class="mt-4">
          <Button variant="primary" size="md" icon="add" onclick={oncreatefirst}>
            Tambah Tugas Pertama
          </Button>
        </div>
      {/if}
    </div>

  <!-- 4. POPULATED STATE (Data Table) -->
  {:else}
    <div class="overflow-x-auto">
      <table class="w-full text-left border-collapse text-xs">
        <thead>
          <tr class="border-b border-cream-border bg-cream-canvas text-ink-secondary uppercase tracking-wider font-semibold">
            <th class="py-3 px-4 w-10">#</th>
            <th class="py-3 px-4">Tugas & Catatan</th>
            <th class="py-3 px-4">Kuadran</th>
            <th class="py-3 px-4">Status</th>
            <th class="py-3 px-4">Tenggat Waktu</th>
            <th class="py-3 px-4">Lampiran</th>
            <th class="py-3 px-4 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-cream-border">
          {#each tasks as task (task.id)}
            {@const isDone = task.status === 'DONE'}
            {@const quad = QUADRANT_DEFINITIONS[task.quadrant]}
            <tr class="hover:bg-cream-canvas/60 transition-colors {isDone ? 'opacity-65 bg-cream-muted/30' : ''}">
              <!-- Checkbox -->
              <td class="py-3.5 px-4">
                <button
                  type="button"
                  onclick={() => {
                    if (!isDone) playCompletionChime();
                    if (ontogglecomplete) ontogglecomplete(task);
                  }}
                  class="w-5 h-5 rounded border flex items-center justify-center transition-all cursor-pointer {isDone
                    ? 'bg-emerald-600 border-emerald-600 text-white'
                    : 'border-cream-border-focus hover:border-maroon-800 bg-cream-surface'}"
                  aria-label={isDone ? 'Tandai belum selesai' : 'Tandai selesai'}
                >
                  {#if isDone}
                    <Icon name="check" size="sm" class="text-white" />
                  {/if}
                </button>
              </td>

              <!-- Title & Description -->
              <td class="py-3.5 px-4 max-w-xs">
                <a
                  href="/tasks/{task.id}"
                  class="font-semibold text-sm text-ink-primary hover:text-maroon-800 hover:underline transition-colors block {isDone ? 'line-through text-ink-muted' : ''}"
                >
                  {task.title}
                </a>
                {#if task.description}
                  <p class="text-xs text-ink-secondary truncate mt-0.5 max-w-sm">
                    {task.description}
                  </p>
                {/if}
              </td>

              <!-- Quadrant Badge -->
              <td class="py-3.5 px-4">
                <Badge variant={task.quadrant === 'DO_FIRST' ? 'q1' : task.quadrant === 'SCHEDULE' ? 'q2' : task.quadrant === 'DELEGATE' ? 'q3' : 'q4'}>
                  <Icon name={quad.icon} size="sm" />
                  <span>{quad.title}</span>
                </Badge>
              </td>

              <!-- Status Badge -->
              <td class="py-3.5 px-4">
                <Badge variant={statusLabels[task.status]?.variant || 'default'}>
                  {statusLabels[task.status]?.label || task.status}
                </Badge>
              </td>

              <!-- Due Date -->
              <td class="py-3.5 px-4 text-ink-secondary whitespace-nowrap">
                {formatToWIB(task.dueDate)}
              </td>

              <!-- Attachments Count -->
              <td class="py-3.5 px-4">
                {#if task.attachments && task.attachments.length > 0}
                  <span class="inline-flex items-center gap-1 text-[11px] font-medium text-maroon-800 bg-maroon-50 px-2 py-0.5 rounded border border-maroon-200">
                    <Icon name="attach_file" size="sm" />
                    <span>{task.attachments.length} Berkas</span>
                  </span>
                {:else}
                  <span class="text-ink-muted">-</span>
                {/if}
              </td>

              <!-- Actions -->
              <td class="py-3.5 px-4 text-right whitespace-nowrap">
                <div class="inline-flex items-center gap-1">
                  <a href="/tasks/{task.id}">
                    <Button
                      variant="ghost"
                      size="sm"
                      icon="visibility"
                      class="text-ink-secondary hover:text-ink-primary"
                      aria-label="Lihat detail tugas"
                    />
                  </a>
                  {#if onedit}
                    <Button
                      variant="ghost"
                      size="sm"
                      icon="edit"
                      onclick={() => onedit(task)}
                      class="text-ink-secondary hover:text-ink-primary"
                      aria-label="Edit tugas"
                    />
                  {/if}
                  {#if ondelete}
                    <Button
                      variant="ghost"
                      size="sm"
                      icon="delete"
                      onclick={() => ondelete(task)}
                      class="text-rose-600 hover:bg-rose-50"
                      aria-label="Hapus / Arsipkan"
                    />
                  {/if}
                </div>
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/if}
</div>
