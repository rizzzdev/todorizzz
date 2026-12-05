<script lang="ts">
  import Icon from '../atoms/icon.svelte';
  import { onMount } from 'svelte';
  import type { SelectOption } from './types';

  interface Props {
    options: SelectOption[];
    value?: string | string[];
    placeholder?: string;
    multiple?: boolean;
    searchThreshold?: number;
    searchable?: boolean;
    disabled?: boolean;
    name?: string;
    id?: string;
    class?: string;
    onchange?: (selectedValue: string | string[]) => void;
  }

  let {
    options = [],
    value = $bindable(),
    placeholder = 'Pilih opsi...',
    multiple = false,
    searchThreshold = 5,
    searchable = true,
    disabled = false,
    name,
    id,
    class: customClass = '',
    onchange
  }: Props = $props();

  let isOpen = $state(false);
  let searchQuery = $state('');
  let containerRef: HTMLDivElement | null = $state(null);
  let searchInputRef: HTMLInputElement | null = $state(null);

  // Normalize current values as an array for multiple or single mode
  const selectedValues = $derived.by(() => {
    if (value === undefined || value === null) return [];
    if (Array.isArray(value)) return value;
    if (typeof value === 'string' && value !== '') return [value];
    return [];
  });

  const isSearchEnabled = $derived(searchable && options.length >= searchThreshold);

  const filteredOptions = $derived(
    searchQuery.trim() === ''
      ? options
      : options.filter((opt) =>
          opt.label.toLowerCase().includes(searchQuery.toLowerCase().trim())
        )
  );

  const selectedOptions = $derived(
    options.filter((opt) => selectedValues.includes(opt.value))
  );

  function toggleDropdown() {
    if (disabled) return;
    isOpen = !isOpen;
    if (isOpen) {
      searchQuery = '';
      setTimeout(() => {
        if (searchInputRef) searchInputRef.focus();
      }, 50);
    }
  }

  function handleSelect(optValue: string) {
    if (disabled) return;

    if (multiple) {
      let next: string[];
      if (selectedValues.includes(optValue)) {
        next = selectedValues.filter((itemValue) => itemValue !== optValue);
      } else {
        next = [...selectedValues, optValue];
      }
      value = next;
      if (onchange) onchange(next);
    } else {
      value = optValue;
      isOpen = false;
      if (onchange) onchange(optValue);
    }
  }

  function handleRemove(optValue: string, mouseEvent: MouseEvent) {
    mouseEvent.stopPropagation();
    if (disabled) return;
    if (multiple) {
      const next = selectedValues.filter((itemValue) => itemValue !== optValue);
      value = next;
      if (onchange) onchange(next);
    } else {
      value = '';
      if (onchange) onchange('');
    }
  }

  function handleClearAll(mouseEvent: MouseEvent) {
    mouseEvent.stopPropagation();
    if (disabled) return;
    if (multiple) {
      value = [];
      if (onchange) onchange([]);
    } else {
      value = '';
      if (onchange) onchange('');
    }
  }

  function handleClickOutside(mouseEvent: MouseEvent) {
    if (isOpen && containerRef && !containerRef.contains(mouseEvent.target as Node)) {
      isOpen = false;
    }
  }

  function handleKeyDown(keyboardEvent: KeyboardEvent) {
    if (keyboardEvent.key === 'Escape' && isOpen) {
      isOpen = false;
    }
  }

  onMount(() => {
    window.addEventListener('click', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('click', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  });
</script>

<div
  bind:this={containerRef}
  class="relative inline-block w-full text-left {customClass}"
  {id}
>
  <!-- Hidden native input for form compatibility -->
  {#if name}
    {#if multiple}
      {#each selectedValues as v}
        <input type="hidden" {name} value={v} />
      {/each}
    {:else}
      <input type="hidden" {name} value={selectedValues[0] || ''} />
    {/if}
  {/if}

  <!-- Trigger Element -->
  <div
    role="button"
    tabindex={disabled ? -1 : 0}
    aria-disabled={disabled}
    onclick={toggleDropdown}
    onkeydown={(e) => {
      if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        toggleDropdown();
      }
    }}
    class="w-full flex items-center justify-between gap-2 px-3 py-2 text-xs bg-cream-surface border rounded-lg text-ink-primary transition-all cursor-pointer select-none {disabled
      ? 'opacity-60 cursor-not-allowed bg-cream-muted'
      : 'hover:border-maroon-300 focus:outline-none focus:ring-1 focus:ring-maroon-800'} {isOpen
      ? 'border-maroon-800 ring-1 ring-maroon-800'
      : 'border-cream-border'}"
    aria-haspopup="listbox"
    aria-expanded={isOpen}
  >
    <!-- Selected Items Display -->
    <div class="flex items-center gap-1.5 overflow-hidden flex-1 min-w-0 flex-wrap">
      {#if selectedValues.length === 0}
        <span class="text-ink-muted truncate">{placeholder}</span>
      {:else if !multiple}
        <!-- Single Select Selected Label -->
        {@const selectedOpt = options.find((o) => o.value === selectedValues[0])}
        {#if selectedOpt}
          <div class="flex items-center gap-1.5 truncate">
            {#if selectedOpt.icon}
              <Icon name={selectedOpt.icon} size="sm" class="shrink-0 text-maroon-800" />
            {/if}
            <span class="truncate font-medium">{selectedOpt.label}</span>
            {#if selectedOpt.badge}
              <span class="px-1.5 py-0.2 rounded text-[10px] {selectedOpt.badgeClass || 'bg-cream-muted text-ink-secondary'}">
                {selectedOpt.badge}
              </span>
            {/if}
          </div>
        {:else}
          <span class="truncate">{selectedValues[0]}</span>
        {/if}
      {:else}
        <!-- Multiple Choices Chips Display -->
        {#if selectedValues.length <= 2}
          {#each selectedOptions as opt (opt.value)}
            <span
              class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-maroon-50 text-maroon-800 border border-maroon-200 text-[10px] font-medium"
            >
              {#if opt.icon}
                <Icon name={opt.icon} size="sm" class="text-[11px]" />
              {/if}
              <span class="truncate max-w-[100px]">{opt.label}</span>
              <button
                type="button"
                onclick={(e) => handleRemove(opt.value, e)}
                class="hover:text-maroon-950 cursor-pointer rounded-full"
                aria-label="Hapus {opt.label}"
              >
                <Icon name="close" size="sm" class="text-[11px]" />
              </button>
            </span>
          {/each}
        {:else}
          <!-- More than 2 selected: Compact Count Badge -->
          <span
            class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-maroon-100 text-maroon-800 border border-maroon-200 text-[11px] font-bold"
          >
            <span>{selectedValues.length} Opsi Dipilih</span>
          </span>
        {/if}
      {/if}
    </div>

    <!-- Right Controls: Clear & Chevron -->
    <div class="flex items-center gap-1 shrink-0 text-ink-muted">
      {#if selectedValues.length > 0 && !disabled}
        <button
          type="button"
          onclick={handleClearAll}
          class="p-0.5 hover:text-ink-primary hover:bg-cream-muted rounded cursor-pointer transition-colors"
          title="Hapus semua pilihan"
          aria-label="Hapus semua pilihan"
        >
          <Icon name="close" size="sm" class="text-[12px]" />
        </button>
      {/if}
      <Icon
        name={isOpen ? 'expand_less' : 'expand_more'}
        size="sm"
        class="transition-transform duration-150 text-ink-secondary"
      />
    </div>
  </div>

  <!-- Dropdown Popover Menu -->
  {#if isOpen}
    <div
      class="absolute z-50 mt-1 w-full min-w-[200px] max-w-sm bg-cream-surface border border-cream-border rounded-xl shadow-lg overflow-hidden animate-in fade-in zoom-in-95 duration-100"
      role="listbox"
    >
      <!-- Search Input if threshold met -->
      {#if isSearchEnabled}
        <div class="p-2 border-b border-cream-border bg-cream-canvas flex items-center gap-1.5">
          <Icon name="search" size="sm" class="text-ink-muted shrink-0" />
          <input
            bind:this={searchInputRef}
            type="text"
            bind:value={searchQuery}
            placeholder="Cari opsi..."
            class="w-full text-xs bg-transparent border-none outline-none text-ink-primary placeholder:text-ink-muted"
          />
          {#if searchQuery}
            <button
              type="button"
              onclick={() => (searchQuery = '')}
              class="p-0.5 text-ink-muted hover:text-ink-primary cursor-pointer"
            >
              <Icon name="close" size="sm" class="text-[11px]" />
            </button>
          {/if}
        </div>
      {/if}

      <!-- Options List -->
      <div class="max-h-56 overflow-y-auto p-1 flex flex-col gap-0.5">
        {#if filteredOptions.length === 0}
          <div class="p-3 text-center text-xs text-ink-muted">
            Tidak ada opsi yang cocok
          </div>
        {:else}
          {#each filteredOptions as optionItem (optionItem.value)}
            {@const isSelected = selectedValues.includes(optionItem.value)}
            <button
              type="button"
              onclick={() => handleSelect(optionItem.value)}
              class="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer text-left {isSelected
                ? 'bg-maroon-50 text-maroon-900 font-semibold'
                : 'text-ink-primary hover:bg-cream-muted'}"
              role="option"
              aria-selected={isSelected}
            >
              <div class="flex items-center gap-2 min-w-0 flex-1">
                {#if multiple}
                  <!-- Checkbox Indicator -->
                  <div
                    class="w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors {isSelected
                      ? 'bg-maroon-800 border-maroon-800 text-white'
                      : 'border-cream-border-focus bg-cream-surface'}"
                  >
                    {#if isSelected}
                      <Icon name="check" size="sm" class="text-[11px] font-bold" />
                    {/if}
                  </div>
                {/if}

                {#if optionItem.icon}
                  <Icon name={optionItem.icon} size="sm" class="shrink-0 text-maroon-800" />
                {/if}

                <span class="truncate">{optionItem.label}</span>

                {#if optionItem.badge}
                  <span
                    class="px-1.5 py-0.2 rounded text-[10px] ml-auto shrink-0 {optionItem.badgeClass ||
                      'bg-cream-muted text-ink-secondary border border-cream-border'}"
                  >
                    {optionItem.badge}
                  </span>
                {/if}
              </div>

              {#if !multiple && isSelected}
                <Icon name="check" size="sm" class="text-maroon-800 shrink-0" />
              {/if}
            </button>
          {/each}
        {/if}
      </div>
    </div>
  {/if}
</div>
