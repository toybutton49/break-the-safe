/**
 * ============================================================================
 * 3D ENTITY: BOOBY TRAP PROPS (8 Classic Animated Vault Room Traps)
 * ============================================================================
 * Builds distinct multi-part 3D props inside revealed Vault Rooms and drives
 * subtle per-frame live animations (pulsing lasers, flickering flames,
 * rotating radar dish, buzzing killer bees, shimmering glass display, etc.).
 */

import * as THREE from 'three';
import { BoobyTrapType } from '../../game/types';

export function createBoobyTrapEntity(trap: BoobyTrapType): THREE.Group {
  const group = new THREE.Group();
  group.scale.setScalar(1.24);
  group.userData.trapType = trap;

  const darkMetal = new THREE.MeshStandardMaterial({
    color: 0x1e242e,
    roughness: 0.44,
    metalness: 0.76,
  });
  const brass = new THREE.MeshStandardMaterial({
    color: 0xd4a446,
    roughness: 0.22,
    metalness: 0.88,
  });

  if (trap === 'laser_web') {
    const laserMat = new THREE.MeshStandardMaterial({
      color: 0xff2a3c,
      emissive: 0xff1e2d,
      emissiveIntensity: 1.8,
      roughness: 0.15,
    });
    const postGeo = new THREE.CylinderGeometry(0.045, 0.055, 0.6, 10);
    const corners: [number, number][] = [
      [-0.42, -0.42],
      [0.42, -0.42],
      [0.42, 0.42],
      [-0.42, 0.42],
    ];
    for (const [cx, cz] of corners) {
      const post = new THREE.Mesh(postGeo, darkMetal);
      post.position.set(cx, 0.3, cz);
      post.castShadow = true;
      group.add(post);
      const emitter = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), laserMat);
      emitter.position.set(cx, 0.6, cz);
      group.add(emitter);
    }
    const beamsGroup = new THREE.Group();
    beamsGroup.name = 'animPart';
    for (let i = 0; i < 4; i++) {
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.18, 6), laserMat);
      beam.rotation.z = Math.PI / 2;
      beam.rotation.y = i % 2 === 0 ? Math.PI / 4 : -Math.PI / 4;
      beam.position.y = 0.14 + i * 0.14;
      beamsGroup.add(beam);
    }
    group.add(beamsGroup);
  } else if (trap === 'heavy_weight') {
    const iron = new THREE.MeshStandardMaterial({
      color: 0x262930,
      roughness: 0.58,
      metalness: 0.82,
    });
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.45, 0.08, 12), brass);
    plinth.position.y = 0.04;
    group.add(plinth);
    const block = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.39, 0.48, 8), iron);
    block.position.y = 0.28;
    block.castShadow = true;
    group.add(block);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.034, 8, 16), brass);
    ring.position.y = 0.58;
    group.add(ring);
  } else if (trap === 'glass_case') {
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.38,
      roughness: 0.08,
      metalness: 0.15,
      clearcoat: 1.0,
      depthWrite: false,
    });
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.14, 0.66), darkMetal);
    plinth.position.y = 0.07;
    group.add(plinth);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.04, 0.68), brass);
    trim.position.y = 0.15;
    group.add(trim);
    const cube = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.54, 0.56), glassMat);
    cube.position.y = 0.44;
    group.add(cube);
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.16),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.8,
        roughness: 0.12,
        metalness: 0.7,
      }),
    );
    gem.position.y = 0.38;
    gem.name = 'animPart';
    group.add(gem);
  } else if (trap === 'ring_of_fire') {
    const flameMat = new THREE.MeshStandardMaterial({
      color: 0xff7b1a,
      emissive: 0xf97316,
      emissiveIntensity: 1.65,
      roughness: 0.25,
    });
    const innerFlameMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: 1.8,
      roughness: 0.2,
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.062, 10, 24), darkMetal);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.07;
    group.add(ring);

    const flameRing = new THREE.Group();
    flameRing.name = 'animPart';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.32, 7), flameMat);
      flame.position.set(Math.cos(a) * 0.38, 0.26, Math.sin(a) * 0.38);
      flameRing.add(flame);
      const core = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.18, 6), innerFlameMat);
      core.position.set(Math.cos(a) * 0.38, 0.2, Math.sin(a) * 0.38);
      flameRing.add(core);
    }
    group.add(flameRing);
  } else if (trap === 'poison_gas') {
    const gasMat = new THREE.MeshStandardMaterial({
      color: 0x84cc16,
      emissive: 0x4d7c0f,
      emissiveIntensity: 0.9,
      roughness: 0.32,
    });
    const fumeMat = new THREE.MeshStandardMaterial({
      color: 0xbef264,
      emissive: 0x65a30d,
      emissiveIntensity: 0.9,
      transparent: true,
      opacity: 0.55,
      roughness: 0.6,
    });
    for (const dx of [-0.17, 0.17]) {
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.45, 14), gasMat);
      tank.position.set(dx, 0.225, 0);
      tank.castShadow = true;
      group.add(tank);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.095, 0.09, 10), brass);
      cap.position.set(dx, 0.49, 0);
      group.add(cap);
    }
    const fumes = new THREE.Group();
    fumes.name = 'animPart';
    for (let i = 0; i < 3; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.08 + i * 0.025, 10, 8), fumeMat);
      puff.position.set((i - 1) * 0.14, 0.62 + i * 0.08, (i % 2 === 0 ? 1 : -1) * 0.06);
      fumes.add(puff);
    }
    group.add(fumes);
  } else if (trap === 'heat_sensor') {
    const hotMat = new THREE.MeshStandardMaterial({
      color: 0xfb923c,
      emissive: 0xea580c,
      emissiveIntensity: 1.4,
      roughness: 0.22,
    });
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.17, 0.35, 12), darkMetal);
    stand.position.y = 0.175;
    group.add(stand);

    const head = new THREE.Group();
    head.position.y = 0.42;
    head.name = 'animPart';
    const dish = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.6),
      brass,
    );
    dish.rotation.x = Math.PI * 0.72;
    head.add(dish);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), hotMat);
    core.position.set(0, 0.02, 0.04);
    head.add(core);
    group.add(head);
  } else if (trap === 'barbed_wire') {
    const wireMat = new THREE.MeshStandardMaterial({
      color: 0xa8b5c5,
      roughness: 0.28,
      metalness: 0.88,
    });
    for (let i = 0; i < 4; i++) {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.03, 8, 20), wireMat);
      coil.position.set((i - 1.5) * 0.16, 0.25, 0);
      coil.rotation.y = 0.52;
      coil.castShadow = true;
      group.add(coil);
    }
  } else {
    // Killer Bees: Suspended golden hive + orbiting animated bee drones
    const hiveMat = new THREE.MeshStandardMaterial({
      color: 0xeab308,
      roughness: 0.42,
      metalness: 0.35,
    });
    const hive = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24), hiveMat);
    hive.position.y = 0.32;
    hive.castShadow = true;
    group.add(hive);
    const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.032, 6, 16), darkMetal);
    stripe.rotation.x = Math.PI / 2;
    stripe.position.y = 0.32;
    group.add(stripe);

    const swarm = new THREE.Group();
    swarm.name = 'animPart';
    swarm.position.y = 0.46;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const bee = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), hiveMat);
      bee.position.set(Math.cos(a) * 0.34, Math.sin(a * 2) * 0.08, Math.sin(a) * 0.34);
      swarm.add(bee);
    }
    group.add(swarm);
  }

  return group;
}

/** Drives subtle per-frame live animation on revealed 3D Booby Traps. */
export function animateBoobyTrapEntity(group: THREE.Group, elapsed: number): void {
  const part = group.getObjectByName('animPart');
  if (!part) return;
  const trap = group.userData.trapType as BoobyTrapType | undefined;

  if (trap === 'heat_sensor' || trap === 'killer_bees') {
    part.rotation.y = elapsed * (trap === 'killer_bees' ? 3.2 : 1.6);
  } else if (trap === 'glass_case') {
    part.rotation.y = elapsed * 1.4;
    part.position.y = 0.38 + Math.sin(elapsed * 2.6) * 0.04;
  } else if (trap === 'ring_of_fire') {
    const flick = 0.94 + Math.sin(elapsed * 14.0) * 0.08;
    part.scale.set(1, flick, 1);
  } else if (trap === 'poison_gas') {
    part.position.y = Math.sin(elapsed * 2.4) * 0.06;
    part.rotation.y = elapsed * 0.7;
  } else if (trap === 'laser_web') {
    part.position.y = Math.sin(elapsed * 5.0) * 0.015;
  }
}
