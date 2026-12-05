<script lang="ts">
  import { Icon, Button, Input } from '../atoms';
  import { FormGroup, FileUploader, CustomSelect, type SelectOption } from '../molecules';
  import type { Task, TaskQuadrant, TaskStatus } from '../../modules/tasks/types';
  import { QUADRANT_DEFINITIONS } from '../../modules/tasks/types';

  interface Props {
    task?: Task | null;
    initialQuadrant?: TaskQuadrant;
    isSubmitting?: boolean;
    onclose: () => void;
    onsubmit: (payload: {
      title: string;
      description: string | null;
      quadrant: TaskQuadrant;
      status: TaskStatus;
      dueDate: string | null;
      attachmentFile?: File | null;
    }) => Promise<void>;
    ondelete?: (task: Task) => Promise<void>;
    ondeleteattachment?: (attachmentId: string) => Promise<void> | void;
  }

  const {
    task = null,
    initialQuadrant = 'DO_FIRST',
    isSubmitting = false,
    onclose,
    onsubmit,
    ondelete,
    ondeleteattachment
  }: Props = $props();

  const isEditing = $derived(task !== null && task !== undefined);

  let title = $state('');
  let description = $state('');
  let quadrant = $state<TaskQuadrant>('DO_FIRST');
  let status = $state<TaskStatus>('TODO');
  let dueDate = $state('');
  let attachmentFile = $state<File | null>(null);
  let formError = $state<string | null>(null);
  let existingAttachments = $state<import('../../modules/attachments/types').TaskAttachment[]>([]);
  let isDeletingAttachment = $state(false);

  const modalQuadrantOptions: SelectOption[] = [
    { value: 'DO_FIRST', label: 'Lakukan Segera', badge: 'Mendesak & Penting', badgeClass: 'bg-q1-bg text-q1-text', icon: 'priority_high' },
    { value: 'SCHEDULE', label: 'Jadwalkan', badge: 'Penting, Fleksibel', badgeClass: 'bg-q2-bg text-q2-text', icon: 'event' },
    { value: 'DELEGATE', label: 'Delegasikan', badge: 'Mendesak, Tdk Penting', badgeClass: 'bg-q3-bg text-q3-text', icon: 'group' },
    { value: 'ELIMINATE', label: 'Eliminasi', badge: 'Tdk Mendesak/Penting', badgeClass: 'bg-q4-bg text-q4-text', icon: 'delete_sweep' }
  ];

  const modalStatusOptions: SelectOption[] = [
    { value: 'TODO', label: 'Belum Dikerjakan (TODO)' },
    { value: 'IN_PROGRESS', label: 'Sedang Berjalan (IN PROGRESS)' },
    { value: 'DONE', label: 'Selesai (DONE)' },
    { value: 'CANCELLED', label: 'Dibatalkan (CANCELLED)' }
  ];

  $effect(() => {
    if (task) {
      title = task.title;
      description = task.description || '';
      quadrant = task.quadrant;
      status = task.status;
      if (task.dueDate) {
        const dueDateObj = new Date(task.dueDate);
        const padTwoDigits = (num: number) => num.toString().padStart(2, '0');
        dueDate = `${dueDateObj.getFullYear()}-${padTwoDigits(dueDateObj.getMonth() + 1)}-${padTwoDigits(dueDateObj.getDate())}T${padTwoDigits(dueDateObj.getHours())}:${padTwoDigits(dueDateObj.getMinutes())}`;
      } else {
        dueDate = '';
      }
      existingAttachments = task.attachments ? [...task.attachments] : [];
      attachmentFile = null;
    } else {
      title = '';
      description = '';
      quadrant = initialQuadrant;
      status = 'TODO';
      dueDate = '';
      attachmentFile = null;
      existingAttachments = [];
    }
  });

  async function handleDeleteAttachment(attachmentId: string) {
    if (confirm('Apakah Anda yakin ingin menghapus berkas lampiran ini?')) {
      isDeletingAttachment = true;
      try {
        if (ondeleteattachment) {
          await ondeleteattachment(attachmentId);
        }
        existingAttachments = existingAttachments.filter((attachmentItem) => attachmentItem.id !== attachmentId);
        if (task && task.attachments) {
          task.attachments = task.attachments.filter((attachmentItem) => attachmentItem.id !== attachmentId);
        }
      } catch (error: unknown) {
        formError = error instanceof Error ? error.message : 'Gagal menghapus berkas lampiran';
      } finally {
        isDeletingAttachment = false;
      }
    }
  }

  async function handleSubmit(submitEvent: SubmitEvent) {
    submitEvent.preventDefault();
    formError = null;

    if (!title.trim()) {
      formError = 'Judul tugas wajib diisi';
      return;
    }

    try {
      await onsubmit({
        title: title.trim(),
        description: description.trim() ? description.trim() : null,
        quadrant,
        status,
        dueDate: dueDate ? new Date(dueDate).toISOString() : null,
        attachmentFile
      });
      onclose();
    } catch (error: unknown) {
      formError = error instanceof Error ? error.message : 'Terjadi kesalahan saat menyimpan tugas';
    }
  }

  async function handleDelete() {
    if (task && ondelete) {
      if (confirm('Apakah Anda yakin ingin memindahkan tugas ini ke arsip?')) {
        await ondelete(task);
        onclose();
      }
    }
  }
