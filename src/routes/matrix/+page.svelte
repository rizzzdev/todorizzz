<script lang="ts">
  import type { PageData } from './$types';
  import { invalidateAll } from '$app/navigation';
  import { container } from '$lib/container';
  import {
    QuadrantCard,
    TaskModal,
    Button,
    Icon
  } from '$lib/components';
  import type { Task, TaskQuadrant, TaskStatus } from '$lib/modules/tasks/types';

  interface Props {
    data: PageData;
  }

  const { data }: Props = $props();

  let selectedTaskForEdit = $state<Task | null>(null);
  let isEditModalOpen = $state(false);
  let initialModalQuadrant = $state<TaskQuadrant>('DO_FIRST');
  let isSubmitting = $state(false);

  // Group active tasks (excluding completed ones so user focuses strictly on remaining work)
  const activeTasks = $derived(data.tasks.filter((taskItem) => taskItem.status !== 'DONE'));
  const completedTasks = $derived(data.tasks.filter((taskItem) => taskItem.status === 'DONE'));
  const q1Tasks = $derived(activeTasks.filter((taskItem) => taskItem.quadrant === 'DO_FIRST'));
  const q2Tasks = $derived(activeTasks.filter((taskItem) => taskItem.quadrant === 'SCHEDULE'));
  const q3Tasks = $derived(activeTasks.filter((taskItem) => taskItem.quadrant === 'DELEGATE'));
  const q4Tasks = $derived(activeTasks.filter((taskItem) => taskItem.quadrant === 'ELIMINATE'));

  // Quick Add handler
  async function handleQuickAdd(quadrant: TaskQuadrant, title: string) {
    const sessionRes = await container.authService.getCurrentSession();
    const actorId = sessionRes.data?.user.id || 'user_demo_default';

    await container.taskService.create({ title, quadrant }, actorId);
    await invalidateAll();
  }

  // Drag and Drop move handler
  async function handleDropTask(taskId: string, targetQuadrant: TaskQuadrant) {
    const sessionRes = await container.authService.getCurrentSession();
    const actorId = sessionRes.data?.user.id || 'user_demo_default';

    await container.taskService.moveQuadrant(taskId, targetQuadrant, actorId);
    await invalidateAll();
  }

  // Move via dropdown
  async function handleMoveQuadrant(task: Task, targetQuadrant: TaskQuadrant) {
    const sessionRes = await container.authService.getCurrentSession();
    const actorId = sessionRes.data?.user.id || 'user_demo_default';

    await container.taskService.moveQuadrant(task.id, targetQuadrant, actorId);
    await invalidateAll();
  }

  // Toggle complete
  async function handleToggleComplete(task: Task) {
    const sessionRes = await container.authService.getCurrentSession();
    const actorId = sessionRes.data?.user.id || 'user_demo_default';

    await container.taskService.toggleComplete(task.id, actorId);
    await invalidateAll();
  }

  // Edit modal
  function handleOpenEdit(task: Task) {
    selectedTaskForEdit = task;
    isEditModalOpen = true;
  }

  function handleOpenCreateInQuadrant(quadrant: TaskQuadrant) {
    selectedTaskForEdit = null;
    initialModalQuadrant = quadrant;
    isEditModalOpen = true;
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

      if (selectedTaskForEdit) {
        // Update existing task
        await container.taskService.update(
          selectedTaskForEdit.id,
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
              taskId: selectedTaskForEdit.id,
              fileName: payload.attachmentFile.name,
              fileSize: payload.attachmentFile.size,
              fileType: payload.attachmentFile.type,
              fileBlob: payload.attachmentFile
            },
            actorId
          );
        }
      } else {
        // Create new task
        const createRes = await container.taskService.create(
          {
            title: payload.title,
            description: payload.description,
            quadrant: payload.quadrant,
            dueDate: payload.dueDate
          },
          actorId
        );

        if (createRes.success && payload.attachmentFile) {
          await container.attachmentService.create(
            {
              taskId: createRes.data.id,
              fileName: payload.attachmentFile.name,
              fileSize: payload.attachmentFile.size,
              fileType: payload.attachmentFile.type,
              fileBlob: payload.attachmentFile
            },
            actorId
          );
        }
      }

      await invalidateAll();
    } finally {
      isSubmitting = false;
    }
  }

  async function handleDeleteTask(task: Task) {
    const sessionRes = await container.authService.getCurrentSession();
    const actorId = sessionRes.data?.user.id || 'user_demo_default';

    await container.taskService.softDelete(task.id, actorId);
    await invalidateAll();
  }

  async function handleDeleteAttachment(attachmentId: string) {
    const sessionRes = await container.authService.getCurrentSession();
    const actorId = sessionRes.data?.user.id || 'user_demo_default';

    await container.attachmentService.softDelete(attachmentId, actorId);
    await invalidateAll();
  }
