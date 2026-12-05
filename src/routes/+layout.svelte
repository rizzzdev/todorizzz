<script lang="ts">
  import '../app.css';
  import type { Snippet } from 'svelte';
  import { onMount } from 'svelte';
  import type { LayoutData } from './$types';
  import { page } from '$app/state';
  import { seedPrototypeData } from '$lib/adapters/prototype';
  import { Sidebar, Toast, Confetti, TaskModal, type ToastItem } from '$lib/components';
  import { container } from '$lib/container';
  import { invalidateAll } from '$app/navigation';
  import type { Task, TaskQuadrant, TaskStatus } from '$lib/modules/tasks/types';

  interface Props {
    data: LayoutData;
    children?: Snippet;
  }

  const { data, children }: Props = $props();

  let confettiRef: Confetti | null = $state(null);
  let isCreateModalOpen = $state(false);
  let isSubmittingTask = $state(false);
  let toasts = $state<ToastItem[]>([]);
  const completedCountToday = $derived(data.taskCounts?.completedToday ?? 0);
  const activeCount = $derived(data.taskCounts?.totalActive ?? 0);

  const isAuthPage = $derived(page.url.pathname.startsWith('/auth'));

  // Global Toast Dispatcher
  export function showToast(toast: Omit<ToastItem, 'id'>) {
    const id = 'toast_' + Math.random().toString(36).substring(2, 9);
    toasts = [...toasts, { ...toast, id }];
  }

  export function triggerConfetti(coordinateX?: number, coordinateY?: number) {
    if (confettiRef) {
      confettiRef.burst(coordinateX, coordinateY);
    }
  }

  function removeToast(toastId: string) {
    toasts = toasts.filter((toastItem) => toastItem.id !== toastId);
  }

  onMount(async () => {
    await seedPrototypeData();
    await invalidateAll();
  });

  async function handleCreateTask(payload: {
    title: string;
    description: string | null;
    quadrant: TaskQuadrant;
    status: TaskStatus;
    dueDate: string | null;
    attachmentFile?: File | null;
  }) {
    isSubmittingTask = true;
    try {
      const actorId = data.session?.user.id || 'user_demo_default';

      const createRes = await container.taskService.create(
        {
          title: payload.title,
          description: payload.description,
          quadrant: payload.quadrant,
          dueDate: payload.dueDate
        },
        actorId
      );

      if (!createRes.success) {
        throw new Error(createRes.error || 'Gagal membuat tugas');
      }

      if (payload.attachmentFile) {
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

      showToast({
        message: 'Tugas baru berhasil ditambahkan!',
        type: 'success'
      });

      await invalidateAll();
    } finally {
      isSubmittingTask = false;
    }
  }

</script>

<!-- Confetti Canvas Layer -->
<Confetti bind:this={confettiRef} />

{#if isAuthPage}
  <!-- Auth Layout: Clean, Full-Viewport Centered (No Sidebar) -->
  <div class="min-h-screen w-full flex items-center justify-center bg-cream-canvas text-ink-primary p-4 selection:bg-maroon-100 selection:text-maroon-900">
    {#if children}
      {@render children()}
    {/if}
  </div>
{:else}
  <!-- App Layout: Sidebar Navigation + Full Width (w-full, no max-width) Viewport -->
  <div class="min-h-screen w-full flex flex-col lg:flex-row bg-cream-canvas text-ink-primary selection:bg-maroon-100 selection:text-maroon-900">
    <!-- Sidebar Organism (Desktop fixed / Mobile slide-over with hamburger) -->
    <Sidebar
      completedToday={completedCountToday}
      totalActive={activeCount}
      currentUser={data.session?.user || null}
      onopencreatemodal={() => (isCreateModalOpen = true)}
    />

    <!-- Main Content Area: w-full without max-width restriction -->
    <div class="flex-1 flex flex-col min-w-0 w-full lg:pl-64">
      <main class="flex-1 w-full px-4 sm:px-6 lg:px-8 py-6">
        {#if children}
          {@render children()}
        {/if}
      </main>

      <!-- Global Full-Width Footer -->
      <footer class="border-t border-cream-border bg-cream-surface/60 py-4 px-6 mt-auto w-full">
        <div class="w-full flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-ink-muted">
          <div class="flex items-center gap-2">
            <span class="font-black text-maroon-800">Todorizzz</span>
            <span>•</span>
            <span>Eisenhower Matrix To-Do System</span>
          </div>

          <p class="text-ink-muted">
            Fokus pada tugas yang benar-benar penting dan bermakna.
          </p>
        </div>
      </footer>
    </div>
  </div>
{/if}

<!-- Global Quick Create Modal -->
{#if isCreateModalOpen}
  <TaskModal
    isSubmitting={isSubmittingTask}
    onclose={() => (isCreateModalOpen = false)}
    onsubmit={handleCreateTask}
  />
{/if}

<!-- Global Toast Container -->
<div class="fixed bottom-5 right-5 z-50 flex flex-col gap-2 pointer-events-auto">
  {#each toasts as toast (toast.id)}
    <Toast {toast} onclose={removeToast} />
  {/each}
</div>
