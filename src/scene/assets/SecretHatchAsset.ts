/**
 * ============================================================================
 * 3D ASSET: SECRET PASSAGE ESCAPE HATCH (Spoked Wheel & Subterranean Glow)
 * ============================================================================
 * Architectural spy tunnel portal with beveled steel bulkhead curb,
 * rotating brass hatch wheel tucked to the rear corner, and glowing emerald
 * subterranean guide lights along the perimeter.
 */

import * as THREE from 'three';
import { AnimatedAssetHandle } from './LabEquipmentAsset';

export function createSecretHatchAsset(): AnimatedAssetHandle {
  const group = new THREE.Group();

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x1e2926,
    roughness: 0.42,
    metalness: 0.74,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a446,
    roughness: 0.22,
    metalness: 0.9,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 1.65,
    roughness: 0.16,
  });

  // Corner beveled bulkhead beacons framing the secret hatch pad
  const cornerDist = 1.32;
  for (const sx of [-cornerDist, cornerDist]) {
    for (const sz of [-cornerDist, cornerDist]) {
      const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.34, 10), steelMat);
      bollard.position.set(sx, 0.17, sz);
      bollard.castShadow = true;
      group.add(bollard);

      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.08, 10), glowMat);
      cap.position.set(sx, 0.38, sz);
      group.add(cap);
    }
  }

  // Heavy hinged armored hatch door resting open at the back edge with spoked brass wheel
  const hingeDoor = new THREE.Group();
  hingeDoor.position.set(0, 0.08, -1.32);
  group.add(hingeDoor);

  const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.88, 0.12), steelMat);
  leaf.position.set(0, 0.44, 0);
  leaf.rotation.x = -0.18;
  leaf.castShadow = true;
  hingeDoor.add(leaf);

  const trim = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.08, 0.15), brassMat);
  trim.position.set(0, 0.88, -0.07);
  hingeDoor.add(trim);

  const wheel = new THREE.Group();
  wheel.position.set(0, 0.48, 0.08);
  wheel.rotation.x = -0.18;
  const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.032, 8, 20), brassMat);
  wheel.add(wheelRim);
  for (let i = 0; i < 2; i++) {
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.46, 8), brassMat);
    spoke.rotation.z = (i * Math.PI) / 2;
    wheel.add(spoke);
  }
  hingeDoor.add(wheel);

  return {
    group,
    animate: (dt, elapsed) => {
      wheel.rotation.z += dt * 0.45;
      glowMat.emissiveIntensity = 1.2 + Math.sin(elapsed * 3.0) * 0.45;
    },
  };
}
