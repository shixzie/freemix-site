import * as THREE from 'three';
import { makeBeams, makeConfetti, makeCrowd, makeFlames, makePhones, makeWall } from './effects';
import { LOOKS } from './looks';
import { Puppet } from './puppet';

import { BPM } from './tempo';
const STAGE = 1.25; // height of the deck
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const lerp = THREE.MathUtils.lerp;

/** Every value the show can have at one moment. The world is a pure function of it. */
export interface Moment {
  time: number;
  /** When the last flames and confetti went off. */
  burst: number;
  /** Who has the light: 0 singer, 1 guitar, 2 drums, 3 the crowd. */
  star: number;
  beams: number; wall: number; crowd: number; hype: number;
}

export interface Shot { pos: THREE.Vector3; look: THREE.Vector3; fov: number }

/** Same numbers on every visit. */
function seeded(seed: number) {
  return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
}

export class World {
  scene = new THREE.Scene();
  private beams; private wall; private crowd; private phones; private confetti; private flames; private mirror;
  private band: Record<'singer' | 'guitar' | 'bass' | 'drums', Puppet>;
  private guitar = this.makeGuitar('#c8281c'); private bass = this.makeGuitar('#e9e2d2', 1.18);
  private sticks: THREE.Mesh[] = [];
  private cymbals: THREE.Mesh[] = [];
  private kick!: THREE.Mesh;
  private key; private backs: THREE.SpotLight[] = []; private front; private flash;
  private lenses: THREE.InstancedMesh;
  private fixtures: { at: THREE.Vector3; up: boolean; k: number }[] = [];
  private color = LOOKS[0]; private a = new THREE.Color(); private b = new THREE.Color(); private c = new THREE.Color(); private haze = new THREE.Color();
  /** Pictures for the two side screens. */
  screens: THREE.MeshBasicMaterial[] = [];

  constructor(quality: 'high' | 'low') {
    const rand = seeded(7), high = quality === 'high', { scene } = this;
    scene.fog = new THREE.FogExp2('#000', 0.02);
    const std = (color: string, roughness = 0.6, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
    const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = scene) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      mesh.position.set(x, y, z); mesh.receiveShadow = true; parent.add(mesh);
      return mesh;
    };

