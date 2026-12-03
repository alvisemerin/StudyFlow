/**
 * StudyFlow ambient sound engine.
 * Every sound is synthesised in real time with the Web Audio API — no audio files,
 * no licensing issues, works fully offline on every OS.
 */

export interface SoundDef {
  id: string;
  name: string;
  group: 'Nature' | 'Places' | 'Noise' | 'Focus';
}

export const SOUNDS: SoundDef[] = [
  { id: 'rain', name: 'Rain', group: 'Nature' },
  { id: 'thunder', name: 'Thunderstorm', group: 'Nature' },
  { id: 'forest', name: 'Forest', group: 'Nature' },
  { id: 'birds', name: 'Birds', group: 'Nature' },
  { id: 'ocean', name: 'Ocean Waves', group: 'Nature' },
  { id: 'wind', name: 'Wind', group: 'Nature' },
  { id: 'crickets', name: 'Night Crickets', group: 'Nature' },
  { id: 'fire', name: 'Fireplace', group: 'Places' },
  { id: 'cafe', name: 'Cafe', group: 'Places' },
  { id: 'library', name: 'Library', group: 'Places' },
  { id: 'keyboard', name: 'Keyboard Typing', group: 'Places' },
  { id: 'white', name: 'White Noise', group: 'Noise' },
  { id: 'pink', name: 'Pink Noise', group: 'Noise' },
  { id: 'brown', name: 'Brown Noise', group: 'Noise' },
  { id: 'lofi', name: 'Lofi Keys', group: 'Focus' },
  { id: 'binaural', name: 'Binaural Focus Tone', group: 'Focus' },
];

interface Channel {
  gain: GainNode;
  stop: () => void;
}

type NoiseKind = 'white' | 'pink' | 'brown';

class Engine {
  ctx: AudioContext | null = null;
  master: GainNode | null = null;
  channels = new Map<string, Channel>();
  buffers = new Map<NoiseKind, AudioBuffer>();

