<script lang="ts">
  import type { PageData } from './$types';
  import { goto, invalidateAll } from '$app/navigation';
  import { container } from '$lib/container';
  import {
    TaskTable,
    SearchBar,
    PaginationNav,
    Button,
    Badge,
    Icon,
    TaskModal,
    CustomSelect,
    type SelectOption
  } from '$lib/components';
  import type { Task, TaskQuadrant, TaskStatus } from '$lib/modules/tasks/types';

  interface Props {
    data: PageData;
  }

  const { data }: Props = $props();

  let selectedTaskForEdit = $state<Task | null>(null);
  let isEditModalOpen = $state(false);
  let isSubmitting = $state(false);

  // Local filter states reflecting data.query
  let search = $state('');
  let selectedQuadrant = $state<TaskQuadrant | 'ALL'>('ALL');
  let selectedStatus = $state<TaskStatus | 'ALL' | 'ACTIVE'>('ALL');
  let selectedDueDate = $state<string>('ALL');
  let selectedSortBy = $state<string>('createdAt');

  $effect(() => {
    search = data.query.search;
    selectedQuadrant = data.query.quadrant;
    selectedStatus = data.query.status;
    selectedDueDate = data.query.dueDateFilter;
    selectedSortBy = data.query.sortBy;
  });

  const quadrantOptions: SelectOption[] = [
    { value: 'ALL', label: 'Semua Kuadran', icon: 'grid_view' },
    { value: 'DO_FIRST', label: 'Q1: Lakukan Segera', badge: 'Mendesak & Penting', badgeClass: 'bg-q1-bg text-q1-text' },
    { value: 'SCHEDULE', label: 'Q2: Jadwalkan', badge: 'Penting, Fleksibel', badgeClass: 'bg-q2-bg text-q2-text' },
    { value: 'DELEGATE', label: 'Q3: Delegasikan', badge: 'Mendesak, Tdk Penting', badgeClass: 'bg-q3-bg text-q3-text' },
    { value: 'ELIMINATE', label: 'Q4: Eliminasi', badge: 'Tdk Mendesak/Penting', badgeClass: 'bg-q4-bg text-q4-text' }
  ];

  const statusOptions: SelectOption[] = [
    { value: 'ALL', label: 'Semua Status' },
    { value: 'ACTIVE', label: 'Aktif Saja', badge: 'TODO & IN_PROGRESS' },
    { value: 'TODO', label: 'Belum Selesai (TODO)' },
    { value: 'DONE', label: 'Selesai (DONE)' }
  ];

  const dueDateOptions: SelectOption[] = [
    { value: 'ALL', label: 'Semua Waktu' },
    { value: 'TODAY', label: 'Hari Ini' },
    { value: 'THIS_WEEK', label: 'Minggu Ini' },
    { value: 'OVERDUE', label: 'Terlambat' },
    { value: 'UPCOMING', label: 'Mendatang' },
    { value: 'NO_DATE', label: 'Tanpa Deadline' }
  ];

  const sortOptions: SelectOption[] = [
    { value: 'createdAt', label: 'Terbaru Dibuat' },
    { value: 'dueDate', label: 'Tenggat Terdekat' }
  ];

  function applyFilters(overrides: Record<string, string | number> = {}) {
    const params = new URLSearchParams();
    const current = {
      page: 1, // reset to page 1 on filter change
      limit: data.query.limit,
      search,
      quadrant: selectedQuadrant,
      status: selectedStatus,
      dueDateFilter: selectedDueDate,
      sortBy: selectedSortBy,
      ...overrides
    };

    if (current.page > 1) params.set('page', String(current.page));
    if (current.limit !== 10) params.set('limit', String(current.limit));
    if (current.search) params.set('search', String(current.search));
    if (current.quadrant !== 'ALL') params.set('quadrant', String(current.quadrant));
    if (current.status !== 'ALL') params.set('status', String(current.status));
    if (current.dueDateFilter !== 'ALL') params.set('dueDateFilter', String(current.dueDateFilter));
    if (current.sortBy !== 'createdAt') params.set('sortBy', String(current.sortBy));

    const url = `/tasks${params.toString() ? '?' + params.toString() : ''}`;
    goto(url, { keepFocus: true, noScroll: true });
  }

  function handleSearch(term: string) {
    search = term;
    applyFilters({ search: term, page: 1 });
  }

  function handlePageChange(newPage: number) {
    applyFilters({ page: newPage });
  }

  async function handleToggleComplete(task: Task) {
    const sessionRes = await container.authService.getCurrentSession();
    const actorId = sessionRes.data?.user.id || 'user_demo_default';
    await container.taskService.toggleComplete(task.id, actorId);
    await invalidateAll();
  }

  function handleOpenEdit(task: Task) {
    selectedTaskForEdit = task;
    isEditModalOpen = true;
  }

  function handleOpenCreate() {
    selectedTaskForEdit = null;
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
  <title>Kelola Daftar Tugas - Todorizzz</title>
</svelte:head>

<div class="flex flex-col gap-5 w-full">
  <!-- Page Header (Standar Konsisten: Font & Icon Lebih Ringkas) -->
  <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3.5 border-b border-cream-border">
    <div>
      <h1 class="text-xl font-bold tracking-tight text-ink-primary">
        Daftar Tugas
      </h1>
      <p class="text-xs text-ink-secondary mt-0.5">
        Kelola, cari, dan telusuri seluruh tugas dalam format tabel operasional.
      </p>
    </div>

    <div class="flex items-center gap-2 shrink-0">
      <Button variant="primary" size="sm" icon="add" onclick={handleOpenCreate}>
        <span>Tugas Baru</span>
      </Button>
    </div>
  </div>

  <!-- Filter & Search Toolbar -->
  <div class="p-4 bg-cream-surface border border-cream-border rounded-2xl flex flex-col md:flex-row items-center justify-between gap-3 shadow-2xs">
    <!-- Search Bar -->
    <div class="w-full md:w-80">
      <SearchBar value={search} onsearch={handleSearch} />
    </div>

    <!-- Dropdown Filters (CustomSelect Component) -->
    <div class="w-full md:w-auto flex flex-wrap items-center gap-2">
      <!-- Filter Kuadran -->
      <div class="w-44">
        <CustomSelect
          options={quadrantOptions}
          value={selectedQuadrant}
          onchange={(val) => {
            selectedQuadrant = val as TaskQuadrant | 'ALL';
            applyFilters({ quadrant: val as string });
          }}
          placeholder="Kuadran..."
          searchThreshold={5}
        />
      </div>

      <!-- Filter Status -->
      <div class="w-40">
        <CustomSelect
          options={statusOptions}
          value={selectedStatus}
          onchange={(val) => {
            selectedStatus = val as TaskStatus | 'ALL' | 'ACTIVE';
            applyFilters({ status: val as string });
          }}
          placeholder="Status..."
          searchThreshold={5}
        />
      </div>

      <!-- Filter Tenggat Waktu -->
      <div class="w-38">
        <CustomSelect
          options={dueDateOptions}
          value={selectedDueDate}
          onchange={(val) => {
            selectedDueDate = val as string;
            applyFilters({ dueDateFilter: val as string });
          }}
          placeholder="Tenggat..."
          searchThreshold={5}
        />
      </div>

      <!-- Urutan -->
      <div class="w-38">
        <CustomSelect
          options={sortOptions}
          value={selectedSortBy}
          onchange={(val) => {
            selectedSortBy = val as string;
            applyFilters({ sortBy: val as string });
          }}
          placeholder="Urutan..."
          searchThreshold={5}
        />
      </div>
    </div>
  </div>

  <!-- Task Data Table (Native 4-State UI Matrix) -->
  <TaskTable
    tasks={data.taskData.items}
    ontogglecomplete={handleToggleComplete}
    onedit={handleOpenEdit}
    ondelete={handleDeleteTask}
    onretry={() => invalidateAll()}
    oncreatefirst={handleOpenCreate}
  />

  <!-- Pagination Controls -->
  {#if data.taskData.total > 0}
    <PaginationNav
      page={data.taskData.page}
      totalPages={data.taskData.totalPages}
      totalItems={data.taskData.total}
      limit={data.taskData.limit}
      onpagechange={handlePageChange}
    />
  {/if}
</div>

<!-- Modal Edit / Create Task -->
{#if isEditModalOpen}
  <TaskModal
    task={selectedTaskForEdit}
    {isSubmitting}
    onclose={() => (isEditModalOpen = false)}
    onsubmit={handleModalSubmit}
    ondelete={handleDeleteTask}
    ondeleteattachment={handleDeleteAttachment}
  />
{/if}
