// A one-mix switcher: Preview and Program, four transitions and a T-bar.
// Every transition is one number from 0 to 1, whoever moves it.
type Take = 'cut' | 'fade' | 'wipe' | 'slide';
type Bus = 'program' | 'preview';

export function initSwitcher(root: HTMLElement) {
  const $ = <T extends HTMLElement>(q: string) => root.querySelector<T>(q)!;
  const screens = { program: $('[data-pgm]'), preview: $('[data-pvw]') };
  const bar = $<HTMLInputElement>('[data-tbar]');
  const title = $('[data-title]');
  const dsk = $('[data-dsk]');
  const keys = [...root.querySelectorAll<HTMLButtonElement>('[data-src]')];
  const strips = [...root.querySelectorAll<HTMLElement>('[data-strip]')];
  const clock = $('[data-clock]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  // One decoded picture for each source and screen, so a cut shows at once.
  const pictures = (['program', 'preview'] as Bus[]).map((bus) => keys.map((k) => {
    const img = screens[bus].querySelector('img')!.cloneNode() as HTMLImageElement;
    img.src = k.dataset.full!;
    img.decode().catch(() => {});
    return img;
  }));
  const picture = (bus: Bus, id: number) => pictures[bus === 'program' ? 0 : 1][id - 1];
  const nameOf = (id: number) => keys[id - 1].querySelector('em')!.textContent!;

  const on = { program: 1, preview: 2 };
  let style: Take = 'fade'; // what the T-bar moves
  let incoming: HTMLElement | null = null;
  let home = 0; // the end of travel the T-bar rests at
  let raf = 0;
  let level = 0; // how far the sound has crossed to the incoming source

  const show = (bus: Bus, id: number) => {
    on[bus] = id;
    const img = picture(bus, id);
    img.removeAttribute('style');
    screens[bus].replaceChildren(img);
    $(`[data-name="${bus}"]`).textContent = nameOf(id);
    keys.forEach((k, i) => { k.setAttribute('aria-pressed', String(i + 1 === on.preview)); k.classList.toggle('live', i + 1 === on.program); });
  };
  const move = (t: number) => {
    const old = picture('program', on.program);
    if (on.program !== on.preview) {
      if (!incoming) screens.program.append(picture('program', on.preview));
      const next = picture('program', on.preview);
      next.style.opacity = style === 'fade' ? String(t) : '1';
      next.style.clipPath = style === 'wipe' ? `inset(0 ${(1 - t) * 100}% 0 0)` : '';
      next.style.transform = style === 'slide' ? `translateX(${(1 - t) * 100}%)` : '';
      old.style.transform = style === 'slide' ? `translateX(${-t * 100}%)` : '';
    }
    incoming = picture('program', on.preview);
    level = t;
  };
  const release = () => root.querySelectorAll('.held').forEach((k) => k.classList.remove('held'));
  const land = () => {
    cancelAnimationFrame(raf);
    raf = 0; level = 0; incoming = null;
    const { program, preview } = on;
    on.preview = program;
    show('program', preview);
    show('preview', program);
    release();
    $('[data-say]').textContent = `${nameOf(on.program)} is on Program.`;
  };
  const swapEnds = () => { home = 100 - home; bar.value = String(home); };

  const take = (kind: Take) => {
    if (incoming) { land(); swapEnds(); return; }
    if (kind === 'cut') { land(); return; }
    style = kind;
    if (reduced.matches) { land(); return; }
    $(`[data-take="${kind}"]`).classList.add('held');
    const start = performance.now();
    const step = (now: number) => {
      const x = Math.min(1, Math.max(0, (now - start) / 800));
      const t = x * x * (3 - 2 * x);
      move(t);
      bar.value = String(Math.abs(home - t * 100));
      if (x < 1) raf = requestAnimationFrame(step);
      else { land(); home = 100 - home; }
    };
    raf = requestAnimationFrame(step);
  };
  const preview = (id: number) => {
    if (incoming) { land(); swapEnds(); }
    show('preview', id);
    $('[data-say]').textContent = `${nameOf(id)} is on Preview.`;
  };
  const toggleTitle = () => dsk.setAttribute('aria-pressed', String(!title.toggleAttribute('data-off')));

  bar.addEventListener('input', () => {
    if (raf) { cancelAnimationFrame(raf); raf = 0; release(); }
    const t = Math.abs(Number(bar.value) - home) / 100;
    move(t);
    if (t >= 1) { land(); home = 100 - home; }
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
    if (/^[1-4]$/.test(k)) preview(Number(k));
    else if (hit) take(hit.dataset.take as Take);
    else if (k === 't') toggleTitle();
  });

  // Meters and clock run only while the console is on screen.
  const levels = [0.74, 0.86, 0.6, 0.55];
  const tick = () => {
    const now = new Date();
    const two = (n: number) => String(n).padStart(2, '0');
    clock.textContent = [now.getHours(), now.getMinutes(), now.getSeconds(), Math.floor((now.getMilliseconds() * 30) / 1000)].map(two).join(':');
    let sum = 0;
    strips.forEach((s, i) => {
      const open = i + 1 === on.program ? 1 - level : incoming && i + 1 === on.preview ? level : 0;
      const v = i < 4 ? levels[i] * open * (0.78 + Math.random() * 0.26) : Math.min(0.95, sum);
      if (i < 4) sum += v;
      s.querySelectorAll('i').forEach((m) => m.style.setProperty('--l', (v * (0.95 + Math.random() * 0.05)).toFixed(3)));
    });
  };
  let timer = 0;
  if (!reduced.matches) new IntersectionObserver(([e]) => {
    clearInterval(timer);
    if (e.isIntersecting) timer = window.setInterval(tick, 100);
  }).observe(root);
}
