<script lang="ts">
  import type { Snippet } from 'svelte';
  import Spinner from './spinner.svelte';
  import Icon from './icon.svelte';

  export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  export type ButtonSize = 'sm' | 'md' | 'lg';

  interface Props {
    id?: string;
    type?: 'button' | 'submit' | 'reset';
    variant?: ButtonVariant;
    size?: ButtonSize;
    disabled?: boolean;
    isSubmitting?: boolean;
    icon?: string;
    title?: string;
    'aria-label'?: string;
    ariaLabel?: string;
    class?: string;
    onclick?: (mouseEvent: MouseEvent) => void;
    children?: Snippet;
  }

  const {
    id,
    type = 'button',
    variant = 'primary',
    size = 'md',
    disabled = false,
    isSubmitting = false,
    icon,
    title,
    'aria-label': ariaLabelProp,
    ariaLabel,
    class: customClass = '',
    onclick,
    children
  }: Props = $props();

  const computedAriaLabel = $derived(ariaLabelProp || ariaLabel);

  const variantClasses: Record<ButtonVariant, string> = {
    primary:
      'bg-maroon-800 text-white hover:bg-maroon-900 active:bg-maroon-950 shadow-sm border border-transparent',
    secondary:
      'bg-cream-surface text-ink-primary hover:bg-cream-muted border border-cream-border active:bg-cream-muted',
    outline:
      'bg-transparent text-maroon-800 border border-maroon-800 hover:bg-maroon-50 active:bg-maroon-100',
    ghost:
      'bg-transparent text-ink-secondary hover:bg-cream-muted hover:text-ink-primary border border-transparent',
    danger:
      'bg-rose-700 text-white hover:bg-rose-800 active:bg-rose-900 shadow-sm border border-transparent'
  };

  const sizeClasses: Record<ButtonSize, string> = {
    sm: 'px-2.5 py-1.5 text-xs rounded-md gap-1.5',
    md: 'px-4 py-2 text-sm rounded-lg gap-2',
    lg: 'px-5 py-2.5 text-base rounded-lg gap-2.5'
  };
</script>

<button
  {id}
  {type}
  {title}
  aria-label={computedAriaLabel}
  disabled={disabled || isSubmitting}
  {onclick}
  class="inline-flex items-center justify-center font-medium transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-maroon-800 focus:ring-offset-2 {variantClasses[variant]} {sizeClasses[size]} {customClass}"
>
  {#if isSubmitting}
    <Spinner size={size === 'lg' ? 'md' : 'sm'} />
  {:else if icon}
    <Icon name={icon} size={size === 'lg' ? 'md' : 'sm'} />
  {/if}

  {#if children}
    {@render children()}
  {/if}
</button>
