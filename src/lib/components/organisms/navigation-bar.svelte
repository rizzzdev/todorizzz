<script lang="ts">
  import Icon from '../atoms/icon.svelte';
  import Button from '../atoms/button.svelte';
  import Badge from '../atoms/badge.svelte';
  import { container } from '$lib/container';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';

  interface Props {
    completedToday?: number;
    totalActive?: number;
    onopencreatemodal?: () => void;
  }

  const { completedToday = 0, totalActive = 0, onopencreatemodal }: Props = $props();

  let isLoggingOut = $state(false);
  let currentUser = $state<{ username: string; fullName: string } | null>(null);

  $effect(() => {
    container.authService.getCurrentSession().then((sessionResult) => {
      if (sessionResult.success && sessionResult.data) {
        currentUser = sessionResult.data.user;
      }
    });
  });

  async function handleLogout() {
    isLoggingOut = true;
    try {
      await container.authService.logout();
      goto('/auth/login');
    } finally {
      isLoggingOut = false;
    }
  }

  const currentPath = $derived(page.url.pathname);

  const navLinks = [
    { href: '/matrix', label: 'Matriks Board', icon: 'grid_view' },
    { href: '/tasks', label: 'Daftar Tugas', icon: 'format_list_bulleted' },
    { href: '/archive', label: 'Arsip Selesai', icon: 'inventory_2' },
    { href: '/settings', label: 'Pengaturan', icon: 'settings' }
  ];
</script>

<header
  class="sticky top-0 z-30 w-full bg-cream-surface/90 backdrop-blur-md border-b border-cream-border"
>
  <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
    <div class="flex items-center justify-between h-16 gap-4">
      <!-- Brand Logo -->
      <div class="flex items-center gap-3 shrink-0">
        <a href="/matrix" class="flex items-center gap-2.5 group">
          <div
            class="w-9 h-9 rounded-xl bg-maroon-800 text-white flex items-center justify-center shadow-xs transition-transform group-hover:scale-105"
          >
            <Icon name="grid_view" size="md" />
          </div>
          <div class="flex flex-col">
            <span class="font-bold text-base text-maroon-800 leading-none tracking-tight">
              Eisenhower
            </span>
            <span class="text-[10px] font-semibold text-ink-muted uppercase tracking-widest mt-0.5">
              Matrix To-Do
            </span>
          </div>
        </a>

        <!-- Counter Indicator -->
        <div class="hidden sm:flex items-center ml-4 pl-4 border-l border-cream-border">
          <Badge variant="default" size="sm">
            <Icon name="task_alt" size="sm" class="text-emerald-700" />
            <span>Hari Ini: <strong>{completedToday}</strong> selesai ({totalActive} aktif)</span>
          </Badge>
        </div>
      </div>

      <!-- Navigation Links -->
      <nav class="hidden md:flex items-center gap-1">
        {#each navLinks as link}
          {@const isActive = currentPath === link.href || (link.href === '/matrix' && currentPath === '/')}
          <a
            href={link.href}
            class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors {isActive
              ? 'bg-maroon-800 text-white shadow-2xs'
              : 'text-ink-secondary hover:text-ink-primary hover:bg-cream-muted'}"
          >
            <Icon name={link.icon} size="sm" />
            <span>{link.label}</span>
          </a>
        {/each}
      </nav>

      <!-- Actions & Profile -->
      <div class="flex items-center gap-2.5">
        {#if onopencreatemodal}
          <Button
            variant="primary"
            size="sm"
            icon="add"
            onclick={onopencreatemodal}
            class="hidden sm:inline-flex"
          >
            <span>Tugas Baru</span>
          </Button>
        {/if}

        {#if currentUser}
          <div class="flex items-center gap-2 pl-2 border-l border-cream-border">
            <div
              class="w-8 h-8 rounded-full bg-maroon-100 text-maroon-800 font-bold text-xs flex items-center justify-center border border-maroon-200"
              title={currentUser.fullName}
            >
              {currentUser.fullName.charAt(0).toUpperCase()}
            </div>
            <div class="hidden lg:flex flex-col text-left">
              <span class="text-xs font-semibold text-ink-primary leading-tight">
                {currentUser.fullName}
              </span>
              <span class="text-[10px] text-ink-muted">@{currentUser.username}</span>
            </div>

            <Button
              variant="ghost"
              size="sm"
              icon="logout"
              isSubmitting={isLoggingOut}
              onclick={handleLogout}
              class="text-ink-muted hover:text-rose-700 hover:bg-rose-50"
              aria-label="Keluar"
            />
          </div>
        {:else}
          <a href="/auth/login">
            <Button variant="secondary" size="sm">Masuk</Button>
          </a>
        {/if}
      </div>
    </div>
  </div>

  <!-- Mobile Navigation Bar -->
  <div class="md:hidden flex items-center justify-around border-t border-cream-border bg-cream-surface py-2 px-2">
    {#each navLinks as link}
      {@const isActive = currentPath === link.href || (link.href === '/matrix' && currentPath === '/')}
      <a
        href={link.href}
        class="flex flex-col items-center gap-0.5 px-2 py-1 rounded-md text-[10px] font-medium {isActive
          ? 'text-maroon-800 font-bold'
          : 'text-ink-secondary'}"
      >
        <Icon name={link.icon} size="sm" />
        <span>{link.label}</span>
      </a>
    {/each}
  </div>
</header>
