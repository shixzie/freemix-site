import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// A performer: fixed-length limbs placed by two-bone IK from a few key points.
export interface Pose {
  hip: THREE.Vector3; chest: THREE.Vector3; head: THREE.Vector3;
  handL: THREE.Vector3; handR: THREE.Vector3; footL: THREE.Vector3; footR: THREE.Vector3;
  /** Direction the performer faces, as an angle around y. */
  yaw: number;
  /** Bends the knees forward instead of slightly forward; for sitting. */
  sit?: boolean;
}
export interface Outfit { skin: string; hair: string; top: string; legs: string; style: 'curls' | 'hat' | 'beanie' | 'long' }

const UP = new THREE.Vector3(0, 1, 0);
const [d, n, m, side, fwd] = Array.from({ length: 5 }, () => new THREE.Vector3());
const ARM = 0.3, FORE = 0.29, THIGH = 0.48, SHIN = 0.5;

export class Puppet extends THREE.Group {
  private part: Record<string, THREE.Mesh> = {};

  constructor(o: Outfit) {
    super();
    const mat = (c: string, roughness = 0.75) => new THREE.MeshStandardMaterial({ color: c, roughness });
    const skin = mat(o.skin, 0.6), top = mat(o.top, 0.55), legs = mat(o.legs, 0.8), hair = mat(o.hair, 0.5), shoe = mat('#17171a', 0.4);
    const capsule = (r: number, len: number) => new THREE.CapsuleGeometry(r, len, 5, 14);
    const add = (name: string, g: THREE.BufferGeometry, material: THREE.Material) => {
      const mesh = new THREE.Mesh(g, material);
      mesh.castShadow = true;
      this.part[name] = mesh;
      this.add(mesh);
    };
    const torso = capsule(0.165, 0.34); torso.scale(1.18, 1, 0.74);
    add('torso', torso, top);
    const pelvis = capsule(0.145, 0.06); pelvis.scale(1.15, 1, 0.85);
    add('pelvis', pelvis, legs);
    add('neck', capsule(0.055, 0.1), skin);
    const head = new THREE.SphereGeometry(0.118, 24, 18); head.scale(0.88, 1.16, 1);
    add('head', head, skin);
    // Dark glasses and a nose give the face a direction from any distance.
    const shades = new THREE.CylinderGeometry(0.112, 0.112, 0.048, 20, 1, true, -1.12, 2.24); shades.scale(0.94, 1, 1.06); shades.translate(0, 0.022, 0.003);
    add('shades', shades, new THREE.MeshPhysicalMaterial({ color: '#050506', roughness: 0.12, clearcoat: 1, side: THREE.DoubleSide }));
    const nose = new THREE.ConeGeometry(0.02, 0.055, 8); nose.rotateX(-0.35); nose.translate(0, -0.012, 0.12);
    add('nose', nose, skin);
    const cap = new THREE.SphereGeometry(0.126, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.5); cap.scale(0.95, 1.16, 1.05); cap.rotateX(-0.5); cap.translate(0, 0.022, -0.012);
    add('hair', cap, o.style === 'beanie' ? top : hair);
    if (o.style === 'curls') {
      const curls: THREE.BufferGeometry[] = [];
      for (let i = 0; i < 46; i++) {
        const u = i / 45, up = 1 - u * 1.45, turn = i * 2.4, r = Math.sqrt(Math.max(0, 1 - up * up));
        const x = Math.sin(turn) * r, z = Math.cos(turn) * r;
        if (z > 0.25 && up < 0.62) continue;
        const ball = new THREE.SphereGeometry(0.062 + (i % 3) * 0.008, 8, 6); ball.translate(x * 0.135, up * 0.15 + 0.03, z * 0.135 - 0.02); curls.push(ball);
      }
      add('extra', mergeGeometries(curls), hair);
    } else if (o.style === 'hat') {
      const brim = new THREE.CylinderGeometry(0.235, 0.24, 0.012, 32); brim.scale(0.92, 1, 1.06);
      const crown = new THREE.CylinderGeometry(0.105, 0.128, 0.125, 24); crown.translate(0, 0.06, 0);
      const hat = mergeGeometries([brim, crown]); hat.rotateX(-0.08); hat.translate(0, 0.088, -0.005);
      add('extra', hat, mat('#1a1413', 0.8));
    }
    if (o.style === 'long' || o.style === 'hat') {
      const fall = capsule(0.1, 0.24); fall.scale(1.12, 1, 0.5); fall.translate(0, -0.13, -0.075);
      add('fall', fall, hair);
    }
    for (const s of ['L', 'R']) {
      add(`arm${s}`, capsule(0.052, ARM - 0.03), top);
      add(`fore${s}`, capsule(0.041, FORE - 0.03), skin);
      add(`hand${s}`, new THREE.SphereGeometry(0.052, 12, 10), skin);
      add(`thigh${s}`, capsule(0.082, THIGH - 0.06), legs);
      add(`shin${s}`, capsule(0.06, SHIN - 0.05), legs);
      const foot = capsule(0.055, 0.15); foot.rotateX(Math.PI / 2); foot.translate(0, -0.02, 0.07);
      add(`foot${s}`, foot, shoe);
    }
  }

