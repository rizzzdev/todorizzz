<script lang="ts">
  import type { PageData } from './$types';
  import { invalidateAll } from '$app/navigation';
  import { container } from '$lib/container';
  import { getDb } from '$lib/adapters/indexeddb-base';
  import {
    Button,
    Input,
    FormGroup,
    Icon
  } from '$lib/components';
  import { isSoundEnabled, setSoundEnabled, playCompletionChime } from '$lib/utils/audio';
  import type { Task } from '$lib/modules/tasks/types';

  interface Props {
    data: PageData;
  }

  const { data }: Props = $props();

  // Audio settings
  let soundActive = $state(true);

  // Profile Form States
  let fullName = $state('');
  let username = $state('');
  let newPassword = $state('');
  let confirmPassword = $state('');
  let isSavingProfile = $state(false);
  let profileSuccessMessage = $state<string | null>(null);
  let profileErrorMessage = $state<string | null>(null);

  // Export State
  let isExporting = $state(false);
  let exportSuccessMessage = $state<string | null>(null);
  let exportErrorMessage = $state<string | null>(null);

  // Import State
  let importFileInput = $state<HTMLInputElement | null>(null);
  let selectedImportFile = $state<File | null>(null);
  let isImporting = $state(false);
  let importSuccessMessage = $state<string | null>(null);
  let importErrorMessage = $state<string | null>(null);

  // Populate profile initial values
  $effect(() => {
    soundActive = isSoundEnabled();
    if (data.currentUser) {
      if (!fullName) fullName = data.currentUser.fullName || '';
      if (!username) username = data.currentUser.username || '';
    }
  });

  function handleToggleSound() {
    soundActive = !soundActive;
    setSoundEnabled(soundActive);
    if (soundActive) {
      playCompletionChime();
    }
  }

  function handleTestSound() {
    playCompletionChime();
  }

  async function handleSaveProfile(submitEvent: SubmitEvent) {
    submitEvent.preventDefault();
    profileSuccessMessage = null;
    profileErrorMessage = null;

    if (!data.currentUser) {
      profileErrorMessage = 'Sesi pengguna tidak valid.';
      return;
    }

    if (!fullName.trim() || fullName.trim().length < 2) {
      profileErrorMessage = 'Nama lengkap minimal 2 karakter.';
      return;
    }

    if (!username.trim() || username.trim().length < 3) {
      profileErrorMessage = 'Username minimal 3 karakter.';
      return;
    }

    if (newPassword) {
      if (newPassword.length < 6) {
        profileErrorMessage = 'Password baru minimal 6 karakter.';
        return;
      }
      if (newPassword !== confirmPassword) {
        profileErrorMessage = 'Konfirmasi password tidak cocok dengan password baru.';
        return;
      }
    }

    isSavingProfile = true;
    try {
      const updateData: { fullName: string; username: string; password?: string } = {
        fullName: fullName.trim(),
        username: username.trim()
      };
      if (newPassword) {
        updateData.password = newPassword;
      }

      const updateResult = await container.authService.updateProfile(data.currentUser.id, updateData);
      if (!updateResult.success) {
        profileErrorMessage = updateResult.error || 'Gagal memperbarui profil.';
        return;
      }

      profileSuccessMessage = 'Data pribadi Anda berhasil diperbarui!';
      newPassword = '';
      confirmPassword = '';
      await invalidateAll();
      playCompletionChime();
    } catch (error: unknown) {
      profileErrorMessage = error instanceof Error ? error.message : 'Terjadi kesalahan sistem';
    } finally {
      isSavingProfile = false;
    }
  }

  async function handleExportTasks() {
    isExporting = true;
    exportSuccessMessage = null;
    exportErrorMessage = null;

    try {
      const tasksResult = await container.taskService.findMany({ page: 1, limit: 10000 });
      const tasks = (tasksResult.data?.items || []).filter((taskItem) => taskItem.deletedAt === null);

      const exportData = {
        app: 'Todorizzz',
        version: '1.0',
        exportedAt: new Date().toISOString(),
        totalTasks: tasks.length,
        tasks
      };

      const jsonStr = JSON.stringify(exportData, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const dateTag = new Date().toISOString().split('T')[0];
      const fileName = `todorizzz-tasks-backup-${dateTag}.json`;

      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      exportSuccessMessage = `Berhasil mencadangkan & mengekspor ${tasks.length} tugas ke ${fileName}.`;
      playCompletionChime();
    } catch (error: unknown) {
      exportErrorMessage = error instanceof Error ? error.message : 'Gagal mengekspor tugas';
    } finally {
      isExporting = false;
    }
  }

  function handleFileSelected(event: Event) {
    const target = event.target as HTMLInputElement;
    if (target.files && target.files.length > 0) {
      selectedImportFile = target.files[0];
      importSuccessMessage = null;
      importErrorMessage = null;
    }
  }

  async function handleImportTasks() {
    if (!selectedImportFile) {
      importErrorMessage = 'Pilih berkas JSON terlebih dahulu.';
      return;
    }

    isImporting = true;
    importSuccessMessage = null;
    importErrorMessage = null;

    try {
      const text = await selectedImportFile.text();
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        throw new Error('Berkas tidak valid. Pastikan format berkas adalah JSON yang valid.');
      }

      let rawTasks: Array<Partial<Task>> = [];
      if (Array.isArray(parsed)) {
        rawTasks = parsed;
      } else if (
        parsed &&
        typeof parsed === 'object' &&
        'tasks' in parsed &&
        Array.isArray((parsed as { tasks: unknown }).tasks)
      ) {
        rawTasks = (parsed as { tasks: Array<Partial<Task>> }).tasks;
      } else {
        throw new Error(
          'Format data JSON tidak dikenali. Pastikan berkas berasal dari ekspor Todorizzz atau memuat daftar tugas (array).'
        );
      }

      if (rawTasks.length === 0) {
        throw new Error('Berkas JSON tidak memuat satupun tugas untuk diimpor.');
      }

      const db = await getDb();
      const currentUserId = data.currentUser?.id || 'user_demo_default';
      const now = new Date().toISOString();

      const validQuadrants = ['DO_FIRST', 'SCHEDULE', 'DELEGATE', 'ELIMINATE'];
      const validStatuses = ['TODO', 'IN_PROGRESS', 'DONE', 'CANCELLED'];

      let importedCount = 0;
      for (const item of rawTasks) {
        if (!item.title || typeof item.title !== 'string' || item.title.trim() === '') {
          continue;
        }

        const quadrant = validQuadrants.includes(item.quadrant as string)
          ? (item.quadrant as Task['quadrant'])
          : 'DO_FIRST';
        const status = validStatuses.includes(item.status as string)
          ? (item.status as Task['status'])
          : 'TODO';

        const task: Task = {
          id:
            item.id && typeof item.id === 'string' && item.id.trim() !== ''
              ? item.id
              : 'task_imp_' + Math.random().toString(36).substring(2, 9),
          userId: currentUserId,
          title: item.title.trim(),
          description: item.description || null,
          quadrant,
          status,
          dueDate: item.dueDate || null,
          completedAt: item.completedAt || (status === 'DONE' ? now : null),
          sortOrder: typeof item.sortOrder === 'number' ? item.sortOrder : 0,
          createdAt: item.createdAt || now,
          updatedAt: now,
          deletedAt: null,
          createdBy: currentUserId,
          updatedBy: currentUserId,
          deletedBy: null
        };

        await db.put('tasks', task);
        importedCount++;
      }

      importSuccessMessage = `Berhasil mengimpor ${importedCount} tugas ke Todorizzz! Data kini kompatibel & tersinkronisasi.`;
      selectedImportFile = null;
      if (importFileInput) {
        importFileInput.value = '';
      }

      playCompletionChime();
      await invalidateAll();
    } catch (error: unknown) {
      importErrorMessage = error instanceof Error ? error.message : 'Terjadi kesalahan saat mengimpor berkas';
    } finally {
      isImporting = false;
    }
  }
