/**
 * ============================================================================
 * GAME ENGINE — Corridor Movement, Secret Passages & Pathfinding
 * ============================================================================
 * Implements the official Break the Safe movement rules:
 *  - Move `steps` spaces along corridors without switching direction mid-move.
 *  - Exact roll is NOT required to enter any room; entering a room stops movement.
 *  - Starting inside any open Secret Passage lets you teleport directly to any
 *    other open Secret Passage (ending movement for the turn).
 *  - Two or more agents may freely occupy the same corridor or room space.
 */

import { getMapById, getNodeMap } from '../maps';
import { AgentPlayer, BoardMapDef, GameState } from '../types';
import { getOpenSecretPassageNodes } from './helpers';
import { isAgentCaughtAtNode } from './security';

/**
 * Computes all legal destination node IDs for `agent` given `steps` remaining.
 */
export function computeReachableNodes(
  state: GameState,
  agent: AgentPlayer,
  steps: number,
): string[] {
  if (agent.inJail || agent.stunnedTurns > 0 || steps <= 0) return [];
  const mapDef = getMapById(state.config.mapId);
  const nodeMap = getNodeMap(mapDef);
  const reachable = new Set<string>();

  // 1. Secret Passage network teleportation (if starting in an open Secret Passage)
  const openPassages = getOpenSecretPassageNodes(state, mapDef);
  if (openPassages.includes(agent.nodeId)) {
    for (const pid of openPassages) {
      if (pid !== agent.nodeId) reachable.add(pid);
    }
  }

  // 2. Depth-first corridor walk forbidding immediate reversal (`prevId`)
  interface WalkFrame {
    nodeId: string;
    prevId: string | null;
    used: number;
  }
  const stack: WalkFrame[] = [{ nodeId: agent.nodeId, prevId: null, used: 0 }];
  const visitedState = new Set<string>();

  while (stack.length > 0) {
    const { nodeId, prevId, used } = stack.pop()!;
    if (used >= steps) continue;

    const node = nodeMap.get(nodeId);
    if (!node) continue;

    for (const nextId of node.neighbors) {
      // Official rule: cannot switch directions mid-move
      if (nextId === prevId) continue;
      const nextNode = nodeMap.get(nextId);
      if (!nextNode) continue;

      // Agents cannot walk directly into Jail, Guard Desk, or Dog Kennel
      if (
        nextNode.kind === 'jail' ||
        nextNode.kind === 'guard_desk' ||
        nextNode.kind === 'dog_kennel'
      ) {
        continue;
      }

      const nextUsed = used + 1;
      const isStopRoom =
        nextNode.kind === 'safe_room' ||
        nextNode.kind === 'vault_room' ||
        nextNode.kind === 'secret_room' ||
        nextNode.kind === 'jail_release';

      if (isStopRoom) {
        // Exact roll NOT required to enter a room; entering stops movement
        reachable.add(nextId);
      } else if (nextUsed === steps) {
        reachable.add(nextId);
      } else {
        const visitKey = `${nextId}|${nodeId}|${nextUsed}`;
        if (!visitedState.has(visitKey)) {
          visitedState.add(visitKey);
          stack.push({ nodeId: nextId, prevId: nodeId, used: nextUsed });
        }
      }
    }
  }

  reachable.delete(agent.nodeId);
  return Array.from(reachable);
}

/**
 * Finds a legal single-turn corridor walk between `startId` and `endId`
 * (without cutting through intermediate rooms or reversing direction mid-move).
 * When `maxSteps` is provided:
 *  - Entering a room (`endId` is a room) may use <= `maxSteps` steps.
 *  - Stopping on a corridor (`endId` is a corridor) matches `maxSteps` steps when possible.
 * Optionally avoids Guard/Dog capture tiles so agents automatically take safe routes.
 */
