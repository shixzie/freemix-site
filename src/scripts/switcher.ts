// A one-mix switcher: Preview, Program, four transitions and a T-bar, drawn from one video of six angles.
// Every transition is one number from 0 to 1, whoever moves it.
import { isPaused } from './loops';

type Take = 'cut' | 'fade' | 'wipe' | 'slide';
type Bus = 'program' | 'preview';
const COLUMNS = 3, ROWS = 2, SECONDS = 0.8;

export function initSwitcher(root: HTMLElement) {
  const $ = <T extends HTMLElement>(q: string) => root.querySelector<T>(q)!;
  const reel = $<HTMLVideoElement>('[data-reel]');
  const bar = $<HTMLInputElement>('[data-tbar]');
  const dsk = $('[data-dsk]'), title = $('[data-title]');
  const keys = [...root.querySelectorAll<HTMLButtonElement>('[data-src]')];
  const context = (c: HTMLCanvasElement) => c.getContext('2d', { alpha: true })!;
  const screens: Record<Bus, CanvasRenderingContext2D> = { program: context($('[data-screen="program"]')), preview: context($('[data-screen="preview"]')) };
  const tiles = keys.map((k) => context(k.querySelector('canvas')!));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  // The still stands in until the video has a frame.
  const still = new Image();
  still.src = reel.src.replace(/mp4$/, 'jpg');
  still.decode().then(() => draw(), () => {});

  const on = { program: 0, preview: 1 };
  let style: Take = 'fade'; // what the T-bar moves
  let mix = 0;
  let auto = 0; // when the running transition started, or 0
  let home = 0; // the end of travel the T-bar rests at
  let raf = 0, near = false;

  const angle = (ctx: CanvasRenderingContext2D, id: number, dx = 0) => {
    const live = reel.readyState >= 2;
    const source = live ? reel : still;
    const w = (live ? reel.videoWidth : still.naturalWidth) / COLUMNS, h = (live ? reel.videoHeight : still.naturalHeight) / ROWS;
    if (!w) return;
    // Two pixels in, so no neighbour bleeds over the edge.
    ctx.drawImage(source, (id % COLUMNS) * w + 2, Math.floor(id / COLUMNS) * h + 2, w - 4, h - 4, dx, 0, ctx.canvas.width, ctx.canvas.height);
  };
  const draw = () => {
    const ctx = screens.program, { width, height } = ctx.canvas;
    angle(ctx, on.program, style === 'slide' ? -mix * width : 0);
    if (mix) {
      ctx.save();
      if (style === 'fade') ctx.globalAlpha = mix;
      if (style === 'wipe') { ctx.beginPath(); ctx.rect(0, 0, width * mix, height); ctx.clip(); }
      angle(ctx, on.preview, style === 'slide' ? (1 - mix) * width : 0);
      ctx.restore();
    }
    angle(screens.preview, on.preview);
    tiles.forEach((t, i) => angle(t, i));
  };

  const label = () => {
    for (const bus of ['program', 'preview'] as Bus[]) $(`[data-name="${bus}"]`).textContent = nameOf(on[bus]);
    keys.forEach((k, i) => { k.setAttribute('aria-pressed', String(i === on.preview)); k.classList.toggle('live', i === on.program); });
  };
  const nameOf = (id: number) => keys[id].querySelector('em')!.textContent!;
  const say = (text: string) => { $('[data-say]').textContent = text; };
  const release = () => { auto = 0; root.querySelector('[data-held]')?.removeAttribute('data-held'); };
  const land = () => {
    release();
    mix = 0;
    [on.program, on.preview] = [on.preview, on.program];
    label(); draw();
    say(`${nameOf(on.program)} is on Program.`);
  };
  // Ends a transition that is under way, and leaves the T-bar at the nearer end.
  const finish = () => { land(); home = 100 - home; bar.value = String(home); };

  const take = (kind: Take) => {
    if (mix) { finish(); return; }
    if (kind === 'cut' || reduced.matches) { land(); return; }
    style = kind;
    root.querySelector(`[data-take="${kind}"]`)!.setAttribute('data-held', '');
    auto = performance.now();
    run();
  };
  const preview = (id: number) => {
    if (mix) finish();
    if (id === on.program) return;
    on.preview = id;
    label(); draw();
    say(`${nameOf(id)} is on Preview.`);
  };
  const toggleTitle = () => dsk.setAttribute('aria-pressed', String(!title.toggleAttribute('data-off')));

  const step = (now: number) => {
    raf = 0;
    if (auto) {
      const x = Math.min(1, Math.max(0, (now - auto) / (SECONDS * 1000)));
      mix = x * x * (3 - 2 * x);
      bar.value = String(Math.abs(home - mix * 100));
      if (x === 1) finish();
    }
    draw();
    if (auto || (near && !reel.paused)) run();
  };
  const run = () => { raf ||= requestAnimationFrame(step); };

  bar.addEventListener('input', () => {
    release();
    mix = Math.abs(Number(bar.value) - home) / 100;
    if (mix >= 1) { land(); home = 100 - home; } else draw();
  });
  root.addEventListener('click', (e) => {
    const key = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (key?.dataset.src) preview(Number(key.dataset.src));
    else if (key?.dataset.take) take(key.dataset.take as Take);
    else if (key === dsk) toggleTitle();
  });
  // Single-letter keys act only while the focus is inside the console.
  root.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    const k = e.key.toLowerCase();
    const hit = root.querySelector<HTMLElement>(`[data-take][aria-keyshortcuts="${CSS.escape(k)}"]`);
    if (/^[1-6]$/.test(k)) preview(Number(k) - 1);
    else if (hit) take(hit.dataset.take as Take);
    else if (k === 't') toggleTitle();
  });

  const sync = () => { if (near && !isPaused()) reel.play().then(run, () => {}); else reel.pause(); };
  new IntersectionObserver(([e]) => { near = e.isIntersecting; sync(); }, { rootMargin: '200px' }).observe(root);
  addEventListener('loops', sync);
}
