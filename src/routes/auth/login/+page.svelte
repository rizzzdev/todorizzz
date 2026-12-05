<script lang="ts">
  import type { PageData } from './$types';
  import { onDestroy } from 'svelte';
  import { goto, invalidateAll } from '$app/navigation';
  import { container } from '$lib/container';
  import {
    Button,
    Input,
    FormGroup,
    Icon
  } from '$lib/components';
  import { checkRateLimit, recordAttempt, resetRateLimit } from '$lib/utils/rate-limiter';

  interface Props {
    data: PageData;
  }

  const { data }: Props = $props();

  let username = $state('');
  let password = $state('');
  let isSubmitting = $state(false);
  let errorMessage = $state<string | null>(null);
  let countdown = $state(0);
  let timerId: ReturnType<typeof setInterval> | null = null;

  function startCountdown(seconds: number) {
    countdown = seconds;
    if (timerId) clearInterval(timerId);
    timerId = setInterval(() => {
      countdown -= 1;
      if (countdown <= 0) {
        if (timerId) clearInterval(timerId);
        timerId = null;
        errorMessage = null;
      }
    }, 1000);
  }

  onDestroy(() => {
    if (timerId) clearInterval(timerId);
  });

  // Check rate limit on load
  $effect(() => {
    const status = checkRateLimit('login', 5, 60000);
    if (!status.allowed && status.retryAfterSeconds > 0) {
      errorMessage = `Terlalu banyak percobaan masuk. Harap tunggu ${status.retryAfterSeconds} detik.`;
      startCountdown(status.retryAfterSeconds);
    }
  });

  async function handleLogin(submitEvent: SubmitEvent) {
    submitEvent.preventDefault();
    errorMessage = null;

    // Verify rate limit
    const limitBefore = checkRateLimit('login', 5, 60000);
    if (!limitBefore.allowed) {
      errorMessage = `Batas percobaan tercapai. Silakan tunggu ${limitBefore.retryAfterSeconds} detik.`;
      startCountdown(limitBefore.retryAfterSeconds);
      return;
    }

    if (!username.trim()) {
      errorMessage = 'Username wajib diisi';
      return;
    }

    isSubmitting = true;
    try {
      // Record this attempt
      const attemptRes = recordAttempt('login', 5, 60000);

      const loginResult = await container.authService.login({
        username: username.trim(),
        password: password || undefined
      });

      if (!loginResult.success) {
        if (!attemptRes.allowed) {
          errorMessage = `Terlalu banyak percobaan masuk yang gagal. Harap tunggu ${attemptRes.retryAfterSeconds} detik.`;
          startCountdown(attemptRes.retryAfterSeconds);
        } else {
          errorMessage = loginResult.error || 'Gagal masuk. Periksa kembali username atau password Anda.';
        }
        return;
      }

      // Success: clear rate limit
      resetRateLimit('login');
      await invalidateAll();
      goto('/matrix');
    } catch (error: unknown) {
      errorMessage = error instanceof Error ? error.message : 'Terjadi kesalahan pada sistem';
    } finally {
      isSubmitting = false;
    }
  }
</script>

<svelte:head>
  <title>Masuk Akun - Todorizzz</title>
</svelte:head>

<div class="min-h-[75vh] flex items-center justify-center p-4">
  <div class="w-full max-w-md bg-cream-surface border border-cream-border rounded-3xl p-8 shadow-md">
    <!-- Header -->
    <div class="text-center mb-8">
      <div class="w-14 h-14 bg-maroon-800 text-white rounded-2xl mx-auto flex items-center justify-center mb-3 shadow-sm">
        <Icon name="grid_view" size="xl" />
      </div>
      <h1 class="text-xl font-black tracking-tight text-maroon-800">
        Masuk Akun Todorizzz
      </h1>
      <p class="text-xs text-ink-secondary mt-0.5">
        Masuk untuk mengelola prioritas harian Eisenhower Matrix
      </p>
    </div>

    <!-- Rate Limit Countdown Alert -->
    {#if countdown > 0}
      <div class="p-3.5 mb-4 text-xs bg-amber-50 border border-amber-200 text-amber-800 rounded-xl flex items-center gap-2.5">
        <Icon name="timer" size="sm" class="text-amber-700 shrink-0" />
        <div>
          <span class="font-bold block">Akses Dibatasi Sementara</span>
          <span class="text-[11px]">Bisa mencoba masuk kembali dalam <strong class="text-maroon-800 font-bold">{countdown}</strong> detik.</span>
        </div>
      </div>
    {/if}

    <!-- Error Alert -->
    {#if errorMessage && countdown <= 0}
      <div class="p-3 mb-4 text-xs bg-rose-50 border border-rose-200 text-rose-700 rounded-xl flex items-center gap-2">
        <Icon name="error" size="sm" class="shrink-0" />
        <span>{errorMessage}</span>
      </div>
    {/if}

    <!-- Login Form -->
    <form method="POST" onsubmit={handleLogin} class="flex flex-col gap-4">
      <FormGroup label="Username" required>
        <Input
          name="username"
          bind:value={username}
          placeholder="contoh: rizkipratama"
          disabled={isSubmitting || countdown > 0}
          required
        />
      </FormGroup>

      <FormGroup label="Password">
        <Input
          name="password"
          type="password"
          bind:value={password}
          placeholder="••••••••"
          disabled={isSubmitting || countdown > 0}
        />
      </FormGroup>

      <Button
        type="submit"
        variant="primary"
        size="lg"
        {isSubmitting}
        disabled={countdown > 0}
        icon={countdown > 0 ? 'lock_clock' : 'login'}
        class="w-full mt-2"
      >
        {countdown > 0 ? `Tunggu (${countdown}s)` : 'Masuk ke Dashboard'}
      </Button>
    </form>

    <!-- Register Link -->
    <div class="mt-6 pt-6 border-t border-cream-border flex flex-col items-center gap-3 text-xs text-ink-muted">
      <div>
        Belum memiliki akun?
        <a href="/auth/register" class="font-bold text-maroon-800 hover:underline ml-1">
          Daftar sekarang
        </a>
      </div>
    </div>
  </div>
</div>
