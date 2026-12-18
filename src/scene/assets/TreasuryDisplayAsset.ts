/**
 * ============================================================================
 * 3D ASSET: TREASURY BULLION & JEWEL DISPLAY PEDESTAL
 * ============================================================================
 * Velvet-topped marble vault display with stacked 24k gold bullion ingots,
 * rotating faceted emerald/sapphire relic crystal, and brass stanchion frame.
 */

import * as THREE from 'three';
import { AnimatedAssetHandle } from './LabEquipmentAsset';

export function createTreasuryDisplayAsset(): AnimatedAssetHandle {
  const group = new THREE.Group();

  const marbleMat = new THREE.MeshStandardMaterial({
    color: 0xe9e3d5,
    roughness: 0.34,
    metalness: 0.08,
  });
  const velvetMat = new THREE.MeshStandardMaterial({
    color: 0x7c1030,
    roughness: 0.88,
    metalness: 0.04,
  });
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4c44e,
    roughness: 0.16,
    metalness: 0.96,
    clearcoat: 0.4,
  });
  const gemMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 1.25,
    roughness: 0.1,
    metalness: 0.5,
  });

  // Left bullion vault display plinth
  const plinthL = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.44, 0.38), marbleMat);
  plinthL.position.set(-0.36, 0.22, 0);
  plinthL.castShadow = true;
  group.add(plinthL);

  const padL = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.04, 0.32), velvetMat);
  padL.position.set(-0.36, 0.46, 0);
  group.add(padL);

  // Pyramid of gleaming gold bullion ingots
  const barGeo = new THREE.BoxGeometry(0.22, 0.085, 0.11);
  const barCoords: [number, number, number][] = [
    [-0.49, 0.52, -0.05],
    [-0.23, 0.52, -0.05],
    [-0.49, 0.52, 0.07],
    [-0.23, 0.52, 0.07],
    [-0.36, 0.61, 0.01],
  ];
  for (const [bx, by, bz] of barCoords) {
    const bar = new THREE.Mesh(barGeo, goldMat);
    bar.position.set(bx, by, bz);
    group.add(bar);
  }

  // Right jewel pedestal with rotating faceted crystal
  const plinthR = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.52, 12), marbleMat);
  plinthR.position.set(0.42, 0.26, 0);
  plinthR.castShadow = true;
  group.add(plinthR);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.025, 8, 16), goldMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.set(0.42, 0.52, 0);
  group.add(ring);

  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), gemMat);
  gem.position.set(0.42, 0.78, 0);
  group.add(gem);

  return {
    group,
    animate: (dt, elapsed) => {
      gem.rotation.y += dt * 1.4;
      gem.position.y = 0.78 + Math.sin(elapsed * 2.5) * 0.04;
    },
  };
}
