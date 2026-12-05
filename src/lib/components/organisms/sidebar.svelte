<script lang="ts">
  import Icon from '../atoms/icon.svelte';
  import Button from '../atoms/button.svelte';
  import { container } from '$lib/container';
  import { goto, invalidateAll } from '$app/navigation';
  import { page } from '$app/state';

  interface Props {
    completedToday?: number;
    totalActive?: number;
    currentUser?: { username: string; fullName: string } | null;
    onopencreatemodal?: () => void;
  }

  const {
    completedToday = 0,
    totalActive = 0,
    currentUser = null,
    onopencreatemodal
  }: Props = $props();

  let isMobileOpen = $state(false);
  let isLoggingOut = $state(false);

  const currentPath = $derived(page.url.pathname);

  const navLinks = [
    { href: '/matrix', label: 'Matriks Board', icon: 'grid_view' },
    { href: '/tasks', label: 'Daftar Tugas', icon: 'format_list_bulleted' },
    { href: '/archive', label: 'Arsip Selesai', icon: 'inventory_2' },
    { href: '/settings', label: 'Pengaturan', icon: 'settings' }
  ];

  async function handleLogout() {
    isLoggingOut = true;
    try {
      await container.authService.logout();
      await invalidateAll();
      goto('/auth/login');
    } finally {
      isLoggingOut = false;
      isMobileOpen = false;
    }
  }

  const completionPercent = $derived(
    completedToday + totalActive > 0
      ? Math.round((completedToday / (completedToday + totalActive)) * 100)
      : 0
  );
</script>

