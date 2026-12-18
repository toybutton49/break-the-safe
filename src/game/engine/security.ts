/**
 * ============================================================================
 * GAME ENGINE — Facility Security (Guard LOS, Dog Scent & Jail System)
 * ============================================================================
 * Implements the exact Break the Safe Guard & Dog capture rules:
 *  - Guard: Sees anywhere down the same straight corridor line (regardless of
 *    facing direction). Cannot catch while on GUARD AWAKE or inside rooms /
 *    OUT OF JAIL.
 *  - Dog: Smells any agent within 6 corridor spaces in ANY direction including
 *    around corners. Cannot catch while on DOG AWAKE or inside rooms / OUT OF JAIL.
 *  - Capturing sends the agent directly to JAIL; releasing moves all jailed
 *    agents to the safe striped OUT OF JAIL space.
 */

import { getMapById, getNodeMap } from '../maps';
import { BoardMapDef, GameState } from '../types';
import { appendLog, emitVisual, isCorridorKind } from './helpers';

/**
 * Shortest corridor-only BFS distance between two corridor nodes.
 * Used to calculate the Guard Dog's exact 6-space around-the-corner scent radius.
 */
export function getCorridorDistance(
  mapDef: BoardMapDef,
  startId: string,
  targetId: string,
  maxDist = 6,
): number {
  if (startId === targetId) return 0;
  const nodeMap = getNodeMap(mapDef);
  const startNode = nodeMap.get(startId);
  const targetNode = nodeMap.get(targetId);
  if (!startNode || !targetNode) return Infinity;
  if (!isCorridorKind(startNode.kind) || !isCorridorKind(targetNode.kind)) return Infinity;

  const visited = new Set<string>([startId]);
  const queue: [string, number][] = [[startId, 0]];

  while (queue.length > 0) {
    const [cur, dist] = queue.shift()!;
    if (dist >= maxDist) continue;
    const node = nodeMap.get(cur);
    if (!node) continue;

    for (const nextId of node.neighbors) {
      if (visited.has(nextId)) continue;
      const nextNode = nodeMap.get(nextId);
      if (!nextNode || !isCorridorKind(nextNode.kind)) continue;
      if (nextId === targetId) return dist + 1;
      visited.add(nextId);
      queue.push([nextId, dist + 1]);
    }
  }
  return Infinity;
}

/**
 * Checks whether a board tile is currently inside the Patrol Guard's capture corridor.
 */
export function isNodeCaughtByGuard(
  state: GameState,
  mapDef: BoardMapDef,
  nodeId: string,
): boolean {
  if (!state.guard.awake) return false;
  const nodeMap = getNodeMap(mapDef);
  const guardNode = nodeMap.get(state.guard.nodeId);
  const targetNode = nodeMap.get(nodeId);
  if (!guardNode || !targetNode) return false;

  // Official rule: Guard cannot catch while standing on GUARD AWAKE
  if (guardNode.kind === 'guard_awake') return false;
  // Official rule: Guard cannot see inside rooms or onto OUT OF JAIL
  if (!isCorridorKind(targetNode.kind)) return false;

  if (guardNode.id === targetNode.id) return true;
  const gLines = guardNode.corridorLine ?? [];
  const tLines = targetNode.corridorLine ?? [];
  return gLines.some((line) => tLines.includes(line));
}

/**
 * Checks whether a board tile is currently within the Guard Dog's exact 6-space scent radius.
 */
export function isNodeCaughtByDog(
  state: GameState,
  mapDef: BoardMapDef,
  nodeId: string,
): boolean {
  if (!state.dog.awake) return false;
  const nodeMap = getNodeMap(mapDef);
  const dogNode = nodeMap.get(state.dog.nodeId);
  const targetNode = nodeMap.get(nodeId);
  if (!dogNode || !targetNode) return false;

  // Official rule: Dog cannot catch while standing on DOG AWAKE
  if (dogNode.kind === 'dog_awake') return false;
  // Official rule: Dog cannot smell inside rooms or onto OUT OF JAIL
  if (!isCorridorKind(targetNode.kind)) return false;

  const dist = getCorridorDistance(mapDef, dogNode.id, targetNode.id, 6);
  return dist <= 6;
}

/**
 * Returns `'guard'`, `'dog'`, or `null` if an agent standing at `nodeId` is safe.
 */
export function isAgentCaughtAtNode(
  state: GameState,
  mapDef: BoardMapDef,
  nodeId: string,
): 'guard' | 'dog' | null {
  if (isNodeCaughtByGuard(state, mapDef, nodeId)) return 'guard';
  if (isNodeCaughtByDog(state, mapDef, nodeId)) return 'dog';
  return null;
}

/**
 * Sends a caught agent immediately to Jail and emits alert cues.
 */
export function sendAgentToJail(
  state: GameState,
  agentIndex: number,
  catcher: 'guard' | 'dog',
): GameState {
  const agents = state.agents.map((a, idx) =>
    idx === agentIndex
      ? {
          ...a,
          nodeId: 'jail',
          inJail: true,
          timesJailed: a.timesJailed + 1,
        }
      : a,
  );
  const victim = agents[agentIndex];
  const label = catcher === 'guard' ? 'Guard spotted' : 'Dog smelled';
  let next: GameState = {
    ...state,
    agents,
    caughtByHoundCount: state.caughtByHoundCount + (catcher === 'dog' ? 1 : 0),
  };
  next = appendLog(next, victim.name, `${label} ${victim.name} — sent to JAIL!`, 'danger');
  next = emitVisual(next, 'caught', 'jail', victim.id);
  return next;
}

/**
 * Evaluates Guard & Dog catch zones against every non-jailed agent.
 * Called immediately after Guard and Dog complete their patrol movement.
 */
export function checkAllAgentsSecurityCatch(state: GameState): GameState {
  const mapDef = getMapById(state.config.mapId);
  let next = state;
  for (let i = 0; i < next.agents.length; i++) {
    const agent = next.agents[i];
    if (agent.inJail) continue;
    const caughtBy = isAgentCaughtAtNode(next, mapDef, agent.nodeId);
    if (caughtBy) {
      next = sendAgentToJail(next, i, caughtBy);
    }
  }
  return next;
}

/**
 * Releases ALL currently jailed agents onto the safe striped OUT OF JAIL space.
 */
export function releaseAllJailedAgents(state: GameState, reason: string): GameState {
  const anyJailed = state.agents.some((a) => a.inJail);
  if (!anyJailed) return state;

  const agents = state.agents.map((a) =>
    a.inJail ? { ...a, inJail: false, nodeId: 'out_of_jail' } : a,
  );
  let next: GameState = {
    ...state,
    agents,
    escapedJailCount: state.escapedJailCount + 1,
  };
  next = appendLog(next, 'Jailbreak', reason, 'success');
  next = emitVisual(next, 'jailbreak', 'out_of_jail');
  return next;
}
