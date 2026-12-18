/**
 * ============================================================================
 * 3D ASSET: ESPIONAGE LIBRARY BOOKSHELF & ARCHIVAL DOSSIER DESK
 * ============================================================================
 * Rich mahogany bookcase packed with color-coded leather volumes, brass globe,
 * and banker's desk lamp for Library, Study, and Ledger rooms.
 */

import * as THREE from 'three';
import { AnimatedAssetHandle } from './LabEquipmentAsset';

export function createBookshelfDeskAsset(): AnimatedAssetHandle {
  const group = new THREE.Group();

  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x4a2c1d,
    roughness: 0.52,
    metalness: 0.12,
  });
  const darkWoodMat = new THREE.MeshStandardMaterial({
    color: 0x2c1910,
    roughness: 0.58,
    metalness: 0.1,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd9a84c,
    roughness: 0.22,
    metalness: 0.9,
  });
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.5,
    roughness: 0.15,
  });

  // Tall mahogany bookshelf (left/center)
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.06, 0.08), darkWoodMat);
  back.position.set(-0.24, 0.53, -0.14);
  back.castShadow = true;
  group.add(back);

  for (const sx of [-0.7, 0.22]) {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.06, 0.34), woodMat);
    side.position.set(sx, 0.53, 0);
    side.castShadow = true;
    group.add(side);
  }

  for (const sy of [0.06, 0.38, 0.7, 1.02]) {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.06, 0.36), woodMat);
    shelf.position.set(-0.24, sy, 0);
    group.add(shelf);
  }

  // Colorful archival dossiers & leather-bound volumes
  const bookColors = [0xb92b1d, 0x1e4e8c, 0x157f4d, 0xc98a2c, 0x6b2137];
  const bookMats = bookColors.map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0.08 }),
  );
  for (let row = 0; row < 3; row++) {
    const baseY = 0.1 + row * 0.32;
    for (let b = 0; b < 6; b++) {
      const h = 0.21 + ((row * 3 + b) % 3) * 0.025;
      const book = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, h, 0.22),
        bookMats[(row * 2 + b) % bookMats.length],
      );
      book.position.set(-0.58 + b * 0.135, baseY + h / 2, 0.01);
      group.add(book);
    }
  }

  // Side writing stand with miniature brass globe & warm desk lamp
  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.36), woodMat);
  stand.position.set(0.54, 0.26, 0);
  stand.castShadow = true;
  group.add(stand);

  const globeStand = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.07, 0.12, 10), brassMat);
  globeStand.position.set(0.54, 0.58, 0.02);
  group.add(globeStand);

  const globe = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 14, 12),
    new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.38, metalness: 0.2 }),
  );
  globe.position.set(0.54, 0.72, 0.02);
  group.add(globe);

  const lamp = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.14, 12), lampGlowMat);
  lamp.position.set(-0.24, 1.13, 0.04);
  group.add(lamp);

  return {
    group,
    animate: (dt) => {
      globe.rotation.y += dt * 0.5;
    },
  };
}