</script>

<svelte:head>
  <title>Pengaturan Akun & Preferensi - Todorizzz</title>
</svelte:head>

<div class="flex flex-col gap-6 w-full max-w-5xl">
  <!-- Page Header (Standar Konsisten: Font & Icon Ringkas) -->
  <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3.5 border-b border-cream-border">
    <div>
      <h1 class="text-xl font-bold tracking-tight text-ink-primary">
        Pengaturan
      </h1>
      <p class="text-xs text-ink-secondary mt-0.5">
        Atur data pribadi, audio completion chime, serta cadangkan dan impor data tugas Todorizzz.
      </p>
    </div>
  </div>

  <!-- 1. Form Pengaturan Data Pribadi (Nama, Username, Password) - Tampilan Role USER Dihapus -->
  <div class="p-6 bg-cream-surface border border-cream-border rounded-2xl shadow-2xs flex flex-col gap-5">
    <div class="flex items-center gap-3 pb-4 border-b border-cream-border">
      <div class="w-12 h-12 rounded-xl bg-maroon-100 text-maroon-800 font-bold text-base flex items-center justify-center border border-maroon-200 shrink-0 shadow-2xs">
        {data.currentUser ? (data.currentUser.fullName || data.currentUser.username).charAt(0).toUpperCase() : 'U'}
      </div>
      <div class="flex flex-col">
        <h3 class="text-sm font-bold text-ink-primary">
          {data.currentUser ? data.currentUser.fullName : 'Pengguna Todorizzz'}
        </h3>
        <p class="text-xs text-ink-muted">
          @{data.currentUser ? data.currentUser.username : 'user'}
        </p>
      </div>
    </div>

    <!-- Alert Sukses / Error Profil -->
    {#if profileSuccessMessage}
      <div class="p-3 text-xs bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl flex items-center gap-2">
        <Icon name="check_circle" size="sm" class="text-emerald-600 shrink-0" />
        <span>{profileSuccessMessage}</span>
      </div>
    {/if}

    {#if profileErrorMessage}
      <div class="p-3 text-xs bg-rose-50 border border-rose-200 text-rose-700 rounded-xl flex items-center gap-2">
        <Icon name="error" size="sm" class="shrink-0" />
        <span>{profileErrorMessage}</span>
      </div>
    {/if}

    <form method="POST" onsubmit={handleSaveProfile} class="flex flex-col gap-4">
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FormGroup label="Nama Lengkap" required>
          <Input
            name="fullName"
            bind:value={fullName}
            placeholder="Masukkan nama lengkap"
            disabled={isSavingProfile}
            required
          />
        </FormGroup>

        <FormGroup label="Username" required>
          <Input
            name="username"
            bind:value={username}
            placeholder="Masukkan username"
            disabled={isSavingProfile}
            required
          />
        </FormGroup>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FormGroup label="Password Baru (Opsional)">
          <Input
            name="newPassword"
            type="password"
            bind:value={newPassword}
            placeholder="Kosongkan jika tidak ingin mengubah"
            disabled={isSavingProfile}
          />
        </FormGroup>

        <FormGroup label="Konfirmasi Password Baru">
          <Input
            name="confirmPassword"
            type="password"
            bind:value={confirmPassword}
            placeholder="Ulangi password baru"
            disabled={isSavingProfile || !newPassword}
          />
        </FormGroup>
      </div>

      <div class="flex justify-end pt-2">
        <Button
          type="submit"
          variant="primary"
          size="md"
          icon="save"
          isSubmitting={isSavingProfile}
        >
          Simpan Data Pribadi
        </Button>
      </div>
    </form>
  </div>

  <!-- 2. Satisfying Audio Chime Settings -->
  <div class="p-6 bg-cream-surface border border-cream-border rounded-2xl shadow-2xs flex flex-col gap-4">
    <div class="flex items-center justify-between gap-4">
      <div class="flex items-start gap-3">
        <div class="p-2 rounded-xl bg-maroon-50 text-maroon-800 shrink-0">
          <Icon name="volume_up" size="md" />
        </div>
        <div>
          <h3 class="text-sm font-bold text-ink-primary">
            Efek Suara Selesai (Audio Chime)
          </h3>
          <p class="text-xs text-ink-secondary mt-0.5 max-w-md">
            Bunyikan nada harmonik arpeggio sintetis setiap kali Anda menyelesaikan sebuah tugas.
          </p>
        </div>
      </div>

      <!-- Toggle Button -->
      <div class="flex items-center gap-3">
        <Button
          variant="secondary"
          size="sm"
          icon="play_arrow"
          onclick={handleTestSound}
        >
          Tes Bunyi
        </Button>

        <button
          type="button"
          aria-label="Aktifkan atau nonaktifkan efek suara"
          onclick={handleToggleSound}
          class="relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer {soundActive
            ? 'bg-maroon-800'
            : 'bg-cream-border'}"
          role="switch"
          aria-checked={soundActive}
        >
          <span
            class="inline-block h-4 w-4 transform rounded-full bg-white transition-transform {soundActive
              ? 'translate-x-6'
              : 'translate-x-1'}"
          ></span>
        </button>
      </div>
    </div>
  </div>

  <!-- 3. Cadangkan & Ekspor Data Tugas (JSON) -->
  <div class="p-6 bg-cream-surface border border-cream-border rounded-2xl shadow-2xs flex flex-col gap-4">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div class="flex items-start gap-3">
        <div class="p-2 rounded-xl bg-amber-50 text-amber-800 shrink-0">
          <Icon name="download" size="md" />
        </div>
        <div>
          <h3 class="text-sm font-bold text-ink-primary">
            Cadangkan & Ekspor Data Tugas (JSON)
          </h3>
          <p class="text-xs text-ink-secondary mt-0.5 max-w-md">
            Unduh seluruh daftar tugas aktif dan riwayat Anda dalam format file JSON terstruktur yang aman dan siap dipulihkan kapan saja.
          </p>
        </div>
      </div>

      <Button
        variant="primary"
        size="sm"
        icon="file_download"
        isSubmitting={isExporting}
        onclick={handleExportTasks}
      >
        {isExporting ? 'Mengekspor...' : 'Ekspor ke JSON'}
      </Button>
    </div>

    {#if exportSuccessMessage}
      <div class="p-3 text-xs bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl flex items-center gap-2">
        <Icon name="check_circle" size="sm" class="text-emerald-600 shrink-0" />
        <span>{exportSuccessMessage}</span>
      </div>
    {/if}

    {#if exportErrorMessage}
      <div class="p-3 text-xs bg-rose-50 border border-rose-200 text-rose-700 rounded-xl flex items-center gap-2">
        <Icon name="error" size="sm" class="shrink-0" />
        <span>{exportErrorMessage}</span>
      </div>
    {/if}
  </div>

  <!-- 4. Impor Data Tugas (JSON) - Kompatibel dengan Ekspor -->
  <div class="p-6 bg-cream-surface border border-cream-border rounded-2xl shadow-2xs flex flex-col gap-4">
    <div class="flex items-start gap-3">
      <div class="p-2 rounded-xl bg-blue-50 text-blue-800 shrink-0">
        <Icon name="upload_file" size="md" />
      </div>
      <div>
        <h3 class="text-sm font-bold text-ink-primary">
          Impor Data Tugas dari JSON
        </h3>
        <p class="text-xs text-ink-secondary mt-0.5 max-w-md">
          Pulihkan tugas dari berkas cadangan JSON Todorizzz yang telah Anda ekspor sebelumnya. Format berkas cadangan dan impor dijamin kompatibel 100%.
        </p>
      </div>
    </div>

    <!-- Alert Sukses / Error Impor -->
    {#if importSuccessMessage}
      <div class="p-3 text-xs bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl flex items-center gap-2">
        <Icon name="check_circle" size="sm" class="text-emerald-600 shrink-0" />
        <span>{importSuccessMessage}</span>
      </div>
    {/if}

    {#if importErrorMessage}
      <div class="p-3 text-xs bg-rose-50 border border-rose-200 text-rose-700 rounded-xl flex items-center gap-2">
        <Icon name="error" size="sm" class="shrink-0" />
        <span>{importErrorMessage}</span>
      </div>
    {/if}

    <div class="p-4 bg-cream-canvas border border-dashed border-cream-border rounded-xl flex flex-col sm:flex-row items-center justify-between gap-4">
      <div class="flex items-center gap-3 w-full sm:w-auto">
        <input
          type="file"
          accept=".json,application/json"
          bind:this={importFileInput}
          onchange={handleFileSelected}
          class="text-xs text-ink-secondary file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-maroon-100 file:text-maroon-800 hover:file:bg-maroon-200 file:cursor-pointer cursor-pointer"
        />
      </div>

      <Button
        variant="secondary"
        size="sm"
        icon="upload"
        disabled={!selectedImportFile || isImporting}
        isSubmitting={isImporting}
        onclick={handleImportTasks}
      >
        {isImporting ? 'Mengimpor...' : 'Mulai Impor Data'}
      </Button>
    </div>

    {#if selectedImportFile}
      <div class="flex items-center gap-2 text-xs text-ink-muted">
        <Icon name="description" size="sm" />
        <span>Berkas dipilih: <strong class="text-ink-primary font-medium">{selectedImportFile.name}</strong> ({(selectedImportFile.size / 1024).toFixed(1)} KB)</span>
      </div>
    {/if}
  </div>
</div>
