/**
 * ============================================================================
 * POOLED 3D PARTICLE SYSTEM (Zero-GC InstancedMesh Bursts & Dice Sparks)
 * ============================================================================
 * Pre-allocates 120 GPU-instanced faceted sparkles with zero per-frame object
 * allocations for key discoveries, safe cracks, trap disarms, dice impacts,
 * and subtle pawn footstep dust puffs.
 */

import * as THREE from 'three';

const _axisY = new THREE.Vector3(0, 1, 0);
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3(1, 1, 1);
const _color = new THREE.Color();

interface ParticleSlot {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  baseScale: number;
  gravity: number;
  color: THREE.Color;
}

export class ParticleSystem {
  private mesh: THREE.InstancedMesh;
  private slots: ParticleSlot[] = [];
  private cursor = 0;

  constructor(scene: THREE.Scene, poolSize = 120) {
    const geo = new THREE.OctahedronGeometry(0.11, 0);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.22,
      metalness: 0.45,
      emissive: 0x3b2a08,
      emissiveIntensity: 0.55,
    });
    this.mesh = new THREE.InstancedMesh(geo, mat, poolSize);
    this.mesh.frustumCulled = false;

    for (let i = 0; i < poolSize; i++) {
      this.slots.push({
        active: false,
        pos: new THREE.Vector3(0, -10, 0),
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 1,
        baseScale: 1,
        gravity: 9.8,
        color: new THREE.Color(0xf59e0b),
      });
      _mat4.makeScale(0, 0, 0);
      this.mesh.setMatrixAt(i, _mat4);
      this.mesh.setColorAt(i, _color.setHex(0xf59e0b));
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    scene.add(this.mesh);
  }

  public spawnBurst(
    worldPos: THREE.Vector3,
    hexColor: number,
    count = 20,
    spread = 1.0,
  ): void {
    for (let i = 0; i < count; i++) {
      const slot = this.slots[this.cursor];
      this.cursor = (this.cursor + 1) % this.slots.length;
      slot.active = true;
      slot.pos.set(worldPos.x, worldPos.y + 0.65, worldPos.z);
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.45;
      const spd = (1.8 + Math.random() * 3.6) * spread;
      slot.vel.set(
        Math.cos(angle) * spd,
        (3.0 + Math.random() * 3.8) * spread,
        Math.sin(angle) * spd,
      );
      slot.life = 0;
      slot.maxLife = 0.52 + Math.random() * 0.45;
      slot.baseScale = 0.85 + Math.random() * 0.45;
      slot.gravity = 9.8;
      slot.color.setHex(hexColor);
    }
  }

  public spawnDiceSparks(trayWorldPos: THREE.Vector3): void {
    for (let i = 0; i < 8; i++) {
      const slot = this.slots[this.cursor];
      this.cursor = (this.cursor + 1) % this.slots.length;
      slot.active = true;
      slot.pos.set(
        trayWorldPos.x + (Math.random() - 0.5) * 1.4,
        trayWorldPos.y + 0.55,
        trayWorldPos.z + (Math.random() - 0.5) * 1.8,
      );
      const a = Math.random() * Math.PI * 2;
      const spd = 1.2 + Math.random() * 2.2;
      slot.vel.set(Math.cos(a) * spd, 2.2 + Math.random() * 2.2, Math.sin(a) * spd);
      slot.life = 0;
      slot.maxLife = 0.34 + Math.random() * 0.22;
      slot.baseScale = 0.55;
      slot.gravity = 9.0;
      slot.color.setHex(0xffe082);
    }
  }

  public spawnLandingPuff(worldPos: THREE.Vector3, hexColor = 0xf4efe4): void {
    for (let i = 0; i < 5; i++) {
      const slot = this.slots[this.cursor];
      this.cursor = (this.cursor + 1) % this.slots.length;
      slot.active = true;
      slot.pos.set(worldPos.x, worldPos.y + 0.08, worldPos.z);
      const a = (i / 5) * Math.PI * 2 + Math.random() * 0.5;
      slot.vel.set(Math.cos(a) * 1.15, 0.75 + Math.random() * 0.6, Math.sin(a) * 1.15);
      slot.life = 0;
      slot.maxLife = 0.26 + Math.random() * 0.14;
      slot.baseScale = 0.42;
      slot.gravity = 4.2;
      slot.color.setHex(hexColor);
    }
  }

  public update(dt: number): void {
    let dirty = false;
    for (let i = 0; i < this.slots.length; i++) {
      const p = this.slots[i];
      if (!p.active) continue;
      dirty = true;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        _mat4.makeScale(0, 0, 0);
        this.mesh.setMatrixAt(i, _mat4);
        continue;
      }
      p.vel.y -= p.gravity * dt;
      p.pos.addScaledVector(p.vel, dt);
      const s = Math.max(0.01, (1 - p.life / p.maxLife) * p.baseScale);
      _scale.set(s, s, s);
      _quat.setFromAxisAngle(_axisY, p.life * 7.0);
      _mat4.compose(p.pos, _quat, _scale);
      this.mesh.setMatrixAt(i, _mat4);
      this.mesh.setColorAt(i, p.color);
    }
    if (dirty) {
      this.mesh.instanceMatrix.needsUpdate = true;
      if (this.mesh.instanceColor) {
        this.mesh.instanceColor.needsUpdate = true;
      }
    }
  }

  public dispose(): void {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}
