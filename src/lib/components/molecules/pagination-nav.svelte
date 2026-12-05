<script lang="ts">
  import Icon from '../atoms/icon.svelte';
  import Button from '../atoms/button.svelte';

  interface Props {
    page: number;
    totalPages: number;
    totalItems: number;
    limit: number;
    class?: string;
    onpagechange?: (newPage: number) => void;
  }

  const {
    page,
    totalPages,
    totalItems,
    limit,
    class: customClass = '',
    onpagechange
  }: Props = $props();

  const startItem = $derived(totalItems === 0 ? 0 : (page - 1) * limit + 1);
  const endItem = $derived(Math.min(page * limit, totalItems));

  function goToPage(targetPage: number) {
    if (targetPage >= 1 && targetPage <= totalPages && targetPage !== page && onpagechange) {
      onpagechange(targetPage);
    }
  }
</script>

<div
  class="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 bg-cream-surface border-t border-cream-border text-xs text-ink-secondary {customClass}"
>
  <div>
    Menampilkan <span class="font-semibold text-ink-primary">{startItem}</span> -
    <span class="font-semibold text-ink-primary">{endItem}</span> dari
    <span class="font-semibold text-ink-primary">{totalItems}</span> data
  </div>

  <div class="flex items-center gap-1.5">
    <Button
      variant="secondary"
      size="sm"
      disabled={page <= 1}
      onclick={() => goToPage(page - 1)}
    >
      <Icon name="chevron_left" size="sm" />
      <span>Sebelumnya</span>
    </Button>

    <div class="px-2.5 py-1 text-xs font-semibold text-maroon-800 bg-cream-muted rounded-md border border-cream-border">
      Hal {page} / {Math.max(1, totalPages)}
    </div>

    <Button
      variant="secondary"
      size="sm"
      disabled={page >= totalPages}
      onclick={() => goToPage(page + 1)}
    >
      <span>Berikutnya</span>
      <Icon name="chevron_right" size="sm" />
    </Button>
  </div>
</div>
