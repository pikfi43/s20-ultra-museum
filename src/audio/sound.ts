import { useApp } from '@/app/store';
import { partById } from '@/device/registry';

/** All sounds are synthesised, so there is nothing to download. Audio starts only after the visitor turns it on. */
class Sound {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private tone: { osc: OscillatorNode; gain: GainNode } | null = null;

  private ready(): AudioContext | null {
    if (!useApp.getState().sound || typeof AudioContext === 'undefined') return null;
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.out = this.ctx.createGain();
      this.out.gain.value = 0.5;
      this.out.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  private voice(freq: number, dur: number, vol: number, type: OscillatorType, pan = 0, slide = 1, delay = 0): void {
    const c = this.ready();
    if (!c) return;
    const t = c.currentTime + delay;
    const o = c.createOscillator();
    const g = c.createGain();
    const p = c.createStereoPanner();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    p.pan.value = Math.max(-1, Math.min(1, pan));
    o.connect(g).connect(p).connect(this.out!);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  private noise(dur: number, vol: number, freq: number, q: number, pan = 0, delay = 0): void {
    const c = this.ready();
    if (!c) return;
    const n = Math.floor(c.sampleRate * dur);
    const b = c.createBuffer(1, n, c.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
    const s = c.createBufferSource();
    s.buffer = b;
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = q;
    const g = c.createGain();
    g.gain.value = vol;
    const p = c.createStereoPanner();
    p.pan.value = pan;
    s.connect(f).connect(g).connect(p).connect(this.out!);
    s.start(c.currentTime + delay);
  }

  tick(): void { this.voice(2100, 0.03, 0.05, 'triangle', 0, 0.7); }
  /** Pitch follows the size of the part and the pan follows where it sits in the phone. */
  pick(id: string): void {
    const p = partById.get(id);
    if (!p) return;
    const size = Math.cbrt(Math.max(1, (p.bounds.max[0] - p.bounds.min[0]) * (p.bounds.max[1] - p.bounds.min[1]) * (p.bounds.max[2] - p.bounds.min[2]) * 1e9));
    const pan = (p.pivot[0] * 1000) / 38;
    this.voice(1500 / Math.sqrt(size), 0.12, 0.12, 'sine', pan, 0.8);
    this.noise(0.04, 0.12, 3800, 2, pan);
  }
  latch(pan = 0): void {
    this.noise(0.03, 0.4, 2600, 1.5, pan);
    this.voice(190, 0.1, 0.28, 'sine', pan, 0.5);
    this.noise(0.025, 0.25, 4200, 3, pan, 0.055);
  }
  refuse(): void { this.voice(150, 0.16, 0.18, 'sawtooth', 0, 0.8); this.voice(150, 0.16, 0.18, 'sawtooth', 0, 0.7, 0.11); }
  whoosh(): void { this.noise(0.5, 0.14, 700, 0.8); }
  buzz(dur: number, strength: number): void { this.voice(155, dur, 0.16 * strength, 'square', 0.3, 1); }

  /** Steady test tone for the speaker demo. side: -1 loudspeaker, 1 earpiece, 0 both. */
  startTone(freq: number, side: number): void {
    const c = this.ready();
    if (!c) return;
    this.stopTone();
    const osc = c.createOscillator();
    const gain = c.createGain();
    const p = c.createStereoPanner();
    osc.frequency.value = freq;
    gain.gain.value = 0;
    gain.gain.linearRampToValueAtTime(0.12, c.currentTime + 0.08);
    p.pan.value = side;
    osc.connect(gain).connect(p).connect(this.out!);
    osc.start();
    this.tone = { osc, gain };
  }
  setTone(freq: number): void { this.tone?.osc.frequency.setTargetAtTime(freq, this.ctx!.currentTime, 0.02); }
  stopTone(): void {
    if (!this.tone || !this.ctx) return;
    this.tone.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.03);
    this.tone.osc.stop(this.ctx.currentTime + 0.2);
    this.tone = null;
  }
}
export const sfx = new Sound();