<!-- Mobile Top Header: Logo di Kiri, Tombol '+' lalu Hamburger di Kanan -->
<header class="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 h-14 bg-cream-surface border-b border-cream-border w-full">
  <!-- Sisi Kiri: Logo Brand Todorizzz -->
  <a href="/matrix" class="flex items-center gap-2">
    <div class="w-7 h-7 rounded-lg bg-maroon-800 text-white flex items-center justify-center font-bold shadow-xs">
      <Icon name="grid_view" size="sm" />
    </div>
    <span class="font-black text-lg text-maroon-800 tracking-tight">Todorizzz</span>
  </a>

  <!-- Sisi Kanan: Tanda '+' terlebih dahulu, lalu Hamburger di sebelah kanannya -->
  <div class="flex items-center gap-1.5">
    {#if onopencreatemodal}
      <button
        type="button"
        onclick={onopencreatemodal}
        class="w-8 h-8 rounded-lg bg-maroon-800 text-white flex items-center justify-center shadow-xs cursor-pointer active:scale-95 transition-transform"
        title="Tambah Tugas Baru"
        aria-label="Tambah Tugas Baru"
      >
        <Icon name="add" size="sm" />
      </button>
    {/if}

    <button
      type="button"
      onclick={() => (isMobileOpen = !isMobileOpen)}
      class="w-8 h-8 flex items-center justify-center text-ink-primary hover:bg-cream-muted rounded-lg cursor-pointer active:scale-95 transition-all"
      aria-label="Buka menu navigasi"
    >
      <Icon name="menu" size="sm" />
    </button>
  </div>
</header>

<!-- Sidebar: Desktop w-64, Mobile Full 1 Layar Penuh (w-full h-full inset-0) -->
<aside
  class="fixed top-0 bottom-0 left-0 z-50 bg-cream-surface border-r border-cream-border flex flex-col justify-between transition-all duration-200 ease-in-out
    lg:w-64 lg:translate-x-0
    {isMobileOpen
      ? 'w-full h-screen inset-0 translate-x-0'
      : '-translate-x-full lg:translate-x-0'}"
>
  <!-- Sidebar Top Section -->
  <div class="flex flex-col flex-1 overflow-y-auto">
    <!-- Brand Logo Area & Mobile Close Button -->
    <div class="flex items-center justify-between px-5 h-16 border-b border-cream-border shrink-0">
      <a
        href="/matrix"
        onclick={() => (isMobileOpen = false)}
        class="flex items-center gap-2 group"
      >
        <div
          class="w-8 h-8 rounded-lg bg-maroon-800 text-white flex items-center justify-center shadow-xs transition-transform group-hover:scale-105"
        >
          <Icon name="grid_view" size="sm" />
        </div>
        <div class="flex flex-col">
          <span class="font-black text-lg text-maroon-800 leading-none tracking-tight">
            Todorizzz
          </span>
          <span class="text-[9px] font-bold text-ink-muted uppercase tracking-wider mt-0.5">
            Eisenhower Matrix
          </span>
        </div>
      </a>

      <!-- Tombol Tutup Khusus Mobile (Pojok Kanan Atas) -->
      <button
        type="button"
        onclick={() => (isMobileOpen = false)}
        class="lg:hidden p-1.5 text-ink-secondary hover:text-ink-primary hover:bg-cream-muted rounded-lg cursor-pointer"
        aria-label="Tutup menu"
      >
        <Icon name="close" size="sm" />
      </button>
    </div>

    <!-- Navigation Menu Items -->
    <nav class="flex-1 px-3 py-3 flex flex-col gap-1">
      <span class="px-2.5 text-[9px] font-bold uppercase tracking-wider text-ink-muted mb-0.5">
        Menu Utama
      </span>

      {#each navLinks as link}
        {@const isActive = currentPath === link.href || (link.href === '/matrix' && currentPath === '/')}
        <a
          href={link.href}
          onclick={() => (isMobileOpen = false)}
          class="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-all {isActive
            ? 'bg-maroon-800 text-white font-semibold shadow-2xs'
            : 'text-ink-secondary hover:text-ink-primary hover:bg-cream-muted'}"
        >
          <Icon name={link.icon} size="sm" />
          <span class="flex-1">{link.label}</span>
          {#if link.href === '/matrix' && totalActive > 0}
            <span
              class="px-1.5 py-0.2 rounded-full text-[10px] font-bold {isActive
                ? 'bg-white/20 text-white'
                : 'bg-cream-muted text-ink-secondary border border-cream-border'}"
            >
              {totalActive}
            </span>
          {/if}
        </a>
      {/each}
    </nav>

    <!-- Daily Progress Metric Box -->
    <div class="mx-3.5 my-2.5 p-3 bg-cream-canvas border border-cream-border rounded-xl">
      <div class="flex items-center justify-between text-[11px] font-bold text-ink-primary mb-1.5">
        <span class="flex items-center gap-1.5">
          <Icon name="donut_large" size="sm" class="text-maroon-800" />
          <span>Fokus Hari Ini</span>
        </span>
        <span class="text-maroon-800 font-bold text-xs">{completionPercent}%</span>
      </div>

      <div class="w-full h-1.5 bg-cream-border rounded-full overflow-hidden mb-1.5">
        <div
          class="h-full bg-maroon-800 transition-all duration-300 rounded-full"
          style="width: {completionPercent}%;"
        ></div>
      </div>

      {#if totalActive === 0 && completedToday > 0}
        <div class="flex items-center gap-1 text-[11px] text-emerald-700 font-semibold">
          <Icon name="verified" size="sm" class="text-[12px]" />
          <span>Semua tugas matriks tuntas!</span>
        </div>
      {:else}
        <p class="text-[11px] text-ink-muted">
          <strong class="text-ink-primary font-semibold">{completedToday}</strong> selesai • {totalActive} di matriks
        </p>
      {/if}
    </div>
  </div>

  <!-- Sidebar Bottom / User Profile & Logout -->
  <div class="p-3 border-t border-cream-border bg-cream-surface/90 shrink-0">
    {#if currentUser}
      <div class="flex items-center justify-between gap-2.5">
        <div class="flex items-center gap-2 min-w-0">
          <div
            class="w-8 h-8 rounded-lg bg-maroon-100 text-maroon-800 font-bold text-xs flex items-center justify-center border border-maroon-200 shrink-0"
          >
            {currentUser.fullName ? currentUser.fullName.charAt(0).toUpperCase() : 'U'}
          </div>
          <div class="flex flex-col min-w-0">
            <span class="text-xs font-semibold text-ink-primary truncate">
              {currentUser.fullName || 'Demo User'}
            </span>
            <span class="text-[10px] text-ink-muted truncate">
              @{currentUser.username}
            </span>
          </div>
        </div>

        <button
          type="button"
          disabled={isLoggingOut}
          onclick={handleLogout}
          class="p-1.5 text-ink-muted hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer shrink-0"
          title="Keluar"
          aria-label="Keluar"
        >
          <Icon name="logout" size="sm" />
        </button>
      </div>
    {:else}
      <a href="/auth/login" class="block w-full" onclick={() => (isMobileOpen = false)}>
        <Button variant="secondary" size="sm" class="w-full justify-center text-xs">
          Masuk Akun
        </Button>
      </a>
    {/if}
  </div>
</aside>
