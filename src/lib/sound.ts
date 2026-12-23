const SOUND_STORAGE_KEY = 'renge_tashikani_sound_enabled';

export function getSoundEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  const saved = window.localStorage.getItem(SOUND_STORAGE_KEY);
  return saved === null ? true : saved === '1';
}

export function setSoundEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(SOUND_STORAGE_KEY, enabled ? '1' : '0');
}

/** Web Audio API で少し無機質な「タ・シ・カ・ニ」を合成再生する */
export function playTashikaniVoice(): void {
  if (typeof window === 'undefined' || !getSoundEnabled()) return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;
  try {
    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') void ctx.resume();
    const now = ctx.currentTime;
    const syllables = [
      { t: 0.0, d: 0.085, f0: 255, formant: 1200, noise: false },
      { t: 0.095, d: 0.095, f0: 280, formant: 2400, noise: true },
      { t: 0.2, d: 0.085, f0: 300, formant: 1450, noise: false },
      { t: 0.295, d: 0.13, f0: 245, formant: 2000, noise: false },
    ];
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.22, now);
    masterGain.connect(ctx.destination);
    for (const s of syllables) {
      const start = now + s.t;
      const end = start + s.d;
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(s.f0, start);
      osc.frequency.linearRampToValueAtTime(s.f0 * 0.96, end);
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(s.formant, start);
      filter.Q.setValueAtTime(4.5, start);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.85, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, end);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);
      osc.start(start);
      osc.stop(end + 0.02);
      if (s.noise) {
        const bufferSize = Math.floor(ctx.sampleRate * 0.055);
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i += 1) data[i] = Math.random() * 2 - 1;
        const noiseSrc = ctx.createBufferSource();
        noiseSrc.buffer = buffer;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(3200, start);
        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime(0.35, start);
        nGain.gain.exponentialRampToValueAtTime(0.001, start + 0.055);
        noiseSrc.connect(hp);
        hp.connect(nGain);
        nGain.connect(masterGain);
        noiseSrc.start(start);
      }
    }
    const pingStart = now + 0.43;
    const ping = ctx.createOscillator();
    ping.type = 'sine';
    ping.frequency.setValueAtTime(880, pingStart);
    ping.frequency.exponentialRampToValueAtTime(1180, pingStart + 0.08);
    const pGain = ctx.createGain();
    pGain.gain.setValueAtTime(0.08, pingStart);
    pGain.gain.exponentialRampToValueAtTime(0.001, pingStart + 0.12);
    ping.connect(pGain);
    pGain.connect(masterGain);
    ping.start(pingStart);
    ping.stop(pingStart + 0.14);
    window.setTimeout(() => { void ctx.close(); }, 900);
  } catch {
    // 再生不可環境では無視
  }
}
