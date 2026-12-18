class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(m: boolean): void {
    this.muted = m;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainVal = 0.12,
    delay = 0,
    endFreq?: number,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playDiceClack(pitchScale = 1): void {
    const jitter = 0.92 + Math.random() * 0.16;
    this.tone(420 * pitchScale * jitter, 0.045, 'triangle', 0.11, 0, 170);
    this.tone(1150 * pitchScale * jitter, 0.025, 'sine', 0.06, 0, 520);
  }

  public playStep(): void {
    const jitter = 0.94 + Math.random() * 0.12;
    this.tone(240 * jitter, 0.06, 'sine', 0.08, 0, 140);
  }

  public playTrapReveal(): void {
    this.tone(310, 0.12, 'sawtooth', 0.08, 0, 220);
    this.tone(235, 0.16, 'sawtooth', 0.08, 0.09, 165);
  }

  public playDisarm(): void {
    this.tone(440, 0.09, 'triangle', 0.11, 0);
    this.tone(660, 0.12, 'triangle', 0.11, 0.07);
    this.tone(880, 0.16, 'sine', 0.1, 0.14);
  }

  public playKeyFound(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.tone(n, 0.18, 'triangle', 0.12, idx * 0.08);
    });
  }

  public playCaughtSiren(): void {
    this.tone(620, 0.2, 'sawtooth', 0.1, 0, 420);
    this.tone(620, 0.22, 'sawtooth', 0.1, 0.21, 340);
  }

  public playJailbreak(): void {
    this.tone(392, 0.1, 'triangle', 0.1, 0);
    this.tone(587.3, 0.14, 'triangle', 0.11, 0.08);
    this.tone(783.99, 0.2, 'sine', 0.11, 0.16);
  }

  public playSafeTick(urgent = false): void {
    this.tone(urgent ? 980 : 720, 0.045, 'square', urgent ? 0.06 : 0.03);
  }

  /** Official Page 2 Electronic Safe double-beep (every 5 minutes & final 10 seconds). */
  public playSafeDoubleTick(urgent = false): void {
    const freq = urgent ? 1040 : 760;
    const gain = urgent ? 0.065 : 0.036;
    this.tone(freq, 0.045, 'square', gain, 0);
    this.tone(freq, 0.045, 'square', gain, 0.095);
  }

  public playVictory(): void {
    const chord = [440, 554.37, 659.25, 880, 1108.73];
    chord.forEach((f, i) => {
      this.tone(f, 0.32, 'triangle', 0.12, i * 0.09);
    });
  }

  public playDefeat(): void {
    this.tone(260, 0.25, 'sawtooth', 0.1, 0, 180);
    this.tone(180, 0.45, 'sawtooth', 0.11, 0.22, 95);
  }

  public playUiClick(): void {
    this.tone(620, 0.035, 'sine', 0.05, 0, 480);
  }
}

export const soundEngine = new SoundEngine();
