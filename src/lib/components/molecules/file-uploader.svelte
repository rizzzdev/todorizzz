<script lang="ts">
  import Icon from '../atoms/icon.svelte';
  import Button from '../atoms/button.svelte';

  interface Props {
    accept?: string;
    maxSizeMb?: number;
    disabled?: boolean;
    class?: string;
    onfilechange?: (file: File | null, previewUrl?: string) => void;
  }

  const {
    accept = 'image/png,image/jpeg,image/webp,application/pdf,text/plain,.docx',
    maxSizeMb = 10,
    disabled = false,
    class: customClass = '',
    onfilechange
  }: Props = $props();

  let selectedFile = $state<File | null>(null);
  let previewUrl = $state<string | null>(null);
  let errorMessage = $state<string | null>(null);
  let isDragging = $state(false);
  let fileInputRef: HTMLInputElement | null = $state(null);

  function handleFiles(files: FileList | null) {
    errorMessage = null;
    if (!files || files.length === 0) return;

    const file = files[0];
    const maxBytes = maxSizeMb * 1024 * 1024;

    if (file.size > maxBytes) {
      errorMessage = `Ukuran berkas (${(file.size / (1024 * 1024)).toFixed(1)} MB) melebihi batas ${maxSizeMb} MB`;
      return;
    }

    selectedFile = file;

    // Generate local preview if image
    if (file.type.startsWith('image/')) {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      previewUrl = URL.createObjectURL(file);
    } else {
      previewUrl = null;
    }

    if (onfilechange) {
      onfilechange(file, previewUrl || undefined);
    }
  }

  function handleClear() {
    selectedFile = null;
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      previewUrl = null;
    }
    errorMessage = null;
    if (fileInputRef) fileInputRef.value = '';
    if (onfilechange) {
      onfilechange(null);
    }
  }

  function handleDrop(dragEvent: DragEvent) {
    dragEvent.preventDefault();
    isDragging = false;
    if (disabled) return;
    if (dragEvent.dataTransfer && dragEvent.dataTransfer.files) {
      handleFiles(dragEvent.dataTransfer.files);
    }
  }
</script>

<div class="flex flex-col gap-2 w-full {customClass}">
  <input
    bind:this={fileInputRef}
    type="file"
    name="attachment"
    {accept}
    {disabled}
    onchange={(changeEvent) => handleFiles(changeEvent.currentTarget.files)}
    class="hidden"
  />

  {#if !selectedFile}
    <!-- Dropzone Target -->
    <div
      role="button"
      tabindex="0"
      onclick={() => !disabled && fileInputRef?.click()}
      onkeydown={(e) => e.key === 'Enter' && !disabled && fileInputRef?.click()}
      ondragover={(e) => {
        e.preventDefault();
        isDragging = true;
      }}
      ondragleave={() => (isDragging = false)}
      ondrop={handleDrop}
      class="flex flex-col items-center justify-center p-5 border-2 border-dashed rounded-xl cursor-pointer transition-colors {isDragging
        ? 'border-maroon-800 bg-maroon-50'
        : 'border-cream-border hover:border-maroon-300 hover:bg-cream-surface bg-cream-canvas'} {disabled
        ? 'opacity-50 cursor-not-allowed'
        : ''}"
    >
      <div class="p-2 text-maroon-800 bg-cream-muted rounded-full mb-2">
        <Icon name="upload_file" size="lg" />
      </div>
      <p class="text-xs font-semibold text-ink-primary">
        Klik atau geser berkas ke sini
      </p>
      <p class="text-[11px] text-ink-muted mt-0.5">
        PNG, JPG, WEBP, PDF, DOCX (Maks {maxSizeMb} MB)
      </p>
    </div>
  {:else}
    <!-- Selected File & Thumbnail Preview -->
    <div
      class="flex items-center justify-between p-3 bg-cream-surface border border-cream-border rounded-xl gap-3"
    >
      <div class="flex items-center gap-3 overflow-hidden">
        {#if previewUrl}
          <img
            src={previewUrl}
            alt="Pratinjau"
            class="w-12 h-12 object-cover rounded-lg border border-cream-border shrink-0"
          />
        {:else}
          <div
            class="w-12 h-12 flex items-center justify-center bg-cream-muted text-maroon-800 rounded-lg shrink-0"
          >
            <Icon name="description" size="md" />
          </div>
        {/if}

        <div class="flex flex-col min-w-0">
          <span class="text-xs font-semibold text-ink-primary truncate">
            {selectedFile.name}
          </span>
          <span class="text-[11px] text-ink-muted">
            {(selectedFile.size / 1024).toFixed(0)} KB
          </span>
        </div>
      </div>

      <Button
        variant="ghost"
        size="sm"
        disabled={disabled}
        onclick={handleClear}
        class="text-rose-600 hover:bg-rose-50"
      >
        <Icon name="delete" size="sm" />
      </Button>
    </div>
  {/if}

  {#if errorMessage}
    <p class="text-xs text-rose-600 font-medium">{errorMessage}</p>
  {/if}
</div>
