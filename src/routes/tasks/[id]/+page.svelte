<script lang="ts">
  import type { PageData } from './$types';
  import { goto, invalidateAll } from '$app/navigation';
  import { marked } from 'marked';
  import { container } from '$lib/container';
  import {
    Button,
    Badge,
    Icon,
    TaskModal
  } from '$lib/components';
  import { QUADRANT_DEFINITIONS } from '$lib/modules/tasks/types';
  import type { TaskQuadrant, TaskStatus } from '$lib/modules/tasks/types';
  import { formatToWIB } from '$lib/utils/date';
  import { playCompletionChime } from '$lib/utils/audio';

  interface Props {
    data: PageData;
  }

  const { data }: Props = $props();

  let isEditModalOpen = $state(false);
  let isSubmitting = $state(false);

  const task = $derived(data.task);
  const isDone = $derived(task.status === 'DONE');
  const quadrantMeta = $derived(QUADRANT_DEFINITIONS[task.quadrant]);

  // Markdown rendering
  const renderedDescription = $derived(
    task.description ? marked.parse(task.description) : ''
  );

  import type { BadgeVariant } from '$lib/components/atoms/badge.svelte';

  // Status Labels
  const statusMeta: Record<TaskStatus, { label: string; variant: BadgeVariant }> = {
    TODO: { label: 'Belum Dikerjakan', variant: 'todo' },
    IN_PROGRESS: { label: 'Sedang Berjalan', variant: 'in_progress' },
    DONE: { label: 'Selesai', variant: 'done' },
    CANCELLED: { label: 'Dibatalkan', variant: 'cancelled' }
  };

  async function handleToggleComplete() {
    const sessionRes = await container.authService.getCurrentSession();
    const actorId = sessionRes.data?.user.id || 'user_demo_default';

    if (!isDone) {
      playCompletionChime();
    }
    await container.taskService.toggleComplete(task.id, actorId);
    await invalidateAll();
  }

  async function handleDeleteTask() {
    if (confirm('Apakah Anda yakin ingin memindahkan tugas ini ke arsip?')) {
      const sessionRes = await container.authService.getCurrentSession();
      const actorId = sessionRes.data?.user.id || 'user_demo_default';
      await container.taskService.softDelete(task.id, actorId);
      await invalidateAll();
      goto('/tasks');
    }
  }

  async function handleDeleteAttachment(attachmentId: string) {
    const sessionRes = await container.authService.getCurrentSession();
    const actorId = sessionRes.data?.user.id || 'user_demo_default';
    await container.attachmentService.softDelete(attachmentId, actorId);
    await invalidateAll();
  }

  async function handleModalSubmit(payload: {
    title: string;
    description: string | null;
    quadrant: TaskQuadrant;
    status: TaskStatus;
    dueDate: string | null;
    attachmentFile?: File | null;
  }) {
    isSubmitting = true;
    try {
      const sessionRes = await container.authService.getCurrentSession();
      const actorId = sessionRes.data?.user.id || 'user_demo_default';

      await container.taskService.update(
        task.id,
        {
          title: payload.title,
          description: payload.description,
          quadrant: payload.quadrant,
          status: payload.status,
          dueDate: payload.dueDate
        },
        actorId
      );

      if (payload.attachmentFile) {
        await container.attachmentService.create(
          {
            taskId: task.id,
            fileName: payload.attachmentFile.name,
            fileSize: payload.attachmentFile.size,
            fileType: payload.attachmentFile.type,
            fileBlob: payload.attachmentFile
          },
          actorId
        );
      }

      await invalidateAll();
    } finally {
      isSubmitting = false;
    }
  }
</script>

<svelte:head>
  <title>{task.title} - Todorizzz</title>
</svelte:head>

