/**
 * ============================================================================
 * 3D ASSET: INTERROGATION DESK & POLYGRAPH SPOTLIGHT CONSOLE
 * ============================================================================
 * Brushed steel briefing table with overhead gooseneck interrogation lamp,
 * polygraph dial console, and classified manila folders.
 */

import * as THREE from 'three';
import { AnimatedAssetHandle } from './LabEquipmentAsset';

export function createInterrogationConsoleAsset(): AnimatedAssetHandle {
  const group = new THREE.Group();

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x525c6b,
    roughness: 0.34,
    metalness: 0.68,
  });
  const paperMat = new THREE.MeshStandardMaterial({
    color: 0xfbf3df,
    roughness: 0.82,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xe6b84c,
    roughness: 0.2,
    metalness: 0.88,
  });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff7cc,
    emissive: 0xffd275,
    emissiveIntensity: 2.2,
    roughness: 0.1,
  });

  // Heavy steel table top & tapered legs
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.08, 0.44), steelMat);
  top.position.set(0, 0.46, 0);
  top.castShadow = true;
  group.add(top);

  const legGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.44, 8);
  for (const lx of [-0.6, 0.6]) {
    for (const lz of [-0.16, 0.16]) {
      const leg = new THREE.Mesh(legGeo, steelMat);
      leg.position.set(lx, 0.22, lz);
      group.add(leg);
    }
  }

  // Polygraph recorder box with glowing needle indicator
  const poly = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.26), steelMat);
  poly.position.set(-0.32, 0.57, 0);
  group.add(poly);

  const chart = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.025, 0.19), paperMat);
  chart.position.set(-0.32, 0.65, 0.01);
  group.add(chart);

  // Stacked classified manila dossier folders
  const folder1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.035, 0.24), paperMat);
  folder1.position.set(0.18, 0.52, 0.03);
  folder1.rotation.y = 0.14;
  group.add(folder1);

  const folder2 = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.035, 0.22), paperMat);
  folder2.position.set(0.22, 0.555, 0.0);
  folder2.rotation.y = -0.18;
  group.add(folder2);

  // Arched interrogation spotlight lamp + warm soft light pool
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.03, 0.54, 8), brassMat);
  stem.position.set(0.56, 0.74, -0.1);
  group.add(stem);

  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.18, 14), brassMat);
  shade.position.set(0.44, 0.98, -0.02);
  shade.rotation.z = 0.55;
  group.add(shade);

  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), bulbMat);
  bulb.position.set(0.38, 0.92, 0.0);
  group.add(bulb);

  const lightPool = new THREE.Mesh(
    new THREE.ConeGeometry(0.32, 0.42, 14, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xffe49c,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  lightPool.position.set(0.28, 0.7, 0.0);
  lightPool.rotation.z = 0.35;
  group.add(lightPool);

  return {
    group,
    animate: (_dt, elapsed) => {
      bulbMat.emissiveIntensity = 1.85 + Math.sin(elapsed * 7.5) * 0.25;
    },
  };
}
