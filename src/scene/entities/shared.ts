/**
 * ============================================================================
 * SHARED 3D ENTITY UTILITIES
 * ============================================================================
 * Reusable contact-shadow grounding, additive floor light-pool discs, and
 * clean recursive disposal utilities shared across all entity modules.
 */

import * as THREE from 'three';

/** Grounds any entity at bottom-center with a soft radial contact shadow disc. */
export function addContactShadow(
  parent: THREE.Group,
  shadowTex: THREE.Texture,
  radius: number,
  opacity = 0.52,
): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 24),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity,
      depthWrite: false,
    }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.015;
  parent.add(mesh);
  return mesh;
}

/** Adds an additive soft floor glow pool (used for spotlights, beacons, & active auras). */
export function createFloorGlowDisc(
  glowTex: THREE.Texture,
  radius: number,
  colorHex: number,
  opacity = 0.35,
): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 24),
    new THREE.MeshBasicMaterial({
      map: glowTex,
      color: colorHex,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.025;
  return mesh;
}

/** Disposes geometries and materials inside an Object3D subtree cleanly. */
export function disposeObjectTree(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        m.dispose();
      }
    }
  });
}
