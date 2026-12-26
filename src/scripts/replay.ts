// One shot at goal in metres, seen by four pinhole cameras. x runs along the
// goal line, y out into the pitch, z up; the goal is 7.32 by 2.44.
type V = [number, number, number];
const LAST = 75; // three seconds at 25 frames a second
const CAMERAS: { eye: V; at: V; zoom: number }[] = [
  { eye: [30, 24, 15], at: [-0.2, 7.5, 0.6], zoom: 3 },
  { eye: [-1.5, -9, 4.2], at: [0.4, 9, 0.6], zoom: 1.15 },
  { eye: [-15, 5, 1.7], at: [0, 6, 1.1], zoom: 1.15 },
  { eye: [-4.5, 24, 3], at: [0.4, 0, 1.3], zoom: 1.75 },
];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V): V => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };
const mix = (a: number, b: number, t: number) => a + (b - a) * Math.min(1, Math.max(0, t));

const KICK = 22;
const IN = 52;
function ball(f: number): V {
  if (f < KICK) return [mix(-4.2, -2.6, f / KICK), mix(17.5, 16, f / KICK), 0.12];
  const t = (f - KICK) / (IN - KICK);
  if (t <= 1) return [-2.6 + 5.5 * t + 1.1 * Math.sin(Math.PI * t), 16 - 16.4 * t, 0.12 + 1.75 * t + 1.5 * Math.sin(Math.PI * t)];
  const s = Math.min(1, (f - IN) / 14);
  return [2.9 - 0.3 * s, -0.4 - 1.1 * Math.sin((s * Math.PI) / 1.6), Math.max(0.12, 1.87 * (1 - s * s))];
}

