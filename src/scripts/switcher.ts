// A one-mix switcher: Program and Preview buses, four transitions and a T-bar.
// Every transition is one number from 0 to 1, whoever moves it.
type Take = 'cut' | 'fade' | 'wipe' | 'slide';

const picture = (id: number) => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  use.setAttribute('href', `#src-${id}`);
  svg.append(use);
  return svg;
};

export function initSwitcher(root: HTMLElement) {
  const $ = <T extends HTMLElement>(q: string) => root.querySelector<T>(q)!;
  const screens = { program: $('[data-pgm]'), preview: $('[data-pvw]') };
  const bar = $<HTMLInputElement>('[data-tbar]');
  const title = $('[data-title]');
  const dsk = $('[data-dsk]');
  const say = $('[data-say]');
  const keys = [...root.querySelectorAll<HTMLButtonElement>('[data-bus]')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  const on = { program: 1, preview: 2 };
  let style: Take = 'wipe'; // what the T-bar moves
  let incoming: SVGElement | null = null;
  let home = 0; // the end of travel the T-bar rests at
  let raf = 0;

  const paint = () => {
    for (const k of keys) k.setAttribute('aria-pressed', String(Number(k.dataset.src) === on[k.dataset.bus as keyof typeof on]));
  };
  const nameOf = (id: number) => keys[id - 1].textContent;
  const show = (bus: keyof typeof on, id: number) => {
    on[bus] = id;
    screens[bus].replaceChildren(picture(id));
    paint();
  };

  const move = (t: number) => {
    if (!incoming) screens.program.append((incoming = picture(on.preview)));
    const old = screens.program.firstElementChild as SVGElement;
    incoming.style.opacity = style === 'fade' ? String(t) : '1';
    incoming.style.clipPath = style === 'wipe' ? `inset(0 ${(1 - t) * 100}% 0 0)` : '';
    incoming.style.transform = style === 'slide' ? `translateX(${(1 - t) * 100}%)` : '';
    old.style.transform = style === 'slide' ? `translateX(${-t * 100}%)` : '';
  };
  const land = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    incoming = null;
    const { program, preview } = on;
    show('program', preview);
    show('preview', program);
    root.querySelectorAll('.held').forEach((k) => k.classList.remove('held'));
    say.textContent = `${nameOf(on.program)} is on Program.`;
  };
  const settle = () => { if (incoming) land(); };
  const rest = () => { home = home ? 0 : 100; bar.value = String(home); };

  const take = (kind: Take) => {
    if (incoming) { land(); rest(); return; }
    if (kind === 'cut') { land(); return; }
    style = kind;
    if (reduced.matches) { land(); return; }
    $(`[data-take="${kind}"]`).classList.add('held');
    const from = home;
    const start = performance.now();
    const step = (now: number) => {
      const x = Math.min(1, Math.max(0, (now - start) / 700));
      const t = x * x * (3 - 2 * x);
      move(t);
      bar.value = String(from ? 100 - t * 100 : t * 100);
      if (x < 1) raf = requestAnimationFrame(step);
      else { land(); home = from ? 0 : 100; }
    };
    raf = requestAnimationFrame(step);
  };

  const press = (bus: string, id: number) => {
    if (incoming) { settle(); rest(); }
    show(bus as keyof typeof on, id);
    say.textContent = `${nameOf(id)} is on ${bus === 'program' ? 'Program' : 'Preview'}.`;
  };
  const toggleTitle = () => {
    const off = title.toggleAttribute('data-off');
    dsk.setAttribute('aria-pressed', String(!off));
  };

  bar.addEventListener('input', () => {
    if (raf) { cancelAnimationFrame(raf); raf = 0; root.querySelectorAll('.held').forEach((k) => k.classList.remove('held')); }
    const t = Math.abs(Number(bar.value) - home) / 100;
    move(t);
    if (t >= 1) { land(); home = 100 - home; }
  });
  root.addEventListener('click', (e) => {
    const key = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (key?.dataset.bus) press(key.dataset.bus, Number(key.dataset.src));
    else if (key?.dataset.take) take(key.dataset.take as Take);
    else if (key === dsk) toggleTitle();
  });
  $('[data-panel]').addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    const k = e.key.toLowerCase();
    const hit = root.querySelector<HTMLElement>(`[data-take][aria-keyshortcuts="${CSS.escape(k)}"]`);
    if (/^[1-5]$/.test(k)) press('preview', Number(k));
    else if (hit) take(hit.dataset.take as Take);
    else if (k === 't') toggleTitle();
  });
}
