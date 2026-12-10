import { WeaponId } from './types';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private masterVolume = 0.7;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private createNoiseBuffer() {
    if (!this.ctx) return;
    const length = this.ctx.sampleRate * 1.0;
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  public setVolume(vol: number) {
    this.masterVolume = Math.max(0, Math.min(1, vol));
  }

  public unlock() {
    this.ensureContext();
  }

  public playGunshot(weaponId: WeaponId) {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer || this.masterVolume <= 0.01) return;

    const now = ctx.currentTime;
    const vol = this.masterVolume;

    // Noise burst for ballistic crack
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';

    const gain = ctx.createGain();

    // Low-end punch oscillator
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();

    if (weaponId === 'sniper_rifle') {
      filter.frequency.setValueAtTime(1100, now);
      filter.frequency.exponentialRampToValueAtTime(220, now + 0.35);
      filter.Q.value = 0.8;
      gain.gain.setValueAtTime(0.62 * vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(175, now);
      osc.frequency.exponentialRampToValueAtTime(36, now + 0.25);
      oscGain.gain.setValueAtTime(0.55 * vol, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    } else if (weaponId === 'shotgun') {
      filter.frequency.setValueAtTime(900, now);
      filter.frequency.exponentialRampToValueAtTime(180, now + 0.28);
      filter.Q.value = 0.6;
      gain.gain.setValueAtTime(0.68 * vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.22);
      oscGain.gain.setValueAtTime(0.6 * vol, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    } else if (weaponId === 'assault_rifle') {
      filter.frequency.setValueAtTime(1700, now);
      filter.frequency.exponentialRampToValueAtTime(360, now + 0.14);
      filter.Q.value = 1.0;
      gain.gain.setValueAtTime(0.42 * vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

      osc.type = 'square';
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.09);
      oscGain.gain.setValueAtTime(0.32 * vol, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    } else if (weaponId === 'smg') {
      filter.frequency.setValueAtTime(2200, now);
      filter.frequency.exponentialRampToValueAtTime(550, now + 0.09);
      filter.Q.value = 1.2;
      gain.gain.setValueAtTime(0.32 * vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(85, now + 0.07);
      oscGain.gain.setValueAtTime(0.24 * vol, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    } else {
      // Pistol
      filter.frequency.setValueAtTime(1900, now);
      filter.frequency.exponentialRampToValueAtTime(450, now + 0.12);
      filter.Q.value = 1.1;
      gain.gain.setValueAtTime(0.38 * vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(210, now);
      osc.frequency.exponentialRampToValueAtTime(62, now + 0.09);
      oscGain.gain.setValueAtTime(0.32 * vol, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    }

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.45);

    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  public playEnemyGunshot(distance: number) {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer || this.masterVolume <= 0.01) return;

    const attenuation = Math.max(0.05, Math.min(0.45, 16 / Math.max(8, distance)));
    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(300, now + 0.14);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(attenuation * this.masterVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.18);
  }

  public playReload() {
    const ctx = this.ensureContext();
    if (!ctx || this.masterVolume <= 0.01) return;
    const now = ctx.currentTime;
    const clicks = [0, 0.25, 0.52];
    const freqs = [950, 720, 1280];

    clicks.forEach((offset, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freqs[i], now + offset);
      osc.frequency.exponentialRampToValueAtTime(240, now + offset + 0.045);
      gain.gain.setValueAtTime(0.12 * this.masterVolume, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.05);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.06);
    });
  }

  public playEmptyClick() {
    const ctx = this.ensureContext();
    if (!ctx || this.masterVolume <= 0.01) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1400, now);
    osc.frequency.exponentialRampToValueAtTime(400, now + 0.025);
    gain.gain.setValueAtTime(0.16 * this.masterVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  public playHitMarker(isHeadshot: boolean) {
    const ctx = this.ensureContext();
    if (!ctx || this.masterVolume <= 0.01) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = isHeadshot ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(isHeadshot ? 1680 : 1050, now);
    osc.frequency.exponentialRampToValueAtTime(isHeadshot ? 2250 : 620, now + 0.055);
    gain.gain.setValueAtTime((isHeadshot ? 0.24 : 0.18) * this.masterVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playPlayerHit() {
    const ctx = this.ensureContext();
    if (!ctx || this.masterVolume <= 0.01) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
    gain.gain.setValueAtTime(0.35 * this.masterVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playPickup() {
    const ctx = this.ensureContext();
    if (!ctx || this.masterVolume <= 0.01) return;
    const now = ctx.currentTime;
    [520, 780].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.07);
      gain.gain.setValueAtTime(0.15 * this.masterVolume, now + i * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.07);
      osc.stop(now + i * 0.07 + 0.13);
    });
  }

  public playFootstep() {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer || this.masterVolume <= 0.01) return;
    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.06 * this.masterVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.07);
  }

  public playOutcome(victory: boolean) {
    const ctx = this.ensureContext();
    if (!ctx || this.masterVolume <= 0.01) return;
    const now = ctx.currentTime;
    const notes = victory ? [392, 493.88, 587.33, 783.99] : [311.13, 277.18, 233.08];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = victory ? 'triangle' : 'sawtooth';
      const t = now + idx * 0.13;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.16 * this.masterVolume, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.4);
    });
  }
}

export const soundEngine = new SoundEngine();
