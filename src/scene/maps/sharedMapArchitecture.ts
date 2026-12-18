/**
 * ============================================================================
 * SHARED 3D MAP ARCHITECTURAL FOUNDATION
 * ============================================================================
 * Reusable expanded tabletop drafting plinth, flush orthogonal corridor tiles,
 * grand Safe Room octagonal rotunda, and delegation to dedicated modular room
 * builders (VaultRoomBuilder & SpecialRoomBuilder) shared by all heist maps.
 */

import * as THREE from 'three';
import { getNodeMap } from '../../game/maps';
import { BoardMapDef } from '../../game/types';
import { gridToWorld, TILE_SCALE } from '../constants';
import { BoardLabelSpec } from '../effects/BoardLabelLayer';
import { createVaultSafeEntity, VaultSafeHandle } from '../entities/VaultSafeEntity';
import { buildSpecialRoom, buildVaultRoom } from '../rooms';
import {
  createCorridorArrowTexture,
  createOutOfJailTileTexture,
  createRoomTileTexture,
} from '../textures/boardTextures';
import { createTableBlueprintTexture } from '../textures/commonTextures';
import { SafeTimerDisplay } from '../textures/safeDisplayTexture';

export interface RoomVisual {
  nodeId: string;
  label: string;
  coverPlate: THREE.Mesh;
  trapGroup: THREE.Group | null;
  trapType: string | null;
  secretBeacon: THREE.Mesh;
  statusLightMat: THREE.MeshStandardMaterial;
}

export interface CorridorMatEntry {
  mat: THREE.MeshStandardMaterial;
  baseHex: number;
  hasArrowMap: boolean;
}

export interface BuiltBoardHandles {
  safeModel: VaultSafeHandle | null;
  roomVisuals: Map<string, RoomVisual>;
  corridorFloorMats: Map<string, CorridorMatEntry>;
  labels: BoardLabelSpec[];
  outerFloorMat: THREE.MeshStandardMaterial;
  diceTrayX: number;
  tableW: number;
  tableD: number;
  animateDecor: (dt: number, elapsed: number) => void;
}

export interface MapBuildAssets {
  safeTimerDisplay: SafeTimerDisplay;
  shadowTex: THREE.Texture;
  glowTex: THREE.Texture;
  bumpTex: THREE.Texture;
  brushedBumpTex: THREE.Texture;
  stoneBumpTex: THREE.Texture;
  maxAnisotropy: number;
}

/**
 * Builds the core playable architecture for any BoardMapDef into `boardGroup`.
 * Per-map scene files invoke this and layer their signature architectural props on top.
 */