    // Ground, deck and risers. The deck lets a mirrored wall shine through, which reads as gloss.
    const black = std('#0b0b0d', 0.85), metal = std('#26272b', 0.4, 0.8);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), std('#0a0a0b', 0.9)); ground.rotation.x = -Math.PI / 2; scene.add(ground);
    const deck = std('#15151a', 0.28, 0.2); deck.transparent = true; deck.opacity = 0.9;
    box(20, 0.08, 10, deck, 0, STAGE - 0.04, -3);
    box(20, STAGE - 0.1, 0.1, black, 0, STAGE / 2 - 0.05, 1.95);
    box(5, 0.55, 3.2, std('#141418', 0.45, 0.2), 0, STAGE + 0.275, -4.6).castShadow = true;

    this.wall = makeWall(17, 7.4); this.wall.position.set(0, STAGE + 4.1, -7.6); scene.add(this.wall);
    this.mirror = new THREE.Mesh(this.wall.geometry, this.wall.material); this.mirror.position.set(0, STAGE - 4.1, -7.6); this.mirror.scale.y = -1; this.mirror.material.side = THREE.DoubleSide; scene.add(this.mirror);

    // Side screens show a camera, as at any big concert.
    for (const s of [-1, 1]) {
      const m = new THREE.MeshBasicMaterial({ color: '#777' });
      this.screens.push(m);
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 3.5), m); screen.position.set(s * 16.4, 6.2, -4.4); screen.rotation.y = -s * 0.32; scene.add(screen);
      const frame = box(6.5, 3.8, 0.18, black, s * 16.4, 6.2, -4.56); frame.rotation.y = -s * 0.32;
    }

    // Trusses, towers and hanging speakers.
    const truss = (x1: number, x2: number, y: number, z: number) => {
      const tube = (a: THREE.Vector3, b: THREE.Vector3, r: number) => {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 6), metal);
        m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(v(0, 1, 0), b.clone().sub(a).normalize()); scene.add(m);
      };
      for (const [dy, dz] of [[0, 0], [0.45, 0], [0, 0.45], [0.45, 0.45]]) tube(v(x1, y + dy, z + dz), v(x2, y + dy, z + dz), 0.035);
      for (let x = x1; x < x2 - 0.1; x += 0.9) { tube(v(x, y, z + 0.45), v(x + 0.45, y + 0.45, z + 0.45), 0.018); tube(v(x + 0.45, y + 0.45, z + 0.45), v(x + 0.9, y, z + 0.45), 0.018); }
    };
    truss(-10.8, 10.8, 10.2, -6.6); truss(-10.8, 10.8, 9.6, 0.6);
    for (const s of [-1, 1]) {
      box(0.5, 10.4, 0.5, metal, s * 10.6, 5.2, 0.8); box(0.5, 10.8, 0.5, metal, s * 10.6, 5.4, -6.4);
      for (let i = 0; i < 9; i++) { const c = box(1.25, 0.36, 0.7, black, s * 11.9, 9.2 - i * 0.4, 1.5 - i * i * 0.012); c.rotation.x = 0.04 * i; }
      for (let i = 0; i < 3; i++) box(1.2, 1, 1, black, s * (8.3 + (i % 2) * 1.3), 0.5 + Math.floor(i / 2), 2.6);
    }
    for (let i = 0; i < 26; i++) box(0.94, 1.1, 0.06, metal, -13 + i * 1.04, 0.55, 4.1); // the crowd barrier

    // Fixtures: two rows above, one row on the deck.
    for (let i = 0; i < 9; i++) this.fixtures.push({ at: v(-9.2 + i * 2.3, 10.1, -6.3), up: false, k: i / 8 });
    for (let i = 0; i < 7; i++) this.fixtures.push({ at: v(-9 + i * 3, 9.5, 0.8), up: false, k: i / 6 });
    for (let i = 0; i < 8; i++) this.fixtures.push({ at: v(-8.4 + i * 2.4, STAGE + 0.25, -7), up: true, k: i / 7 });
    this.beams = makeBeams(this.fixtures.length, 17); scene.add(this.beams);
    this.lenses = new THREE.InstancedMesh(new THREE.SphereGeometry(0.15, 12, 10), new THREE.MeshBasicMaterial({ toneMapped: false }), this.fixtures.length);
    this.fixtures.forEach((f, i) => {
      this.lenses.setMatrixAt(i, new THREE.Matrix4().makeTranslation(f.at.x, f.at.y, f.at.z)); this.lenses.setColorAt(i, new THREE.Color());
      box(0.42, 0.42, 0.42, black, f.at.x, f.at.y + (f.up ? -0.12 : 0.24), f.at.z);
    });
    scene.add(this.lenses);

    // The band.
    const skins = ['#8d5a3c', '#d9a27c', '#c48a63', '#5a3a28'];
    this.band = {
      singer: new Puppet({ skin: skins[0], hair: '#120d0b', top: '#b9b2a4', legs: '#17181c', style: 'curls' }),
      guitar: new Puppet({ skin: skins[1], hair: '#3a2013', top: '#1c1d24', legs: '#23262e', style: 'hat' }),
      bass: new Puppet({ skin: skins[3], hair: '#0c0a09', top: '#5e1512', legs: '#121317', style: 'beanie' }),
      drums: new Puppet({ skin: skins[2], hair: '#1b1410', top: '#202126', legs: '#1a1b20', style: 'long' }),
    };
    scene.add(...Object.values(this.band), this.guitar, this.bass);
    this.makeStand(); this.makeDrums(std, box);
    for (const [x, z] of [[-6.6, -3.6], [-5.1, -3.9], [5.1, -3.9], [6.6, -3.6]]) { box(1.25, 0.95, 0.6, std('#141416', 0.7), x, STAGE + 0.475, z); box(1.25, 0.95, 0.55, std('#18181b', 0.75), x, STAGE + 1.44, z - 0.03); box(1.1, 0.03, 0.02, std('#8d8f96', 0.3, 1), x, STAGE + 1.82, z + 0.26); }
    for (const x of [-4.2, -1.1, 1.1, 4.2]) { const w = box(0.8, 0.34, 0.5, std('#121214', 0.7), x, STAGE + 0.15, 1.35); w.rotation.x = -0.5; }

    // Light on people: one white key on the star, coloured light from behind.
    scene.add(new THREE.HemisphereLight('#43485a', '#0b0709', 0.5));
    this.key = new THREE.SpotLight('#fff0dc', 165, 40, 0.115, 0.55, 1.6); this.key.position.set(-3.5, 10.5, 15); scene.add(this.key, this.key.target);
    if (high) { this.key.castShadow = true; this.key.shadow.mapSize.set(1024, 1024); this.key.shadow.camera.near = 6; this.key.shadow.bias = -0.0006; }
    for (const s of [-1, 0, 1]) { const l = new THREE.SpotLight('#fff', 420, 34, 0.75, 0.7, 1.5); l.position.set(s * 7, 10.2, -7.2); l.target.position.set(s * 2.5, STAGE, 1); scene.add(l, l.target); this.backs.push(l); }
    this.front = new THREE.SpotLight('#fff', 90, 40, 0.5, 1, 1.4); this.front.position.set(7, 8, 13); this.front.target.position.set(0, STAGE + 1, -3); scene.add(this.front, this.front.target);
    this.flash = new THREE.PointLight('#ff9040', 0, 40, 1.4); this.flash.position.set(0, STAGE + 2.4, 2.2); scene.add(this.flash);

    this.crowd = makeCrowd(high ? 2600 : 1100, rand); this.phones = makePhones(high ? 220 : 110, rand); scene.add(this.crowd, this.phones);
    this.confetti = makeConfetti(high ? 1500 : 600, rand); scene.add(this.confetti);
    this.flames = makeFlames([-8.4, -5.6, 5.6, 8.4], STAGE, 1.5); scene.add(this.flames);
    const { a, b, c, haze } = LOOKS[0];
    this.a.set(a); this.b.set(b); this.c.set(c); this.haze.set(haze);
  }

  setLook(i: number) { this.color = LOOKS[i]; }

  private makeGuitar(color: string, long = 1) {
    const g = new THREE.Group();
    const paint = new THREE.MeshPhysicalMaterial({ color, roughness: 0.25, clearcoat: 1 });
    const wood = new THREE.MeshStandardMaterial({ color: '#4a2d1b', roughness: 0.5 }), steel = new THREE.MeshStandardMaterial({ color: '#d5d7dc', roughness: 0.25, metalness: 1 });
    const s = new THREE.Shape();
    s.moveTo(-0.27, 0.02); s.bezierCurveTo(-0.3, 0.2, -0.12, 0.2, -0.04, 0.14); s.bezierCurveTo(0.03, 0.12, 0.1, 0.23, 0.21, 0.2); s.bezierCurveTo(0.17, 0.12, 0.15, 0.08, 0.14, 0.035);
    s.lineTo(0.14, -0.035); s.bezierCurveTo(0.17, -0.08, 0.18, -0.1, 0.15, -0.16); s.bezierCurveTo(0.06, -0.19, 0.03, -0.12, -0.05, -0.15); s.bezierCurveTo(-0.14, -0.21, -0.3, -0.18, -0.27, 0.02);
    const body = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3 }), paint);
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.6 * long, 0.052, 0.026), wood); neck.position.set(0.12 + 0.3 * long, 0, 0.042);
    const headstock = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.085, 0.024), paint); headstock.position.set(0.17 + 0.6 * long, 0.012, 0.036);
    g.add(body, neck, headstock);
    for (const x of [-0.12, 0.03]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.085, 0.02), steel); p.position.set(x, 0, 0.056); g.add(p); }
    g.traverse((o) => { o.castShadow = true; });
    return g;
  }

  private makeStand() {
    const m = new THREE.MeshStandardMaterial({ color: '#8b8e96', roughness: 0.3, metalness: 1 });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.5, 8), m); pole.position.set(0.02, STAGE + 0.75, 0.52);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.03, 24), m); base.position.set(0.02, STAGE + 0.015, 0.52);
    const mic = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.12, 4, 10), new THREE.MeshStandardMaterial({ color: '#222', roughness: 0.5 })); mic.position.set(0.02, STAGE + 1.53, 0.47); mic.rotation.x = 1.2;
    this.scene.add(pole, base, mic);
  }

  private makeDrums(std: (c: string, r?: number, m?: number) => THREE.MeshStandardMaterial, box: (...a: any[]) => THREE.Mesh) {
    const y = STAGE + 0.55, z = -4.4, shell = new THREE.MeshPhysicalMaterial({ color: '#b3170f', roughness: 0.3, clearcoat: 1 }), skin = std('#e9e6df', 0.55), rim = std('#c9ccd2', 0.25, 1), brass = std('#d6a544', 0.28, 1);
    const drum = (r: number, h: number, x: number, dy: number, dz: number, tilt = 0) => {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 32), shell));
      for (const s of [-1, 1]) { const head = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.96, r * 0.96, 0.01, 32), skin); head.position.y = s * (h / 2 + 0.004); const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.013, 8, 32), rim); ring.rotation.x = Math.PI / 2; ring.position.y = s * h / 2; g.add(head, ring); }
      g.position.set(x, y + dy, z + dz); g.rotation.x = tilt; g.traverse((o) => { o.castShadow = true; });
      this.scene.add(g);
      return g;
    };
    this.kick = drum(0.31, 0.44, 0, 0.31, 0.42, Math.PI / 2) as unknown as THREE.Mesh;
    drum(0.17, 0.2, -0.2, 0.83, 0.32, 0.35); drum(0.18, 0.22, 0.22, 0.83, 0.32, 0.35); drum(0.23, 0.4, -0.68, 0.36, 0.02); drum(0.19, 0.15, 0.42, 0.62, 0.02, 0.08);
    for (const [r, x, dy, dz] of [[0.27, -0.82, 1.3, 0.36], [0.29, 0.86, 1.32, 0.38], [0.2, 0.78, 0.86, 0.06]]) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.02, r, 0.035, 32), brass); c.position.set(x, y + dy, z + dz); c.castShadow = true; this.scene.add(c); this.cymbals.push(c);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, dy, 6), rim); pole.position.set(x, y + dy / 2, z + dz); this.scene.add(pole);
    }
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.08, 20), std('#111')); seat.position.set(0.05, y + 0.5, z - 0.5); this.scene.add(seat);
    for (let i = 0; i < 2; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.011, 0.4, 6), std('#d9b98a')); this.scene.add(s); this.sticks.push(s); }
  }

  /** The five cameras, which drift a little as if somebody holds them. */
  shot(i: number, t: number): Shot {
    const s = Math.sin(t * 0.31), c = Math.cos(t * 0.23), h = Math.sin(t * 1.7) * 0.012;
    switch (i) {
      case 1: return { pos: v(1.35 + s * 0.3, STAGE + 1.45 + h, 3.9), look: v(-0.02, STAGE + 1.42 + h, 0.1), fov: 27 };
      case 2: return { pos: v(-5.35 + c * 0.25, STAGE + 0.62 + h, 2.55), look: v(-3.05, STAGE + 1.22, -1.1), fov: 34 };
      case 3: return { pos: v(2.35 + s * 0.2, STAGE + 2.35 + h, -2.1), look: v(-0.1, STAGE + 1.35, -4.7), fov: 36 };
      case 4: return { pos: v(-1.5 + s * 0.4, STAGE + 1.95 + h, -3.2), look: v(1.2, STAGE + 0.55, 9), fov: 46 };
      case 0: return { pos: v(s * 1.8, 4.4 + c * 0.35, 21), look: v(0, 4.1, -3), fov: 40 };
      default: throw new Error(`No camera ${i}`);
    }
  }

  update(m: Moment) {
    const t = m.time, beat = (t * BPM) / 60, kick = Math.exp(-4 * (beat % 1)), age = t - m.burst;
    const look = this.color;
    for (const [target, hex] of [[this.a, look.a], [this.b, look.b], [this.c, look.c], [this.haze, look.haze]] as const) target.lerp(new THREE.Color(hex), 0.16);
    (this.scene.fog as THREE.FogExp2).color.copy(this.haze).multiplyScalar(0.55);
    this.scene.background = (this.scene.fog as THREE.FogExp2).color;

    this.moveBand(t, beat, age);
    this.moveLights(t, beat, kick, age, m);

    const w = this.wall.material.uniforms;
    w.uBeat.value = beat; w.uTime.value = t; w.uMode.value = LOOKS.indexOf(look); w.uPower.value = m.wall * 0.95;
    w.uA.value.copy(this.a); w.uB.value.copy(this.b); w.uC.value.copy(this.c);
    const c = this.crowd.material.uniforms;
    c.uBeat.value = beat; c.uHype.value = Math.min(1, m.hype + (age >= 0 && age < 5 ? 0.45 : 0)); c.uColor.value.copy(this.a).lerp(this.b, 0.3); c.uHaze.value.copy(this.haze);
    c.uLight.value = (0.4 + 0.6 * m.beams) * (0.75 + 0.35 * kick) + m.crowd * 1.3 + (m.star === 3 ? 0.9 : 0);
    this.phones.material.uniforms.uTime.value = t;
    const p = this.confetti.material.uniforms;
    p.uAge.value = age; p.uA.value.copy(this.a); p.uB.value.copy(this.b); this.confetti.visible = age >= 0 && age < 9;
    this.flames.material.uniforms.uAge.value = age; this.flames.material.uniforms.uTime.value = t; this.flames.visible = age >= 0 && age < 1.1;
    this.flash.intensity = age >= 0 && age < 1.1 ? 46 * Math.sin(Math.min(1, age / 1.1) * Math.PI) : 0;
  }

  /** Height of the jump that follows every burst. */
  private jump(age: number, late = 0) {
    const x = (age - 0.06 - late) / 0.72;
    return x > 0 && x < 1 ? 4 * x * (1 - x) : 0;
  }

  private moveBand(t: number, beat: number, age: number) {
    const bob = Math.abs(Math.sin(beat * Math.PI)) * 0.035, sway = Math.sin(beat * Math.PI * 0.5), Y = STAGE;
    // Singer: one hand on the microphone, the other works the room.
    {
      const j = this.jump(age, 0.05) * 0.42, up = Math.max(j * 2.2, 0.5 + 0.5 * Math.sin(beat * Math.PI * 0.25)), x = 0.05 * sway, y = Y + j;
      this.band.singer.pose({
        yaw: 0.08 * sway, hip: v(x, y + 0.95 - bob, 0.02), chest: v(x * 1.5, y + 1.32 - bob, 0.06), head: v(0.02 + x * 0.7, y + 1.62 - bob, 0.2),
        handR: v(0.0, y + 1.47 - bob * 0.4, 0.43), handL: v(lerp(0.42, 0.52, up), y + lerp(1.05, 1.95, up) - bob, lerp(0.3, 0.12, up)),
        footL: v(0.2, y + 0.07, 0.02 - j * 0.6), footR: v(-0.2, y + 0.07, 0.1 - j * 0.3),
      });
    }
    this.moveGuitarist(this.band.guitar, this.guitar, -3.05, -1.05, 0.38, beat, bob, this.jump(age), 1);
    this.moveGuitarist(this.band.bass, this.bass, 3.1, -1.2, -0.3, beat * 0.5, bob, this.jump(age, 0.1) * 0.75, 1.2);
    // Drummer: eighths on the hi-hat, snare on two and four, crashes on a burst.
    {
      const y = Y + 0.55, z = -4.9, hit = (p: number) => Math.pow(Math.max(0, Math.cos(p * Math.PI * 2)), 3);
      const hat = hit(beat * 2), snare = Math.pow(Math.max(0, Math.cos(((beat % 2) - 1) * Math.PI)), 6), crash = this.jump(age, -0.2);
      const handR = v(lerp(0.5, 0.62, crash), y + lerp(1.12 - hat * 0.13, 1.62, crash), z + 0.36), handL = v(lerp(0.16, -0.5, crash), y + lerp(1.16 - snare * 0.32, 1.66, crash), z + 0.4);
      const nod = 0.02 * Math.cos(beat * Math.PI * 2);
      this.band.drums.pose({
        yaw: 0, sit: true, hip: v(0.05, y + 0.66, z), chest: v(0.05, y + 1.02 - nod * 0.5, z + 0.05), head: v(0.05, y + 1.33 - nod, z + 0.12 + nod),
        handL: handR, handR: handL, footL: v(0.3, y + 0.07, z + 0.52), footR: v(-0.12, y + 0.07, z + 0.55),
      });
      [[handR, v(0.76, y + 0.9, z + 0.62)], [handL, v(0.3, y + 0.72, z + 0.62)]].forEach(([h, to], i) => {
        const dir = to.clone().sub(h); dir.y = lerp(dir.y, 0.1, i ? 1 - snare : 0.4 - 0.4 * hat); dir.normalize();
        this.sticks[i].position.copy(h).addScaledVector(dir, 0.14); this.sticks[i].quaternion.setFromUnitVectors(v(0, 1, 0), dir);
      });
      this.cymbals.forEach((c, i) => { c.rotation.set(0.16 + Math.sin(t * 11 + i) * (0.02 + 0.16 * crash), 0, Math.cos(t * 9 + i) * 0.03); });
      const k = 1 + 0.03 * Math.exp(-6 * (beat % 1)); this.kick.scale.set(k, 1, k);
    }
  }

  private moveGuitarist(p: Puppet, g: THREE.Group, x: number, z: number, yaw: number, beat: number, bob: number, jump: number, long: number) {
    const h = jump * 0.78, y = STAGE + h, sin = Math.sin(yaw), cos = Math.cos(yaw), lean = 0.06 + 0.05 * Math.sin(beat * Math.PI) - jump * 0.14;
    const at = (side: number, up: number, ahead: number) => v(x + side * cos + ahead * sin, y + up, z - side * sin + ahead * cos);
    const strum = Math.sin(beat * Math.PI * 4) * 0.06;
    const tilt = 0.32 + jump * 0.3;
    p.pose({
      yaw, hip: at(0, 0.93 - bob, 0), chest: at(0.02, 1.3 - bob, lean), head: at(0.05, 1.6 - bob * 1.4 - Math.abs(Math.sin(beat * Math.PI)) * 0.03, lean * 2.1),
      handR: at(-0.14, 1.02 - bob + strum, 0.27 + lean), handL: at(0.14 + 0.36 * long * Math.cos(tilt), 1.04 - bob + 0.42 * long * Math.sin(tilt), 0.27 + lean * 0.8),
      footL: at(0.24 + jump * 0.12, 0.07 + jump * 0.12, 0.1 - jump * 0.34), footR: at(-0.24 - jump * 0.1, 0.07 + jump * 0.3, -0.06 - jump * 0.42),
    });
    g.position.copy(at(-0.03, 1.03 - bob, 0.2 + lean)); g.rotation.set(0, yaw, 0); g.rotateZ(tilt); g.rotateX(-0.12);
  }

  private moveLights(t: number, beat: number, kick: number, age: number, m: Moment) {
    const star = [v(0, STAGE + 1.2, 0.1), v(-3.05, STAGE + 1.2, -1), v(0, STAGE + 1.5, -4.8), v(0, 1, 11)][m.star];
    this.key.target.position.lerp(star, 0.14); this.key.angle = lerp(this.key.angle, m.star === 3 ? 0.4 : 0.115, 0.1);
    this.backs.forEach((l, i) => { l.color.copy(i === 1 ? this.b : this.a); l.intensity = (62 + 60 * kick) * m.beams + 14; });
    this.front.color.copy(this.c).lerp(this.b, 0.35); this.front.intensity = 22 + 60 * m.beams;

    const matrix = new THREE.Matrix4(), q = new THREE.Quaternion(), dir = v(0, 0, 0), color = new THREE.Color(), size = v(0, 0, 0), L = this.beams.userData.length;
    const mode = LOOKS.indexOf(this.color), burst = age >= 0 && age < 2.5 ? 1 - age / 2.5 : 0;
    this.fixtures.forEach((f, i) => {
      const s = f.k * 2 - 1, wave = Math.sin(beat * Math.PI * 0.25 + f.k * Math.PI * (mode === 1 ? 2 : 1));
      if (f.up) dir.set(s * (0.65 + 0.35 * wave), 1, 0.35 + 0.25 * Math.cos(beat * Math.PI * 0.25));
      else if (mode === 0) dir.set(s * 0.55 * (1 + 0.6 * wave), -1, 0.5 + 0.28 * wave);
      else if (mode === 1) dir.set(-s * 0.85 + wave * 0.25, -1, 0.75);
      else dir.set((i % 2 ? 0.55 : -0.55) * (0.6 + wave * 0.5), -1, 0.62 + 0.2 * wave);
      q.setFromUnitVectors(v(0, -1, 0), dir.normalize());
      const chase = mode === 2 ? (Math.floor(beat) % 2 === i % 2 ? 1 : 0.18) : 0.55 + 0.45 * Math.max(kick, wave);
      const power = m.beams * chase + burst * 0.9;
      size.set(1.15, L, 1.15); matrix.compose(f.at, q, size); this.beams.setMatrixAt(i, matrix);
      color.copy(f.up ? this.c : i % 3 === 1 ? this.b : this.a).multiplyScalar(power); this.beams.setColorAt(i, color);
      this.lenses.setColorAt(i, color.lerp(new THREE.Color('#fff'), 0.4).multiplyScalar(0.2 + power * 3.2));
    });
    this.beams.instanceMatrix.needsUpdate = true; this.beams.instanceColor!.needsUpdate = true; this.lenses.instanceColor!.needsUpdate = true;
    this.beams.material.uniforms.uTime.value = t;
  }
}
