type ToneOptions = {
  freq: number;
  to?: number;
  dur?: number;
  type?: OscillatorType;
  vol?: number;
  delay?: number;
};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private windSource: AudioBufferSourceNode | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private muted = false;
  private volume = 0.8;
  private ambienceOn = false;
  private heartbeatTimer = 0;

  ensure(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : this.volume;
      this.master.connect(this.ctx.destination);
      this.noiseBuffer = this.createNoise(2.2);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.03);
    }
  }

  setVolume(volume: number) {
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.master && this.ctx && !this.muted) {
      this.master.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.03);
    }
  }

  private createNoise(seconds: number): AudioBuffer | null {
    if (!this.ctx) return null;
    const length = Math.floor(this.ctx.sampleRate * seconds);
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.5;
    }
    return buffer;
  }

  private tone({ freq, to, dur = 0.1, type = 'triangle', vol = 0.1, delay = 0 }: ToneOptions) {
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), t0);
    if (to) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
  }

  private noise(
    dur = 0.25,
    vol = 0.12,
    freq = 900,
    type: BiquadFilterType = 'lowpass',
    q = 0.8,
    delay = 0,
  ) {
    const ctx = this.ensure();
    if (!ctx || !this.master || !this.noiseBuffer) return;
    const t0 = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
    src.onended = () => {
      src.disconnect();
      filter.disconnect();
      gain.disconnect();
    };
  }

  uiClick() {
    this.tone({ freq: 660, dur: 0.045, type: 'triangle', vol: 0.045 });
  }

  jump() {
    this.tone({ freq: 420, to: 760, dur: 0.13, type: 'sine', vol: 0.07 });
    this.noise(0.08, 0.03, 1800, 'highpass');
  }

  land() {
    this.tone({ freq: 190, to: 120, dur: 0.09, type: 'triangle', vol: 0.07 });
    this.noise(0.09, 0.045, 700);
  }

  collect(streak = 0) {
    const base = Math.min(1240, 620 + streak * 22);
    this.tone({ freq: base, dur: 0.08, type: 'triangle', vol: 0.09 });
    this.tone({ freq: base * 1.5, dur: 0.11, type: 'sine', vol: 0.05, delay: 0.035 });
  }

  flip() {
    this.tone({ freq: 300, to: 540, dur: 0.16, type: 'sawtooth', vol: 0.06 });
    this.noise(0.12, 0.04, 1200, 'bandpass', 1.2);
  }

  fish() {
    this.tone({ freq: 880, to: 1320, dur: 0.1, type: 'sine', vol: 0.09 });
    this.tone({ freq: 1320, to: 1760, dur: 0.12, type: 'triangle', vol: 0.06, delay: 0.06 });
  }

  splash() {
    this.noise(0.42, 0.18, 900, 'lowpass', 0.7);
    this.tone({ freq: 220, to: 90, dur: 0.28, type: 'sine', vol: 0.07 });
  }

  hazard() {
    this.tone({ freq: 240, to: 70, dur: 0.38, type: 'sawtooth', vol: 0.14 });
    this.noise(0.3, 0.1, 500);
  }

  freezeWarn() {
    this.tone({ freq: 180, dur: 0.12, type: 'square', vol: 0.07 });
    this.tone({ freq: 150, dur: 0.16, type: 'square', vol: 0.07, delay: 0.14 });
  }

  tick() {
    this.tone({ freq: 980, dur: 0.035, type: 'square', vol: 0.035 });
  }

  phaseClear() {
    [523, 659, 784, 1047].forEach((freq, i) => {
      this.tone({ freq, dur: 0.22, type: 'triangle', vol: 0.09, delay: i * 0.11 });
    });
  }

  extraLife() {
    [660, 880, 1100, 1320].forEach((freq, i) => {
      this.tone({ freq, dur: 0.14, type: 'square', vol: 0.055, delay: i * 0.08 });
    });
  }

  bear() {
    this.tone({ freq: 95, to: 58, dur: 0.5, type: 'sawtooth', vol: 0.11 });
    this.noise(0.4, 0.07, 260);
  }

  clam() {
    this.tone({ freq: 520, to: 190, dur: 0.09, type: 'square', vol: 0.07 });
  }

  goose() {
    this.tone({ freq: 720, to: 480, dur: 0.12, type: 'triangle', vol: 0.05 });
  }

  gameOver() {
    [440, 330, 262, 196].forEach((freq, i) => {
      this.tone({ freq, dur: 0.4, type: 'sawtooth', vol: 0.08, delay: i * 0.18 });
    });
  }

  victory() {
    [523, 659, 784, 1047, 1319, 1568].forEach((freq, i) => {
      this.tone({ freq, dur: 0.3, type: 'triangle', vol: 0.09, delay: i * 0.13 });
    });
  }

  startAmbience() {
    const ctx = this.ensure();
    if (!ctx || !this.master || !this.noiseBuffer || this.ambienceOn) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 380;
    filter.Q.value = 0.6;
    const gain = ctx.createGain();
    gain.gain.value = 0.02;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start();
    this.windSource = src;
    this.windFilter = filter;
    this.windGain = gain;
    this.ambienceOn = true;
  }

  setWind(intensity: number) {
    if (!this.ctx || !this.windGain || !this.windFilter) return;
    const value = Math.max(0.01, Math.min(0.14, intensity));
    this.windGain.gain.setTargetAtTime(value, this.ctx.currentTime, 0.45);
    this.windFilter.frequency.setTargetAtTime(300 + value * 2600, this.ctx.currentTime, 0.6);
  }

  updateEnvironment(temp: number, wind: number, isBlizzard: boolean, dt: number) {
    const coldFactor = temp < 0 ? Math.min(1, Math.abs(temp) / 40) : 0;
    const targetWind = 0.018 + coldFactor * 0.045 + Math.min(0.05, wind * 0.04) + (isBlizzard ? 0.03 : 0);
    this.setWind(targetWind);

    if (temp < 0 && !this.muted) {
      this.heartbeatTimer -= Math.min(dt, 0.05);
      if (this.heartbeatTimer <= 0) {
        const cadence = Math.max(0.45, 1.15 - coldFactor * 0.65);
        this.heartbeatTimer = cadence;
        const pulseVol = 0.025 + coldFactor * 0.035;
        this.tone({ freq: 58, to: 42, dur: 0.09, type: 'sine', vol: pulseVol });
        this.tone({ freq: 52, to: 38, dur: 0.1, type: 'sine', vol: pulseVol * 0.75, delay: 0.13 });
      }
    } else {
      this.heartbeatTimer = 0.2;
    }
  }

  stopAmbience() {
    if (!this.windSource) return;
    try {
      this.windSource.stop();
    } catch {
      // already stopped
    }
    this.windSource.disconnect();
    this.windFilter?.disconnect();
    this.windGain?.disconnect();
    this.windSource = null;
    this.windFilter = null;
    this.windGain = null;
    this.ambienceOn = false;
  }

  suspend() {
    if (this.ctx && this.ctx.state === 'running') {
      void this.ctx.suspend();
    }
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }
}

export const soundEngine = new SoundEngine();
