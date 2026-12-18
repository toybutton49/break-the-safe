/**
 * ============================================================================
 * COOPERATIVE CPU HELPER BRAIN & HAZARD-AWARE PATHING
 * ============================================================================
 * Generic, reliable cooperative AI for CPU Squad Helpers following authentic
 * Break the Safe rules:
 *  - Evaluates single-turn pass-through safety via findSingleTurnPath() so CPU
 *    teammates never blindly walk through Guard LOS or Dog 6-tile scent.
 *  - Uses Secret-Passage-aware strategic BFS (findStrategicDistance) to pick
 *    shortest routes across the complex.
 *  - Coordinates as a real team: spreads out across unrevealed vaults, teams up
 *    on 500-Pound Weight, rushes Jail Release for captured allies, relays exact
 *    Tool Cards via the Robot, plays Lock Pick / Telephone / Bone / Radio
 *    Jammer / Dog Whistle / Jet Board at the right moment, and chooses "Stay
 *    Put" safely inside rooms when Guard/Dog block the doorway.
 */

import { BOOBY_TRAP_INFO } from './catalog';
import {
  canCrackSafe,
  canDisarmCurrentRoom,
  findSingleTurnPath,
  findStrategicDistance,
  getOpenSecretPassageNodes,
  getTotalKeysCollected,
  isNodeCaughtByDog,
  isNodeCaughtByGuard,
} from './engine';
import { getMapById, getNodeMap } from './maps';
import { AgentId, BoardMapDef, GameState } from './types';

export type CpuDecision =
  | { kind: 'crack_safe' }
  | { kind: 'disarm' }
  | { kind: 'utility'; cardUid: string }
  | { kind: 'robot_relay'; targetAgentId: AgentId; cardUid?: string }
  | { kind: 'move'; destinationNodeId: string }
  | { kind: 'skip_move' }
  | { kind: 'end_turn' };

function isSafeShelterNode(kind: string): boolean {
  return (
    kind === 'vault_room' ||
    kind === 'safe_room' ||
    kind === 'secret_room' ||
    kind === 'jail_release' ||
    kind === 'out_of_jail'
  );
}

/**
 * Computes patrol tiles the Guard or Dog is likely to occupy in the next 1..4 steps
 * so CPU helpers avoid lingering directly in front of an approaching patrol.
 */
function getUpcomingPatrolNodes(
  state: GameState,
  mapDef: BoardMapDef,
): { guardSoon: Set<string>; dogSoon: Set<string> } {
  const guardSoon = new Set<string>();
  const dogSoon = new Set<string>();

  if (state.guard.awake && mapDef.guardPatrolPath.length > 0) {
    for (let step = 1; step <= 4; step++) {
      const idx = (state.guard.patrolIndex + step) % mapDef.guardPatrolPath.length;
      guardSoon.add(mapDef.guardPatrolPath[idx]);
    }
  }
  if (state.dog.awake && mapDef.dogPatrolPath.length > 0) {
    for (let step = 1; step <= 4; step++) {
      const idx = (state.dog.patrolIndex + step) % mapDef.dogPatrolPath.length;
      dogSoon.add(mapDef.dogPatrolPath[idx]);
    }
  }

  return { guardSoon, dogSoon };
}

/**
 * Checks whether the active CPU Helper should play a single-use Utility Tool Card
 * during their action phase.
 */
