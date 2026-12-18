import { DiceRollResult } from './types';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface Quat {
  x: number;
  y: number;
  z: number;
  w: number;
}

export interface DieBodyState {
  pos: Vec3;
  vel: Vec3;
  rot: Vec3; // Euler angles during flight
  angVel: Vec3;
  targetRot: Vec3; // Final Euler alignment that places the rolled face cleanly on top
  settled: boolean;
  settleBlend: number; // 0..1 smooth snap to targetRot once kinetic energy drops
  bounces: number;
}

export interface DiceTraySimulation {
  active: boolean;
  elapsed: number;
  maxDuration: number;
  roll: DiceRollResult | null;
  agentDie: DieBodyState; // d10
  securityDie: DieBodyState; // d6
  lastBounceCount: number;
}

export const TRAY_HALF_X = 2.6;
export const TRAY_HALF_Z = 1.6;
export const DIE_RADIUS = 0.42;
const GRAVITY = -26.0;
const RESTITUTION = 0.48;
const WALL_RESTITUTION = 0.55;
const FLOOR_FRICTION = 0.84;

/**
 * Target Euler orientation for each d6 face (1..6) so the rolled pip count faces +Y (upward).
 * Matches BoxGeometry face order: +X(1), -X(6), +Y(2), -Y(5), +Z(3), -Z(4)
 */
export function getD6TargetEuler(value: number): Vec3 {
  switch (value) {
    case 1:
      return { x: 0, y: 0, z: Math.PI / 2 }; // +X up
    case 6:
      return { x: 0, y: 0, z: -Math.PI / 2 }; // -X up
    case 2:
      return { x: 0, y: 0, z: 0 }; // +Y up
    case 5:
      return { x: Math.PI, y: 0, z: 0 }; // -Y up
    case 3:
      return { x: -Math.PI / 2, y: 0, z: 0 }; // +Z up
    case 4:
    default:
      return { x: Math.PI / 2, y: 0, z: 0 }; // -Z up
  }
}

/**
 * Target Euler orientation for each d10 face (0..9) on our 10-sided decagonal prism/trapezohedron
 * so face `index` tilts cleanly toward the camera/top.
 */
export function getD10TargetEuler(index: number): Vec3 {
  const angle = (index / 10) * Math.PI * 2;
  return {
    x: 0.32, // Gentle tilt toward overhead camera for crisp legibility
    y: -angle,
    z: 0,
  };
}

export function createIdleDiceSim(): DiceTraySimulation {
  return {
    active: false,
    elapsed: 0,
    maxDuration: 1.55,
    roll: null,
    agentDie: {
      pos: { x: -0.9, y: DIE_RADIUS, z: 0.1 },
      vel: { x: 0, y: 0, z: 0 },
      rot: { x: 0.32, y: 0, z: 0 },
      angVel: { x: 0, y: 0, z: 0 },
      targetRot: { x: 0.32, y: 0, z: 0 },
      settled: true,
      settleBlend: 1,
      bounces: 0,
    },
    securityDie: {
      pos: { x: 0.9, y: DIE_RADIUS, z: -0.1 },
      vel: { x: 0, y: 0, z: 0 },
      rot: { x: 0, y: 0.25, z: 0 },
      angVel: { x: 0, y: 0, z: 0 },
      targetRot: { x: 0, y: 0.25, z: 0 },
      settled: true,
      settleBlend: 1,
      bounces: 0,
    },
    lastBounceCount: 0,
  };
}

export function launchDiceRoll(
  roll: DiceRollResult,
  rng: () => number = Math.random,
): DiceTraySimulation {
  const d10Target = getD10TargetEuler(roll.agentDieIndex);
  const d6Target = getD6TargetEuler(roll.securityDieValue);

  return {
    active: true,
    elapsed: 0,
    maxDuration: 1.25,
    roll,
    agentDie: {
      pos: { x: -1.8 + rng() * 0.4, y: 2.8 + rng() * 0.4, z: -0.7 + rng() * 0.4 },
      vel: { x: 4.4 + rng() * 2.0, y: -1.6, z: 1.4 + rng() * 1.6 },
      rot: { x: rng() * 6, y: rng() * 6, z: rng() * 6 },
      angVel: { x: 11 + rng() * 7, y: 9 + rng() * 6, z: -10 - rng() * 6 },
      targetRot: d10Target,
      settled: false,
      settleBlend: 0,
      bounces: 0,
    },
    securityDie: {
      pos: { x: 1.8 - rng() * 0.4, y: 3.1 + rng() * 0.4, z: 0.6 - rng() * 0.4 },
      vel: { x: -4.0 - rng() * 2.0, y: -1.8, z: -1.6 - rng() * 1.4 },
      rot: { x: rng() * 6, y: rng() * 6, z: rng() * 6 },
      angVel: { x: -12 - rng() * 6, y: 10 + rng() * 6, z: 9 + rng() * 6 },
      targetRot: d6Target,
      settled: false,
      settleBlend: 0,
      bounces: 0,
    },
    lastBounceCount: 0,
  };
}