  ensure() {
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.8;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  getBuffer(kind: NoiseKind): AudioBuffer {
    if (!this.buffers.has(kind)) this.noise(kind).stop();
    return this.buffers.get(kind)!;
  }

  noise(kind: NoiseKind) {
    const ctx = this.ensure();
    let buf = this.buffers.get(kind);
    if (!buf) {
      const len = ctx.sampleRate * 8;
      buf = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = buf.getChannelData(ch);
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
        for (let i = 0; i < len; i++) {
          const w = Math.random() * 2 - 1;
          if (kind === 'white') d[i] = w * 0.5;
          else if (kind === 'pink') {
            b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759;
            b2 = 0.969 * b2 + w * 0.153852; b3 = 0.8665 * b3 + w * 0.3104856;
            b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
            d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
            b6 = w * 0.115926;
          } else {
            last = (last + 0.02 * w) / 1.02;
            d[i] = last * 3.5;
          }
        }
        // crossfade loop edges to avoid clicks
        const fade = 2048;
        for (let i = 0; i < fade; i++) {
          const t = i / fade;
          d[len - fade + i] = d[len - fade + i] * (1 - t) + d[i] * t;
        }
      }
      this.buffers.set(kind, buf);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.loopStart = 2048 / ctx.sampleRate;
    src.start(0, Math.random() * 7);
    return src;
  }

  filter(type: BiquadFilterType, freq: number, q = 0.7) {
    const f = this.ensure().createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    return f;
  }

  lfo(rate: number, depth: number, target: AudioParam) {
    const ctx = this.ensure();
    const o = ctx.createOscillator();
    o.frequency.value = rate;
    const g = ctx.createGain();
    g.gain.value = depth;
    o.connect(g).connect(target);
    o.start();
    return o;
  }

  /** short envelope blip of filtered noise */
  burst(out: AudioNode, opts: { freq: number; q?: number; dur: number; gain: number; type?: BiquadFilterType; pan?: number; kind?: NoiseKind }) {
    const ctx = this.ensure();
    const src = ctx.createBufferSource();
    src.buffer = this.getBuffer(opts.kind || 'white');
    const f = this.filter(opts.type || 'bandpass', opts.freq, opts.q ?? 1);
    const g = ctx.createGain();
    const p = ctx.createStereoPanner();
    p.pan.value = opts.pan ?? 0;
    const t = ctx.currentTime;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(opts.gain, t + Math.min(0.004, opts.dur / 4));
    g.gain.exponentialRampToValueAtTime(0.0001, t + opts.dur);
    src.connect(f).connect(g).connect(p).connect(out);
    src.start(t, Math.random() * 6, opts.dur + 0.05);
  }

  tone(out: AudioNode, opts: { f0: number; f1?: number; dur: number; gain: number; type?: OscillatorType; pan?: number; delay?: number; attack?: number }) {
    const ctx = this.ensure();
    const o = ctx.createOscillator();
    o.type = opts.type || 'sine';
    const g = ctx.createGain();
    const p = ctx.createStereoPanner();
    p.pan.value = opts.pan ?? 0;
    const t = ctx.currentTime + (opts.delay || 0);
    o.frequency.setValueAtTime(opts.f0, t);
    if (opts.f1) o.frequency.exponentialRampToValueAtTime(opts.f1, t + opts.dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(opts.gain, t + (opts.attack ?? 0.01));
    g.gain.exponentialRampToValueAtTime(0.0001, t + opts.dur);
    o.connect(g).connect(p).connect(out);
    o.start(t);
    o.stop(t + opts.dur + 0.05);
  }

  build(id: string, out: GainNode): () => void {
    const ctx = this.ensure();
    const nodes: AudioScheduledSourceNode[] = [];
    const timers: number[] = [];
    const loops: { h: number; alive: boolean }[] = [];
    const every = (fn: () => void, min: number, max: number) => {
      const l = { h: 0, alive: true };
      loops.push(l);
      const loop = () => {
        if (!l.alive) return;
        fn();
        l.h = window.setTimeout(loop, min + Math.random() * (max - min));
      };
      l.h = window.setTimeout(loop, Math.random() * max);
    };
    const stopLoops = () => loops.forEach((l) => { l.alive = false; clearTimeout(l.h); });
    const bed = (kind: NoiseKind, chain: AudioNode[], gain: number) => {
      const src = this.noise(kind);
      const g = ctx.createGain();
      g.gain.value = gain;
      let n: AudioNode = src;
      for (const c of chain) { n.connect(c); n = c; }
      n.connect(g).connect(out);
      nodes.push(src);
      return g;
    };

    switch (id) {
      case 'white': bed('white', [], 0.35); break;
      case 'pink': bed('pink', [], 0.6); break;
      case 'brown': bed('brown', [], 0.6); break;
      case 'rain': {
        bed('pink', [this.filter('highpass', 500), this.filter('lowpass', 9000)], 0.55);
        bed('brown', [this.filter('lowpass', 700)], 0.25);
        every(() => this.burst(out, { freq: 2500 + Math.random() * 4000, q: 2, dur: 0.02 + Math.random() * 0.03, gain: 0.05 + Math.random() * 0.12, pan: Math.random() * 2 - 1 }), 15, 70);
        break;
      }
      case 'thunder': {
        bed('pink', [this.filter('highpass', 400), this.filter('lowpass', 7000)], 0.5);
        bed('brown', [this.filter('lowpass', 500)], 0.35);
        every(() => this.burst(out, { freq: 3000 + Math.random() * 3000, q: 2, dur: 0.03, gain: 0.08, pan: Math.random() * 2 - 1 }), 25, 90);
        every(() => {
          const src = this.noise('brown');
          const f = this.filter('lowpass', 90 + Math.random() * 120);
          const g = ctx.createGain();
          const t = ctx.currentTime;
          g.gain.setValueAtTime(0, t);
          g.gain.linearRampToValueAtTime(1.6, t + 0.3 + Math.random() * 0.6);
          g.gain.exponentialRampToValueAtTime(0.001, t + 4 + Math.random() * 3);
          src.connect(f).connect(g).connect(out);
          src.stop(t + 8);
        }, 9000, 22000);
        break;
      }
      case 'ocean': {
        const g = bed('brown', [], 0.0);
        const f = this.filter('lowpass', 700);
        const src = this.noise('pink');
        const wg = ctx.createGain();
        wg.gain.value = 0.35;
        src.connect(f).connect(wg).connect(out);
        nodes.push(src);
        nodes.push(this.lfo(0.08, 0.3, wg.gain));
        nodes.push(this.lfo(0.08, 450, f.frequency));
        g.gain.value = 0.35;
        nodes.push(this.lfo(0.11, 0.15, g.gain));
        break;
      }
      case 'wind': {
        const f = this.filter('bandpass', 500, 0.8);
        const g = bed('pink', [f], 0.7);
        nodes.push(this.lfo(0.05, 300, f.frequency));
        nodes.push(this.lfo(0.13, 0.3, g.gain));
        break;
      }
      case 'forest': {
        const f = this.filter('bandpass', 700, 0.5);
        const g = bed('pink', [f], 0.25);
        nodes.push(this.lfo(0.07, 250, f.frequency));
        nodes.push(this.lfo(0.1, 0.1, g.gain));
        bed('brown', [this.filter('lowpass', 300)], 0.15);
        every(() => this.burst(out, { freq: 3500, q: 0.8, dur: 0.12, gain: 0.015, pan: Math.random() * 2 - 1, kind: 'pink' }), 800, 3000);
        every(() => this.chirp(out, 0.4), 2500, 7000);
        break;
      }
      case 'birds': {
        every(() => this.chirp(out, 1), 600, 2600);
        break;
      }
      case 'crickets': {
        bed('pink', [this.filter('lowpass', 400)], 0.08);
        every(() => {
          const pan = Math.random() * 1.6 - 0.8;
          const f = 4300 + Math.random() * 600;
          const pulses = 3 + Math.floor(Math.random() * 4);
          for (let i = 0; i < pulses; i++) this.tone(out, { f0: f, dur: 0.035, gain: 0.05, pan, delay: i * 0.055, attack: 0.005 });
        }, 350, 1100);
        break;
      }
      case 'fire': {
        bed('brown', [this.filter('lowpass', 600)], 0.55);
        bed('pink', [this.filter('bandpass', 1200, 0.5)], 0.06);
        every(() => this.burst(out, { freq: 1800 + Math.random() * 4000, type: 'highpass', dur: 0.005 + Math.random() * 0.02, gain: 0.1 + Math.random() * 0.4, pan: Math.random() - 0.5 }), 30, 260);
        break;
      }
      case 'cafe': {
        const f = this.filter('bandpass', 600, 0.6);
        const g = bed('pink', [f, this.filter('lowpass', 1800)], 0.5);
        nodes.push(this.lfo(0.3, 0.1, g.gain));
        nodes.push(this.lfo(0.17, 200, f.frequency));
        every(() => {
          const base = 2400 + Math.random() * 2000;
          this.tone(out, { f0: base, dur: 0.5, gain: 0.025, pan: Math.random() * 2 - 1 });
          this.tone(out, { f0: base * 2.7, dur: 0.3, gain: 0.01, pan: 0 });
        }, 1800, 6000);
        break;
      }
      case 'library': {
        bed('brown', [this.filter('lowpass', 350)], 0.3);
        bed('pink', [this.filter('bandpass', 250, 0.5)], 0.05);
        every(() => this.burst(out, { freq: 1600 + Math.random() * 1500, q: 0.6, dur: 0.25 + Math.random() * 0.2, gain: 0.04, pan: Math.random() * 2 - 1, kind: 'pink' }), 7000, 18000);
        every(() => this.burst(out, { freq: 300, q: 1, dur: 0.12, gain: 0.05, pan: Math.random() * 2 - 1, kind: 'brown' }), 9000, 25000);
        break;
      }
      case 'keyboard': {
        bed('brown', [this.filter('lowpass', 250)], 0.06);
        let typing = 0;
        every(() => {
          if (typing <= 0) {
            if (Math.random() < 0.35) typing = 6 + Math.floor(Math.random() * 25);
            return;
          }
          typing--;
          const pan = 0.1 * (Math.random() - 0.5);
          this.burst(out, { freq: 2200 + Math.random() * 1600, q: 1.5, dur: 0.02 + Math.random() * 0.015, gain: 0.12 + Math.random() * 0.1, pan });
          this.burst(out, { freq: 180, q: 1, dur: 0.03, gain: 0.08, pan, kind: 'brown' });
          if (Math.random() < 0.06) this.burst(out, { freq: 1200, q: 1, dur: 0.06, gain: 0.18, pan });
        }, 70, 220);
        break;
      }
      case 'binaural': {
        const merger = ctx.createChannelMerger(2);
        const l = ctx.createOscillator();
        const r = ctx.createOscillator();
        l.frequency.value = 200;
        r.frequency.value = 214;
        const gl = ctx.createGain();
        const gr = ctx.createGain();
        gl.gain.value = gr.gain.value = 0.18;
        l.connect(gl).connect(merger, 0, 0);
        r.connect(gr).connect(merger, 0, 1);
        merger.connect(out);
        l.start(); r.start();
        nodes.push(l, r);
        break;
      }
      case 'lofi': {
        bed('pink', [this.filter('bandpass', 3000, 0.4)], 0.02);
        every(() => this.burst(out, { freq: 4000, type: 'highpass', dur: 0.004, gain: 0.15 }), 80, 600);
        const chords = [
          [261.63, 329.63, 392.0, 493.88],
          [220.0, 261.63, 329.63, 392.0],
          [174.61, 220.0, 261.63, 329.63],
          [196.0, 246.94, 293.66, 349.23],
        ];
        let step = 0;
        const lp = this.filter('lowpass', 1400);
        lp.connect(out);
        const play = () => {
          const ch = chords[step % chords.length];
          step++;
          ch.forEach((f, i) => {
            this.tone(lp, { f0: f, dur: 2.6, gain: 0.07, type: 'triangle', delay: i * 0.04, attack: 0.03 });
            this.tone(lp, { f0: f * 2, dur: 1.4, gain: 0.015, type: 'sine', delay: i * 0.04 });
          });
          this.tone(lp, { f0: ch[0] / 2, dur: 2.4, gain: 0.12, type: 'sine', attack: 0.02 });
          const mel = ch[Math.floor(Math.random() * ch.length)] * 2;
          this.tone(lp, { f0: mel, dur: 0.9, gain: 0.04, type: 'triangle', delay: 1.0 + Math.random() * 0.6 });
        };
        play();
        const iv = window.setInterval(play, 2700);
        timers.push(iv);
        return () => {
          stopLoops();
          timers.forEach((t) => clearInterval(t));
          nodes.forEach((n) => { try { n.stop(); } catch { /* */ } });
          lp.disconnect();
        };
      }
    }
    return () => {
      stopLoops();
      nodes.forEach((n) => { try { n.stop(); } catch { /* */ } });
    };
  }

  chirp(out: AudioNode, gain: number) {
    const pan = Math.random() * 1.6 - 0.8;
    const base = 2600 + Math.random() * 2200;
    const notes = 2 + Math.floor(Math.random() * 5);
    const style = Math.random();
    for (let i = 0; i < notes; i++) {
      const f0 = base * (style < 0.5 ? 1 + i * 0.04 : 1 - i * 0.03);
      this.tone(out, { f0, f1: f0 * (style < 0.3 ? 1.35 : 0.75), dur: 0.06 + Math.random() * 0.08, gain: 0.06 * gain, pan, delay: i * (0.09 + Math.random() * 0.05), attack: 0.008 });
    }
  }

  setVolume(id: string, v: number) {
    const ch = this.channels.get(id);
    if (v <= 0.001) {
      if (ch) {
        const ctx = this.ensure();
        ch.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
        this.channels.delete(id);
        setTimeout(() => { ch.stop(); ch.gain.disconnect(); }, 800);
      }
      return;
    }
    const ctx = this.ensure();
    if (!ch) {
      const gain = ctx.createGain();
      gain.gain.value = 0;
      gain.connect(this.master!);
      const stop = this.build(id, gain);
      gain.gain.setTargetAtTime(v, ctx.currentTime, 0.3);
      this.channels.set(id, { gain, stop });
    } else {
      ch.gain.gain.setTargetAtTime(v, ctx.currentTime, 0.1);
    }
  }

  apply(mix: Record<string, number>, master: number, playing: boolean) {
    if (!playing && !this.ctx) return;
    if (this.master) this.master.gain.setTargetAtTime(master, this.ensure().currentTime, 0.1);
    for (const s of SOUNDS) this.setVolume(s.id, playing ? mix[s.id] || 0 : 0);
  }

  /** gentle three-strike bell for session end */
  bell(volume = 0.6, kind: 'end' | 'break' | 'warn' = 'end') {
    const ctx = this.ensure();
    const out = ctx.createGain();
    out.gain.value = volume;
    out.connect(ctx.destination);
    const base = kind === 'break' ? 660 : kind === 'warn' ? 990 : 880;
    const strikes = kind === 'warn' ? 1 : 3;
    for (let s = 0; s < strikes; s++) {
      const d = s * 0.55;
      this.tone(out, { f0: base, dur: 1.6, gain: 0.35, delay: d, attack: 0.005 });
      this.tone(out, { f0: base * 2.01, dur: 1.0, gain: 0.12, delay: d, attack: 0.005 });
      this.tone(out, { f0: base * 3.02, dur: 0.6, gain: 0.05, delay: d, attack: 0.005 });
    }
    setTimeout(() => out.disconnect(), 4000);
  }
}

export const audio = new Engine();
