<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    id?: string;
    label?: string;
    helper?: string;
    error?: string;
    required?: boolean;
    class?: string;
    children?: Snippet;
  }

  const {
    id,
    label,
    helper,
    error,
    required = false,
    class: customClass = '',
    children
  }: Props = $props();
</script>

<div class="flex flex-col gap-1.5 w-full {customClass}">
  {#if label}
    <label for={id} class="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
      {label}
      {#if required}
        <span class="text-maroon-700 ml-0.5">*</span>
      {/if}
    </label>
  {/if}

  {#if children}
    {@render children()}
  {/if}

  {#if error}
    <p class="text-xs text-rose-600 font-medium">{error}</p>
  {:else if helper}
    <p class="text-xs text-ink-muted">{helper}</p>
  {/if}
</div>
