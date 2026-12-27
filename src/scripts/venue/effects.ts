import * as THREE from 'three';

const noise = /* glsl */ `
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }`;

/** Light shafts through haze: one open cone for each fixture. */
export function makeBeams(count: number, length: number) {
  const cone = new THREE.CylinderGeometry(0.07, 1, 1, 28, 1, true);
  cone.translate(0, -0.5, 0);
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uPower: { value: 1 } },
    vertexShader: /* glsl */ `
      varying float vAlong; varying vec3 vN; varying vec3 vV; varying vec3 vColor; varying vec3 vW;
      void main(){
        vAlong = -position.y;
        vec4 w = instanceMatrix * vec4(position, 1.);
        vW = w.xyz;
        vN = normalize(mat3(instanceMatrix) * vec3(normal.x, 0., normal.z));
        vV = normalize(cameraPosition - w.xyz);
        vColor = instanceColor;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uPower; varying float vAlong; varying vec3 vN, vV, vColor, vW;
      ${noise}
      void main(){
        float edge = pow(abs(dot(normalize(vN), vV)), 2.2);
        float fall = pow(1. - vAlong, 1.7) + .05 * (1. - vAlong);
        float smoke = .62 + .55 * vnoise(vW.xy * .55 + vec2(uTime * .22, vW.z * .4 - uTime * .1));
        float near = smoothstep(.4, 3., distance(cameraPosition, vW));
        gl_FragColor = vec4(vColor * edge * fall * smoke * near * uPower * .62, 1.);
      }`,
  });
  const mesh = new THREE.InstancedMesh(cone, material, count);
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3);
  mesh.frustumCulled = false;
  mesh.userData.length = length;
  return mesh;
}

/** The LED wall. Patterns follow the beat; the pixel grid shows up close. */
export function makeWall(width: number, height: number) {
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uBeat: { value: 0 }, uTime: { value: 0 }, uMode: { value: 0 }, uPower: { value: 1 }, uSize: { value: new THREE.Vector2(width, height) },
      uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uC: { value: new THREE.Color() },
    },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: /* glsl */ `
      uniform float uBeat, uTime, uMode, uPower; uniform vec2 uSize; uniform vec3 uA, uB, uC; varying vec2 vUv;
      ${noise}
      void main(){
        vec2 cells = uSize * 9.;
        vec2 id = floor(vUv * cells), f = fract(vUv * cells) - .5;
        vec2 p = ((id + .5) / cells - .5) * uSize / uSize.y;
        float kick = exp(-3.5 * fract(uBeat));
        vec3 col = vec3(0.);
        if (uMode < .5) {            // a sun behind the band, cut by slats
          float r = length(p - vec2(0., -.06));
          float disc = smoothstep(.42 + .03 * kick, .4 + .03 * kick, r);
          float slats = step(.0, sin((p.y * 58.) - uTime * 1.6) + p.y * 3.4 + .7);
          float ring = smoothstep(.02, .0, abs(r - .5 - .5 * fract(uBeat * .25))) * (1. - fract(uBeat * .25));
          col = disc * slats * mix(uA, uB, smoothstep(-.4, .35, p.y)) + ring * uA + uA * .05 * (1. - r);
        } else if (uMode < 1.5) {    // columns that jump like a meter
          float c = floor(p.x * 13.);
          float h = .1 + .72 * vnoise(vec2(c * 1.7, floor(uBeat * 2.) * .9)) * (.55 + .45 * kick);
          float bar = step(abs(p.y), h * .5) * step(.16, fract(p.x * 13.));
          col = bar * mix(uC, uB, abs(p.y) * 2.2) + uC * .04;
        } else {                     // wide diagonal blades
          float s = p.x * 1.5 + p.y * sign(p.x) * 1.1;
          float blade = smoothstep(.46, .5, fract(abs(s) * 1.9 - uBeat * .5));
          col = blade * mix(uA, uC, smoothstep(0., 1.1, abs(p.x))) * (.5 + .5 * kick) + uC * .03;
        }
        float dot = smoothstep(.5, .24, length(f));
        gl_FragColor = vec4(col * mix(.62, dot * 1.5, .7) * uPower, 1.);
      }`,
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
}

