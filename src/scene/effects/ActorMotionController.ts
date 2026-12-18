/**
 * ============================================================================
 * ACTOR MOTION CONTROLLER (Waypoint Hopping, Hatch Teleports, Squash & Stretch)
 * ============================================================================
 * Drives crisp tile-by-tile tabletop movement for Agents, Guard, and Dog:
 *  - Smooth ease-in-out hop arcs along multi-tile corridors
 *  - Secret Passage hatch drop-down / pop-up transitions (zero wall clipping)
 *  - Subtle squash-and-stretch landing rebound for tactile AAA miniature feel
 *  - Smooth heading alignment for directional NPC patrols
 */

import * as THREE from 'three';

export interface ActorMotion {
  currentPos: THREE.Vector3;
  startPos: THREE.Vector3;
  targetPos: THREE.Vector3;
  waypoints: THREE.Vector3[];
  hopProgress: number;
  stepSpeed: number;
  arcHeight: number;
  isTeleport: boolean;
  faceDirection: boolean;
  lastNodeId: string;
  baseScale: number;
  landingBounce: number;
}

export function createStaticMotion(
  pos: THREE.Vector3,
  nodeId: string,
  baseScale = 1.22,
  faceDirection = false,
): ActorMotion {
  return {
    currentPos: pos.clone(),
    startPos: pos.clone(),
    targetPos: pos.clone(),
    waypoints: [],
    hopProgress: 1,
    stepSpeed: 5.5,
    arcHeight: 0.45,
    isTeleport: false,
    faceDirection,
    lastNodeId: nodeId,
    baseScale,
    landingBounce: 0,
  };
}

export function enqueueActorMotion(
  motion: ActorMotion,
  points: THREE.Vector3[],
  options: { isTeleport?: boolean; arcHeight?: number; stepSpeed?: number },
): void {
  if (points.length === 0) return;
  motion.isTeleport = Boolean(options.isTeleport);
  motion.arcHeight = options.arcHeight ?? (points.length > 2 ? 0.38 : 0.52);
  motion.stepSpeed = options.stepSpeed ?? (points.length > 3 ? 6.4 : 4.8);
  motion.startPos.copy(motion.currentPos);
  motion.targetPos.copy(points[0]);
  motion.waypoints = points.slice(1);
  motion.hopProgress = 0;
}

/**
 * Advances an actor's hop/teleport animation and applies tactile squash-and-stretch.
 * Returns true on the exact frame the actor touches down on a tile.
 */
export function stepActorMotion(
  motion: ActorMotion,
  mesh: THREE.Object3D,
  dt: number,
): boolean {
  let justLanded = false;

  if (motion.hopProgress < 1) {
    motion.hopProgress = Math.min(1, motion.hopProgress + dt * motion.stepSpeed);
    if (motion.isTeleport) {
      if (motion.hopProgress < 0.5) {
        const p = motion.hopProgress * 2;
        mesh.position.set(motion.startPos.x, motion.startPos.y - p * 0.9, motion.startPos.z);
      } else {
        const p = (motion.hopProgress - 0.5) * 2;
        motion.currentPos.copy(motion.targetPos);
        mesh.position.set(
          motion.targetPos.x,
          motion.targetPos.y - (1 - p) * 0.9,
          motion.targetPos.z,
        );
      }
    } else {
      const t =
        motion.hopProgress < 0.5
          ? 2 * motion.hopProgress * motion.hopProgress
          : 1 - Math.pow(-2 * motion.hopProgress + 2, 2) / 2;
      motion.currentPos.lerpVectors(motion.startPos, motion.targetPos, t);
      const hopArc = Math.sin(motion.hopProgress * Math.PI) * motion.arcHeight;
      mesh.position.set(motion.currentPos.x, motion.currentPos.y + hopArc, motion.currentPos.z);

      // Gentle upward stretch near apex of hop
      const stretch = Math.sin(motion.hopProgress * Math.PI) * 0.08;
      const bs = motion.baseScale;
      mesh.scale.set(bs * (1 - stretch * 0.45), bs * (1 + stretch), bs * (1 - stretch * 0.45));

      if (motion.faceDirection) {
        const dx = motion.targetPos.x - motion.startPos.x;
        const dz = motion.targetPos.z - motion.startPos.z;
        if (dx * dx + dz * dz > 0.001) {
          const desiredYaw = Math.atan2(dx, dz);
          let diff = desiredYaw - mesh.rotation.y;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          mesh.rotation.y += diff * Math.min(1, dt * 16);
        }
      }
    }

    if (motion.hopProgress >= 1) {
      motion.currentPos.copy(motion.targetPos);
      mesh.position.copy(motion.targetPos);
      if (motion.waypoints.length > 0) {
        const nextPt = motion.waypoints.shift()!;
        motion.startPos.copy(motion.currentPos);
        motion.targetPos.copy(nextPt);
        motion.isTeleport = false;
        motion.hopProgress = 0;
      } else {
        motion.landingBounce = 1.0;
        justLanded = true;
      }
    }
  } else {
    mesh.position.copy(motion.targetPos);
    if (motion.landingBounce > 0.001) {
      motion.landingBounce = Math.max(0, motion.landingBounce - dt * 6.5);
      const squash = Math.sin(motion.landingBounce * Math.PI) * 0.11;
      const bs = motion.baseScale;
      mesh.scale.set(bs * (1 + squash * 0.6), bs * (1 - squash), bs * (1 + squash * 0.6));
    } else {
      mesh.scale.setScalar(motion.baseScale);
    }
  }

  return justLanded;
}
