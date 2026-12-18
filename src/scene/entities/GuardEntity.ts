/**
 * ============================================================================
 * 3D ENTITY: PATROL GUARD NPC (Officer Miniature + Volumetric Flashlight)
 * ============================================================================
 * Composite 12-part Patrol Guard miniature featuring:
 *  - Weighted crimson/obsidian officer pedestal
 *  - Tailored uniform tunic, leather Sam Browne belt, brass shoulder epaulettes,
 *    sculpted gold star shield badge, peaked officer cap & glossy visor
 *  - Heavy brass flashlight with emissive bulb lens
 *  - Dual-layer translucent volumetric flashlight beam cone + soft projected
 *    floor spotlight pool that sweeps dynamically while patrolling!
 */

import * as THREE from 'three';
import { GuardSkinId } from '../../game/types';
import { addContactShadow, createFloorGlowDisc } from './shared';

export interface GuardEntityHandle {
  group: THREE.Group;
  flashlightPivot: THREE.Group;
  beam: THREE.Group;
  floorSpot: THREE.Mesh;
  bulbMat: THREE.MeshStandardMaterial;
  beamHex: number;
}

export function createGuardEntity(
  shadowTex: THREE.Texture,
  glowTex: THREE.Texture,
  skin: GuardSkinId = 'security_blue',
): GuardEntityHandle {
  const group = new THREE.Group();
  group.scale.setScalar(1.24);
  addContactShadow(group, shadowTex, 0.62, 0.56);

  const palette =
    skin === 'tactical_crimson'
      ? {
          base: 0x1a1d24,
          uniform: 0xa61e1e,
          trim: 0xf5c242,
          skin: 0xdeb896,
          beam: 0xffb4a8,
          metal: 0.24,
        }
      : skin === 'gilded_warden'
        ? {
            base: 0x16191f,
            uniform: 0xc49038,
            trim: 0xfef08a,
            skin: 0x9e7128,
            beam: 0xffe58a,
            metal: 0.84,
          }
        : {
            base: 0x8f1d18,
            uniform: 0x1d293b,
            trim: 0xf5b841,
            skin: 0xdeb896,
            beam: 0xfff0b3,
            metal: 0.18,
          };

  const baseMat = new THREE.MeshPhysicalMaterial({
    color: palette.base,
    roughness: 0.28,
    metalness: 0.72,
    clearcoat: 0.42,
    clearcoatRoughness: 0.22,
  });
  const uniformMat = new THREE.MeshPhysicalMaterial({
    color: palette.uniform,
    roughness: skin === 'gilded_warden' ? 0.2 : 0.56,
    metalness: palette.metal,
    clearcoat: skin === 'gilded_warden' ? 0.5 : 0.14,
  });
  const brassMat = new THREE.MeshPhysicalMaterial({
    color: palette.trim,
    roughness: 0.16,
    metalness: 0.94,
    clearcoat: 0.45,
  });
  const leatherMat = new THREE.MeshPhysicalMaterial({
    color: 0x14161b,
    roughness: 0.28,
    metalness: 0.22,
    clearcoat: 0.65,
    clearcoatRoughness: 0.18,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: palette.skin,
    roughness: skin === 'gilded_warden' ? 0.22 : 0.54,
    metalness: skin === 'gilded_warden' ? 0.85 : 0.04,
  });

  // 1. Stepped officer pedestal
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.48, 0.14, 18),
    baseMat,
  );
  base.position.y = 0.07;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  const baseTrim = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.036, 8, 22),
    brassMat,
  );
  baseTrim.rotation.x = Math.PI / 2;
  baseTrim.position.y = 0.14;
  group.add(baseTrim);

  // 2. Sculpted officer torso & broad shoulders
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.3, 0.24, 0.88, 16),
    uniformMat,
  );
  torso.position.y = 0.58;
  torso.castShadow = true;
  group.add(torso);

  // 3. Shoulder epaulettes
  for (const sx of [-0.26, 0.26]) {
    const ep = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.2), brassMat);
    ep.position.set(sx, 0.99, 0);
    ep.rotation.z = sx < 0 ? 0.2 : -0.2;
    group.add(ep);
  }

  // 4. Leather utility belt & gold buckle
  const belt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.262, 0.262, 0.1, 16),
    leatherMat,
  );
  belt.position.y = 0.48;
  group.add(belt);

  const beltBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.11, 0.06), brassMat);
  beltBuckle.position.set(0, 0.48, 0.25);
  group.add(beltBuckle);

  // 5. Officer shield badge
  const badge = new THREE.Mesh(new THREE.OctahedronGeometry(0.075), brassMat);
  badge.position.set(0.12, 0.83, 0.265);
  group.add(badge);

  // 6. Head & officer peaked cap
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.185, 16, 14), skinMat);
  head.position.y = 1.17;
  head.castShadow = true;
  group.add(head);

  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.245, 0.195, 0.15, 16),
    uniformMat,
  );
  cap.position.y = 1.32;
  group.add(cap);

  const capBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.205, 0.205, 0.045, 16),
    brassMat,
  );
  capBand.position.y = 1.27;
  group.add(capBand);

  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.036, 0.19),
    new THREE.MeshPhysicalMaterial({
      color: 0x090d12,
      roughness: 0.12,
      metalness: 0.3,
      clearcoat: 1.0,
    }),
  );
  visor.position.set(0, 1.255, 0.165);
  group.add(visor);

  // 7. Articulated Flashlight + Volumetric Dual-Cone Beam + Projected Floor Spotlight
  const flashlightPivot = new THREE.Group();
  flashlightPivot.position.set(0.27, 0.72, 0.24);
  group.add(flashlightPivot);

  const torch = new THREE.Mesh(
    new THREE.CylinderGeometry(0.052, 0.046, 0.3, 12),
    brassMat,
  );
  torch.rotation.x = Math.PI / 2;
  flashlightPivot.add(torch);

  const bulbMat = new THREE.MeshStandardMaterial({
    color: palette.beam,
    emissive: palette.beam,
    emissiveIntensity: 2.2,
    roughness: 0.1,
  });
  const bulb = new THREE.Mesh(new THREE.CircleGeometry(0.046, 12), bulbMat);
  bulb.position.set(0, 0, 0.155);
  flashlightPivot.add(bulb);

  const beam = new THREE.Group();
  beam.position.set(0, 0, 0.16);
  flashlightPivot.add(beam);

  // Outer soft volumetric haze cone
  const outerConeGeo = new THREE.ConeGeometry(1.15, 3.6, 20, 1, true);
  outerConeGeo.translate(0, -1.8, 0);
  outerConeGeo.rotateX(-Math.PI / 2);
  const outerBeam = new THREE.Mesh(
    outerConeGeo,
    new THREE.MeshBasicMaterial({
      color: palette.beam,
      transparent: true,
      opacity: 0.15,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  outerBeam.rotation.x = 0.14;
  beam.add(outerBeam);

  // Inner bright core cone
  const innerConeGeo = new THREE.ConeGeometry(0.55, 2.9, 16, 1, true);
  innerConeGeo.translate(0, -1.45, 0);
  innerConeGeo.rotateX(-Math.PI / 2);
  const innerBeam = new THREE.Mesh(
    innerConeGeo,
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  innerBeam.rotation.x = 0.14;
  beam.add(innerBeam);

  // Projected soft floor spotlight ellipse directly ahead of the Guard
  const floorSpot = createFloorGlowDisc(glowTex, 1.55, palette.beam, 0.42);
  floorSpot.position.set(0, -0.68, 2.25);
  floorSpot.scale.set(0.85, 1.35, 1);
  beam.add(floorSpot);

  return {
    group,
    flashlightPivot,
    beam,
    floorSpot,
    bulbMat,
    beamHex: palette.beam,
  };
}

/** Gently sweeps the Guard's flashlight beam when patrolling. */
export function animateGuardEntity(
  handle: GuardEntityHandle,
  awake: boolean,
  elapsed: number,
): void {
  handle.beam.visible = awake;
  handle.bulbMat.emissiveIntensity = awake ? 2.2 + Math.sin(elapsed * 5.0) * 0.35 : 0.15;
  if (awake) {
    handle.flashlightPivot.rotation.y = Math.sin(elapsed * 1.9) * 0.22;
  } else {
    handle.flashlightPivot.rotation.y = 0;
  }
}
