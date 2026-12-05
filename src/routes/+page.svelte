<script lang="ts">
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  const { data }: Props = $props();
</script>

<div class="flex items-center justify-center p-12 text-ink-muted text-sm">
  Mengarahkan ke Matriks Eisenhower...
</div>