function draw(canvas: HTMLCanvasElement, cam: (typeof CAMERAS)[number], frame: number) {
  const c = canvas.getContext('2d')!;
  const { width: W, height: H } = canvas;
  const fwd = unit(sub(cam.at, cam.eye));
  const right = unit(cross(fwd, [0, 0, 1]));
  const up = cross(right, fwd);
  const see = (p: V): V => { const d = sub(p, cam.eye); return [dot(d, right), dot(d, up), dot(d, fwd)]; };
  const k = cam.zoom * W * 0.5;
  const flat = (v: V): [number, number] => [W / 2 + (v[0] / v[2]) * k, H / 2 - (v[1] / v[2]) * k];
  const near = 0.3;
  // Clips against the near plane, so ground behind the camera cannot wrap round.
  const poly = (pts: V[], fill: string) => {
    const seen = pts.map(see);
    const out: V[] = [];
    seen.forEach((a, i) => {
      const b = seen[(i + 1) % seen.length];
      if (a[2] >= near) out.push(a);
      if (a[2] >= near !== b[2] >= near) { const t = (near - a[2]) / (b[2] - a[2]); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, near]); }
    });
    if (out.length < 3) return;
    c.fillStyle = fill; c.beginPath(); out.forEach((v) => c.lineTo(...flat(v))); c.fill();
  };
  const line = (a: V, b: V, metres: number, colour: string) => {
    let p = see(a), q = see(b);
    if (p[2] < near && q[2] < near) return;
    if (p[2] < near) [p, q] = [q, p];
    if (q[2] < near) { const t = (near - q[2]) / (p[2] - q[2]); q = [q[0] + (p[0] - q[0]) * t, q[1] + (p[1] - q[1]) * t, near]; }
    c.strokeStyle = colour; c.lineCap = 'round'; c.lineWidth = Math.max(1, (metres * k * 2) / (p[2] + q[2]));
    c.beginPath(); c.moveTo(...flat(p)); c.lineTo(...flat(q)); c.stroke();
  };
  const dotAt = (p: V, r: number, colour: string) => {
    const v = see(p); if (v[2] < near) return;
    c.fillStyle = colour; c.beginPath(); c.arc(...flat(v), Math.max(1.5, (r * k) / v[2]), 0, 7); c.fill();
  };
  const spot = (x: number, y: number, r: number) => poly(Array.from({ length: 14 }, (_, i): V => [x + Math.cos((i / 14) * 6.283) * r, y + Math.sin((i / 14) * 6.283) * r, 0]), 'rgb(10 50 26 / 0.45)');

  c.fillStyle = '#24485a'; c.fillRect(0, 0, W, H);
  for (let i = -8; i < 12; i++) poly([[-60, i * 5.5, 0], [60, i * 5.5, 0], [60, (i + 1) * 5.5, 0], [-60, (i + 1) * 5.5, 0]], i % 2 ? '#2a8449' : '#2f9152');
  const wall = (a: V, b: V) => poly([a, b, [b[0], b[1], 1.1], [a[0], a[1], 1.1]], '#f4f4f0');
  if (cam.eye[1] > -5) wall([-60, -8, 0], [60, -8, 0]); else wall([-60, 58, 0], [60, 58, 0]);
  const w = '#f4f4f0';
  const box = (x: number, y: number) => { line([-x, 0, 0], [-x, y, 0], 0.12, w); line([-x, y, 0], [x, y, 0], 0.12, w); line([x, y, 0], [x, 0, 0], 0.12, w); };
  line([-40, 0, 0], [40, 0, 0], 0.12, w); box(9.16, 5.5); box(20.16, 16.5);

  const b = ball(frame);
  const G = 3.66, T = 2.44, D = -1.9;
  const goal = () => {
    const net = 'rgb(255 255 255 / 0.4)';
    for (let i = 0; i <= 12; i++) { const x = -G + (i * 2 * G) / 12; line([x, D, 0], [x, D, 1.9], 0.02, net); line([x, D, 1.9], [x, 0, T], 0.02, net); }
    for (let i = 0; i <= 5; i++) { const z = (i * 1.9) / 5; line([-G, D, z], [G, D, z], 0.02, net); for (const s of [-G, G]) line([s, D, z], [s, 0, (z * T) / 1.9], 0.02, net); }
    line([-G, 0, 0], [-G, 0, T], 0.14, '#fff'); line([G, 0, 0], [G, 0, T], 0.14, '#fff'); line([-G, 0, T], [G, 0, T], 0.14, '#fff');
  };
  const person = (x: number, y: number, shirt: string, lean: V, step: number) => {
    spot(x, y, 0.5);
    const hip: V = [x + lean[0] * 0.4, y + lean[1] * 0.4, 0.95 - lean[2] * 0.4];
    const neck: V = [x + lean[0], y + lean[1], 1.52 - lean[2]];
    line(hip, [x + step * 0.35, y - step * 0.5, 0.05], 0.17, '#e0ab80'); line(hip, [x - step * 0.3, y + step * 0.5, 0.05], 0.17, '#c78f62');
    line(hip, neck, 0.44, shirt);
    line(neck, [neck[0] + lean[0] * 0.7 + 0.42, neck[1] - step * 0.35, neck[2] - 0.35 + Math.abs(lean[0]) * 0.45], 0.13, shirt);
    line(neck, [neck[0] + lean[0] * 0.7 - 0.42, neck[1] + step * 0.35, neck[2] - 0.4 + Math.abs(lean[0]) * 0.5], 0.13, shirt);
    dotAt([neck[0] + lean[0] * 0.22, neck[1], neck[2] + 0.27], 0.15, '#d99d6c');
  };
  const dive = mix(0, 1, (frame - KICK - 9) / 18);
  const run = Math.min(frame, KICK + 6);
  const things: [V, () => void][] = [
    [[0, -0.8, 1], goal],
    [[0, 0.7, 1], () => person(dive * 1.7, 0.7, '#f0b429', [dive * 0.95, 0, dive * 0.55], 0.5)],
    [[3, 8, 1], () => person(mix(4.5, 2.6, frame / 40), mix(9.5, 8, frame / 40), '#f4f4f0', [-0.1, 0.1, 0], Math.sin(frame / 3) * 0.7)],
    [[-3, 17, 1], () => person(mix(-5.6, -2.9, run / (KICK + 6)), mix(20, 16.7, run / (KICK + 6)), '#e3241b', [0.1, -0.2, 0], frame < KICK + 6 ? Math.sin(frame / 2.4) : 0.4)],
    [b, () => { spot(b[0], b[1], 0.16); dotAt(b, 0.17, '#fff'); }],
  ];
  things.sort((m, n) => see(n[0])[2] - see(m[0])[2]).forEach(([, paint]) => paint());
}

export function initReplay(root: HTMLElement) {
  const canvases = [...root.querySelectorAll('canvas')];
  const jog = root.querySelector<HTMLInputElement>('[data-jog]')!;
  const play = root.querySelector<HTMLButtonElement>('[data-play]')!;
  const readout = root.querySelector('[data-frame]')!;
  let raf = 0;
  const paint = () => {
    const f = Number(jog.value);
    canvases.forEach((c, i) => draw(c, CAMERAS[i], f));
    readout.textContent = `Frame ${f}`;
  };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; play.textContent = 'Play at 50%'; };
  jog.addEventListener('input', () => { stop(); paint(); });
  play.addEventListener('click', () => {
    if (raf) { stop(); return; }
    const from = Number(jog.value) >= LAST ? 0 : Number(jog.value);
    const start = performance.now();
    play.textContent = 'Pause';
    const step = (now: number) => {
      const f = Math.min(LAST, from + Math.max(0, Math.floor(((now - start) / 1000) * 12.5)));
      if (f !== Number(jog.value)) { jog.value = String(f); paint(); }
      if (f >= LAST) stop(); else raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  });
  paint();
}