/** The audience. Bodies bounce in the vertex shader; the stage lights their edges. */
export function makeCrowd(count: number, rand: () => number) {
  const parts: [THREE.BufferGeometry, number][] = [];
  const body = new THREE.LatheGeometry([[0.1, 0], [0.12, 0.45], [0.17, 0.86], [0.145, 1.05], [0.19, 1.3], [0.185, 1.4], [0.1, 1.47], [0.05, 1.51], [0.048, 1.6]].map(([x, y]) => new THREE.Vector2(x, y)), 10); body.scale(1.18, 1, 0.7); parts.push([body, 0]);
  const head = new THREE.SphereGeometry(0.115, 10, 8); head.scale(0.9, 1.15, 1); head.translate(0, 1.64, 0); parts.push([head, 0]);
  for (const s of [-1, 1]) {
    const arm = new THREE.CapsuleGeometry(0.045, 0.52, 2, 6); arm.translate(0, 0.28, 0); arm.rotateZ(-0.22 * s); arm.translate(0.24 * s, 1.36, 0); parts.push([arm, s]);
  }
  const pos: number[] = [], nor: number[] = [], arm: number[] = [];
  for (const [g, side] of parts) {
    const flat = g.toNonIndexed();
    pos.push(...flat.attributes.position.array); nor.push(...flat.attributes.normal.array);
    for (let i = 0; i < flat.attributes.position.count; i++) arm.push(side);
  }
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geometry.setAttribute('aArm', new THREE.Float32BufferAttribute(arm, 1));
  const at = new Float32Array(count * 4), trait = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const z = 5 + Math.pow(rand(), 0.85) * 33;
    at.set([(rand() - 0.5) * (22 + z * 0.55), 0, z, 0.9 + rand() * 0.18], i * 4);
    trait.set([rand(), rand(), rand()], i * 3); // timing, how keen, shade
  }
  geometry.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4));
  geometry.setAttribute('aTrait', new THREE.InstancedBufferAttribute(trait, 3));
  geometry.instanceCount = count;
  const material = new THREE.ShaderMaterial({
    uniforms: { uBeat: { value: 0 }, uHype: { value: 0.4 }, uColor: { value: new THREE.Color() }, uHaze: { value: new THREE.Color() }, uLight: { value: 1 } },
    vertexShader: /* glsl */ `
      attribute float aArm; attribute vec4 aAt; attribute vec3 aTrait;
      uniform float uBeat, uHype; varying vec3 vN, vW; varying float vShade;
      void main(){
        vec3 p = position;
        float keen = smoothstep(1. - uHype, 1.15 - uHype, aTrait.y);
        float bounce = abs(sin((uBeat + aTrait.x * .16) * 3.14159));
        if (aArm != 0.) {
          float up = keen * step(.25, fract(aTrait.x * 7. + aArm * .31));
          p.y = mix(1.05 + (p.y - 1.36) * -.62, p.y + .06 * bounce, up);
          p.x += up * .1 * sin(uBeat * 3.14159 * .5 + aTrait.x * 3.);
          p.z -= (1. - up) * .06;
        }
        p.y += bounce * (.02 + .13 * keen);
        p *= aAt.w;
        float t = (aTrait.z - .5) * .9; mat2 r = mat2(cos(t), -sin(t), sin(t), cos(t));
        p.xz = r * p.xz; vec3 n = normal; n.xz = r * n.xz;
        vN = n; vW = p + aAt.xyz; vShade = aTrait.z;
        gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor, uHaze; uniform float uLight; varying vec3 vN, vW; varying float vShade;
      void main(){
        vec3 n = normalize(vN), v = normalize(cameraPosition - vW), l = normalize(vec3(-vW.x * .4, 5.5, -3. - vW.z));
        float rim = pow(1. - max(dot(n, v), 0.), 2.4) * max(dot(n, l) + .45, 0.);
        float lit = max(dot(n, l), 0.);
        float far = 1. / (1. + vW.z * vW.z * .0045);
        vec3 cloth = mix(vec3(.5, .55, .7), vec3(1., .85, .7), fract(vShade * 7.)) * (.12 + .88 * fract(vShade * 13.));
        vec3 col = vec3(.006 + .01 * vShade) + uColor * (rim * 1.4 + lit * .22 * cloth) * far * uLight;
        col = mix(uHaze * .55, col, exp(-distance(cameraPosition, vW) * .028));
        gl_FragColor = vec4(col, 1.);
      }`,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  return mesh;
}

/** Phones held up in the crowd. */
export function makePhones(count: number, rand: () => number) {
  const at = new Float32Array(count * 3), seed = new Float32Array(count);
  for (let i = 0; i < count; i++) { const z = 6 + rand() * 31; at.set([(rand() - 0.5) * (20 + z * 0.55), 1.8 + rand() * 0.35, z], i * 3); seed[i] = rand(); }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(at, 3)); geometry.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: { value: 0 }, uScale: { value: 900 } },
    vertexShader: `attribute float aSeed; uniform float uTime, uScale; varying float vOn; void main(){ vec3 p = position; p.x += .12 * sin(uTime * 1.6 + aSeed * 9.); p.y += .05 * sin(uTime * 3.1 + aSeed * 30.);
      vec4 m = viewMatrix * vec4(p, 1.); vOn = .35 + .65 * step(.45, fract(aSeed * 11. + uTime * .04)); gl_PointSize = min(uScale * .07 / -m.z, 14.); gl_Position = projectionMatrix * m; }`,
    fragmentShader: 'varying float vOn; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(.95, .97, 1.) * smoothstep(.5, .05, d) * vOn * 1.3, 1.); }',
  });
  return new THREE.Points(geometry, material);
}

