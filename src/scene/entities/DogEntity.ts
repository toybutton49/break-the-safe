/**
 * ============================================================================
 * 3D ENTITY: SECURITY DOG NPC (Guard Hound + Optic Scanner + Scent Aura)
 * ============================================================================
 * Composite 12-part sculpted security hound miniature featuring:
 *  - Weighted burgundy/brass kennel pedestal
 *  - Articulated chest & muscular haunches, 4 tapered legs with paws
 *  - Studded crimson collar + brass tag, sculpted snout, pointed ears
 *  - Emissive crimson-rose optic scanner visor
 *  - Animated alert tail + dual pulsing floor scent-detection rings!
 */

import * as THREE from 'three';
import { HoundSkinId } from '../../game/types';
import { addContactShadow, createFloorGlowDisc } from './shared';

export interface DogEntityHandle {
  group: THREE.Group;
  headGroup: THREE.Group;
  tail: THREE.Mesh;
  scentAura: THREE.Group;
  scentRingOuter: THREE.Mesh;
  eyeMat: THREE.MeshStandardMaterial;
  scannerHex: number;
}

export function createDogEntity(
  shadowTex: THREE.Texture,
  glowTex: THREE.Texture,
  skin: HoundSkinId = 'classic_doberman',
): DogEntityHandle {
  const group = new THREE.Group();
  group.scale.setScalar(1.24);
  addContactShadow(group, shadowTex, 0.6, 0.52);

  const palette =
    skin === 'arctic_husky'
      ? {
          chassis: 0xe6edf5,
          belly: 0xcbd5e1,
          trim: 0x8f1535,
          eye: 0xf43f5e,
          ring: 0x9f1239,
          metal: 0.22,
        }
      : skin === 'clockwork_brass'
        ? {
            chassis: 0xd4a34a,
            belly: 0x8f6622,
            trim: 0x7c1030,
            eye: 0xff3b2f,
            ring: 0xa61e34,
            metal: 0.86,
          }
        : {
            chassis: 0x26201d,
            belly: 0x473428,
            trim: 0x9f1239,
            eye: 0xff335c,
            ring: 0x9f1239,
            metal: 0.4,
          };

  const chassisMat = new THREE.MeshPhysicalMaterial({
    color: palette.chassis,
    roughness: skin === 'clockwork_brass' ? 0.18 : 0.36,
    metalness: palette.metal,
    clearcoat: 0.42,
    clearcoatRoughness: 0.22,
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    color: palette.belly,
    roughness: 0.48,
    metalness: palette.metal * 0.8,
  });
  const trimMat = new THREE.MeshPhysicalMaterial({
    color: palette.trim,
    roughness: 0.2,
    metalness: 0.85,
    clearcoat: 0.5,
  });
  const brassMat = new THREE.MeshPhysicalMaterial({
    color: 0xd9ad4e,
    roughness: 0.16,
    metalness: 0.94,
    clearcoat: 0.45,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: palette.eye,
    emissive: palette.eye,
    emissiveIntensity: 1.5,
    roughness: 0.12,
  });

  // 1. Kennel pedestal
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.44, 0.48, 0.11, 18),
    trimMat,
  );
  base.position.y = 0.055;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  // 2. Muscular torso + tapered haunches
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.3, 0.42), chassisMat);
  chest.position.set(0, 0.49, 0.12);
  chest.castShadow = true;
  group.add(chest);

  const rear = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.24, 0.34), bellyMat);
  rear.position.set(0, 0.46, -0.18);
  rear.castShadow = true;
  group.add(rear);

  // 3. 4 tapered legs + paws
  const legGeo = new THREE.CylinderGeometry(0.05, 0.038, 0.36, 8);
  const pawGeo = new THREE.BoxGeometry(0.085, 0.045, 0.12);
  const legCoords: [number, number][] = [
    [-0.125, 0.23],
    [0.125, 0.23],
    [-0.115, -0.23],
    [0.115, -0.23],
  ];
  for (const [lx, lz] of legCoords) {
    const leg = new THREE.Mesh(legGeo, chassisMat);
    leg.position.set(lx, 0.26, lz);
    group.add(leg);
    const paw = new THREE.Mesh(pawGeo, bellyMat);
    paw.position.set(lx, 0.12, lz + 0.02);
    group.add(paw);
  }

  // 4. Studded collar & brass ID tag
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.17, 0.04, 8, 18),
    trimMat,
  );
  collar.position.set(0, 0.56, 0.31);
  group.add(collar);

  const tag = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.015, 12), brassMat);
  tag.rotation.x = Math.PI / 2;
  tag.position.set(0, 0.44, 0.39);
  group.add(tag);

  // 5. Articulated Head, Snout, Ears & Emissive Optic Scanner
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.65, 0.38);
  group.add(headGroup);

  const cranium = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.23, 0.26), chassisMat);
  cranium.castShadow = true;
  headGroup.add(cranium);

  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.12, 0.19), bellyMat);
  snout.position.set(0, -0.04, 0.18);
  headGroup.add(snout);

  const nose = new THREE.Mesh(
    new THREE.SphereGeometry(0.038, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.15 }),
  );
  nose.position.set(0, -0.01, 0.275);
  headGroup.add(nose);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.068, 0.085), eyeMat);
  visor.position.set(0, 0.04, 0.115);
  headGroup.add(visor);

  const earGeo = new THREE.ConeGeometry(0.056, 0.17, 4);
  const earL = new THREE.Mesh(earGeo, trimMat);
  earL.position.set(-0.085, 0.18, -0.04);
  earL.rotation.z = 0.12;
  headGroup.add(earL);

  const earR = earL.clone();
  earR.position.x = 0.085;
  earR.rotation.z = -0.12;
  headGroup.add(earR);

  // 6. Alert tail
  const tail = new THREE.Mesh(
    new THREE.CylinderGeometry(0.026, 0.04, 0.28, 6),
    trimMat,
  );
  tail.position.set(0, 0.6, -0.4);
  tail.rotation.x = -0.68;
  group.add(tail);

  // 7. Dual Pulsing Floor Scent Detection Aura
  const scentAura = new THREE.Group();
  group.add(scentAura);

  const scentRingOuter = new THREE.Mesh(
    new THREE.RingGeometry(1.12, 1.27, 36),
    new THREE.MeshBasicMaterial({
      color: palette.ring,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  scentRingOuter.rotation.x = -Math.PI / 2;
  scentRingOuter.position.y = 0.036;
  scentAura.add(scentRingOuter);

  const scentFloorGlow = createFloorGlowDisc(glowTex, 1.5, palette.eye, 0.36);
  scentAura.add(scentFloorGlow);

  return {
    group,
    headGroup,
    tail,
    scentAura,
    scentRingOuter,
    eyeMat,
    scannerHex: palette.eye,
  };
}

/** Animates the Security Dog's alert sniff, tail wag, optic glow, and scent pulse. */
export function animateDogEntity(
  handle: DogEntityHandle,
  awake: boolean,
  elapsed: number,
): void {
  handle.scentAura.visible = awake;
  handle.eyeMat.emissiveIntensity = awake ? 1.65 + Math.sin(elapsed * 6.0) * 0.45 : 0.2;
  if (awake) {
    handle.headGroup.rotation.y = Math.sin(elapsed * 2.8) * 0.18;
    handle.tail.rotation.z = Math.sin(elapsed * 11.0) * 0.26;
    const pulse = 1 + Math.sin(elapsed * 3.6) * 0.08;
    handle.scentRingOuter.scale.set(pulse, pulse, 1);
    handle.scentAura.rotation.y = -elapsed * 0.6;
  } else {
    handle.headGroup.rotation.y = 0;
    handle.tail.rotation.z = 0;
  }
}
