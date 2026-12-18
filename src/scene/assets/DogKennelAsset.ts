/**
 * ============================================================================
 * 3D ASSET: SECURITY DOG KENNEL BAY (Armored Doghouse, Bowls & Sensor)
 * ============================================================================
 * Tucked neatly behind the Dog's central resting spot so the Hound miniature
 * stays completely visible while framed by a rich pitched kennel shelter.
 */

import * as THREE from 'three';
import { AnimatedAssetHandle } from './LabEquipmentAsset';

export function createDogKennelAsset(): AnimatedAssetHandle {
  const group = new THREE.Group();

  const houseMat = new THREE.MeshStandardMaterial({
    color: 0x3a1822,
    roughness: 0.56,
    metalness: 0.26,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x8f1535,
    roughness: 0.36,
    metalness: 0.44,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xd1d5db,
    roughness: 0.22,
    metalness: 0.88,
  });
  const sensorMat = new THREE.MeshStandardMaterial({
    color: 0xff335c,
    emissive: 0xe11d48,
    emissiveIntensity: 1.6,
    roughness: 0.16,
  });

  // Armored doghouse shelter situated cleanly along the back edge
  const houseGroup = new THREE.Group();
  houseGroup.position.set(0, 0, -1.04);
  group.add(houseGroup);

  const walls = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.72, 0.62), houseMat);
  walls.position.y = 0.36;
  walls.castShadow = true;
  walls.receiveShadow = true;
  houseGroup.add(walls);

  // Dark arched doorway cutout panel
  const arch = new THREE.Mesh(
    new THREE.BoxGeometry(0.64, 0.52, 0.05),
    new THREE.MeshStandardMaterial({ color: 0x0d0a0c, roughness: 0.9 }),
  );
  arch.position.set(0, 0.27, 0.3);
  houseGroup.add(arch);

  // Pitched gabled kennel roof
  const roofL = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.09, 0.76), roofMat);
  roofL.position.set(-0.42, 0.88, 0);
  roofL.rotation.z = 0.38;
  roofL.castShadow = true;
  houseGroup.add(roofL);

  const roofR = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.09, 0.76), roofMat);
  roofR.position.set(0.42, 0.88, 0);
  roofR.rotation.z = -0.38;
  roofR.castShadow = true;
  houseGroup.add(roofR);

  // Crimson optic alert lamp on the gable apex
  const sensor = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), sensorMat);
  sensor.position.set(0, 1.07, 0.26);
  houseGroup.add(sensor);

  // Stainless steel food & water bowls beside the front corner
  for (const bx of [0.95, 1.24]) {
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.09, 14), steelMat);
    bowl.position.set(bx, 0.045, 0.82);
    group.add(bowl);
  }

  return {
    group,
    animate: (_dt, elapsed) => {
      sensorMat.emissiveIntensity = 1.0 + Math.abs(Math.sin(elapsed * 4.2)) * 1.3;
    },
  };
}
