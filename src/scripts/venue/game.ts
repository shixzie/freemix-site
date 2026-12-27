import { BPM } from './tempo';

// "Call the show": the caller names a camera, and you cut to it on the beat.
export interface Cue { beat: number; cam: number; lead: number }
export type Verdict = 'perfect' | 'good' | 'miss';

const PERFECT = 0.13, GOOD = 0.36; // seconds either side of the beat

/** Fifteen cues that come faster and faster. No camera twice in a row. */
export function writeCues(random = Math.random): Cue[] {
  const cues: Cue[] = [];
  let beat = 8, cam = 0;
  for (const [count, gap] of [[4, 6], [6, 4], [5, 2]]) {
    for (let i = 0; i < count; i++) {
      cam = (cam + 1 + Math.floor(random() * 4)) % 5;
      cues.push({ beat, cam, lead: Math.min(gap, 4) });
      beat += gap;
    }
  }
  return cues;
}

export class Game {
  cues = writeCues();
  score = 0; streak = 0; best = 0; hits = 0;
  private next = 0;
  readonly beats = Math.ceil((this.cues[this.cues.length - 1].beat + 4) / 4) * 4;

  constructor(private judged: (v: Verdict, cue: Cue, points: number) => void) {}

  /** The cue being called right now, and how close it is: 0 when called, 1 on the beat. */
  called(time: number) {
    const cue = this.cues[this.next];
    if (!cue) return undefined;
    const near = 1 - (cue.beat - (time * BPM) / 60) / cue.lead;
    return near >= 0 ? { cue, near } : undefined;
  }

  tick(time: number) {
    const cue = this.cues[this.next];
    if (cue && time > (cue.beat * 60) / BPM + GOOD) this.settle('miss', cue);
  }

  take(cam: number, time: number) {
    const cue = this.cues[this.next];
    if (!cue) return;
    const off = Math.abs(time - (cue.beat * 60) / BPM);
    if (off > GOOD) { if (this.called(time)) this.settle('miss', cue); return; }
    this.settle(cam !== cue.cam ? 'miss' : off <= PERFECT ? 'perfect' : 'good', cue);
  }

  private settle(v: Verdict, cue: Cue) {
    this.next++;
    if (v === 'miss') this.streak = 0;
    else { this.streak++; this.hits++; this.best = Math.max(this.best, this.streak); }
    const points = v === 'miss' ? 0 : (v === 'perfect' ? 100 : 50) * (1 + Math.floor(this.streak / 4));
    this.score += points;
    this.judged(v, cue, points);
  }

  over(time: number) { return time > (this.beats * 60) / BPM + 0.6; }
}
