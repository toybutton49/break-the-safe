/**
 * ============================================================================
 * 3D MAP SCENE 1: EVIL GUY COMPLEX (Classic Spy-Fi Drafting Headquarters)
 * ============================================================================
 * Dedicated visual scene decorator for Evil Guy Complex:
 *  - Industrial corner security camera turrets with sweeping heads & pulsing red LEDs
 *  - Riveted brushed-brass corner brackets & drafting-table brass ruler accent
 */

import * as THREE from 'three';
import { BoardMapDef } from '../../game/types';
import {
  buildSharedMapArchitecture,
  BuiltBoardHandles,
  MapBuildAssets,
} from './sharedMapArchitecture';

export function buildEvilGuyComplexScene(
  boardGroup: THREE.Group,
  mapDef: BoardMapDef,
  assets: MapBuildAssets,
): BuiltBoardHandles {
  const handles = buildSharedMapArchitecture(boardGroup, mapDef, assets);
  const { tableW, tableD } = handles;

  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x1b2028,
    roughness: 0.42,
    metalness: 0.72,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a446,
    roughness: 0.22,
    metalness: 0.9,
  });
  const ledMat = new THREE.MeshStandardMaterial({
    color: 0xff2a3c,
    emissive: 0xff1e2d,
    emissiveIntensity: 1.8,
    roughness: 0.15,
  });

  // 4 Corner Spy-Fi Surveillance Camera Turrets overlooking the facility perimeter
  const camHeads: { head: THREE.Group; baseYaw: number; phase: number }[] = [];
  const corners: [number, number][] = [
    [-tableW / 2 + 0.5, -tableD / 2 + 0.5],
    [tableW / 2 - 0.5, -tableD / 2 + 0.5],
    [-tableW / 2 + 0.5, tableD / 2 - 0.5],
    [tableW / 2 - 0.5, tableD / 2 - 0.5],
  ];

  corners.forEach(([cx, cz], idx) => {
    const pylon = new THREE.Group();
    pylon.position.set(cx, 0.26, cz);

    const basePlate = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.14, 0.92), brassMat);
    basePlate.position.y = 0.07;
    pylon.add(basePlate);

    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 1.45, 10), ironMat);
    mast.position.y = 0.8;
    mast.castShadow = true;
    pylon.add(mast);

    const camHead = new THREE.Group();
    camHead.position.y = 1.56;
    const baseYaw = Math.atan2(-cx, -cz);
    camHead.rotation.y = baseYaw;

    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.46), ironMat);
    housing.castShadow = true;
    camHead.add(housing);

    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.12, 12), brassMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, -0.02, 0.26);
    camHead.add(lens);

    const led = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), ledMat);
    led.position.set(0.08, 0.07, 0.23);
    camHead.add(led);

    pylon.add(camHead);
    boardGroup.add(pylon);
    camHeads.push({ head: camHead, baseYaw, phase: idx * 1.4 });
  });

  const baseAnimate = handles.animateDecor;
  handles.animateDecor = (dt: number, elapsed: number) => {
    baseAnimate(dt, elapsed);
    ledMat.emissiveIntensity = 1.3 + Math.sin(elapsed * 4.5) * 0.6;
    for (const c of camHeads) {
      c.head.rotation.y = c.baseYaw + Math.sin(elapsed * 0.75 + c.phase) * 0.38;
    }
  };

  return handles;
}
