<script lang="ts">
  interface Props {
    id?: string;
    name: string;
    type?: string;
    value?: string | number;
    placeholder?: string;
    disabled?: boolean;
    required?: boolean;
    readonly?: boolean;
    error?: string;
    class?: string;
    oninput?: (inputEvent: Event & { currentTarget: HTMLInputElement }) => void;
    onchange?: (changeEvent: Event & { currentTarget: HTMLInputElement }) => void;
    onkeydown?: (keyboardEvent: KeyboardEvent & { currentTarget: HTMLInputElement }) => void;
  }

  let {
    id,
    name,
    type = 'text',
    value = $bindable(''),
    placeholder = '',
    disabled = false,
    required = false,
    readonly = false,
    error,
    class: customClass = '',
    oninput,
    onchange,
    onkeydown
  }: Props = $props();
</script>

<input
  {id}
  {name}
  {type}
  bind:value
  {placeholder}
  {disabled}
  {required}
  {readonly}
  {oninput}
  {onchange}
  {onkeydown}
  class="w-full px-3.5 py-2 text-sm bg-cream-surface border rounded-lg transition-colors placeholder:text-ink-muted text-ink-primary focus:outline-none focus:ring-2 focus:ring-maroon-800 focus:border-maroon-800 disabled:bg-cream-muted disabled:cursor-not-allowed {error
    ? 'border-rose-500 focus:ring-rose-500'
    : 'border-cream-border'} {customClass}"
/>
