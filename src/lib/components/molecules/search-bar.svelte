<script lang="ts">
  import Icon from '../atoms/icon.svelte';

  interface Props {
    placeholder?: string;
    value?: string;
    class?: string;
    onsearch?: (term: string) => void;
  }

  let {
    placeholder = 'Cari tugas atau deskripsi...',
    value = $bindable(''),
    class: customClass = '',
    onsearch
  }: Props = $props();

  let debounceTimer: ReturnType<typeof setTimeout> | null = null;

  function handleInput(inputEvent: Event & { currentTarget: HTMLInputElement }) {
    value = inputEvent.currentTarget.value;
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      if (onsearch) onsearch(value);
    }, 300);
  }

  function handleClear() {
    value = '';
    if (onsearch) onsearch('');
  }
</script>

<div class="relative flex items-center w-full {customClass}">
  <div class="absolute left-3 text-ink-muted flex items-center pointer-events-none">
    <Icon name="search" size="sm" />
  </div>

  <input
    type="text"
    name="search"
    {placeholder}
    {value}
    oninput={handleInput}
    class="w-full pl-9 pr-8 py-2 text-sm bg-cream-surface border border-cream-border rounded-lg placeholder:text-ink-muted text-ink-primary focus:outline-none focus:ring-2 focus:ring-maroon-800 focus:border-maroon-800 transition-colors"
  />

  {#if value}
    <button
      type="button"
      onclick={handleClear}
      class="absolute right-2.5 text-ink-muted hover:text-ink-primary p-0.5 rounded cursor-pointer"
      aria-label="Bersihkan pencarian"
    >
      <Icon name="close" size="sm" />
    </button>
  {/if}
</div>
