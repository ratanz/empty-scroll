/**
 * Lightweight Web Audio synthesizer for subtle, tactile watch-crown / glass
 * detent clicks while scrolling. Zero external audio assets required.
 */
class ScrollSoundEngine {
  private ctx: AudioContext | null = null;
  private lastTickTime = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  /**
   * Unlocks the AudioContext on user gesture and plays a gentle confirmation tick.
   */
  unlockAndConfirm(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === "suspended") {
      void ctx.resume().then(() => {
        this.playTick(1, 0.35, true);
      });
      return;
    }
    this.playTick(1, 0.35, true);
  }

  /**
   * Plays a crisp, low-volume tactile detent tick.
   * @param direction 1 for scrolling down, -1 for scrolling up
   * @param intensity Normalized speed intensity (0..1)
   * @param force Bypass rate limiting (used for UI toggle confirmation)
   */
  playTick(direction: 1 | -1, intensity = 0.4, force = false): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const nowMs = performance.now();
    if (!force && nowMs - this.lastTickTime < 26) return;
    this.lastTickTime = nowMs;

    const now = ctx.currentTime;
    const clampedIntensity = Math.max(0.15, Math.min(1, intensity));

    // Short resonant sine/triangle impulse shaped like a mechanical watch detent.
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    const startFreq =
      direction > 0
        ? 880 + clampedIntensity * 220
        : 680 + clampedIntensity * 160;
    const endFreq = direction > 0 ? 340 : 250;

    osc.type = "triangle";
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.014);

    filter.type = "bandpass";
    filter.frequency.setValueAtTime(direction > 0 ? 1100 : 850, now);
    filter.Q.setValueAtTime(1.8, now);

    const peakGain = 0.032 + clampedIntensity * 0.035;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.0018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.022);
  }

  /**
   * Soft low muted stop when rewinding all the way back to zero.
   */
  playZeroStop(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.028);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.036);
  }
}

export const scrollSound = new ScrollSoundEngine();
