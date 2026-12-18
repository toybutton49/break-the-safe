/**
 * ============================================================================
 * 3D MAP SCENE 2: MERIDIAN TREASURY (Swiss Bank Architectural Rotunda)
 * ============================================================================
 * Dedicated visual scene decorator for Meridian Treasury:
 *  - Fluted Art-Deco marble & gilded-brass corner columns with warm lantern globes
 *  - Decorative stacked gold bullion bars on velvet trays along the tabletop frame
 */

import * as THREE from 'three';
import { BoardMapDef } from '../../game/types';
import {
  buildSharedMapArchitecture,
  BuiltBoardHandles,
  MapBuildAssets,
} from './sharedMapArchitecture';

export function buildMeridianTreasuryScene(
  boardGroup: THREE.Group,
  mapDef: BoardMapDef,
  assets: MapBuildAssets,
): BuiltBoardHandles {
  const handles = buildSharedMapArchitecture(boardGroup, mapDef, assets);
  const { tableW, tableD } = handles;

  const marbleMat = new THREE.MeshStandardMaterial({
    color: 0xe9e3d5,
    roughness: 0.34,
    metalness: 0.08,
  });
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6b54c,
    roughness: 0.16,
    metalness: 0.96,
    clearcoat: 0.45,
  });
  const globeMat = new THREE.MeshStandardMaterial({
    color: 0xfff3c4,
    emissive: 0xffcc66,
    emissiveIntensity: 1.5,
    roughness: 0.12,
  });

  const corners: [number, number][] = [
    [-tableW / 2 + 0.55, -tableD / 2 + 0.55],
    [tableW / 2 - 0.55, -tableD / 2 + 0.55],
    [-tableW / 2 + 0.55, tableD / 2 - 0.55],
    [tableW / 2 - 0.55, tableD / 2 - 0.55],
  ];

  for (const [cx, cz] of corners) {
    const col = new THREE.Group();
    col.position.set(cx, 0.26, cz);

    const pedestal = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.24, 0.94), marbleMat);
    pedestal.position.y = 0.12;
    col.add(pedestal);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 1.35, 12), marbleMat);
    shaft.position.y = 0.9;
    shaft.castShadow = true;
    col.add(shaft);

    const capital = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.26, 0.18, 12), goldMat);
    capital.position.y = 1.62;
    col.add(capital);

    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), globeMat);
    globe.position.y = 1.92;
    col.add(globe);

    boardGroup.add(col);
  }

  // Stacked Gold Bullion Accent Bars flanking North & South edges
  const barGeo = new THREE.BoxGeometry(0.62, 0.18, 0.28);
  for (const sz of [-tableD / 2 - 0.12, tableD / 2 + 0.12]) {
    for (const sx of [-3.4, 3.4]) {
      const b1 = new THREE.Mesh(barGeo, goldMat);
      b1.position.set(sx, 0.42, sz);
      b1.castShadow = true;
      boardGroup.add(b1);
      const b2 = new THREE.Mesh(barGeo, goldMat);
      b2.position.set(sx + 0.12, 0.6, sz);
      b2.rotation.y = 0.08;
      boardGroup.add(b2);
    }
  }

  const baseAnimate = handles.animateDecor;
  handles.animateDecor = (dt: number, elapsed: number) => {
    baseAnimate(dt, elapsed);
    globeMat.emissiveIntensity = 1.45 + Math.sin(elapsed * 2.2) * 0.2;
  };

  return handles;
}
