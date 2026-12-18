/**
 * ============================================================================
 * 3D MAP SCENE 3: CLOCKWORK CITADEL (Alpine Watchtower Blueprint)
 * ============================================================================
 * Dedicated visual scene decorator for Clockwork Citadel:
 *  - 4 live rotating machined brass clockwork gears mounted at the board corners
 *  - Copper watchtower finials with pulsing amber chronometer beacons
 */

import * as THREE from 'three';
import { BoardMapDef } from '../../game/types';
import {
  buildSharedMapArchitecture,
  BuiltBoardHandles,
  MapBuildAssets,
} from './sharedMapArchitecture';

function createClockworkGearMesh(
  outerR: number,
  teeth: number,
  mat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.TorusGeometry(outerR * 0.78, outerR * 0.14, 8, 24), mat);
  rim.rotation.x = Math.PI / 2;
  g.add(rim);

  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(outerR * 0.28, outerR * 0.28, 0.18, 12),
    mat,
  );
  g.add(hub);

  const spokeGeo = new THREE.BoxGeometry(outerR * 1.5, 0.08, outerR * 0.12);
  for (let i = 0; i < 3; i++) {
    const sp = new THREE.Mesh(spokeGeo, mat);
    sp.rotation.y = (i * Math.PI) / 3;
    g.add(sp);
  }

  const toothGeo = new THREE.BoxGeometry(outerR * 0.18, 0.12, outerR * 0.24);
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const t = new THREE.Mesh(toothGeo, mat);
    t.position.set(Math.cos(a) * outerR, 0, Math.sin(a) * outerR);
    t.rotation.y = -a + Math.PI / 2;
    g.add(t);
  }

  return g;
}

export function buildClockworkCitadelScene(
  boardGroup: THREE.Group,
  mapDef: BoardMapDef,
  assets: MapBuildAssets,
): BuiltBoardHandles {
  const handles = buildSharedMapArchitecture(boardGroup, mapDef, assets);
  const { tableW, tableD } = handles;

  const copperMat = new THREE.MeshPhysicalMaterial({
    color: 0xd9733a,
    roughness: 0.24,
    metalness: 0.88,
    clearcoat: 0.35,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd8a84a,
    roughness: 0.22,
    metalness: 0.92,
  });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.75,
    roughness: 0.18,
  });

  const gears: { mesh: THREE.Group; speed: number }[] = [];
  const corners: [number, number][] = [
    [-tableW / 2 + 0.4, -tableD / 2 + 0.4],
    [tableW / 2 - 0.4, -tableD / 2 + 0.4],
    [-tableW / 2 + 0.4, tableD / 2 - 0.4],
    [tableW / 2 - 0.4, tableD / 2 - 0.4],
  ];

  corners.forEach(([cx, cz], idx) => {
    const gear = createClockworkGearMesh(1.32, 12, idx % 2 === 0 ? brassMat : copperMat);
    gear.position.set(cx, 0.18, cz);
    boardGroup.add(gear);
    gears.push({ mesh: gear, speed: idx % 2 === 0 ? 0.55 : -0.55 });

    const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 1.35, 8), copperMat);
    finial.position.set(cx, 0.92, cz);
    finial.castShadow = true;
    boardGroup.add(finial);

    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.2), beaconMat);
    orb.position.set(cx, 1.74, cz);
    boardGroup.add(orb);
  });

  const baseAnimate = handles.animateDecor;
  handles.animateDecor = (dt: number, elapsed: number) => {
    baseAnimate(dt, elapsed);
    for (const g of gears) {
      g.mesh.rotation.y += dt * g.speed;
    }
    beaconMat.emissiveIntensity = 1.45 + Math.sin(elapsed * 3.5) * 0.45;
  };

  return handles;
}