<div class="flex flex-col gap-5 w-full">
  <!-- Page Header (Standar Konsisten: Font & Icon Lebih Ringkas) -->
  <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3.5 border-b border-cream-border">
    <div>
      <h1 class="text-xl font-bold tracking-tight text-ink-primary">
        Detail Tugas
      </h1>
      <p class="text-xs text-ink-secondary mt-0.5">
        Pratinjau lengkap informasi tugas, deskripsi Markdown, dan berkas lampiran.
      </p>
    </div>

    <div class="flex items-center gap-2 shrink-0">
      <a href="/tasks">
        <Button variant="secondary" size="sm" icon="arrow_back">
          <span>Kembali</span>
        </Button>
      </a>
      <Button
        variant="primary"
        size="sm"
        icon="edit"
        onclick={() => (isEditModalOpen = true)}
      >
        <span>Ubah Tugas</span>
      </Button>
      <Button
        variant="danger"
        size="sm"
        icon="delete"
        onclick={handleDeleteTask}
      >
        <span>Hapus</span>
      </Button>
    </div>
  </div>

  <!-- Breadcrumb Trail -->
  <div class="flex items-center gap-1.5 text-xs text-ink-secondary flex-wrap -mt-1">
    <a href="/matrix" class="hover:text-maroon-800 flex items-center gap-1">
      <Icon name="grid_view" size="sm" />
      <span>Matriks</span>
    </a>
    <span>/</span>
    <a href="/tasks" class="hover:text-maroon-800 flex items-center gap-1">
      <Icon name="format_list_bulleted" size="sm" />
      <span>Daftar Tugas</span>
    </a>
    <span>/</span>
    <span class="text-ink-primary font-semibold truncate max-w-[200px] sm:max-w-xs">
      {task.title}
    </span>
  </div>

  <!-- Main Task Content Card -->
  <div class="p-5 sm:p-6 bg-cream-surface border border-cream-border rounded-2xl shadow-2xs flex flex-col gap-4">
    <div class="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
      <div class="flex items-start gap-3.5">
        <!-- Interactive Complete Checkbox Button -->
        <button
          type="button"
          onclick={handleToggleComplete}
          class="mt-1 w-7 h-7 rounded-lg border flex items-center justify-center transition-all duration-200 cursor-pointer shrink-0 {isDone
            ? 'bg-emerald-600 border-emerald-600 text-white shadow-xs'
            : 'border-cream-border-focus hover:border-maroon-800 bg-cream-surface'}"
          title={isDone ? 'Tandai belum selesai' : 'Tandai selesai'}
          aria-label={isDone ? 'Tandai belum selesai' : 'Tandai selesai'}
        >
          {#if isDone}
            <Icon name="check" size="md" class="text-white font-bold" />
          {/if}
        </button>

        <div class="flex flex-col min-w-0">
          <div class="flex flex-wrap items-center gap-2 mb-1.5">
            <Badge variant={statusMeta[task.status]?.variant || 'default'} size="sm">
              {statusMeta[task.status]?.label || task.status}
            </Badge>

            <Badge
              variant={task.quadrant === 'DO_FIRST'
                ? 'q1'
                : task.quadrant === 'SCHEDULE'
                  ? 'q2'
                  : task.quadrant === 'DELEGATE'
                    ? 'q3'
                    : 'q4'}
              size="sm"
            >
              <Icon name={quadrantMeta.icon} size="sm" />
              <span>{quadrantMeta.title}</span>
            </Badge>
          </div>

          <h2
            class="text-lg sm:text-xl font-bold tracking-tight text-ink-primary leading-snug {isDone
              ? 'line-through text-ink-muted'
              : ''}"
          >
            {task.title}
          </h2>
        </div>
      </div>

      <!-- Complete / Reopen Action Button -->
      <div class="flex items-center gap-2 shrink-0 self-end sm:self-start">
        <Button
          variant={isDone ? 'secondary' : 'primary'}
          size="sm"
          icon={isDone ? 'undo' : 'check'}
          onclick={handleToggleComplete}
        >
          <span>{isDone ? 'Buka Kembali' : 'Selesaikan Tugas'}</span>
        </Button>
      </div>
    </div>

    <!-- 4-Coordinate Matrix Position & Due Date Highlights -->
    <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 pt-3 border-t border-cream-border text-xs">
      <!-- 1. Sumbu Kepentingan -->
      <div class="p-2.5 rounded-xl bg-cream-canvas border border-cream-border flex flex-col">
        <span class="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
          Sumbu Kepentingan
        </span>
        <span class="font-bold text-ink-primary mt-1 flex items-center gap-1">
          <Icon
            name={task.quadrant === 'DO_FIRST' || task.quadrant === 'SCHEDULE' ? 'star' : 'remove_circle_outline'}
            size="sm"
            class="text-maroon-800"
          />
          {task.quadrant === 'DO_FIRST' || task.quadrant === 'SCHEDULE' ? 'PENTING' : 'TIDAK PENTING'}
        </span>
      </div>

      <!-- 2. Sumbu Urgensi -->
      <div class="p-2.5 rounded-xl bg-cream-canvas border border-cream-border flex flex-col">
        <span class="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
          Sumbu Urgensi
        </span>
        <span class="font-bold text-ink-primary mt-1 flex items-center gap-1">
          <Icon
            name={task.quadrant === 'DO_FIRST' || task.quadrant === 'DELEGATE' ? 'bolt' : 'schedule'}
            size="sm"
            class="text-rose-800"
          />
          {task.quadrant === 'DO_FIRST' || task.quadrant === 'DELEGATE' ? 'MENDESAK' : 'TIDAK MENDESAK'}
        </span>
      </div>

      <!-- 3. Tenggat Waktu -->
      <div class="p-2.5 rounded-xl bg-cream-canvas border border-cream-border flex flex-col">
        <span class="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
          Tenggat Waktu
        </span>
        <span class="font-semibold text-ink-primary mt-1 flex items-center gap-1">
          <Icon name="event" size="sm" class="text-ink-secondary" />
          {task.dueDate ? formatToWIB(task.dueDate) : 'Tidak ada deadline'}
        </span>
      </div>

      <!-- 4. Waktu Penyelesaian -->
      <div class="p-2.5 rounded-xl bg-cream-canvas border border-cream-border flex flex-col">
        <span class="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
          Waktu Selesai
        </span>
        <span class="font-semibold mt-1 flex items-center gap-1 {task.completedAt ? 'text-emerald-700' : 'text-ink-muted'}">
          <Icon name={task.completedAt ? 'task_alt' : 'hourglass_empty'} size="sm" />
          {task.completedAt ? formatToWIB(task.completedAt) : 'Belum selesai'}
        </span>
      </div>
    </div>
  </div>

  <!-- Markdown Description & Notes Section -->
  <div class="p-5 sm:p-6 bg-cream-surface border border-cream-border rounded-2xl shadow-2xs flex flex-col gap-3">
    <div class="flex items-center justify-between pb-3 border-b border-cream-border">
      <h3 class="text-xs font-bold uppercase tracking-wider text-ink-primary flex items-center gap-1.5">
        <Icon name="article" size="sm" class="text-maroon-800" />
        <span>Deskripsi & Catatan Tugas (Rendered Markdown)</span>
      </h3>
      <span class="text-[10px] text-ink-muted bg-cream-muted px-2 py-0.5 rounded border border-cream-border">
        Markdown Enabled
      </span>
    </div>

    {#if renderedDescription}
      <div class="prose-todorizzz py-1">
        <!-- Render parsed markdown text safely -->
        <!-- eslint-disable-next-line svelte/no-at-html-tags -->
        {@html renderedDescription}
      </div>
    {:else}
      <div class="py-8 text-center text-ink-muted text-xs flex flex-col items-center justify-center">
        <div class="p-3 bg-cream-muted rounded-full text-ink-muted mb-2">
          <Icon name="edit_note" size="lg" />
        </div>
        <p class="font-semibold text-ink-primary">Belum ada deskripsi untuk tugas ini.</p>
        <p class="text-[11px] mt-0.5 max-w-sm">
          Klik tombol <strong>Ubah</strong> di atas untuk menulis catatan, daftar checklist, atau rincian dalam format Markdown.
        </p>
      </div>
    {/if}
  </div>

  <!-- Lampiran Berkas (Attachments) Section -->
  <div class="p-5 sm:p-6 bg-cream-surface border border-cream-border rounded-2xl shadow-2xs flex flex-col gap-4">
    <div class="flex items-center justify-between pb-3 border-b border-cream-border">
      <h3 class="text-xs font-bold uppercase tracking-wider text-ink-primary flex items-center gap-1.5">
        <Icon name="attach_file" size="sm" class="text-maroon-800" />
        <span>Lampiran Berkas ({data.attachments.length})</span>
      </h3>
    </div>

    {#if data.attachments.length === 0}
      <p class="text-xs text-ink-muted py-2">
        Tidak ada berkas yang dilampirkan pada tugas ini.
      </p>
    {:else}
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {#each data.attachments as att (att.id)}
          <div
            class="p-3.5 bg-cream-canvas border border-cream-border rounded-xl flex items-center justify-between gap-3 shadow-2xs"
          >
            <div class="flex items-center gap-3 overflow-hidden min-w-0">
              {#if att.blobUrl && att.fileType.startsWith('image/')}
                <a href={att.blobUrl} target="_blank" rel="noopener noreferrer">
                  <img
                    src={att.blobUrl}
                    alt={att.fileName}
                    class="w-12 h-12 object-cover rounded-lg border border-cream-border shrink-0 hover:opacity-85 transition-opacity"
                  />
                </a>
              {:else}
                <div
                  class="w-12 h-12 flex items-center justify-center bg-maroon-50 text-maroon-800 rounded-lg shrink-0 border border-maroon-100"
                >
                  <Icon name={att.fileType.includes('pdf') ? 'picture_as_pdf' : 'description'} size="md" />
                </div>
              {/if}

              <div class="flex flex-col min-w-0">
                <span class="text-xs font-bold text-ink-primary truncate" title={att.fileName}>
                  {att.fileName}
                </span>
                <span class="text-[10px] text-ink-muted mt-0.5">
                  {(att.fileSize / 1024).toFixed(0)} KB • {att.fileType}
                </span>
              </div>
            </div>

            <div class="flex items-center gap-1 shrink-0">
              {#if att.blobUrl}
                <a
                  href={att.blobUrl}
                  download={att.fileName}
                  class="p-1.5 text-ink-secondary hover:text-ink-primary hover:bg-cream-surface rounded-lg cursor-pointer transition-colors"
                  title="Unduh berkas"
                >
                  <Icon name="download" size="sm" />
                </a>
              {/if}
              <Button
                variant="ghost"
                size="sm"
                onclick={() => handleDeleteAttachment(att.id)}
                class="text-rose-700 hover:bg-rose-50"
                title="Hapus lampiran"
              >
                <Icon name="delete" size="sm" />
              </Button>
            </div>
          </div>
        {/each}
      </div>
    {/if}
  </div>

  <!-- Audit & Activity History -->
  <div class="p-5 bg-cream-surface border border-cream-border rounded-2xl shadow-2xs flex flex-col gap-3 text-xs">
    <h3 class="text-xs font-bold uppercase tracking-wider text-ink-primary flex items-center gap-1.5 pb-2 border-b border-cream-border">
      <Icon name="history" size="sm" class="text-maroon-800" />
      <span>Informasi Audit & Sistem</span>
    </h3>

    <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-ink-secondary text-[11px]">
      <div>
        <span class="text-ink-muted block">ID Tugas:</span>
        <span class="font-mono text-ink-primary">{task.id}</span>
      </div>
      <div>
        <span class="text-ink-muted block">Dibuat Pada:</span>
        <span class="text-ink-primary font-medium">{formatToWIB(task.createdAt)}</span>
      </div>
      <div>
        <span class="text-ink-muted block">Terakhir Diperbarui:</span>
        <span class="text-ink-primary font-medium">{formatToWIB(task.updatedAt)}</span>
      </div>
    </div>
  </div>
</div>

<!-- Modal Edit Task -->
{#if isEditModalOpen}
  <TaskModal
    {task}
    {isSubmitting}
    onclose={() => (isEditModalOpen = false)}
    onsubmit={handleModalSubmit}
    ondelete={handleDeleteTask}
    ondeleteattachment={handleDeleteAttachment}
  />
{/if}
