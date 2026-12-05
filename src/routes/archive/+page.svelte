<script lang="ts">
  import type { PageData } from './$types';
  import { invalidateAll } from '$app/navigation';
  import { container } from '$lib/container';
  import { Icon, Button, Badge } from '$lib/components';
  import { QUADRANT_DEFINITIONS } from '$lib/modules/tasks/types';
  import { formatToWIB } from '$lib/utils/date';
  import type { Task } from '$lib/modules/tasks/types';

  interface Props {
    data: PageData;
  }

  const { data }: Props = $props();

  let activeTab = $state<'completed' | 'archived'>('completed');

  async function handleRestoreTask(task: Task) {
    const sessionRes = await container.authService.getCurrentSession();
    const actorId = sessionRes.data?.user.id || 'user_demo_default';

    if (task.deletedAt) {
      await container.taskService.restore(task.id, actorId);
    } else {
      await container.taskService.toggleComplete(task.id, actorId);
    }
    await invalidateAll();
  }
</script>

<svelte:head>
  <title>Arsip & Riwayat Tugas - Todorizzz</title>
</svelte:head>

<div class="flex flex-col gap-5 w-full">
  <!-- Page Header (Standar Konsisten: Font & Icon Lebih Ringkas) -->
  <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3.5 border-b border-cream-border">
    <div>
      <h1 class="text-xl font-bold tracking-tight text-ink-primary">
        Arsip & Riwayat
      </h1>
      <p class="text-xs text-ink-secondary mt-0.5">
        Tinjau kembali tugas yang telah diselesaikan atau dipulihkan ke matriks kerja.
      </p>
    </div>

    <!-- Tab Toggle -->
    <div class="flex items-center bg-cream-surface border border-cream-border p-1 rounded-xl gap-1">
      <button
        type="button"
        onclick={() => (activeTab = 'completed')}
        class="px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer {activeTab === 'completed'
          ? 'bg-maroon-800 text-white shadow-2xs'
          : 'text-ink-secondary hover:text-ink-primary'}"
      >
        Tugas Selesai ({data.completedTasks.length})
      </button>
      <button
        type="button"
        onclick={() => (activeTab = 'archived')}
        class="px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer {activeTab === 'archived'
          ? 'bg-maroon-800 text-white shadow-2xs'
          : 'text-ink-secondary hover:text-ink-primary'}"
      >
        Dihapus / Terarsip ({data.archivedTasks.length})
      </button>
    </div>
  </div>

  <!-- Content List -->
  {#if activeTab === 'completed'}
    {#if data.completedTasks.length === 0}
      <div class="flex flex-col items-center justify-center p-14 bg-cream-surface border border-cream-border rounded-2xl text-center">
        <div class="w-16 h-16 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center mb-3">
          <Icon name="check_circle" size="xl" />
        </div>
        <h3 class="text-base font-bold text-ink-primary">Belum Ada Tugas Selesai</h3>
        <p class="text-xs text-ink-muted mt-1 max-w-sm">
          Selesaikan tugas di Matriks Eisenhower untuk melihat riwayat pencapaian Anda di sini.
        </p>
      </div>
    {:else}
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        {#each data.completedTasks as task (task.id)}
          {@const quad = QUADRANT_DEFINITIONS[task.quadrant]}
          <div class="p-4 bg-cream-surface border border-cream-border rounded-xl flex items-start justify-between gap-3 shadow-2xs">
            <div class="flex items-start gap-3">
              <div class="p-1.5 text-emerald-600 bg-emerald-50 rounded-lg shrink-0 mt-0.5">
                <Icon name="task_alt" size="md" />
              </div>
              <div>
                <h4 class="text-sm font-semibold text-ink-primary line-through">{task.title}</h4>
                {#if task.description}
                  <p class="text-xs text-ink-muted mt-0.5 line-clamp-1">{task.description}</p>
                {/if}
                <div class="flex flex-wrap items-center gap-2 mt-2">
                  <Badge variant={task.quadrant === 'DO_FIRST' ? 'q1' : task.quadrant === 'SCHEDULE' ? 'q2' : task.quadrant === 'DELEGATE' ? 'q3' : 'q4'} size="sm">
                    {quad.title}
                  </Badge>
                  <span class="text-[11px] text-ink-muted">
                    Selesai: {formatToWIB(task.completedAt)}
                  </span>
                </div>
              </div>
            </div>

            <Button
              variant="secondary"
              size="sm"
              icon="replay"
              onclick={() => handleRestoreTask(task)}
              title="Tandai belum selesai"
            >
              Kembalikan
            </Button>
          </div>
        {/each}
      </div>
    {/if}
  {:else}
    {#if data.archivedTasks.length === 0}
      <div class="flex flex-col items-center justify-center p-14 bg-cream-surface border border-cream-border rounded-2xl text-center">
        <div class="w-16 h-16 rounded-full bg-cream-muted text-ink-muted flex items-center justify-center mb-3">
          <Icon name="inventory_2" size="xl" />
        </div>
        <h3 class="text-base font-bold text-ink-primary">Arsip Bersih</h3>
        <p class="text-xs text-ink-muted mt-1 max-w-sm">
          Tidak ada tugas yang diarsipkan saat ini.
        </p>
      </div>
    {:else}
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        {#each data.archivedTasks as task (task.id)}
          {@const quad = QUADRANT_DEFINITIONS[task.quadrant]}
          <div class="p-4 bg-cream-surface border border-cream-border rounded-xl flex items-start justify-between gap-3 shadow-2xs">
            <div class="flex items-start gap-3">
              <div class="p-1.5 text-stone-500 bg-stone-100 rounded-lg shrink-0 mt-0.5">
                <Icon name="delete" size="md" />
              </div>
              <div>
                <h4 class="text-sm font-semibold text-ink-primary">{task.title}</h4>
                <div class="flex flex-wrap items-center gap-2 mt-2">
                  <Badge variant="default" size="sm">
                    {quad.title}
                  </Badge>
                  <span class="text-[11px] text-ink-muted">
                    Dihapus: {formatToWIB(task.deletedAt)}
                  </span>
                </div>
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              icon="restore_from_trash"
              onclick={() => handleRestoreTask(task)}
            >
              Pulihkan
            </Button>
          </div>
        {/each}
      </div>
    {/if}
  {/if}
</div>
