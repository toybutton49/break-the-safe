/**
 * ============================================================================
 * 3D SCENE SPATIAL CONSTANTS & COORDINATE HELPERS
 * ============================================================================
 * Single source of truth for board grid scaling, exact surface elevations
 * (preventing Z-fighting or foot clipping), and Safe Room standing arcs.
 */

import * as THREE from 'three';
import { BoardNode, RoomState } from '../game/types';

/** Spacing between adjacent grid cells in Three.js world units. */
export const TILE_SCALE = 1.88;

/** Converts a map grid coordinate (x, z) into 3D world space on the tabletop. */
export function gridToWorld(
  x: number,
  z: number,
  out = new THREE.Vector3(),
): THREE.Vector3 {
  return out.set(x * TILE_SCALE, 0.24, z * TILE_SCALE);
}

/** Exact resting Y elevation for miniatures standing on any board node. */
export function getNodeSurfaceY(node: BoardNode, room?: RoomState): number {
  if (node.kind === 'vault_room') {
    return room && !room.trapRevealed ? 0.465 : 0.39;
  }
  if (node.kind === 'out_of_jail') return 0.365;
  if (
    node.kind === 'safe_room' ||
    node.kind === 'secret_room' ||
    node.kind === 'jail_release' ||
    node.kind === 'jail' ||
    node.kind === 'guard_desk' ||
    node.kind === 'dog_kennel'
  ) {
    return 0.37;
  }
  return 0.31;
}

/**
 * Arranges agents along the visible front/side arc of the Safe Room pad
 * so no miniature is ever occluded behind the central Vault Safe.
 */
export function getSafeRoomSlotOffset(
  slotIdx: number,
  total: number,
): { x: number; z: number } {
  const frontArcAngles =
    total <= 2
      ? [Math.PI * 0.28, Math.PI * 0.72]
      : total === 3
        ? [Math.PI * 0.2, Math.PI * 0.5, Math.PI * 0.8]
        : [Math.PI * 0.14, Math.PI * 0.38, Math.PI * 0.62, Math.PI * 0.86];
  const angle = frontArcAngles[slotIdx % frontArcAngles.length];
  const radius = 3.08;
  return { x: Math.cos(angle) * radius, z: Math.sin(angle) * radius };
}