function findHelpfulUtilityPlay(state: GameState, mapDef: BoardMapDef): CpuDecision | null {
  const agent = state.agents[state.activeAgentIndex];
  const nodeMap = getNodeMap(mapDef);

  // 1. Inside Jail -> immediately play Lock Pick to free all jailed agents!
  if (agent.inJail) {
    const lockPick = agent.cards.find((c) => c.type === 'lock_pick');
    if (lockPick) return { kind: 'utility', cardUid: lockPick.uid };
    return null;
  }

  const curNode = nodeMap.get(agent.nodeId);
  const anyAllyInCorridor = state.agents.some((a) => {
    if (a.inJail) return false;
    const n = nodeMap.get(a.nodeId);
    return n ? !isSafeShelterNode(n.kind) : false;
  });

  const adjacentGuardThreat =
    curNode?.neighbors.some((nbId) => isNodeCaughtByGuard(state, mapDef, nbId)) ?? false;
  const adjacentDogThreat =
    curNode?.neighbors.some((nbId) => isNodeCaughtByDog(state, mapDef, nbId)) ?? false;

  // 2. Counter Guard when Guard threatens an exposed ally or blocks our doorway
  if (state.guard.awake && (anyAllyInCorridor || adjacentGuardThreat)) {
    const phone = agent.cards.find((c) => c.type === 'telephone');
    if (phone) return { kind: 'utility', cardUid: phone.uid };
    const jammer = agent.cards.find((c) => c.type === 'radio_jammer');
    if (jammer && mapDef.guardPatrolPath.length > 0) {
      const steps = state.lastRoll?.securityDieValue ?? 3;
      const len = mapDef.guardPatrolPath.length;
      const newIdx = (state.guard.patrolIndex - steps + len * 4) % len;
      const simState: GameState = {
        ...state,
        guard: { ...state.guard, patrolIndex: newIdx, nodeId: mapDef.guardPatrolPath[newIdx] },
      };
      const wouldCatchAlly = state.agents.some(
        (a) => !a.inJail && isNodeCaughtByGuard(simState, mapDef, a.nodeId),
      );
      if (!wouldCatchAlly) return { kind: 'utility', cardUid: jammer.uid };
    }
  }

  // 3. Counter Dog when Dog threatens an exposed ally or blocks our doorway
  if (state.dog.awake && (anyAllyInCorridor || adjacentDogThreat)) {
    const bone = agent.cards.find((c) => c.type === 'bone');
    if (bone) return { kind: 'utility', cardUid: bone.uid };
    const whistle = agent.cards.find((c) => c.type === 'dog_whistle');
    if (whistle && mapDef.dogPatrolPath.length > 0) {
      const steps = state.lastRoll?.securityDieValue ?? 3;
      const len = mapDef.dogPatrolPath.length;
      const newIdx = (state.dog.patrolIndex - steps + len * 4) % len;
      const simState: GameState = {
        ...state,
        dog: { ...state.dog, patrolIndex: newIdx, nodeId: mapDef.dogPatrolPath[newIdx] },
      };
      const wouldCatchAlly = state.agents.some(
        (a) => !a.inJail && isNodeCaughtByDog(simState, mapDef, a.nodeId),
      );
      if (!wouldCatchAlly) return { kind: 'utility', cardUid: whistle.uid };
    }
  }

  // 4. Jet Board -> double movement before moving when racing back to Safe or crossing the map
  if (!state.hasMovedThisTurn && state.remainingSteps > 0 && !state.movementDoubled) {
    const jetBoard = agent.cards.find((c) => c.type === 'jet_board');
    if (jetBoard) {
      const keys = getTotalKeysCollected(state);
      const curRoom = state.rooms[agent.nodeId];
      const disarmingHere = Boolean(curRoom && curRoom.trapRevealed && !curRoom.trapDisarmed);
      if (!disarmingHere) {
        const distToSafe = findStrategicDistance(state, mapDef, agent.nodeId, 'safe');
        if ((keys >= 4 && distToSafe > state.remainingSteps) || (keys < 4 && state.remainingSteps <= 5)) {
          return { kind: 'utility', cardUid: jetBoard.uid };
        }
      }
    }
  }

  return null;
}

/**
 * Checks whether the active CPU Helper can make a meaningful Robot relay pass.
 */
function findHelpfulRobotPass(state: GameState, mapDef: BoardMapDef): CpuDecision | null {
  const agent = state.agents[state.activeAgentIndex];
  const hasRobot = agent.cards.some((c) => c.type === 'robot');
  if (!hasRobot || state.robotPassedThisTurn || agent.inJail) {
    return null;
  }

  const teammates = state.agents.filter((a) => a.id !== agent.id && !a.inJail);
  if (teammates.length === 0) return null;

  // 1. Urgent Relay: A teammate is ALREADY standing inside a revealed armed trap room
  //    and we hold the exact tool card (or the Robot itself for Ring of Fire).
  for (const mate of teammates) {
    const mateRoom = state.rooms[mate.nodeId];
    if (!mateRoom || !mateRoom.trapRevealed || mateRoom.trapDisarmed) continue;
    const req = BOOBY_TRAP_INFO[mateRoom.trap].requiredTool;
    if (!req) continue;
    if (req === 'robot') {
      return { kind: 'robot_relay', targetAgentId: mate.id };
    }
    const matching = agent.cards.find((c) => c.type === req);
    if (matching) {
      return { kind: 'robot_relay', targetAgentId: mate.id, cardUid: matching.uid };
    }
  }

  // 2. Proactive Relay: A teammate is significantly closer to a revealed armed trap room
  //    than we are, and we hold the matching tool card.
  for (const room of Object.values(state.rooms)) {
    if (!room.trapRevealed || room.trapDisarmed) continue;
    const req = BOOBY_TRAP_INFO[room.trap].requiredTool;
    if (!req || req === 'robot') continue;
    const matching = agent.cards.find((c) => c.type === req);
    if (!matching) continue;

    const myDist = findStrategicDistance(state, mapDef, agent.nodeId, room.nodeId);
    let bestMate: { id: AgentId; dist: number } | null = null;
    for (const mate of teammates) {
      const mateDist = findStrategicDistance(state, mapDef, mate.nodeId, room.nodeId);
      if (mateDist + 3 < myDist && (!bestMate || mateDist < bestMate.dist)) {
        bestMate = { id: mate.id, dist: mateDist };
      }
    }
    if (bestMate) {
      return { kind: 'robot_relay', targetAgentId: bestMate.id, cardUid: matching.uid };
    }
  }

  // 3. Reverse Relay: We are standing in an armed trap room and a teammate holds
  //    the required tool card -> send the Robot to them so they can relay it back!
  const myRoom = state.rooms[agent.nodeId];
  if (myRoom && myRoom.trapRevealed && !myRoom.trapDisarmed) {
    const req = BOOBY_TRAP_INFO[myRoom.trap].requiredTool;
    if (req && req !== 'robot' && !agent.cards.some((c) => c.type === req)) {
      const holder = teammates.find((m) => m.cards.some((c) => c.type === req));
      if (holder) {
        return { kind: 'robot_relay', targetAgentId: holder.id };
      }
    }
  }

  return null;
}

