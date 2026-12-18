/**
 * ============================================================================
 * 3D ASSET: DETENTION JAIL CELL (Barred Iron Cage, Bench & Alarm Beacon)
 * ============================================================================
 * Architectural detention enclosure sized so jailed Agents stand cleanly
 * inside the iron cage with full visual visibility from above.
 */

import * as THREE from 'three';
import { AnimatedAssetHandle } from './LabEquipmentAsset';

export function createJailCellAsset(): AnimatedAssetHandle {
  const group = new THREE.Group();

  const barMat = new THREE.MeshStandardMaterial({
    color: 0x3b424d,
    roughness: 0.28,
    metalness: 0.86,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0x242830,
    roughness: 0.56,
    metalness: 0.32,
  });
  const benchMat = new THREE.MeshStandardMaterial({
    color: 0x6b7280,
    roughness: 0.65,
    metalness: 0.25,
  });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: 0xd93829,
    emissiveIntensity: 1.8,
    roughness: 0.16,
  });

  const half = 1.38;
  const barH = 1.48;

  // Low reinforced concrete curb around all 4 sides
  const curbN = new THREE.Mesh(new THREE.BoxGeometry(half * 2 + 0.14, 0.18, 0.16), wallMat);
  curbN.position.set(0, 0.09, -half);
  group.add(curbN);

  const curbS = curbN.clone();
  curbS.position.z = half;
  group.add(curbS);

  const curbW = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, half * 2 + 0.14), wallMat);
  curbW.position.set(-half, 0.09, 0);
  group.add(curbW);

  const curbE = curbW.clone();
  curbE.position.x = half;
  group.add(curbE);

  // Corner heavy iron stanchions + perimeter vertical prison bars (leaving upper center open for clear pawn view)
  const postGeo = new THREE.CylinderGeometry(0.068, 0.068, barH, 10);
  const barGeo = new THREE.CylinderGeometry(0.032, 0.032, barH - 0.12, 8);

  for (const sx of [-half, half]) {
    for (const sz of [-half, half]) {
      const post = new THREE.Mesh(postGeo, barMat);
      post.position.set(sx, barH / 2, sz);
      post.castShadow = true;
      group.add(post);
    }
  }

  const barOffsets = [-0.92, -0.46, 0, 0.46, 0.92];
  for (const off of barOffsets) {
    // North & South bars
    const bN = new THREE.Mesh(barGeo, barMat);
    bN.position.set(off, barH / 2, -half);
    group.add(bN);

    const bS = new THREE.Mesh(barGeo, barMat);
    bS.position.set(off, barH / 2, half);
    group.add(bS);

    // West & East bars
    const bW = new THREE.Mesh(barGeo, barMat);
    bW.position.set(-half, barH / 2, off);
    group.add(bW);

    const bE = new THREE.Mesh(barGeo, barMat);
    bE.position.set(half, barH / 2, off);
    group.add(bE);
  }

  // Top perimeter iron header rails
  const railH = new THREE.Mesh(new THREE.BoxGeometry(half * 2 + 0.16, 0.1, 0.12), barMat);
  railH.position.set(0, barH, -half);
  group.add(railH);

  const railS = railH.clone();
  railS.position.z = half;
  group.add(railS);

  const railW = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, half * 2 + 0.16), barMat);
  railW.position.set(-half, barH, 0);
  group.add(railW);

  const railE = railW.clone();
  railE.position.x = half;
  group.add(railE);

  // Detention bench bunk tucked cleanly against the back wall
  const bench = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.24, 0.34), benchMat);
  bench.position.set(0, 0.24, -half + 0.3);
  group.add(bench);

  // Corner pulsing red detention beacon
  const beaconBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.08, 12), wallMat);
  beaconBase.position.set(half, barH + 0.08, -half);
  group.add(beaconBase);

  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), beaconMat);
  beacon.position.set(half, barH + 0.19, -half);
  group.add(beacon);

  return {
    group,
    animate: (_dt, elapsed) => {
      beaconMat.emissiveIntensity = 0.8 + Math.abs(Math.sin(elapsed * 3.8)) * 1.6;
    },
  };
}
