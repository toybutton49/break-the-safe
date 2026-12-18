/**
 * ============================================================================
 * 3D ASSET: GUARD CHECKPOINT DESK & CCTV SECURITY BOOTH
 * ============================================================================
 * Architectural security post with wraparound mahogany/steel desk, twin live
 * CCTV monitor screens, glowing brass desk lamp, and barrier stanchions
 * positioned cleanly around the Guard's central standing bay.
 */

import * as THREE from 'three';
import { AnimatedAssetHandle } from './LabEquipmentAsset';

export function createGuardDeskAsset(): AnimatedAssetHandle {
  const group = new THREE.Group();

  const deskMat = new THREE.MeshStandardMaterial({
    color: 0x42241a,
    roughness: 0.48,
    metalness: 0.18,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x20252e,
    roughness: 0.36,
    metalness: 0.72,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd9a84c,
    roughness: 0.22,
    metalness: 0.9,
  });
  const monitorMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 1.45,
    roughness: 0.14,
  });
  const lampMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.7,
    roughness: 0.12,
  });

  // Security desk situated cleanly at the rear edge of the Guard Desk pad
  const deskBody = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.56, 0.44), deskMat);
  deskBody.position.set(0, 0.28, 1.12);
  deskBody.castShadow = true;
  deskBody.receiveShadow = true;
  group.add(deskBody);

  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.07, 0.5), steelMat);
  deskTop.position.set(0, 0.59, 1.12);
  group.add(deskTop);

  // Twin angled CCTV security monitors
  for (const mx of [-0.46, 0.08]) {
    const casing = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.22), steelMat);
    casing.position.set(mx, 0.8, 1.16);
    casing.rotation.y = mx < 0 ? 0.18 : -0.14;
    casing.castShadow = true;
    group.add(casing);

    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.24), monitorMat);
    screen.position.set(0, 0.01, -0.115);
    screen.rotation.y = Math.PI;
    casing.add(screen);
  }

  // Brass desk lamp + security coffee mug on right side
  const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.34, 8), brassMat);
  lampStem.position.set(0.68, 0.78, 1.12);
  group.add(lampStem);

  const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.14, 12), lampMat);
  lampShade.position.set(0.62, 0.96, 1.08);
  group.add(lampShade);

  const mug = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.055, 0.11, 10),
    new THREE.MeshStandardMaterial({ color: 0xf6f2e8, roughness: 0.28 }),
  );
  mug.position.set(0.44, 0.68, 1.02);
  group.add(mug);

  // Corner brass security stanchions with crimson warning caps
  for (const sx of [-1.25, 1.25]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.72, 10), brassMat);
    post.position.set(sx, 0.36, -1.15);
    post.castShadow = true;
    group.add(post);

    const finial = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xd93829, roughness: 0.28, metalness: 0.35 }),
    );
    finial.position.set(sx, 0.76, -1.15);
    group.add(finial);
  }

  return {
    group,
    animate: (_dt, elapsed) => {
      monitorMat.emissiveIntensity = 1.25 + Math.sin(elapsed * 5.2) * 0.25;
    },
  };
}