  private bone(name: string, a: THREE.Vector3, b: THREE.Vector3) {
    const p = this.part[name];
    p.position.addVectors(a, b).multiplyScalar(0.5);
    p.quaternion.setFromUnitVectors(UP, d.subVectors(b, a).normalize());
  }

  /** Places a two-part limb from a to c and returns where the far end lands. */
  private limb(first: string, second: string, a: THREE.Vector3, c: THREE.Vector3, l1: number, l2: number, pole: THREE.Vector3) {
    d.subVectors(c, a);
    const dist = Math.min(d.length(), (l1 + l2) * 0.995);
    d.normalize();
    const end = a.clone().addScaledVector(d, dist);
    const along = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist);
    n.copy(pole).addScaledVector(d, -pole.dot(d)).normalize();
    const joint = m.copy(a).addScaledVector(d, along).addScaledVector(n, Math.sqrt(Math.max(0, l1 * l1 - along * along))).clone();
    this.bone(first, a, joint);
    this.bone(second, joint, end);
    return end;
  }

  pose(p: Pose) {
    fwd.set(Math.sin(p.yaw), 0, Math.cos(p.yaw));
    side.set(Math.cos(p.yaw), 0, -Math.sin(p.yaw));
    const ahead = fwd.clone(), right = side.clone();
    const spine = p.chest.clone().sub(p.hip);
    const { torso, pelvis, neck, head, hair, fall, shades, nose, extra } = this.part;
    torso.position.copy(p.hip).addScaledVector(spine, 0.62);
    torso.quaternion.setFromUnitVectors(UP, spine.clone().normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(UP, p.yaw));
    pelvis.position.copy(p.hip); pelvis.rotation.set(0, p.yaw, 0);
    const shoulders = p.chest.clone().addScaledVector(spine, 0.12);
    neck.position.addVectors(shoulders, p.head).multiplyScalar(0.5);
    neck.quaternion.setFromUnitVectors(UP, p.head.clone().sub(shoulders).normalize());
    const lean = p.head.clone().sub(shoulders).normalize();
    for (const h of [head, hair, fall, shades, nose, extra]) {
      if (!h) continue;
      h.position.copy(p.head);
      h.quaternion.setFromUnitVectors(UP, lean).multiply(new THREE.Quaternion().setFromAxisAngle(UP, p.yaw));
    }
    for (const [s, k] of [['L', 1], ['R', -1]] as const) {
      const shoulder = shoulders.clone().addScaledVector(right, 0.2 * k);
      const elbow = right.clone().multiplyScalar(0.7 * k).add(new THREE.Vector3(0, -0.8, 0)).addScaledVector(ahead, -0.5);
      this.part[`hand${s}`].position.copy(this.limb(`arm${s}`, `fore${s}`, shoulder, s === 'L' ? p.handL : p.handR, ARM, FORE, elbow));
      const joint = p.hip.clone().addScaledVector(right, 0.1 * k);
      const knee = ahead.clone().addScaledVector(right, 0.25 * k).add(new THREE.Vector3(0, p.sit ? 0.6 : 0, 0));
      const foot = this.part[`foot${s}`];
      foot.position.copy(this.limb(`thigh${s}`, `shin${s}`, joint, s === 'L' ? p.footL : p.footR, THIGH, SHIN, knee));
      foot.rotation.set(0, p.yaw + 0.25 * k, 0);
    }
  }
}
