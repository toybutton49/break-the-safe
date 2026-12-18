/**
 * ============================================================================
 * 3D SPECIAL LANDMARK ROOM BUILDER
 * ============================================================================
 * Builds architecturally framed special facility bays (Jail Lockup, Jail Release,
 * Secret Passage Hatch, Guard Checkpoint Desk, Security Dog Kennel, Out of Jail)
 * and automatically orients each modular landmark asset so furniture/consoles
 * never obstruct corridor doorways on any map.
 */

import * as THREE from 'three';
import { BoardMapDef, BoardNode } from '../../game/types';
import {
  AnimatedAssetHandle,
  createDogKennelAsset,
  createGuardDeskAsset,
  createJailCellAsset,
  createJailReleaseConsoleAsset,
  createSecretHatchAsset,
} from '../assets';
import { gridToWorld, TILE_SCALE } from '../constants';
import { BoardLabelSpec } from '../effects/BoardLabelLayer';

export interface SpecialRoomTextures {
  secretTex: THREE.CanvasTexture;
  releaseTex: THREE.CanvasTexture;
  jailTex: THREE.CanvasTexture;
  outOfJailTex: THREE.CanvasTexture;
  guardDeskTex: THREE.CanvasTexture;
  dogKennelTex: THREE.CanvasTexture;
}

export interface SpecialRoomBuildResult {
  group: THREE.Group;
  labelSpec: BoardLabelSpec | null;
  animate: (dt: number, elapsed: number) => void;
}

/**
 * Picks a cardinal direction (dx, dz) pointing TOWARD the open side / corridor entrance
 * so rear-mounted consoles, kennels, desks, and hatches never block a doorway.
 */
function pickOpenFacingDirection(
  node: BoardNode,
  mapDef: BoardMapDef,
  nodeMap: Map<string, BoardNode>,
): { x: number; z: number } {
  const doorDirs = new Set<string>();
  for (const nId of node.neighbors) {
    const nb = nodeMap.get(nId);
    if (!nb) continue;
    const dx = nb.x - node.x;
    const dz = nb.z - node.z;
    if (Math.abs(dx) >= Math.abs(dz)) {
      doorDirs.add(`${Math.sign(dx)},0`);
    } else {
      doorDirs.add(`0,${Math.sign(dz)}`);
    }
  }

  // For guard_desk and dog_kennel (which sit outside the ring with no graph neighbor),
  // face cleanly inward toward the center of the board (0, 0).
  if (doorDirs.size === 0) {
    if (Math.abs(node.x) >= Math.abs(node.z)) {
      return { x: node.x >= 0 ? -1 : 1, z: 0 };
    }
    return { x: 0, z: node.z >= 0 ? -1 : 1 };
  }

  // Prefer placing the back prop on the North edge (facing South +Z toward camera)
  // whenever North does not have a doorway; otherwise pick any solid non-door wall.
  const backCandidates: Array<{ backKey: string; openX: number; openZ: number }> = [
    { backKey: '0,-1', openX: 0, openZ: 1 },
    { backKey: '-1,0', openX: 1, openZ: 0 },
    { backKey: '1,0', openX: -1, openZ: 0 },
    { backKey: '0,1', openX: 0, openZ: -1 },
  ];

  for (const c of backCandidates) {
    if (!doorDirs.has(c.backKey)) {
      return { x: c.openX, z: c.openZ };
    }
  }

  // Fallback: face toward the first neighbor
  const firstNb = nodeMap.get(node.neighbors[0]);
  if (firstNb) {
    const dx = firstNb.x - node.x;
    const dz = firstNb.z - node.z;
    if (Math.abs(dx) >= Math.abs(dz)) {
      return { x: Math.sign(dx) || 1, z: 0 };
    }
    return { x: 0, z: Math.sign(dz) || 1 };
  }
  return { x: 0, z: 1 };
}

