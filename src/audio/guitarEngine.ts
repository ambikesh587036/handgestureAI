/**
 * Realistic Web Audio API acoustic guitar synthesizer using Karplus-Strong
 * physical modeling plus acoustic body resonance filtering and subtle stereo imaging.
 */
class GuitarAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bodyFilter: BiquadFilterNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private volume = 0.78;
  private muted = false;

  public ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -14;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 4;
      this.compressor.attack.value = 0.004;
      this.compressor.release.value = 0.14;

      // Subtle wooden body resonance EQ
      this.bodyFilter = this.ctx.createBiquadFilter();
      this.bodyFilter.type = 'peaking';
      this.bodyFilter.frequency.value = 215;
      this.bodyFilter.Q.value = 1.6;
      this.bodyFilter.gain.value = 3.2;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;

      this.bodyFilter.connect(this.compressor);
      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    return this.ctx;
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.02);
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.02);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  /**
   * Generates a Karplus-Strong plucked acoustic string buffer.
   */
  public pluckString(freq: number, velocity = 0.85, stringIndex = 2, durationSec = 2.6): void {
    const ctx = this.ensureContext();
    if (!this.bodyFilter) return;

    const sampleRate = ctx.sampleRate;
    const totalSamples = Math.floor(sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, totalSamples, sampleRate);
    const output = buffer.getChannelData(0);

    const period = Math.max(2, Math.round(sampleRate / freq));
    const noiseLine = new Float32Array(period);

    // Shaped excitation burst (pick pluck + warm body thump)
    for (let i = 0; i < period; i++) {
      const env = Math.sin((Math.PI * i) / period);
      noiseLine[i] = (Math.random() * 2 - 1) * (0.65 + 0.35 * env);
    }

    // Damping factor: thicker bass strings ring longer and warmer
    const damping = 0.996 - stringIndex * 0.0004;
    let idx = 0;
    let prev = 0;

    for (let i = 0; i < totalSamples; i++) {
      const curr = noiseLine[idx];
      // Two-point lowpass averaging filter
      const next = damping * 0.5 * (curr + prev);
      prev = curr;
      noiseLine[idx] = next;
      output[i] = curr;
      idx = (idx + 1) % period;
    }

    // Normalize softly and apply crisp tail fade
    const fadeStart = Math.floor(totalSamples * 0.72);
    for (let i = fadeStart; i < totalSamples; i++) {
      const fade = 1 - (i - fadeStart) / (totalSamples - fadeStart);
      output[i] *= fade * fade;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;

    // Gentle string tone filter based on velocity
    const toneFilter = ctx.createBiquadFilter();
    toneFilter.type = 'lowpass';
    toneFilter.frequency.value = Math.min(9000, 1800 + freq * 5.2 * (0.6 + velocity * 0.6));
    toneFilter.Q.value = 0.6;

    // Subtle stereo panning across strings (low E slightly left, high e slightly right)
    const panner = ctx.createStereoPanner();
    panner.pan.value = -0.35 + (stringIndex / 5) * 0.7;

    const gain = ctx.createGain();
    const clampedVel = Math.max(0.2, Math.min(1, velocity));
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.85 * clampedVel, ctx.currentTime + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationSec);

    source.connect(toneFilter);
    toneFilter.connect(gain);
    gain.connect(panner);
    panner.connect(this.bodyFilter);

    source.start();
  }

  /**
   * Plays a crisp pure reference tone for guitar tuning mode.
   */
  public playTunerTone(freq: number, durationSec = 2.0): void {
    const ctx = this.ensureContext();
    if (!this.bodyFilter) return;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = freq;

    const overtone = ctx.createOscillator();
    overtone.type = 'sine';
    overtone.frequency.value = freq * 2;

    const overtoneGain = ctx.createGain();
    overtoneGain.gain.value = 0.18;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.32, ctx.currentTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationSec);

    osc.connect(gain);
    overtone.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(this.bodyFilter);

    osc.start();
    overtone.start();
    osc.stop(ctx.currentTime + durationSec + 0.05);
    overtone.stop(ctx.currentTime + durationSec + 0.05);
  }

  /**
   * Subtle futuristic UI feedback sounds for gestures (click, toggle, pause, resume).
   */
  public playFx(kind: 'click' | 'rightClick' | 'doubleClick' | 'pause' | 'resume' | 'mode'): void {
    const ctx = this.ensureContext();
    if (!this.masterGain || this.muted) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(this.masterGain);

    if (kind === 'click') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.055);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.start(now);
      osc.stop(now + 0.065);
    } else if (kind === 'rightClick') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(280, now + 0.07);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      osc.start(now);
      osc.stop(now + 0.08);
    } else if (kind === 'doubleClick') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(980, now);
      osc.frequency.setValueAtTime(1240, now + 0.05);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.start(now);
      osc.stop(now + 0.13);
    } else if (kind === 'pause') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(190, now + 0.18);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.start(now);
      osc.stop(now + 0.21);
    } else if (kind === 'resume') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(260, now);
      osc.frequency.exponentialRampToValueAtTime(640, now + 0.18);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.start(now);
      osc.stop(now + 0.21);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.08);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.start(now);
      osc.stop(now + 0.1);
    }
  }
}

export const guitarEngine = new GuitarAudioEngine();
