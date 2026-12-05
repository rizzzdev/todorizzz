<script lang="ts">
  interface Props {
    name: string;
    size?: 'sm' | 'md' | 'lg' | 'xl';
    class?: string;
  }

  const { name, size = 'md', class: customClass = '' }: Props = $props();

  const sizeClasses: Record<string, string> = {
    sm: 'text-base',
    md: 'text-xl',
    lg: 'text-2xl',
    xl: 'text-3xl'
  };
</script>

<span
  class="material-symbols-outlined {sizeClasses[size] || 'text-xl'} {customClass}"
  aria-hidden="true"
>
  {name}
</span>