export function buildSharedMapArchitecture(
  boardGroup: THREE.Group,
  mapDef: BoardMapDef,
  assets: MapBuildAssets,
): BuiltBoardHandles {
  const {
    safeTimerDisplay,
    shadowTex,
    glowTex,
    bumpTex,
    brushedBumpTex,
    stoneBumpTex,
    maxAnisotropy,
  } = assets;
  const t = mapDef.theme;
  const roomVisuals = new Map<string, RoomVisual>();
  const corridorFloorMats = new Map<string, CorridorMatEntry>();
  const labels: BoardLabelSpec[] = [];
  const roomAnimators: Array<(dt: number, elapsed: number) => void> = [];
  let safeModel: VaultSafeHandle | null = null;

  let maxAbsX = 6.5;
  let maxAbsZ = 6.5;
  for (const n of mapDef.nodes) {
    maxAbsX = Math.max(maxAbsX, Math.abs(n.x));
    maxAbsZ = Math.max(maxAbsZ, Math.abs(n.z));
  }
  const tableW = Math.max(30.0, (maxAbsX * 2 + 2.8) * TILE_SCALE);
  const tableD = Math.max(29.5, (maxAbsZ * 2 + 2.6) * TILE_SCALE);

  // 1. Studio Tabletop Horizon Plane (synced dynamically by LightingRig for Studio / Noir moods)
  const outerFloorMat = new THREE.MeshStandardMaterial({
    color: t.backgroundHex,
    roughness: 0.92,
    metalness: 0.04,
  });
  const outerFloor = new THREE.Mesh(new THREE.PlaneGeometry(280, 280), outerFloorMat);
  outerFloor.rotation.x = -Math.PI / 2;
  outerFloor.position.y = -0.65;
  outerFloor.receiveShadow = true;
  boardGroup.add(outerFloor);

  // 2. High-DPI Architectural Drafting Board Bed
  const blueprintTex = createTableBlueprintTexture(t.tableHex, t.trimBrassHex, maxAnisotropy);
  const tableMat = new THREE.MeshStandardMaterial({
    map: blueprintTex,
    color: 0xffffff,
    roughness: 0.72,
    metalness: 0.12,
  });
  const tableBase = new THREE.Mesh(new THREE.BoxGeometry(tableW, 0.48, tableD), tableMat);
  tableBase.position.set(0, 0, 0);
  tableBase.receiveShadow = true;
  boardGroup.add(tableBase);

  // 3. Heavy Stepped Matte Charcoal Plinth + Machined Perimeter Rail
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x15181d,
    roughness: 0.48,
    metalness: 0.28,
  });
  const accentTrimMat = new THREE.MeshPhysicalMaterial({
    color: t.trimBrassHex,
    roughness: 0.22,
    metalness: 0.78,
    bumpMap: brushedBumpTex,
    bumpScale: 0.006,
    clearcoat: 0.42,
    clearcoatRoughness: 0.2,
  });

  const plinthFrame = new THREE.Mesh(
    new THREE.BoxGeometry(tableW + 1.25, 0.44, tableD + 1.25),
    frameMat,
  );
  plinthFrame.position.set(0, -0.1, 0);
  plinthFrame.receiveShadow = true;
  boardGroup.add(plinthFrame);

  const railH = 0.17;
  const railThick = 0.3;
  const railN = new THREE.Mesh(
    new THREE.BoxGeometry(tableW + 0.4, railH, railThick),
    accentTrimMat,
  );
  railN.position.set(0, 0.275, -tableD / 2);
  railN.castShadow = true;
  boardGroup.add(railN);

  const railS = railN.clone();
  railS.position.set(0, 0.275, tableD / 2);
  boardGroup.add(railS);

  const railW = new THREE.Mesh(
    new THREE.BoxGeometry(railThick, railH, tableD + 0.4),
    accentTrimMat,
  );
  railW.position.set(-tableW / 2, 0.275, 0);
  railW.castShadow = true;
  boardGroup.add(railW);

  const railE = railW.clone();
  railE.position.set(tableW / 2, 0.275, 0);
  boardGroup.add(railE);

  // 4. Shared Floor & Architectural Room Materials
  const tileGeo = new THREE.BoxGeometry(TILE_SCALE * 0.96, 0.11, TILE_SCALE * 0.96);
  const wallMat = new THREE.MeshStandardMaterial({
    color: t.wallHex,
    roughness: 0.44,
    metalness: 0.34,
    bumpMap: bumpTex,
    bumpScale: 0.005,
  });
  const wainscotMat = new THREE.MeshStandardMaterial({
    color: 0x1a1e26,
    roughness: 0.5,
    metalness: 0.38,
    bumpMap: brushedBumpTex,
    bumpScale: 0.004,
  });
  const redTrimMat = new THREE.MeshPhysicalMaterial({
    color: 0xd93829,
    roughness: 0.26,
    metalness: 0.34,
    clearcoat: 0.4,
    clearcoatRoughness: 0.22,
  });
  const jambMat = new THREE.MeshPhysicalMaterial({
    color: 0xf6f2e8,
    roughness: 0.3,
    metalness: 0.18,
    clearcoat: 0.25,
  });

  const mysteryTex = createRoomTileTexture(
    'BOOBY',
    'TRAP',
    '#231c1b',
    '#d93829',
    maxAnisotropy,
    'vault',
  );
  const specialTextures = {
    secretTex: createRoomTileTexture(
      'SECRET',
      'PASSAGE',
      '#142c22',
      '#15803d',
      maxAnisotropy,
      'hatch',
    ),
    releaseTex: createRoomTileTexture(
      'JAIL',
      'RELEASE',
      '#2c200e',
      '#d98218',
      maxAnisotropy,
      'lock',
    ),
    jailTex: createRoomTileTexture('JAIL', 'LOCKUP', '#2e1416', '#d93829', maxAnisotropy),
    outOfJailTex: createOutOfJailTileTexture(maxAnisotropy),
    guardDeskTex: createRoomTileTexture('GUARD', 'DESK', '#3b1514', '#e03124', maxAnisotropy),
    dogKennelTex: createRoomTileTexture('DOG', 'KENNEL', '#2f0d19', '#8f1535', maxAnisotropy),
  };

  const nodeMap = getNodeMap(mapDef);

  // 5. Build Every Board Node via Dedicated Modular Builders
  for (const node of mapDef.nodes) {
    const wp = gridToWorld(node.x, node.z);

    if (node.kind === 'safe_room') {
      // Grand Stepped Octagonal Safe Room Rotunda with Brass Floor Compass & Stanchions
      const outerPlinth = new THREE.Mesh(
        new THREE.CylinderGeometry(4.06, 4.24, 0.14, 8),
        wainscotMat,
      );
      outerPlinth.position.set(wp.x, 0.26, wp.z);
      outerPlinth.receiveShadow = true;
      boardGroup.add(outerPlinth);

      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(3.82, 3.92, 0.12, 8),
        new THREE.MeshPhysicalMaterial({
          color: 0xebe5d8,
          roughness: 0.36,
          metalness: 0.12,
          bumpMap: stoneBumpTex,
          bumpScale: 0.007,
          clearcoat: 0.32,
          clearcoatRoughness: 0.28,
        }),
      );
      pad.position.set(wp.x, 0.31, wp.z);
      pad.receiveShadow = true;
      boardGroup.add(pad);

      const outerBrassRing = new THREE.Mesh(
        new THREE.TorusGeometry(3.86, 0.095, 10, 48),
        accentTrimMat,
      );
      outerBrassRing.rotation.x = Math.PI / 2;
      outerBrassRing.position.set(wp.x, 0.38, wp.z);
      boardGroup.add(outerBrassRing);

      const innerBrassRing = new THREE.Mesh(
        new THREE.TorusGeometry(2.35, 0.045, 8, 36),
        accentTrimMat,
      );
      innerBrassRing.rotation.x = Math.PI / 2;
      innerBrassRing.position.set(wp.x, 0.378, wp.z);
      boardGroup.add(innerBrassRing);

      // 8 radial architectural brass floor compass inlay spokes
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4;
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.016, 1.46), accentTrimMat);
        spoke.position.set(
          wp.x + Math.sin(ang) * 3.1,
          0.376,
          wp.z + Math.cos(ang) * 3.1,
        );
        spoke.rotation.y = ang;
        boardGroup.add(spoke);
      }

      // 4 diagonal architectural security bollards framing the Vault Safe plaza
      for (const ang of [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75]) {
        const bx = wp.x + Math.cos(ang) * 3.55;
        const bz = wp.z + Math.sin(ang) * 3.55;
        const post = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.11, 0.62, 10),
          wainscotMat,
        );
        post.position.set(bx, 0.68, bz);
        post.castShadow = true;
        boardGroup.add(post);

        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), accentTrimMat);
        cap.position.set(bx, 1.02, bz);
        boardGroup.add(cap);
      }

      safeModel = createVaultSafeEntity(
        safeTimerDisplay,
        shadowTex,
        glowTex,
        brushedBumpTex,
        0xd9a84c,
      );
      safeModel.group.position.set(wp.x, 0.37, wp.z);
      safeModel.group.scale.setScalar(1.26);
      boardGroup.add(safeModel.group);

      labels.push({
        id: node.id,
        title: node.label ?? 'START / FINISH',
        subtitle: 'INSERT 4 KEYS',
        accentHex: '#c92a1e',
        worldPos: new THREE.Vector3(wp.x, 3.55, wp.z - 0.95),
        compact: false,
      });
    } else if (node.kind === 'vault_room') {
      const builtRoom = buildVaultRoom(node, mapDef, nodeMap, {
        wallMat,
        wainscotMat,
        redTrimMat,
        brassTrimMat: accentTrimMat,
        jambMat,
        mysteryTex,
        stoneBumpTex,
      });
      boardGroup.add(builtRoom.roomGroup);
      labels.push(builtRoom.labelSpec);
      roomAnimators.push(builtRoom.animate);
      roomVisuals.set(node.id, {
        nodeId: node.id,
        label: builtRoom.roomLabel,
        coverPlate: builtRoom.coverPlate,
        trapGroup: null,
        trapType: null,
        secretBeacon: builtRoom.secretBeacon,
        statusLightMat: builtRoom.statusLightMat,
      });
    } else if (
      node.kind === 'secret_room' ||
      node.kind === 'jail_release' ||
      node.kind === 'jail' ||
      node.kind === 'out_of_jail' ||
      node.kind === 'guard_desk' ||
      node.kind === 'dog_kennel'
    ) {
      const special = buildSpecialRoom(
        node,
        mapDef,
        nodeMap,
        specialTextures,
        accentTrimMat,
        stoneBumpTex,
      );
      boardGroup.add(special.group);
      if (special.labelSpec) labels.push(special.labelSpec);
      roomAnimators.push(special.animate);
    } else {
      const isChecker = (Math.abs(Math.round(node.x)) + Math.abs(Math.round(node.z))) % 2 === 0;
      let baseHex = isChecker ? t.corridorHex : t.corridorAltHex;
      const awakeLabel =
        node.kind === 'guard_awake'
          ? 'GUARD AWAKE'
          : node.kind === 'dog_awake'
            ? 'DOG AWAKE'
            : undefined;

      if (awakeLabel) {
        baseHex = awakeLabel.startsWith('GUARD') ? 0xf5c242 : 0xf3b9c8;
      }

      const tileTex = createCorridorArrowTexture(
        baseHex,
        node.guardArrowDir,
        node.dogArrowDir,
        maxAnisotropy,
        awakeLabel,
      );

      const mat = new THREE.MeshPhysicalMaterial({
        map: tileTex,
        color: 0xffffff,
        roughness: 0.44,
        metalness: 0.08,
        bumpMap: stoneBumpTex,
        bumpScale: 0.0055,
        clearcoat: 0.28,
        clearcoatRoughness: 0.34,
      });
      const tile = new THREE.Mesh(tileGeo, mat);
      tile.position.set(wp.x, 0.25, wp.z);
      tile.receiveShadow = true;
      boardGroup.add(tile);
      corridorFloorMats.set(node.id, {
        mat,
        baseHex: 0xffffff,
        hasArrowMap: true,
      });
    }
  }

  // 6. Clean Flush Orthogonal Doorway Thresholds
  const thresholdMat = new THREE.MeshStandardMaterial({
    color: 0xf6f2e8,
    roughness: 0.4,
    metalness: 0.22,
  });
  const seenPairs = new Set<string>();
  const isCorridorKind = (k: string) =>
    k === 'corridor' || k === 'guard_awake' || k === 'dog_awake';

  for (const node of mapDef.nodes) {
    for (const nId of node.neighbors) {
      const key = node.id < nId ? `${node.id}|${nId}` : `${nId}|${node.id}`;
      if (seenPairs.has(key)) continue;
      seenPairs.add(key);
      const nb = nodeMap.get(nId);
      if (!nb) continue;
      if (isCorridorKind(node.kind) && isCorridorKind(nb.kind)) continue;

      const dx = nb.x - node.x;
      const dz = nb.z - node.z;
      const isOrtho = Math.abs(dx) < 0.01 || Math.abs(dz) < 0.01;
      if (!isOrtho) continue;

      const pA = gridToWorld(node.x, node.z);
      const pB = gridToWorld(nb.x, nb.z);
      const dist = pA.distanceTo(pB);
      if (dist > 0.2 && dist < TILE_SCALE * 3.6) {
        const midX = (pA.x + pB.x) / 2;
        const midZ = (pA.z + pB.z) / 2;
        const stripW = Math.abs(dx) > 0.01 ? dist * 0.48 : 0.56;
        const stripD = Math.abs(dz) > 0.01 ? dist * 0.48 : 0.56;
        const strip = new THREE.Mesh(
          new THREE.BoxGeometry(stripW, 0.055, stripD),
          thresholdMat,
        );
        strip.position.set(midX, 0.295, midZ);
        boardGroup.add(strip);
      }
    }
  }

  return {
    safeModel,
    roomVisuals,
    corridorFloorMats,
    labels,
    outerFloorMat,
    diceTrayX: tableW / 2 + 3.25,
    tableW,
    tableD,
    animateDecor: (dt: number, elapsed: number) => {
      for (const fn of roomAnimators) fn(dt, elapsed);
    },
  };
}