</script>

<svelte:head>
  <title>Prioritas Matriks Eisenhower - Todorizzz</title>
</svelte:head>

<div class="flex flex-col gap-5 w-full">
  <!-- Page Header (Standar Konsisten: Font & Icon Lebih Ringkas) -->
  <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3.5 border-b border-cream-border">
    <div>
      <h1 class="text-xl font-bold tracking-tight text-ink-primary">
        Matriks Eisenhower
      </h1>
      <p class="text-xs text-ink-secondary mt-0.5">
        Petakan dan fokuskan tugas berdasarkan kuadran kepentingan dan urgensi.
      </p>
    </div>

    <div class="flex items-center gap-2 shrink-0">
      <Button
        variant="primary"
        size="sm"
        icon="add"
        onclick={() => handleOpenCreateInQuadrant('DO_FIRST')}
      >
        <span>Tambah Tugas</span>
      </Button>
    </div>
  </div>

  <!-- Celebratory Banner when All Active Tasks are Done -->
  {#if activeTasks.length === 0 && data.tasks.length > 0}
    <div class="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-3 shadow-2xs">
      <div class="flex items-center gap-3">
        <div class="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold text-sm shrink-0">
          <Icon name="verified" size="md" />
        </div>
        <div>
          <h3 class="text-xs font-bold text-emerald-900">
            Semua Tugas Matriks Hari Ini Telah Selesai!
          </h3>
          <p class="text-[11px] text-emerald-700 mt-0.5">
            Matriks Anda bersih. Tugas yang telah selesai otomatis dipindahkan ke menu Arsip & Riwayat.
          </p>
        </div>
      </div>

      <div class="flex items-center gap-2">
        <a href="/archive">
          <Button variant="secondary" size="sm" icon="inventory_2">
            Lihat Arsip ({completedTasks.length})
          </Button>
        </a>
      </div>
    </div>
  {/if}

  <!-- PANDUAN SUMBU KHUSUS MOBILE (md:hidden) -->
  <div class="md:hidden flex flex-col gap-2 p-3 bg-cream-surface border border-cream-border rounded-xl shadow-2xs">
    <div class="flex items-center justify-between">
      <span class="text-[11px] font-bold text-ink-primary flex items-center gap-1.5">
        <Icon name="grid_view" size="sm" class="text-maroon-800" />
        <span>Orientasi Sumbu Matriks</span>
      </span>
      <span class="text-[10px] text-ink-muted">4 Kuadran Prioritas</span>
    </div>
    <div class="grid grid-cols-2 gap-2 text-[10px]">
      <div class="p-2 rounded-lg bg-maroon-50 border border-maroon-100 flex items-center gap-2">
        <span class="font-black text-maroon-800 text-xs">↕</span>
        <div class="flex flex-col">
          <span class="font-bold text-maroon-800">Sumbu Vertikal</span>
          <span class="text-ink-secondary text-[9px]">Penting vs Tidak Penting</span>
        </div>
      </div>
      <div class="p-2 rounded-lg bg-rose-50 border border-rose-100 flex items-center gap-2">
        <span class="font-black text-rose-800 text-xs">↔</span>
        <div class="flex flex-col">
          <span class="font-bold text-rose-800">Sumbu Horizontal</span>
          <span class="text-ink-secondary text-[9px]">Mendesak vs Tidak Mendesak</span>
        </div>
      </div>
    </div>
  </div>

  <!-- SUMBU HORIZONTAL KHUSUS DESKTOP (hidden md:grid) -->
  <div class="hidden md:grid md:grid-cols-2 gap-5 text-center">
    <div class="py-2 px-4 bg-cream-surface border border-cream-border rounded-xl shadow-2xs flex items-center justify-center gap-2">
      <div class="w-5 h-5 rounded-full bg-rose-100 text-rose-800 flex items-center justify-center font-bold text-[10px]">
        <Icon name="bolt" size="sm" />
      </div>
      <span class="text-xs font-bold text-maroon-800 uppercase tracking-wider">
        Sumbu Urgensi: MENDESAK
      </span>
      <span class="text-[11px] text-ink-muted">(Penanganan Hari Ini)</span>
    </div>

    <div class="py-2 px-4 bg-cream-surface border border-cream-border rounded-xl shadow-2xs flex items-center justify-center gap-2">
      <div class="w-5 h-5 rounded-full bg-cream-muted text-ink-secondary flex items-center justify-center font-bold text-[10px]">
        <Icon name="event_upcoming" size="sm" />
      </div>
      <span class="text-xs font-bold text-ink-secondary uppercase tracking-wider">
        Sumbu Urgensi: TIDAK MENDESAK
      </span>
      <span class="text-[11px] text-ink-muted">(Jadwal / Fleksibel)</span>
    </div>
  </div>

  <!-- BARIS 1: Sumbu Kepentingan: PENTING (Kuadran 1 & Kuadran 2) -->
  <div class="flex flex-col gap-2.5">
    <!-- Label Sumbu Vertikal: PENTING -->
    <div class="flex items-center gap-3">
      <div class="h-px bg-maroon-200 flex-1"></div>
      <div class="px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-maroon-100 text-maroon-800 border border-maroon-200 flex items-center gap-1.5 shadow-2xs">
        <Icon name="star" size="sm" class="text-maroon-800" />
        <span>Sumbu Kepentingan: PENTING</span>
      </div>
      <div class="h-px bg-maroon-200 flex-1"></div>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <!-- Kuadran 1: Lakukan Segera (Mendesak & Penting) -->
      <QuadrantCard
        quadrant="DO_FIRST"
        tasks={q1Tasks}
        onquickadd={handleQuickAdd}
        ondroptask={handleDropTask}
        ontogglecomplete={handleToggleComplete}
        onedit={handleOpenEdit}
        ondelete={handleDeleteTask}
        onmovequadrant={handleMoveQuadrant}
      />

      <!-- Kuadran 2: Jadwalkan (Tidak Mendesak & Penting) -->
      <QuadrantCard
        quadrant="SCHEDULE"
        tasks={q2Tasks}
        onquickadd={handleQuickAdd}
        ondroptask={handleDropTask}
        ontogglecomplete={handleToggleComplete}
        onedit={handleOpenEdit}
        ondelete={handleDeleteTask}
        onmovequadrant={handleMoveQuadrant}
      />
    </div>
  </div>

  <!-- BARIS 2: Sumbu Kepentingan: TIDAK PENTING (Kuadran 3 & Kuadran 4) -->
  <div class="flex flex-col gap-2.5 mt-1">
    <!-- Label Sumbu Vertikal: TIDAK PENTING -->
    <div class="flex items-center gap-3">
      <div class="h-px bg-cream-border flex-1"></div>
      <div class="px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-cream-surface text-ink-secondary border border-cream-border flex items-center gap-1.5 shadow-2xs">
        <Icon name="remove_circle_outline" size="sm" />
        <span>Sumbu Kepentingan: TIDAK PENTING</span>
      </div>
      <div class="h-px bg-cream-border flex-1"></div>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
      <!-- Kuadran 3: Delegasikan (Mendesak & Tidak Penting) -->
      <QuadrantCard
        quadrant="DELEGATE"
        tasks={q3Tasks}
        onquickadd={handleQuickAdd}
        ondroptask={handleDropTask}
        ontogglecomplete={handleToggleComplete}
        onedit={handleOpenEdit}
        ondelete={handleDeleteTask}
        onmovequadrant={handleMoveQuadrant}
      />

      <!-- Kuadran 4: Eliminasi (Tidak Mendesak & Tidak Penting) -->
      <QuadrantCard
        quadrant="ELIMINATE"
        tasks={q4Tasks}
        onquickadd={handleQuickAdd}
        ondroptask={handleDropTask}
        ontogglecomplete={handleToggleComplete}
        onedit={handleOpenEdit}
        ondelete={handleDeleteTask}
        onmovequadrant={handleMoveQuadrant}
      />
    </div>
  </div>
</div>

<!-- Modal Edit / Create Task -->
{#if isEditModalOpen}
  <TaskModal
    task={selectedTaskForEdit}
    initialQuadrant={initialModalQuadrant}
    {isSubmitting}
    onclose={() => (isEditModalOpen = false)}
    onsubmit={handleModalSubmit}
    ondelete={handleDeleteTask}
    ondeleteattachment={handleDeleteAttachment}
  />
{/if}
