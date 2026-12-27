import { BPM } from './tempo';

// The song of the demo show, played by oscillators and noise. No audio files.
export class Sound {
  private ctx?: AudioContext;
  private master?: GainNode;
  private band?: GainNode;
  private noise?: AudioBuffer;
  muted = false;

  /** Call from a click, or the browser refuses to play. */
  private open() {
    if (this.ctx) return this.ctx;
    const ctx = (this.ctx = new AudioContext());
    const squash = new DynamicsCompressorNode(ctx, { threshold: -16, ratio: 5, attack: 0.004, release: 0.16 });
    this.master = new GainNode(ctx, { gain: this.muted ? 0 : 0.5 });
    this.master.connect(squash).connect(ctx.destination);
    this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return ctx;
  }

  mute(on: boolean) {
    this.muted = on;
    if (this.ctx) this.master!.gain.setTargetAtTime(on ? 0 : 0.5, this.ctx.currentTime, 0.02);
  }

  private hit(at: number, length: number, gain: number, type: BiquadFilterType, frequency: number, out: AudioNode, q = 0.8) {
    const ctx = this.ctx!, src = new AudioBufferSourceNode(ctx, { buffer: this.noise, loop: true });
    const f = new BiquadFilterNode(ctx, { type, frequency, Q: q }), g = new GainNode(ctx, { gain: 0 });
    g.gain.setValueAtTime(gain, at); g.gain.exponentialRampToValueAtTime(0.001, at + length);
    src.connect(f).connect(g).connect(out); src.start(at, Math.random()); src.stop(at + length);
  }

  private tone(at: number, length: number, gain: number, type: OscillatorType, from: number, to: number, out: AudioNode, detune = 0) {
    const ctx = this.ctx!, o = new OscillatorNode(ctx, { type, frequency: from, detune }), g = new GainNode(ctx, { gain: 0 });
    o.frequency.setValueAtTime(from, at); if (to !== from) o.frequency.exponentialRampToValueAtTime(to, at + length * 0.5);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(gain, at + 0.004); g.gain.setTargetAtTime(0, at + length * 0.75, length * 0.09);
    o.connect(g).connect(out); o.start(at); o.stop(at + length * 1.4);
  }

  /** Schedules the whole song. Beat 0 is `delay` seconds from now. */
  play(beats: number, delay: number) {
    const ctx = this.open();
    void ctx.resume();
    this.stop();
    const band = (this.band = new GainNode(ctx)), step = 60 / BPM, zero = ctx.currentTime + delay;
    band.connect(this.master!);
    const amp = new WaveShaperNode(ctx, { oversample: '2x' }), curve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) curve[i] = Math.tanh(((i / 511.5) - 1) * 7);
    amp.curve = curve;
    const cab = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 3100, Q: 0.6 }), low = new BiquadFilterNode(ctx, { type: 'highpass', frequency: 95 }), guitar = new GainNode(ctx, { gain: 0.13 });
    amp.connect(cab).connect(low).connect(guitar).connect(band);
    const bass = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 620, Q: 3 }); bass.connect(band);

    const roots = [82.41, 82.41, 98, 110, 82.41, 82.41, 130.81, 123.47]; // E E G A, E E C B
    for (let b = 0; b < beats; b++) {
      const at = zero + b * step, bar = Math.floor(b / 4), beat = b % 4, root = roots[bar % 8], intro = b < 8;
      if (beat === 0 || beat === 2) { this.tone(at, 0.32, 0.95, 'sine', 150, 46, band); this.hit(at, 0.02, 0.3, 'highpass', 2500, band); }
      if (beat === 2 && !intro) this.tone(at + step / 2, 0.26, 0.7, 'sine', 140, 48, band);
      if (beat % 2 === 1) { this.hit(at, 0.2, 0.62, 'bandpass', 1900, band, 0.5); this.tone(at, 0.11, 0.34, 'triangle', 230, 165, band); }
      for (const h of [0, 0.5]) this.hit(at + h * step, h ? 0.05 : 0.085, 0.2, 'highpass', 8200, band);
      if (b % 16 === 0 && !intro) this.hit(at, 1.4, 0.34, 'highpass', 5200, band);
      if (intro) continue;
      for (const e of [0, 0.5]) this.tone(at + e * step, step * 0.44, 0.42, 'sawtooth', root / 2, root / 2, bass);
      // Power chords, palm-muted except on the push into the next bar.
      for (const [e, length] of beat === 0 ? [[0, 0.9]] : beat === 3 ? [[0, 0.2], [0.5, 0.44]] : [[0, 0.2], [0.5, 0.2]])
        for (const [r, d] of [[1, -5], [1.4983, 4], [2, 7]]) this.tone(at + e * step, length * step, 0.24, 'sawtooth', root * r, root * r, amp, d);
      if (b >= 32 && b % 2 === 0) this.tone(at, step * 1.6, 0.06, 'square', root * [4, 4.757, 5.993, 4.757][(b / 2) % 4], root * [4, 4.757, 5.993, 4.757][(b / 2) % 4], band);
    }
    for (const d of [-6, 5]) for (const r of [1, 1.4983, 2]) this.tone(zero + beats * step, 2.4, 0.22, 'sawtooth', 82.41 * r, 82.41 * r, amp, d);
    this.hit(zero + beats * step, 2.4, 0.4, 'highpass', 4800, band);
  }

  /** The crowd answers. */
  cheer(size: number) {
    if (!this.ctx) return;
    const ctx = this.ctx, at = ctx.currentTime, src = new AudioBufferSourceNode(ctx, { buffer: this.noise, loop: true });
    const f = new BiquadFilterNode(ctx, { type: 'bandpass', frequency: 900, Q: 0.7 }), g = new GainNode(ctx, { gain: 0 });
    f.frequency.linearRampToValueAtTime(1500, at + 0.3);
    g.gain.linearRampToValueAtTime(0.09 + 0.2 * size, at + 0.12); g.gain.setTargetAtTime(0, at + 0.3 + size, 0.25 + size * 0.4);
    src.connect(f).connect(g).connect(this.master!); src.start(); src.stop(at + 2 + size * 4);
  }

  miss() { if (this.ctx) this.tone(this.ctx.currentTime, 0.16, 0.16, 'square', 130, 90, this.master!); }

  stop() {
    const band = this.band;
    if (!band || !this.ctx) return;
    band.gain.setTargetAtTime(0, this.ctx.currentTime, 0.03);
    setTimeout(() => band.disconnect(), 300);
    this.band = undefined;
  }
}