export function findSingleTurnPath(
  mapDef: BoardMapDef,
  startId: string,
  endId: string,
  avoidSecurityState?: GameState,
  maxSteps?: number,
): string[] | null {
  if (startId === endId) return [startId];
  const nodeMap = getNodeMap(mapDef);
  const endNode = nodeMap.get(endId);
  if (!endNode) return null;

  const isStopRoom = (kind: string) =>
    kind === 'vault_room' ||
    kind === 'secret_room' ||
    kind === 'jail_release' ||
    kind === 'safe_room';

  const endIsRoom = isStopRoom(endNode.kind);

  // When maxSteps is specified for a corridor destination, match exact step count without reversing
  if (typeof maxSteps === 'number' && maxSteps > 0) {
    interface Frame {
      path: string[];
      prevId: string | null;
    }
    const queue: Frame[] = [{ path: [startId], prevId: null }];
    const visited = new Set<string>([`${startId}|null|0`]);

    while (queue.length > 0) {
      const { path, prevId } = queue.shift()!;
      const used = path.length - 1;
      if (used >= maxSteps) continue;
      const cur = path[path.length - 1];
      const node = nodeMap.get(cur);
      if (!node) continue;

      for (const nextId of node.neighbors) {
        if (nextId === prevId) continue;
        const nextNode = nodeMap.get(nextId);
        if (!nextNode) continue;

        if (
          nextNode.kind === 'jail' ||
          nextNode.kind === 'guard_desk' ||
          nextNode.kind === 'dog_kennel'
        ) {
          continue;
        }
        if (avoidSecurityState && isAgentCaughtAtNode(avoidSecurityState, mapDef, nextId)) {
          continue;
        }

        const nextUsed = used + 1;
        if (nextId === endId && (endIsRoom || nextUsed === maxSteps)) {
          return [...path, nextId];
        }
        if (isStopRoom(nextNode.kind)) continue;

        const key = `${nextId}|${cur}|${nextUsed}`;
        if (!visited.has(key)) {
          visited.add(key);
          queue.push({ path: [...path, nextId], prevId: cur });
        }
      }
    }
    // Fallback to shortest BFS below if no exact-step safe path existed
  }

  const visited = new Set<string>([startId]);
  const queue: string[][] = [[startId]];

  while (queue.length > 0) {
    const path = queue.shift()!;
    const cur = path[path.length - 1];
    const node = nodeMap.get(cur);
    if (!node) continue;

    for (const nextId of node.neighbors) {
      if (visited.has(nextId)) continue;
      const nextNode = nodeMap.get(nextId);
      if (!nextNode) continue;

      if (
        nextNode.kind === 'jail' ||
        nextNode.kind === 'guard_desk' ||
        nextNode.kind === 'dog_kennel'
      ) {
        continue;
      }

      if (avoidSecurityState && isAgentCaughtAtNode(avoidSecurityState, mapDef, nextId)) {
        continue;
      }

      if (nextId === endId) {
        return [...path, nextId];
      }

      if (isStopRoom(nextNode.kind)) {
        continue;
      }

      visited.add(nextId);
      queue.push([...path, nextId]);
    }
  }

  return null;
}

/**
 * Finds shortest multi-turn strategic path across the whole facility graph
 * (allowing passage through rooms across turns and Secret Passage teleports).
 * Used by cooperative CPU helpers to plan accurate routes to Vaults, Jail Releases, and Safe!
 */
export function findStrategicDistance(
  state: GameState,
  mapDef: BoardMapDef,
  startId: string,
  endId: string,
): number {
  if (startId === endId) return 0;
  const nodeMap = getNodeMap(mapDef);
  const openPassages = getOpenSecretPassageNodes(state, mapDef);
  const openPassageSet = new Set(openPassages);

  const visited = new Set<string>([startId]);
  const queue: [string, number][] = [[startId, 0]];

  while (queue.length > 0) {
    const [cur, dist] = queue.shift()!;
    const node = nodeMap.get(cur);
    if (!node) continue;

    const nextIds: string[] = [...node.neighbors];
    // Secret Passage teleport edges count as 1 strategic hop
    if (openPassageSet.has(cur)) {
      for (const pid of openPassages) {
        if (pid !== cur) nextIds.push(pid);
      }
    }

    for (const nextId of nextIds) {
      if (visited.has(nextId)) continue;
      const nextNode = nodeMap.get(nextId);
      if (!nextNode) continue;
      if (
        nextNode.kind === 'jail' ||
        nextNode.kind === 'guard_desk' ||
        nextNode.kind === 'dog_kennel'
      ) {
        continue;
      }
      if (nextId === endId) return dist + 1;
      visited.add(nextId);
      queue.push([nextId, dist + 1]);
    }
  }

  return 999;
}