</script>

<div
  class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink-primary/50 backdrop-blur-xs"
  role="dialog"
  aria-modal="true"
  aria-labelledby="modal-title"
>
  <div
    class="w-full max-w-lg bg-cream-surface border border-cream-border rounded-2xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150"
  >
    <!-- Modal Header -->
    <div class="flex items-center justify-between px-6 py-4 border-b border-cream-border bg-cream-canvas">
      <div class="flex items-center gap-2.5">
        <div class="p-2 rounded-lg bg-maroon-100 text-maroon-800">
          <Icon name={isEditing ? 'edit_note' : 'add_task'} size="md" />
        </div>
        <div>
          <h3 id="modal-title" class="font-bold text-base text-ink-primary leading-tight">
            {isEditing ? 'Ubah Detail Tugas' : 'Tambah Tugas Baru'}
          </h3>
          <p class="text-xs text-ink-muted mt-0.5">
            Petakan tugas ke dalam 4 Kuadran Eisenhower
          </p>
        </div>
      </div>

      <button
        type="button"
        onclick={onclose}
        class="p-1.5 text-ink-muted hover:text-ink-primary hover:bg-cream-muted rounded-lg cursor-pointer"
        aria-label="Tutup modal"
      >
        <Icon name="close" size="md" />
      </button>
    </div>

    <!-- Modal Form -->
    <form method="POST" onsubmit={handleSubmit} class="p-6 flex flex-col gap-4 max-h-[80vh] overflow-y-auto">
      {#if formError}
        <div class="p-3 text-xs bg-rose-50 border border-rose-200 text-rose-700 rounded-lg">
          {formError}
        </div>
      {/if}

      <!-- Title Input -->
      <FormGroup label="Judul Tugas" required error={!title && formError ? formError : undefined}>
        <Input
          name="title"
          bind:value={title}
          placeholder="Contoh: Buat ringkasan KPI triwulan..."
          required
        />
      </FormGroup>

      <!-- Description Input -->
      <FormGroup label="Deskripsi (Opsional)">
        <textarea
          name="description"
          bind:value={description}
          rows="3"
          placeholder="Rincian atau catatan tugas..."
          class="w-full px-3.5 py-2 text-sm bg-cream-surface border border-cream-border rounded-lg text-ink-primary focus:outline-none focus:ring-2 focus:ring-maroon-800 focus:border-maroon-800 placeholder:text-ink-muted resize-none"
        ></textarea>
      </FormGroup>

      <!-- Quadrant & Status Grids -->
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <!-- Quadrant Select -->
        <FormGroup label="Kuadran Matriks">
          <CustomSelect
            options={modalQuadrantOptions}
            bind:value={quadrant}
            searchThreshold={5}
          />
        </FormGroup>

        <!-- Status Select -->
        <FormGroup label="Status Tugas">
          <CustomSelect
            options={modalStatusOptions}
            bind:value={status}
            searchThreshold={5}
          />
        </FormGroup>
      </div>

      <!-- Due Date -->
      <FormGroup label="Tenggat Waktu (Due Date)" helper="Pilih tanggal & jam batas pengerjaan">
        <input
          type="datetime-local"
          name="dueDate"
          bind:value={dueDate}
          class="w-full px-3.5 py-2 text-sm bg-cream-surface border border-cream-border rounded-lg text-ink-primary focus:outline-none focus:ring-2 focus:ring-maroon-800 focus:border-maroon-800"
        />
      </FormGroup>

      <!-- Attachment Section -->
      <FormGroup label="Lampiran Berkas">
        {#if existingAttachments.length > 0}
          <!-- Tampilan Berkas yang Sudah Diunggah (Upload Baru Dikunci) -->
          <div class="flex flex-col gap-2.5">
            {#each existingAttachments as attachmentItem (attachmentItem.id)}
              <div
                class="flex items-center justify-between p-3.5 bg-cream-surface border border-cream-border rounded-xl gap-3 shadow-2xs"
              >
                <div class="flex items-center gap-3 overflow-hidden min-w-0">
                  {#if attachmentItem.blobUrl && attachmentItem.fileType.startsWith('image/')}
                    <img
                      src={attachmentItem.blobUrl}
                      alt={attachmentItem.fileName}
                      class="w-12 h-12 object-cover rounded-lg border border-cream-border shrink-0"
                    />
                  {:else}
                    <div
                      class="w-12 h-12 flex items-center justify-center bg-maroon-50 text-maroon-800 rounded-lg shrink-0 border border-maroon-100"
                    >
                      <Icon name={attachmentItem.fileType.includes('pdf') ? 'picture_as_pdf' : 'description'} size="md" />
                    </div>
                  {/if}

                  <div class="flex flex-col min-w-0">
                    <span class="text-xs font-bold text-ink-primary truncate" title={attachmentItem.fileName}>
                      {attachmentItem.fileName}
                    </span>
                    <div class="flex items-center gap-2 mt-0.5 text-[11px] text-ink-muted">
                      <span>{(attachmentItem.fileSize / 1024).toFixed(0)} KB</span>
                      <span>•</span>
                      <span class="text-emerald-700 font-semibold flex items-center gap-0.5">
                        <Icon name="check_circle" size="sm" />
                        Sudah Terunggah
                      </span>
                    </div>
                  </div>
                </div>

                <!-- Tombol Hapus Berkas -->
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={isDeletingAttachment || isSubmitting}
                  onclick={() => handleDeleteAttachment(attachmentItem.id)}
                  class="text-rose-700 hover:bg-rose-50 shrink-0 text-xs flex items-center gap-1 cursor-pointer"
                  title="Hapus berkas ini"
                >
                  <Icon name="delete" size="sm" />
                  <span class="hidden sm:inline">Hapus Berkas</span>
                </Button>
              </div>
            {/each}

            <div class="flex items-center gap-1.5 px-3 py-2 bg-cream-canvas rounded-lg border border-cream-border text-[11px] text-ink-muted">
              <Icon name="info" size="sm" class="shrink-0 text-ink-secondary" />
              <span>Tugas telah memiliki berkas. Hapus berkas di atas jika ingin mengganti atau mengunggah berkas baru.</span>
            </div>
          </div>
        {:else}
          <!-- Belum ada berkas, Dropzone Uploader aktif -->
          <FileUploader
            disabled={isSubmitting}
            onfilechange={(file) => {
              attachmentFile = file;
            }}
          />
        {/if}
      </FormGroup>

      <!-- Modal Footer / Buttons -->
      <div class="flex items-center justify-between pt-4 mt-2 border-t border-cream-border gap-2">
        {#if isEditing && ondelete}
          <Button
            type="button"
            variant="ghost"
            size="md"
            icon="delete"
            onclick={handleDelete}
            class="text-rose-700 hover:bg-rose-50"
          >
            Arsipkan
          </Button>
        {:else}
          <div></div>
        {/if}

        <div class="flex items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="md"
            disabled={isSubmitting}
            onclick={onclose}
          >
            Batal
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="md"
            {isSubmitting}
            icon={isEditing ? 'check' : 'add'}
          >
            {isEditing ? 'Simpan Perubahan' : 'Buat Tugas'}
          </Button>
        </div>
      </div>
    </form>
  </div>
</div>