function stepSingleDie(body: DieBodyState, dt: number, elapsed: number, maxDuration: number): void {
  if (body.settled) return;

  body.vel.y += GRAVITY * dt;
  body.pos.x += body.vel.x * dt;
  body.pos.y += body.vel.y * dt;
  body.pos.z += body.vel.z * dt;

  // Floor collision
  if (body.pos.y <= DIE_RADIUS) {
    body.pos.y = DIE_RADIUS;
    if (body.vel.y < -1.1) {
      body.vel.y = -body.vel.y * RESTITUTION;
      body.bounces += 1;
      // Add slight spin perturbation on bounce
      body.angVel.x *= 0.72;
      body.angVel.y *= 0.75;
      body.angVel.z *= 0.72;
    } else {
      body.vel.y = 0;
    }
    const drag = Math.pow(FLOOR_FRICTION, dt * 60);
    body.vel.x *= drag;
    body.vel.z *= drag;
    body.angVel.x *= drag;
    body.angVel.y *= drag;
    body.angVel.z *= drag;
  }

  // Tray wall collisions
  const maxX = TRAY_HALF_X - DIE_RADIUS;
  const maxZ = TRAY_HALF_Z - DIE_RADIUS;
  if (body.pos.x > maxX) {
    body.pos.x = maxX;
    body.vel.x = -Math.abs(body.vel.x) * WALL_RESTITUTION;
    body.bounces += 1;
  } else if (body.pos.x < -maxX) {
    body.pos.x = -maxX;
    body.vel.x = Math.abs(body.vel.x) * WALL_RESTITUTION;
    body.bounces += 1;
  }
  if (body.pos.z > maxZ) {
    body.pos.z = maxZ;
    body.vel.z = -Math.abs(body.vel.z) * WALL_RESTITUTION;
    body.bounces += 1;
  } else if (body.pos.z < -maxZ) {
    body.pos.z = -maxZ;
    body.vel.z = Math.abs(body.vel.z) * WALL_RESTITUTION;
    body.bounces += 1;
  }

  // Integrate spin, then smoothly orient into target rolled face in final 45% of roll
  body.rot.x += body.angVel.x * dt;
  body.rot.y += body.angVel.y * dt;
  body.rot.z += body.angVel.z * dt;

  const progress = elapsed / maxDuration;
  if (progress > 0.55) {
    const t = Math.min(1, (progress - 0.55) / 0.42);
    const blend = 1 - Math.exp(-10 * dt);
    const shortestAngle = (cur: number, target: number) => {
      const diff = Math.atan2(Math.sin(target - cur), Math.cos(target - cur));
      return cur + diff * Math.min(1, blend + t * 0.25);
    };
    body.rot.x = shortestAngle(body.rot.x, body.targetRot.x);
    body.rot.y = shortestAngle(body.rot.y, body.targetRot.y);
    body.rot.z = shortestAngle(body.rot.z, body.targetRot.z);
    body.settleBlend = t;
  }

  if (elapsed >= maxDuration) {
    body.pos.y = DIE_RADIUS;
    body.vel.x = 0;
    body.vel.y = 0;
    body.vel.z = 0;
    body.rot = { ...body.targetRot };
    body.settled = true;
    body.settleBlend = 1;
  }
}

/**
 * Advances the 3D dice physics simulation by `rawDt` seconds using fixed 0.02s substeps
 * so physics trajectories and total roll duration stay consistent on GPU and software WebGL.
 */
export function stepDiceSimulation(
  sim: DiceTraySimulation,
  rawDt: number,
): { bounced: boolean; justFinished: boolean } {
  if (!sim.active) return { bounced: false, justFinished: false };
  const clampedTotal = Math.min(Math.max(rawDt, 0.001), 0.35);
  const subStep = 0.02;
  let remaining = clampedTotal;

  while (remaining > 0.0001 && sim.active) {
    const step = Math.min(remaining, subStep);
    remaining -= step;
    sim.elapsed += step;

    stepSingleDie(sim.agentDie, step, sim.elapsed, sim.maxDuration);
    stepSingleDie(sim.securityDie, step, sim.elapsed, sim.maxDuration);

    // Die-to-die elastic separation impulse so the two 3D dice never interpenetrate!
    const dx = sim.securityDie.pos.x - sim.agentDie.pos.x;
    const dz = sim.securityDie.pos.z - sim.agentDie.pos.z;
    const distSq = dx * dx + dz * dz;
    const minDist = DIE_RADIUS * 2.25;
    if (distSq > 0.0001 && distSq < minDist * minDist) {
      const dist = Math.sqrt(distSq);
      const nx = dx / dist;
      const nz = dz / dist;
      const overlap = (minDist - dist) * 0.5;
      sim.agentDie.pos.x -= nx * overlap;
      sim.agentDie.pos.z -= nz * overlap;
      sim.securityDie.pos.x += nx * overlap;
      sim.securityDie.pos.z += nz * overlap;
      sim.agentDie.vel.x -= nx * 1.4;
      sim.agentDie.vel.z -= nz * 1.4;
      sim.securityDie.vel.x += nx * 1.4;
      sim.securityDie.vel.z += nz * 1.4;
    }

    if (sim.agentDie.settled && sim.securityDie.settled) {
      sim.active = false;
      break;
    }
  }

  const totalBounces = sim.agentDie.bounces + sim.securityDie.bounces;
  const bounced = totalBounces > sim.lastBounceCount;
  sim.lastBounceCount = totalBounces;

  if (!sim.active) {
    return { bounced, justFinished: true };
  }
  return { bounced, justFinished: false };
}