/**
 * Builds the weighted priority list of strategic target nodes for this CPU Helper.
 */
function buildStrategicGoals(
  state: GameState,
  mapDef: BoardMapDef,
): Array<{ nodeId: string; weight: number }> {
  const agent = state.agents[state.activeAgentIndex];
  const keysFound = getTotalKeysCollected(state);
  const goals: Array<{ nodeId: string; weight: number }> = [];

  // Goal A: All 4 Keys Recovered -> Rendezvous at Start/Finish Safe Room!
  if (keysFound >= 4) {
    goals.push({ nodeId: 'safe', weight: 260 });
    return goals;
  }

  // Goal B: Rescue Jailed Teammates via closest Jail Release room
  const anyoneJailed = state.agents.some((a) => a.inJail);
  if (anyoneJailed) {
    for (const node of mapDef.nodes) {
      if (node.kind === 'jail_release') {
        goals.push({ nodeId: node.id, weight: 215 });
      }
    }
  }

  // Goal C: Revealed Armed Traps we can disarm (or partner up on 500-Pound Weight)
  const freeAllies = state.agents.filter((a) => a.id !== agent.id && !a.inJail);
  for (const room of Object.values(state.rooms)) {
    if (!room.trapRevealed || room.trapDisarmed) continue;
    const req = BOOBY_TRAP_INFO[room.trap].requiredTool;
    if (room.trap === 'heavy_weight') {
      const allyWaitingInside = freeAllies.some((a) => a.nodeId === room.nodeId);
      if (allyWaitingInside) {
        goals.push({ nodeId: room.nodeId, weight: 225 });
      } else if (freeAllies.length >= 1) {
        goals.push({ nodeId: room.nodeId, weight: 145 });
      }
    } else if (req && agent.cards.some((c) => c.type === req)) {
      goals.push({ nodeId: room.nodeId, weight: 195 });
    }
  }

  // Goal D: Unrevealed Sealed Vault Rooms (spread out cleanly across the map!)
  for (const room of Object.values(state.rooms)) {
    if (room.trapRevealed) continue;
    const allyClaimed = freeAllies.some(
      (a) => findStrategicDistance(state, mapDef, a.nodeId, room.nodeId) <= 2,
    );
    goals.push({
      nodeId: room.nodeId,
      weight: allyClaimed ? 115 : 165,
    });
  }

  // Fallback: stay near Safe Room if remaining traps belong to other agents' tools
  if (goals.length === 0) {
    goals.push({ nodeId: 'safe', weight: 90 });
  }

  return goals;
}

/**
 * Main Action Selector for Cooperative CPU Helpers during `phase === 'agent_action'`.
 */
