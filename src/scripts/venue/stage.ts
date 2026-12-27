import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { World, type Moment, type Shot } from './world';

const TILE_W = 384, TILE_H = 216, SKEW = Math.tan((8 * Math.PI) / 180);

/** Draws the venue: one big picture, and the five small ones on the camera buttons. */
export class Stage {
  world: World;
  private renderer: THREE.WebGLRenderer;
  private camera = new THREE.PerspectiveCamera(40, 1, 0.1, 140);
  private small = new THREE.PerspectiveCamera(40, TILE_W / TILE_H, 0.1, 140);
  private composer: EffectComposer; private bloom: UnrealBloomPass;
  private feeds: THREE.WebGLRenderTarget[];
  private flat = new THREE.Scene(); private flatCamera = new THREE.OrthographicCamera(0, 1, 0, 1, -1, 1); private quads: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>[];
  private at = new THREE.Vector3(0, 6, 26); private look = new THREE.Vector3(0, 4, 0); private fov = 44; private shift = 0; private lift = 0;
  private turn = 0; private level = 0; private slow = 0; private w = 1; private h = 1;
  private readonly ratios: number[];

  constructor(private canvas: HTMLCanvasElement) {
    const small = Math.min(innerWidth, innerHeight) < 600, dpr = Math.min(devicePixelRatio, small ? 1.75 : 1.5);
    this.ratios = [dpr, Math.min(dpr, 1.15), 0.85, 0.65];
    this.renderer = new THREE.WebGLRenderer({ canvas, powerPreference: 'high-performance' });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.shadowMap.enabled = !small;
    this.world = new World(small ? 'low' : 'high');
    this.composer = new EffectComposer(this.renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: small ? 0 : 4 }));
    this.composer.addPass(new RenderPass(this.world.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.55, 0.6, 0.8);
    this.composer.addPass(this.bloom); this.composer.addPass(new OutputPass());

    this.feeds = Array.from({ length: 5 }, () => new THREE.WebGLRenderTarget(TILE_W, TILE_H, { type: THREE.HalfFloatType, samples: 2 }));
    this.world.screens.forEach((m) => { m.map = this.feeds[1].texture; m.color.set('#fff'); });
    this.quads = this.feeds.map((feed) => {
      const quad = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
        depthTest: false, depthWrite: false, uniforms: { uMap: { value: feed.texture }, uBox: { value: new THREE.Vector4() } },
        vertexShader: `uniform vec4 uBox; varying vec2 vUv; void main(){ vUv = vec2(uv.x, uv.y);
          vec2 p = uBox.xy + vec2(uv.x * uBox.z, (1. - uv.y) * uBox.w); p.x += (uv.y - .5) * uBox.w * ${SKEW.toFixed(5)};
          gl_Position = projectionMatrix * vec4(p, 0., 1.); }`,
        fragmentShader: `uniform sampler2D uMap; uniform vec4 uBox; varying vec2 vUv; void main(){ vec2 u = (vUv - .5) * .97; u.x *= min(1., uBox.z / uBox.w * .5625); u += .5; vec3 c = texture2D(uMap, u).rgb;
          c = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14); gl_FragColor = vec4(pow(clamp(c, 0., 1.), vec3(1. / 2.2)), 1.); }`,
      }));
      quad.frustumCulled = false; this.flat.add(quad);
      return quad;
    });
    this.resize();
  }

  resize() {
    this.w = this.canvas.clientWidth; this.h = this.canvas.clientHeight;
    const ratio = this.ratios[this.level];
    this.renderer.setPixelRatio(ratio); this.renderer.setSize(this.w, this.h, false);
    this.composer.setPixelRatio(ratio); this.composer.setSize(this.w, this.h);
    this.bloom.setSize((this.w * ratio) / 2, (this.h * ratio) / 2);
    this.flatCamera.right = this.w; this.flatCamera.top = 0; this.flatCamera.bottom = this.h; this.flatCamera.updateProjectionMatrix();
  }

  /** Lowers the resolution when frames take too long. Returns false when even the lowest is too slow. */
  pace(ms: number) {
    this.slow = this.slow * 0.94 + ms * 0.06;
    if (this.slow < 27) return true;
    if (this.level === this.ratios.length - 1) return this.slow < 85;
    this.level++; this.slow = 16; this.bloom.enabled = this.level < 3; this.resize();
    return true;
  }

  /** `glide` is how far the camera moves toward the shot in this frame; 1 is a cut. `shift` and `lift` move the picture aside or up for text. */
  draw(moment: Moment, shot: Shot, glide: number, shift: number, lift: number, tiles: HTMLElement[] | undefined, all = false) {
    const { world, renderer, camera } = this;
    world.update(moment);
    // One small picture for each frame is enough: each runs at a fifth of the rate.
    if (tiles || this.turn % 4 === 0) for (const i of all ? [0, 1, 2, 3, 4] : [tiles ? this.turn % 5 : 1]) {
      const s = world.shot(i, moment.time);
      this.small.position.copy(s.pos); this.small.lookAt(s.look); this.small.fov = s.fov; this.small.updateProjectionMatrix();
      world.screens.forEach((m) => { m.visible = i !== 1; });
      renderer.setRenderTarget(this.feeds[i]); renderer.render(world.scene, this.small); renderer.setRenderTarget(null);
      world.screens.forEach((m) => { m.visible = true; });
    }
    this.turn++;

    this.at.lerp(shot.pos, glide); this.look.lerp(shot.look, glide); this.fov += (shot.fov - this.fov) * glide; this.shift += (shift - this.shift) * Math.max(glide, 0.08);
    this.lift += (lift - this.lift) * Math.max(glide, 0.08);
    const aspect = this.w / this.h;
    camera.aspect = aspect;
    camera.fov = (Math.atan(Math.tan((this.fov * Math.PI) / 360) * Math.min(1.75, Math.max(1, 1.35 / aspect))) * 360) / Math.PI;
    camera.position.copy(this.at); camera.lookAt(this.look);
    camera.setViewOffset(this.w, this.h, -this.shift * this.w, this.lift * this.h, this.w, this.h);
    this.composer.render();

    if (!tiles) return;
    tiles.forEach((el, i) => {
      const r = el.getBoundingClientRect(), slant = r.height * SKEW;
      this.quads[i].material.uniforms.uBox.value.set(r.left + slant / 2, r.top, r.width - slant, r.height);
    });
    renderer.autoClear = false; renderer.render(this.flat, this.flatCamera); renderer.autoClear = true;
  }
}
