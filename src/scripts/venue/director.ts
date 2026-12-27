import * as THREE from 'three';
import { Game, type Verdict } from './game';
import { LOOKS } from './looks';
import { Sound } from './sound';
import { Stage } from './stage';
import { BPM } from './tempo';
import type { Shot } from './world';

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const CAMS = ['Wide', 'Singer', 'Guitar', 'Drums', 'Crowd'];
const STAR = [0, 0, 1, 2, 3]; // who has the light when a camera is on air
const BURST_AT = 20; // the moment the replay holds
// Where the camera goes while you read the rest of the page.
const PLACES: Record<string, Shot> = {
  patch: { pos: v(-15, 8.5, 11), look: v(1, 3.4, -3), fov: 44 },
  guests: { pos: v(10, 3.2, 10), look: v(-3, 4.6, -5), fov: 42 },
  desk: { pos: v(0, 5.4, 27), look: v(0, 4.4, -3), fov: 40 },
  facts: { pos: v(-3, 15.5, 9), look: v(0, 1, -3.5), fov: 44 },
  ledger: { pos: v(7.5, 2.6, 5), look: v(-2, 4.2, -5), fov: 46 },
  build: { pos: v(-9, 4, 14), look: v(2, 5, -5), fov: 46 },
};

export function direct(canvas: HTMLCanvasElement) {
  const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
  const root = document.documentElement, hero = $('[data-hero]'), tiles = [...document.querySelectorAll<HTMLButtonElement>('[data-cam]')];
  const frames = tiles.map((t) => t.querySelector<HTMLElement>('i')!);
  const places = [...document.querySelectorAll<HTMLElement>('[data-place]')];
  const stage = new Stage(canvas), sound = new Sound();
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const levels = { beams: 1, wall: 1, crowd: 0, hype: 0.4 };
  const orbit = { turn: -0.5, frame: 22, spin: 0 };

  let cam = 0, cut = true, time = 8, burst = -99, last = performance.now(), place = 'live';
  let paused = calm.matches, still = false, dirty = 3, lastHand = -1e9, nextCut = 0, best = 0;
  let game: Game | undefined, zero = 0;
  try { best = Number(localStorage.getItem('freemix-best')) || 0; } catch { /* storage is blocked */ }

  const say = (text: string) => { $('[data-say]').textContent = text; };
  const redraw = (n = 3) => { dirty = Math.max(dirty, n); };

  const take = (i: number, byHand: boolean) => {
    if (byHand) { lastHand = performance.now(); if (game) game.take(i, time); else say(`${CAMS[i]} is on air`); }
    cam = i; cut = true; redraw(8);
    tiles.forEach((t, k) => t.setAttribute('aria-pressed', String(k === i)));
    $('[data-air]').textContent = CAMS[i];
  };
  const setLook = (i: number) => {
    stage.world.setLook(i); redraw(40);
    root.style.setProperty('--hot', LOOKS[i].a); root.style.setProperty('--hot-2', LOOKS[i].b);
    document.querySelectorAll('[data-look]').forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
  };
  const fire = () => { burst = time; lastHand = performance.now(); if (paused || still) burst = time - 0.42; redraw(8); sound.cheer(0.6); };
  const setPaused = (on: boolean) => { paused = on; redraw(); const b = $('[data-pause]'); b.setAttribute('aria-pressed', String(on)); b.textContent = on ? 'Resume' : 'Pause'; };

  // --- The game -----------------------------------------------------------
  const judged = (verdict: Verdict, cue: { cam: number }, points: number) => {
    const pop = $('[data-pop]');
    pop.textContent = verdict === 'miss' ? 'Missed' : verdict === 'perfect' ? 'Perfect' : 'Good';
    pop.dataset.pop = verdict; pop.getAnimations().forEach((a) => a.cancel());
    pop.animate([{ opacity: 0, transform: 'scale(1.5)' }, { opacity: 1, transform: 'scale(1)', offset: 0.2 }, { opacity: 1, offset: 0.7 }, { opacity: 0, transform: 'translateY(-10px)' }], { duration: 750, easing: 'cubic-bezier(.2,.9,.2,1)' });
    if (verdict === 'miss') sound.miss(); else sound.cheer(verdict === 'perfect' ? 0.35 : 0.12);
    if (verdict !== 'miss' && cue.cam === 0 && time - burst > 5) burst = time;
    if (points) $('[data-score]').textContent = String(game!.score);
    $('[data-streak]').textContent = game!.streak > 1 ? `${game!.streak} in a row` : '';
  };
  const play = () => {
    game = new Game(judged); setPaused(false); still = false;
    const lead = 0.4;
    zero = performance.now() + lead * 1000; sound.play(game.beats, lead); time = -lead; burst = -99;
    root.dataset.game = 'on'; $('[data-score]').textContent = '0'; $('[data-streak]').textContent = '';
    take(0, false); $('[data-cams]').scrollIntoView({ block: 'end' }); scrollTo({ top: 0 });
    tiles[0].focus({ preventScroll: true });
    say('The show has started. Press the number of the camera that is called, on the beat.');
  };
  const end = (finished: boolean) => {
    const g = game!; game = undefined;
    if (!finished) sound.stop();
    tiles.forEach((t) => { delete t.dataset.called; });
    $('[data-call]').textContent = '';
    if (!finished) { root.dataset.game = 'off'; return; }
    const total = g.cues.length, record = g.score > best;
    if (record) { best = g.score; try { localStorage.setItem('freemix-best', String(best)); } catch { /* storage is blocked */ } }
    take(0, false); burst = time; sound.cheer(1);
    $('[data-end-title]').textContent = g.hits === total ? 'Flawless show' : g.hits >= total * 0.75 ? 'Great show' : g.hits >= total * 0.4 ? 'Good first show' : 'Tough crowd';
    $('[data-end-score]').textContent = String(g.score);
    $('[data-end-text]').textContent = `${g.hits} of ${total} cues on air. Longest run: ${g.best}. ${record ? 'That is your best score.' : `Your best score is ${best}.`}`;
    root.dataset.game = 'over'; $('[data-again]').focus({ preventScroll: true });
  };

  // --- Hands --------------------------------------------------------------
  tiles.forEach((t, i) => t.addEventListener('pointerdown', (e) => { if (e.button === 0) take(i, true); }));
  tiles.forEach((t, i) => t.addEventListener('click', (e) => { if (e.detail === 0) take(i, true); })); // keyboard and assistive technology
  document.querySelectorAll('[data-look]').forEach((b, i) => b.addEventListener('click', () => setLook(i)));
  $('[data-fire]').addEventListener('click', fire);
  $('[data-pause]').addEventListener('click', () => setPaused(!paused));
  document.querySelectorAll('[data-play]').forEach((b) => b.addEventListener('click', play));
  $('[data-stop]').addEventListener('click', () => { if (game) end(false); });
  $('[data-close]').addEventListener('click', () => { root.dataset.game = 'off'; });
  $('[data-mute]').addEventListener('click', (e) => { sound.mute(!sound.muted); const b = e.currentTarget as HTMLElement; b.setAttribute('aria-pressed', String(sound.muted)); b.textContent = sound.muted ? 'Sound off' : 'Sound on'; });
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || place !== 'live' || (e.target as HTMLElement).closest?.('input, select, textarea')) return;
    const n = Number(e.key);
    if (n >= 1 && n <= 5) { e.preventDefault(); take(n - 1, true); }
    else if (e.key === 'Escape' && game) end(false);
  });
  document.querySelectorAll<HTMLInputElement>('[data-level]').forEach((f) => {
    const move = () => { levels[f.dataset.level as keyof typeof levels] = Number(f.value) / 100; redraw(30); };
    f.addEventListener('input', move); move();
  });

  // The frozen moment: drag to walk around it, or use the two sliders.
  const pad = $('[data-orbit]'), turn = $<HTMLInputElement>('[data-turn]'), jog = $<HTMLInputElement>('[data-jog]');
  const showTurn = () => { const deg = Math.round((((orbit.turn * 180) / Math.PI) % 360 + 540) % 360 - 180); turn.value = String(deg); $('[data-turn-out]').textContent = `${deg}°`; };
  let grab: { x: number; turn: number; at: number } | undefined;
  pad.addEventListener('pointerdown', (e) => { if ((e.target as HTMLElement).closest('a, input, button')) return; grab = { x: e.clientX, turn: orbit.turn, at: e.clientX }; orbit.spin = 0; pad.setPointerCapture(e.pointerId); });
  pad.addEventListener('pointermove', (e) => { if (!grab) return; const to = grab.turn - ((e.clientX - grab.x) / innerWidth) * 4.4; orbit.spin = to - orbit.turn; orbit.turn = to; showTurn(); redraw(); });
  for (const up of ['pointerup', 'pointercancel']) pad.addEventListener(up, () => { grab = undefined; });
  turn.addEventListener('input', () => { orbit.turn = (Number(turn.value) * Math.PI) / 180; orbit.spin = 0; showTurn(); redraw(12); });
  jog.addEventListener('input', () => { orbit.frame = Number(jog.value); $('[data-jog-out]').textContent = `Frame ${orbit.frame + 1}`; redraw(12); });
  showTurn();

  let tilt = { x: 0, y: 0 };
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') tilt = { x: e.clientX / innerWidth - 0.5, y: e.clientY / innerHeight - 0.5 }; }, { passive: true });

  // --- Every frame --------------------------------------------------------
  const lean = { x: 0, y: 0 };
  const shotNow = (): Shot => {
    if (place === 'replay') {
      const back = (1 - Math.cos(orbit.turn)) / 2, r = 6.9 - back * 1.3;
      return { pos: v(Math.sin(orbit.turn) * r, 2.35 + back * 1.5, -0.9 + Math.cos(orbit.turn) * r), look: v(0, 2.95 - back * 0.7, -0.9), fov: 46 };
    }
    if (place !== 'live') return PLACES[place];
    const s = stage.world.shot(cam, time);
    s.pos.x += lean.x * 1.1; s.pos.y -= lean.y * 0.5;
    return s;
  };
  const findPlace = () => {
    const mid = innerHeight * 0.55;
    return places.find((p) => { const r = p.getBoundingClientRect(); return r.top <= mid && r.bottom > mid; })?.dataset.place ?? place;
  };

  const frame = (now: number) => {
    requestAnimationFrame(frame);
    const gone = now - last; last = now;
    if (document.hidden) return;
    const was = place; place = findPlace();
    if (place !== was) redraw(50);
    const frozen = paused || still;
    if (frozen && dirty <= 0) return;
    dirty--;
    if (!frozen && gone < 400 && !stage.pace(gone) && !game) { still = true; redraw(6); }

    if (game) {
      time = (now - zero) / 1000; game.tick(time);
      const called = game.called(time);
      tiles.forEach((t, i) => { if (called?.cue.cam === i) { t.dataset.called = ''; t.style.setProperty('--near', String(Math.min(1, called.near))); } else delete t.dataset.called; });
      const text = called ? `${called.near > 0.97 ? 'Take' : 'Ready'} ${called.cue.cam + 1}, ${CAMS[called.cue.cam].toLowerCase()}` : '';
      if ($('[data-call]').textContent !== text) $('[data-call]').textContent = text;
      if (game.over(time)) end(true);
      else if (place !== 'live') end(false);
    } else if (!frozen) {
      time += Math.min(gone, 100) / 1000;
      const beat = Math.floor((time * BPM) / 60);
      // Nobody at the desk: the show directs itself.
      if (place === 'live' && now - lastHand > 12000 && beat >= nextCut) {
        nextCut = beat - (beat % 4) + 12;
        const next = cam === 0 ? 1 + Math.floor(Math.random() * 4) : Math.random() < 0.5 ? 0 : (cam % 4) + 1;
        take(next, false);
        if (next === 0 && time - burst > 14) burst = time;
      }
    }
    if (!grab && Math.abs(orbit.spin) > 0.0004 && place === 'replay' && !calm.matches) { orbit.turn += orbit.spin; orbit.spin *= 0.94; showTurn(); }
    lean.x += (tilt.x - lean.x) * 0.05; lean.y += (tilt.y - lean.y) * 0.05;

    const replay = place === 'replay', called = game?.called(time)?.cue.cam;
    const moment = replay
      ? { ...levels, time: BURST_AT + 0.04 + orbit.frame * 0.02, burst: BURST_AT, star: 0 }
      : { ...levels, time, burst, star: STAR[called ?? cam], hype: place === 'live' && cam === 4 ? Math.max(levels.hype, 0.6) : levels.hype };
    const glide = cut && place === 'live' ? 1 : calm.matches ? 1 : was !== place || place !== 'live' ? 1 - Math.pow(0.02, Math.min(gone, 60) / 1000 * 1.6) : 0.12;
    cut = false;
    const wide = innerWidth > 1000, aside = place === 'live' ? (wide && root.dataset.game !== 'on' ? 0.13 : 0) : replay && wide ? 0.14 : 0;
    const lift = wide || root.dataset.game === 'on' ? 0 : place === 'live' || replay ? 0.2 : 0;
    const heroSeen = hero.getBoundingClientRect().bottom > 0;
    stage.draw(moment, shotNow(), glide, aside, lift, heroSeen ? frames : undefined, frozen);
    root.classList.add('live');
  };

  addEventListener('resize', () => { stage.resize(); redraw(); });
  addEventListener('scroll', () => redraw(20), { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden && game) end(false); redraw(); });
  canvas.addEventListener('webglcontextlost', () => root.classList.remove('live'));
  setLook(0); setPaused(paused); take(0, false);
  requestAnimationFrame(frame);
  return { stage, orbit };
}