/** Paper from two cannons. The whole flight is a function of the seconds since the burst. */
export function makeConfetti(count: number, rand: () => number) {
  const quad = new THREE.PlaneGeometry(0.075, 0.13);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.index = quad.index; geometry.attributes.position = quad.attributes.position; geometry.attributes.normal = quad.attributes.normal;
  const from = new Float32Array(count * 3), speed = new Float32Array(count * 3), seed = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const s = i % 2 ? 1 : -1, power = 9 + rand() * 13;
    from.set([s * 7.4, 1.3, 1.6], i * 3);
    speed.set([-s * power * (0.12 + rand() * 0.62), power, (rand() - 0.25) * power * 0.55], i * 3);
    seed.set([rand(), rand(), rand()], i * 3);
  }
  geometry.setAttribute('aFrom', new THREE.InstancedBufferAttribute(from, 3));
  geometry.setAttribute('aSpeed', new THREE.InstancedBufferAttribute(speed, 3));
  geometry.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 3));
  geometry.instanceCount = count;
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { uAge: { value: -1 }, uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() } },
    vertexShader: /* glsl */ `
      attribute vec3 aFrom, aSpeed, aSeed; uniform float uAge; varying vec3 vN, vSeed;
      mat3 rot(vec3 a, float t){ a = normalize(a); float s = sin(t), c = cos(t), o = 1. - c;
        return mat3(o*a.x*a.x+c, o*a.x*a.y-a.z*s, o*a.z*a.x+a.y*s, o*a.x*a.y+a.z*s, o*a.y*a.y+c, o*a.y*a.z-a.x*s, o*a.z*a.x-a.y*s, o*a.y*a.z+a.x*s, o*a.z*a.z+c); }
      void main(){
        float t = max(uAge - aSeed.x * .12, 0.), k = 1.5 + aSeed.y, d = (1. - exp(-k * t)) / k;
        vec3 at = aFrom + aSpeed * d; at.y -= (t - d) * (1.1 + aSeed.z * .8);
        at.x += sin(t * 2. + aSeed.y * 20.) * .35 * min(t * .5, 1.); at.y = max(at.y, .02);
        mat3 r = rot(aSeed - .5, t * (5. + aSeed.z * 9.) + aSeed.x * 6.);
        float on = step(0., uAge) * step(uAge, 9.) * step(.001, t);
        vN = r * normal; vSeed = aSeed;
        gl_Position = projectionMatrix * viewMatrix * vec4(at + r * position * on, 1.);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uA, uB; varying vec3 vN, vSeed;
      void main(){ vec3 c = vSeed.x < .4 ? uA : vSeed.x < .7 ? uB : vec3(1., .96, .9);
        gl_FragColor = vec4(c * (.16 + .85 * abs(dot(normalize(vN), normalize(vec3(.3, .8, .5))))), 1.); }`,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  return mesh;
}

/** Flame jets along the front of the stage. */
export function makeFlames(xs: number[], y: number, z: number) {
  const card = new THREE.PlaneGeometry(1.7, 5.2); card.translate(0, 2.6, 0);
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { uAge: { value: -1 }, uTime: { value: 0 } },
    vertexShader: `varying vec2 vUv; varying float vId; void main(){ vUv = uv; vec4 o = instanceMatrix * vec4(0., 0., 0., 1.); vId = o.x;
      vec2 side = normalize(vec2(cameraPosition.z - o.z, o.x - cameraPosition.x));
      gl_Position = projectionMatrix * viewMatrix * vec4(o.x + side.x * position.x, o.y + position.y, o.z + side.y * position.x, 1.); }`,
    fragmentShader: /* glsl */ `
      uniform float uAge, uTime; varying vec2 vUv; varying float vId; ${noise}
      void main(){
        float up = smoothstep(0., .16, uAge) * (1. - smoothstep(.45, 1.05, uAge));
        if (up <= 0.) discard;
        vec2 p = vec2((vUv.x - .5) * 2., vUv.y);
        float n = vnoise(vec2(p.x * 3. + vId, p.y * 5. - uTime * 9.)) + .5 * vnoise(vec2(p.x * 7., p.y * 11. - uTime * 15.));
        p.x += (n - .75) * .55 * p.y;
        float w = mix(.1, .52, pow(p.y, .7)) * (1. - pow(p.y / max(up, .01), 3.));
        float body = smoothstep(w, w * .15, abs(p.x)) * smoothstep(up, up * .55, p.y + n * .16);
        gl_FragColor = vec4(mix(vec3(1.6, .34, .04), vec3(2.6, 1.7, .7), body * (1. - p.y)) * body * 1.3, 1.);
      }`,
  });
  const mesh = new THREE.InstancedMesh(card, material, xs.length);
  xs.forEach((x, i) => mesh.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, y, z)));
  mesh.frustumCulled = false;
  return mesh;
}
