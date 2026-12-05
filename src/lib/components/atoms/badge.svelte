<script lang="ts">
  import type { Snippet } from 'svelte';

  export type BadgeVariant =
    | 'default'
    | 'q1'
    | 'q2'
    | 'q3'
    | 'q4'
    | 'todo'
    | 'in_progress'
    | 'done'
    | 'cancelled';

  interface Props {
    variant?: BadgeVariant;
    size?: 'sm' | 'md';
    class?: string;
    children?: Snippet;
  }

  const {
    variant = 'default',
    size = 'md',
    class: customClass = '',
    children
  }: Props = $props();

  const variantClasses: Record<BadgeVariant, string> = {
    default: 'bg-cream-muted text-ink-primary border border-cream-border',
    q1: 'bg-q1-bg text-q1-text border border-q1-border',
    q2: 'bg-q2-bg text-q2-text border border-q2-border',
    q3: 'bg-q3-bg text-q3-text border border-q3-border',
    q4: 'bg-q4-bg text-q4-text border border-q4-border',
    todo: 'bg-cream-muted text-ink-secondary border border-cream-border',
    in_progress: 'bg-q2-bg text-q2-text border border-q2-border',
    done: 'bg-emerald-50 text-emerald-800 border border-emerald-200',
    cancelled: 'bg-stone-100 text-stone-600 border border-stone-300'
  };

  const sizeClasses: Record<string, string> = {
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-2.5 py-1 text-xs'
  };
</script>

<span
  class="inline-flex items-center gap-1 font-medium rounded-full {sizeClasses[size]} {variantClasses[variant]} {customClass}"
>
  {#if children}
    {@render children()}
  {/if}
</span>