export function chooseCpuAction(state: GameState): CpuDecision {
  const agent = state.agents[state.activeAgentIndex];
  const mapDef = getMapById(state.config.mapId);
  const nodeMap = getNodeMap(mapDef);

  // 1. Crack the Safe the moment all 4 keys + all agents are in the Safe Room
  if (canCrackSafe(state).ready) {
    return { kind: 'crack_safe' };
  }

  // Official turn-ending actions (Stun recovery, Jail UNLOCK, Lock Pick) lock further actions
  if (state.turnActionsLocked) {
    return { kind: 'end_turn' };
  }

  // 2. Disarm current room's Booby Trap if able
  if (canDisarmCurrentRoom(state, state.activeAgentIndex).canDisarm) {
    return { kind: 'disarm' };
  }

  // 3. Play Lock Pick / Telephone / Bone / Radio Jammer / Dog Whistle / Jet Board
  const utilityPlay = findHelpfulUtilityPlay(state, mapDef);
  if (utilityPlay) {
    return utilityPlay;
  }

  // 4. Relay Tool Cards or Robot to teammates when helpful
  const robotPass = findHelpfulRobotPass(state, mapDef);
  if (robotPass) {
    return robotPass;
  }

  // 5. Hazard-Aware, Secret-Passage-Aware Movement
  if (!state.hasMovedThisTurn && state.reachableNodes.length > 0 && !agent.inJail) {
    const goals = buildStrategicGoals(state, mapDef);
    const { guardSoon, dogSoon } = getUpcomingPatrolNodes(state, mapDef);
    const curNode = nodeMap.get(agent.nodeId);
    const curIsSafe = curNode ? isSafeShelterNode(curNode.kind) : false;

    let bestGoal = goals[0];
    let bestGoalRank = -Infinity;
    for (const g of goals) {
      const d = findStrategicDistance(state, mapDef, agent.nodeId, g.nodeId);
      const rank = g.weight - d * 9;
      if (rank > bestGoalRank) {
        bestGoalRank = rank;
        bestGoal = g;
      }
    }

    const curDistToGoal = bestGoal
      ? findStrategicDistance(state, mapDef, agent.nodeId, bestGoal.nodeId)
      : 99;

    // Already inside our primary goal (e.g. Safe Room with 4 keys, or waiting inside
    // 500-Pound Weight room for a teammate) -> hold safely in place!
    if (bestGoal && agent.nodeId === bestGoal.nodeId) {
      return { kind: 'skip_move' };
    }

    const openPassages = getOpenSecretPassageNodes(state, mapDef);
    let bestDest: string | null = null;
    let bestScore = -Infinity;

    for (const destId of state.reachableNodes) {
      const destNode = nodeMap.get(destId);
      if (!destNode) continue;

      let score = 0;

      // Secret Passage teleports bypass all corridors safely (Page 3 & 5)
      const isSecretTeleport =
        openPassages.includes(agent.nodeId) && openPassages.includes(destId);

      // CRITICAL SAFETY CHECK 1: Destination inside Guard LOS or Dog 6-tile scent
      const destCaught =
        isNodeCaughtByGuard(state, mapDef, destId) || isNodeCaughtByDog(state, mapDef, destId);
      if (destCaught) {
        score -= 600;
      }

      // CRITICAL SAFETY CHECK 2: Pass-through path must avoid Guard LOS and Dog scent
      if (!isSecretTeleport) {
        const safePath = findSingleTurnPath(
          mapDef,
          agent.nodeId,
          destId,
          state,
          state.remainingSteps,
        );
        if (!safePath) {
          score -= 520;
        }
      }

      // Lookahead patrol danger (avoid standing directly in front of advancing Guard/Dog)
      if (!isSafeShelterNode(destNode.kind)) {
        if (guardSoon.has(destId)) score -= 34;
        if (dogSoon.has(destId)) score -= 28;
      } else {
        score += 22;
      }

      // Progress toward primary strategic goal (accounts for open Secret Passages!)
      if (bestGoal) {
        const destDist = findStrategicDistance(state, mapDef, destId, bestGoal.nodeId);
        const progress = curDistToGoal - destDist;
        score += progress * 32;
        if (destId === bestGoal.nodeId) {
          score += 95;
        }
      }

      // Opportunistic bonus for stepping directly into another priority goal room
      for (const g of goals) {
        if (g.nodeId === destId && (!bestGoal || g.nodeId !== bestGoal.nodeId)) {
          score += g.weight * 0.45;
        }
      }

      // Mild bonus for entering Secret Passage room when far from goal
      if (destNode.kind === 'secret_room' && curDistToGoal >= 7) {
        score += 10;
      }

      if (score > bestScore) {
        bestScore = score;
        bestDest = destId;
      }
    }

    // Official rule: "You may choose not to move but you must always roll the dice."
    // If currently safe in a room and EVERY reachable tile walks through Guard/Dog,
    // choose Stay Put instead of walking into Jail!
    if (bestDest) {
      if (curIsSafe && bestScore < -100) {
        return { kind: 'skip_move' };
      }
      return { kind: 'move', destinationNodeId: bestDest };
    }
  }

  return { kind: 'end_turn' };
}
