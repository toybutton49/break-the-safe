/**
 * ============================================================================
 * 3D ASSET: ARMORED WEAPONS & GADGET LOCKER
 * ============================================================================
 * Steel tactical storage rack with brass-clasped gadget cases, vertical
 * containment rack, and crimson security status lamp.
 */

import * as THREE from 'three';
import { AnimatedAssetHandle } from './LabEquipmentAsset';

export function createWeaponsRackAsset(): AnimatedAssetHandle {
  const group = new THREE.Group();

  const gunmetalMat = new THREE.MeshStandardMaterial({
    color: 0x3b4454,
    roughness: 0.34,
    metalness: 0.72,
  });
  const crimsonMat = new THREE.MeshStandardMaterial({
    color: 0xd93829,
    roughness: 0.32,
    metalness: 0.34,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xe6b84c,
    roughness: 0.2,
    metalness: 0.9,
  });
  const ledMat = new THREE.MeshStandardMaterial({
    color: 0xff5a4f,
    emissive: 0xef4444,
    emissiveIntensity: 2.0,
    roughness: 0.16,
  });

  // Main armored locker backplane & base plinth
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.18, 0.38), gunmetalMat);
  base.position.set(0, 0.09, 0);
  base.castShadow = true;
  group.add(base);

  const backboard = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.92, 0.12), gunmetalMat);
  backboard.position.set(0, 0.56, -0.12);
  backboard.castShadow = true;
  group.add(backboard);

  // Side armored pilasters
  for (const sx of [-0.7, 0.7]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.02, 0.36), gunmetalMat);
    col.position.set(sx, 0.51, 0);
    col.castShadow = true;
    group.add(col);
  }

  // Top canopy with crimson security light bar
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 0.4), crimsonMat);
  canopy.position.set(0, 1.03, 0);
  group.add(canopy);

  const lightBar = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.06, 0.07), ledMat);
  lightBar.position.set(0, 0.95, 0.17);
  group.add(lightBar);

  // Stacked spy-tech ordnance cases & vertical brass-trimmed canisters
  const crateL = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.28, 0.26), crimsonMat);
  crateL.position.set(-0.34, 0.32, 0.04);
  group.add(crateL);
  const latchL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.28), brassMat);
  latchL.position.set(-0.34, 0.35, 0.04);
  group.add(latchL);

  const crateTop = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.22), gunmetalMat);
  crateTop.position.set(-0.34, 0.57, 0.02);
  group.add(crateTop);

  // Vertical gadget canisters on right side
  for (let i = 0; i < 3; i++) {
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.66, 12), brassMat);
    tube.position.set(0.16 + i * 0.19, 0.51, 0.02);
    group.add(tube);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.1, 12), gunmetalMat);
    band.position.set(0.16 + i * 0.19, 0.51, 0.02);
    group.add(band);
  }

  return {
    group,
    animate: (_dt, elapsed) => {
      ledMat.emissiveIntensity = 1.1 + Math.sin(elapsed * 3.4) * 0.55;
    },
  };
}
