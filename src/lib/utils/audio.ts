/**
 * Satisfying Completion Chime Engine menggunakan Web Audio API Native
 * 100% sintetis, offline, dan tanpa aset MP3 eksternal.
 */

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

export function playCompletionChime(): void {
  try {
    const isMuted = typeof window !== 'undefined' && localStorage.getItem('todolist_sound_enabled') === 'false';
    if (isMuted) return;

    const audioContext = getAudioContext();
    if (!audioContext) return;

    const currentTimeSeconds = audioContext.currentTime;
    // Multi-tone ascending harmonious arpeggio (C5 -> E5 -> G5 -> C6)
    const notes = [523.25, 659.25, 783.99, 1046.50];

    notes.forEach((frequency, noteIndex) => {
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();

      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(frequency, currentTimeSeconds + noteIndex * 0.07);

      gainNode.gain.setValueAtTime(0, currentTimeSeconds + noteIndex * 0.07);
      gainNode.gain.linearRampToValueAtTime(0.15, currentTimeSeconds + noteIndex * 0.07 + 0.02);
      gainNode.gain.exponentialRampToValueAtTime(0.001, currentTimeSeconds + noteIndex * 0.07 + 0.35);

      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);

      oscillator.start(currentTimeSeconds + noteIndex * 0.07);
      oscillator.stop(currentTimeSeconds + noteIndex * 0.07 + 0.36);
    });
  } catch (error) {
    console.warn('Audio chime could not be played:', error);
  }
}

export function isSoundEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  return localStorage.getItem('todolist_sound_enabled') !== 'false';
}

export function setSoundEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem('todolist_sound_enabled', enabled ? 'true' : 'false');
}
