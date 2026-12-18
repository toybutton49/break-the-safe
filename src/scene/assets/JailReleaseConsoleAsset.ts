/**
 * ============================================================================
 * 3D ASSET: JAIL RELEASE OVERRIDE TERMINAL
 * ============================================================================
 * Armored security override console placed along the rear edge of every Jail
 * Release bay, crowned with a pulsing amber dome switch and beacon mast.
 */

import * as THREE from 'three';
import { AnimatedAssetHandle } from './LabEquipmentAsset';

export function createJailReleaseConsoleAsset(): AnimatedAssetHandle {
  const group = new THREE.Group();

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x262b33,
    roughness: 0.4,
    metalness: 0.74,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd9a84c,
    roughness: 0.22,
    metalness: 0.9,
  });
  const amberMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.75,
    roughness: 0.16,
  });

  // Armored console stand tucked along the back corner so center stays clear for pawns
  const consoleGroup = new THREE.Group();
  consoleGroup.position.set(0, 0, -1.16);
  group.add(consoleGroup);

  const ped = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.68, 0.36), steelMat);
  ped.position.y = 0.34;
  ped.castShadow = true;
  ped.receiveShadow = true;
  consoleGroup.add(ped);

  const bezel = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.08, 0.42), brassMat);
  bezel.position.y = 0.7;
  consoleGroup.add(bezel);

  // Big glowing amber override release button
  const btnRing = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.08, 16), steelMat);
  btnRing.position.set(0, 0.76, 0.02);
  consoleGroup.add(btnRing);

  const btnDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.15, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    amberMat,
  );
  btnDome.position.set(0, 0.78, 0.02);
  consoleGroup.add(btnDome);

  // Side status light mast
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, 0.52, 8), brassMat);
  mast.position.set(0.46, 0.96, -0.04);
  consoleGroup.add(mast);

  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), amberMat);
  lamp.position.set(0.46, 1.24, -0.04);
  consoleGroup.add(lamp);

  return {
    group,
    animate: (_dt, elapsed) => {
      amberMat.emissiveIntensity = 1.25 + Math.sin(elapsed * 4.0) * 0.55;
    },
  };
}