export function buildSpecialRoom(
  node: BoardNode,
  mapDef: BoardMapDef,
  nodeMap: Map<string, BoardNode>,
  textures: SpecialRoomTextures,
  brassTrimMat: THREE.Material,
  stoneBumpTex?: THREE.Texture,
): SpecialRoomBuildResult {
  const wp = gridToWorld(node.x, node.z);
  const group = new THREE.Group();
  group.position.set(wp.x, 0.24, wp.z);

  const texMap: Record<string, THREE.CanvasTexture> = {
    secret_room: textures.secretTex,
    jail_release: textures.releaseTex,
    jail: textures.jailTex,
    out_of_jail: textures.outOfJailTex,
    guard_desk: textures.guardDeskTex,
    dog_kennel: textures.dogKennelTex,
  };

  const isOutOfJail = node.kind === 'out_of_jail';
  const padSize = isOutOfJail ? TILE_SCALE * 0.96 : TILE_SCALE * 1.74;

  // Stepped dark plinth frame around spacious special room bays
  if (!isOutOfJail) {
    const curbMat = new THREE.MeshStandardMaterial({
      color: 0x1a1e26,
      roughness: 0.48,
      metalness: 0.35,
    });
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(padSize + 0.14, 0.11, padSize + 0.14),
      curbMat,
    );
    plinth.position.y = 0.045;
    plinth.receiveShadow = true;
    group.add(plinth);

    // Subtle brass corner rivets on the bay plinth
    const halfP = padSize / 2 + 0.01;
    for (const cx of [-halfP, halfP]) {
      for (const cz of [-halfP, halfP]) {
        const rivet = new THREE.Mesh(
          new THREE.CylinderGeometry(0.06, 0.075, 0.14, 8),
          brassTrimMat,
        );
        rivet.position.set(cx, 0.07, cz);
        group.add(rivet);
      }
    }
  }

  // Printed architectural floor tile pad with glossy enamel clearcoat & stone micro-relief
  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(padSize, 0.12, padSize),
    new THREE.MeshPhysicalMaterial({
      map: texMap[node.kind],
      color: 0xffffff,
      roughness: 0.38,
      metalness: 0.12,
      bumpMap: stoneBumpTex,
      bumpScale: 0.005,
      clearcoat: 0.26,
      clearcoatRoughness: 0.3,
    }),
  );
  pad.position.y = 0.065;
  pad.receiveShadow = true;
  group.add(pad);

  // Attach dedicated modular landmark asset cleanly oriented away from doorways
  const openDir = pickOpenFacingDirection(node, mapDef, nodeMap);
  let assetHandle: AnimatedAssetHandle | null = null;

  if (node.kind === 'jail') {
    assetHandle = createJailCellAsset();
    assetHandle.group.position.y = 0.125;
  } else if (node.kind === 'guard_desk') {
    assetHandle = createGuardDeskAsset();
    assetHandle.group.position.y = 0.125;
    // GuardDeskAsset has its open stanchions at -Z and desk at +Z
    assetHandle.group.rotation.y = Math.atan2(-openDir.x, -openDir.z);
  } else if (node.kind === 'dog_kennel') {
    assetHandle = createDogKennelAsset();
    assetHandle.group.position.y = 0.125;
    // DogKennelAsset has its house at -Z facing +Z
    assetHandle.group.rotation.y = Math.atan2(openDir.x, openDir.z);
  } else if (node.kind === 'secret_room') {
    assetHandle = createSecretHatchAsset();
    assetHandle.group.position.y = 0.125;
    // SecretHatchAsset has its open hatch leaf at -Z facing +Z
    assetHandle.group.rotation.y = Math.atan2(openDir.x, openDir.z);
  } else if (node.kind === 'jail_release') {
    assetHandle = createJailReleaseConsoleAsset();
    assetHandle.group.position.y = 0.125;
    // JailReleaseConsoleAsset has its terminal at -Z facing +Z
    assetHandle.group.rotation.y = Math.atan2(openDir.x, openDir.z);
  }

  if (assetHandle) {
    group.add(assetHandle.group);
  }

  const signMeta: Record<string, { title: string; sub: string; color: string }> = {
    secret_room: { title: 'SECRET PASSAGE', sub: 'TELEPORT', color: '#157f4d' },
    jail_release: { title: 'JAIL RELEASE', sub: 'FREE ALL', color: '#c97810' },
    jail: { title: 'JAIL', sub: 'DETENTION', color: '#c92a1e' },
    out_of_jail: { title: 'OUT OF JAIL', sub: 'SAFE TILE', color: '#157f4d' },
    guard_desk: { title: 'GUARD DESK', sub: 'GUARD POST', color: '#e03124' },
    dog_kennel: { title: 'DOG KENNEL', sub: 'DOG POST', color: '#8f1535' },
  };

  const meta = signMeta[node.kind];
  let labelSpec: BoardLabelSpec | null = null;
  if (meta) {
    const isJail = node.kind === 'jail';
    const isGuardDesk = node.kind === 'guard_desk';
    const isDogKennel = node.kind === 'dog_kennel';
    const offsetX = isJail ? -0.25 : isOutOfJail ? 0.12 : 0;
    const offsetY = isGuardDesk
      ? 1.55
      : isDogKennel
        ? 2.35
        : isJail
          ? 2.35
          : isOutOfJail
            ? 1.25
            : 2.15;
    const offsetZ = isGuardDesk
      ? 1.65
      : isOutOfJail
        ? 0.12
        : -1.18;
    labelSpec = {
      id: node.id,
      title: meta.title,
      subtitle: meta.sub,
      accentHex: meta.color,
      worldPos: new THREE.Vector3(wp.x + offsetX, offsetY, wp.z + offsetZ),
      compact: true,
    };
  }

  return {
    group,
    labelSpec,
    animate: (dt: number, elapsed: number) => {
      assetHandle?.animate?.(dt, elapsed);
    },
  };
}
