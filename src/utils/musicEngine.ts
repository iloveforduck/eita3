export interface MusicTrack {
  id: string;
  title: string;
  artist: string;
  album: string;
  genre: string;
  durationSec: number;
  bpm: number;
  rootMidi: number;
  scale: number[];
  mood: string;
  accent: string;
  cover?: string;
  noteLine: string;
}

class SynthMusicEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private timer: number | null = null;
  private step = 0;
  private track: MusicTrack | null = null;
  private playing = false;
  private volume = 0.65;
  private elapsed = 0;
  private lastTick = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume * 0.32;
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 64;
      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private midiToFreq(midi: number): number {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  private playPadChord(notes: number[], durationSec: number) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1100, now);
    filter.connect(this.masterGain);

    for (const midi of notes) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(this.midiToFreq(midi), now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.14);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
      osc.connect(gain);
      gain.connect(filter);
      osc.start(now);
      osc.stop(now + durationSec + 0.05);
    }
  }

  private playPluck(midi: number, durationSec: number, gainPeak = 0.16) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(this.midiToFreq(midi), now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + durationSec + 0.04);
  }

  private playSoftKick() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(46, now + 0.11);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public start(track: MusicTrack, startAtSec = 0) {
    this.stop();
    this.track = track;
    this.elapsed = startAtSec;
    this.step = Math.floor(startAtSec * 2);
    this.playing = true;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const beatMs = (60 / track.bpm) * 1000 * 0.5; // eighth notes
    this.lastTick = performance.now();

    const tick = () => {
      if (!this.playing || !this.track) return;
      const nowMs = performance.now();
      this.elapsed += (nowMs - this.lastTick) / 1000;
      this.lastTick = nowMs;

      const s = this.step;
      const scale = this.track.scale;
      const root = this.track.rootMidi;

      // Chord progression every 8 steps
      if (s % 8 === 0) {
        const chordIdx = Math.floor(s / 8) % 4;
        const degrees = [[0, 2, 4], [3, 5, 7], [4, 6, 8], [2, 4, 6]][chordIdx];
        const chordNotes = degrees.map((d) => root - 12 + scale[d % scale.length] + (d >= scale.length ? 12 : 0));
        this.playPadChord(chordNotes, (beatMs * 8) / 1000);
      }

      // Soft melodic motif
      if (s % 2 === 0 && (s % 16 !== 14)) {
        const melodyDegree = (s * 3 + Math.floor(s / 8) * 2) % scale.length;
        const octaveBoost = s % 8 === 4 ? 12 : 0;
        this.playPluck(root + scale[melodyDegree] + octaveBoost, 0.42, 0.13);
      } else if (s % 4 === 3) {
        const highDegree = (s + 1) % scale.length;
        this.playPluck(root + scale[highDegree] + 12, 0.25, 0.08);
      }

      // Gentle rhythmic kick on 0 & 4
      if (s % 8 === 0 || s % 8 === 4) {
        this.playSoftKick();
      }

      this.step += 1;
    };

    tick();
    this.timer = window.setInterval(tick, beatMs);
  }

  public stop() {
    this.playing = false;
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume * 0.32, this.ctx.currentTime, 0.05);
    }
  }

  public getFrequencyData(): Uint8Array {
    if (!this.analyser) return new Uint8Array(16);
    const data = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteFrequencyData(data);
    return data;
  }

  public isPlaying() {
    return this.playing;
  }
}

export const musicEngine = new SynthMusicEngine();
