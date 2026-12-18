/**
 * ============================================================================
 * GAME ENGINE — Turn Actions, Trap Disarming, Tool Cards & Safe Cracking
 * ============================================================================
 * Pure digital recreation of the official Break the Safe rules:
 *  - resolveDiceRoll: Guard/Dog wake/sleep toggle -> Security patrol movement
 *    -> Capture check -> Stun/Jail/Unlock handling -> Movement calculation
 *  - moveActiveAgent & skipActiveAgentMove ("You may choose not to move")
 *  - canDisarmCurrentRoom & disarmCurrentRoomTrap (all 8 traps + Top Secret flip)
 *  - playUtilityCard (Telephone, Bone, Radio Jammer, Dog Whistle, Jet Board, Lock Pick)
 *  - useRobotRelay (send Robot + optional Tool Card to another non-jailed agent)
 *  - canCrackSafe, crackSafeAndFinish, triggerTimeOutDefeat, endCurrentTurn
 */

import { BOOBY_TRAP_INFO } from '../catalog';
import { getMapById, getNodeMap } from '../maps';
import { AgentId, DiceRollResult, GameState, RoomState } from '../types';
import {
  appendLog,
  emitVisual,
  getMissionRanking,
  getOpenSecretPassageNodes,
  getTotalKeysCollected,
} from './helpers';
import { computeReachableNodes, findSingleTurnPath } from './movement';
import {
  checkAllAgentsSecurityCatch,
  isAgentCaughtAtNode,
  releaseAllJailedAgents,
  sendAgentToJail,
} from './security';

/**
 * Builds the exact ordered corridor node list traversed by the Guard or Dog
 * along its patrol loop (forward or backward).
 */
function buildPatrolTrail(
  patrolPath: string[],
  startIndex: number,
  steps: number,
  direction: 1 | -1,
): string[] {
  const len = patrolPath.length;
  const trail: string[] = [patrolPath[startIndex]];
  for (let s = 1; s <= steps; s++) {
    const idx = (startIndex + s * direction + len * 4) % len;
    trail.push(patrolPath[idx]);
  }
  return trail;
}

function nextMoveSeq(state: GameState): number {
  return (state.moveSeq ?? 0) + 1;
}

/**
 * Applies the outcome of rolling both the 10-sided Agent Die and 6-sided Security Die.
 *
 * Official order of operations:
 * 1. If Agent Die shows GUARD or DOG, toggle that unit between Desk/Kennel and Awake space.
 * 2. Any unit that was ALREADY awake before this roll moves FIRST along its marked arrows by d6.
 * 3. Check if moving Guard or Dog caught any agent in a corridor.
 * 4. Apply Stun recovery, Jail Unlock escape, or calculate exact numeric corridor movement.
 */
export function resolveDiceRoll(state: GameState, roll: DiceRollResult): GameState {
  if (state.matchOver) return state;
  const mapDef = getMapById(state.config.mapId);
  const activeAgent = state.agents[state.activeAgentIndex];

  let next: GameState = {
    ...state,
    lastRoll: roll,
    phase: 'agent_action',
    hasMovedThisTurn: false,
    turnActionsLocked: false,
    movementDoubled: false,
    remainingSteps: 0,
    reachableNodes: [],
  };

  let guardToggledThisRoll = false;
  let dogToggledThisRoll = false;

  // Step 1: Handle GUARD / DOG symbol on the 10-sided Agent Die
  if (roll.agentFace.kind === 'guard') {
    guardToggledThisRoll = true;
    if (!next.guard.awake) {
      const mSeq = nextMoveSeq(next);
      next = {
        ...next,
        moveSeq: mSeq,
        lastGuardMove: {
          seq: mSeq,
          actor: 'guard',
          nodeIds: ['guard_desk', mapDef.guardPatrolPath[0]],
        },
        guard: {
          awake: true,
          patrolIndex: 0,
          nodeId: mapDef.guardPatrolPath[0],
          direction: 1,
        },
      };
      next = appendLog(
        next,
        activeAgent.name,
        'Rolled GUARD — Guard wakes on GUARD AWAKE! Moves next roll.',
        'warning',
      );
    } else {
      const mSeq = nextMoveSeq(next);
      next = {
        ...next,
        moveSeq: mSeq,
        lastGuardMove: {
          seq: mSeq,
          actor: 'guard',
          nodeIds: [next.guard.nodeId, 'guard_desk'],
          isTeleport: true,
        },
        guard: {
          awake: false,
          patrolIndex: 0,
          nodeId: 'guard_desk',
          direction: 1,
        },
      };
      next = appendLog(
        next,
        activeAgent.name,
        'Rolled GUARD — Guard returns to his Desk.',
        'success',
      );
    }
  } else if (roll.agentFace.kind === 'dog') {
    dogToggledThisRoll = true;
    if (!next.dog.awake) {
      const mSeq = nextMoveSeq(next);
      next = {
        ...next,
        moveSeq: mSeq,
        lastDogMove: {
          seq: mSeq,
          actor: 'dog',
          nodeIds: ['dog_kennel', mapDef.dogPatrolPath[0]],
        },
        dog: {
          awake: true,
          patrolIndex: 0,
          nodeId: mapDef.dogPatrolPath[0],
          direction: 1,
        },
      };
      next = appendLog(
        next,
        activeAgent.name,
        'Rolled DOG — Dog wakes on DOG AWAKE! Moves next roll.',
        'warning',
      );
    } else {
      const mSeq = nextMoveSeq(next);
      next = {
        ...next,
        moveSeq: mSeq,
        lastDogMove: {
          seq: mSeq,
          actor: 'dog',
          nodeIds: [next.dog.nodeId, 'dog_kennel'],
          isTeleport: true,
        },
        dog: {
          awake: false,
          patrolIndex: 0,
          nodeId: 'dog_kennel',
          direction: 1,
        },
      };
      next = appendLog(
        next,
        activeAgent.name,
        'Rolled DOG — Dog returns to his Kennel.',
        'success',
      );
    }
  }

  // Step 2: Move already-awake Guard and Dog FIRST using the 6-sided die
  if (next.guard.awake && !guardToggledThisRoll) {
    const len = mapDef.guardPatrolPath.length;
    const dir = next.guard.direction;
    const trail = buildPatrolTrail(mapDef.guardPatrolPath, next.guard.patrolIndex, roll.securityDieValue, dir);
    const newIdx =
      (next.guard.patrolIndex + roll.securityDieValue * dir + len * 4) % len;
    const movedBack = dir === -1;
    const mSeq = nextMoveSeq(next);
    next = {
      ...next,
      moveSeq: mSeq,
      lastGuardMove: {
        seq: mSeq,
        actor: 'guard',
        nodeIds: trail,
      },
      guard: {
        ...next.guard,
        patrolIndex: newIdx,
        nodeId: mapDef.guardPatrolPath[newIdx],
        direction: 1,
      },
    };
    if (movedBack) {
      next = appendLog(
        next,
        'Security',
        `Guard moved BACKWARDS ${roll.securityDieValue} spaces.`,
        'success',
      );
    }
  }

  if (next.dog.awake && !dogToggledThisRoll) {
    const len = mapDef.dogPatrolPath.length;
    const dir = next.dog.direction;
    const trail = buildPatrolTrail(mapDef.dogPatrolPath, next.dog.patrolIndex, roll.securityDieValue, dir);
    const newIdx =
      (next.dog.patrolIndex + roll.securityDieValue * dir + len * 4) % len;
    const movedBack = dir === -1;
    const mSeq = nextMoveSeq(next);
    next = {
      ...next,
      moveSeq: mSeq,
      lastDogMove: {
        seq: mSeq,
        actor: 'dog',
        nodeIds: trail,
      },
      dog: {
        ...next.dog,
        patrolIndex: newIdx,
        nodeId: mapDef.dogPatrolPath[newIdx],
        direction: 1,
      },
    };
    if (movedBack) {
      next = appendLog(
        next,
        'Security',
        `Dog moved BACKWARDS ${roll.securityDieValue} spaces.`,
        'success',
      );
    }
  }

  // Step 3: Check whether moving Guard / Dog caught any agent in range
  next = checkAllAgentsSecurityCatch(next);

  const updatedActive = next.agents[next.activeAgentIndex];

  // Step 4a: Stunned agents skip their entire turn to recover (Page 5)
  if (updatedActive.stunnedTurns > 0) {
    const agents = next.agents.map((a, idx) =>
      idx === next.activeAgentIndex ? { ...a, stunnedTurns: Math.max(0, a.stunnedTurns - 1) } : a,
    );
    next = {
      ...next,
      agents,
      hasMovedThisTurn: true,
      turnActionsLocked: true,
      remainingSteps: 0,
      reachableNodes: [],
    };
    next = appendLog(
      next,
      updatedActive.name,
      `${updatedActive.name} loses this turn recovering from Stun. Turn over.`,
      'warning',
    );
    return next;
  }

  // Step 4b: UNLOCK symbol frees all jailed agents (Page 6: "Your turn is then over.")
  if (roll.agentFace.kind === 'unlock') {
    if (updatedActive.inJail) {
      next = releaseAllJailedAgents(
        next,
        `${updatedActive.name} rolled UNLOCK and released everyone from JAIL! Turn over.`,
      );
      next = {
        ...next,
        hasMovedThisTurn: true,
        turnActionsLocked: true,
        remainingSteps: 0,
        reachableNodes: [],
      };
    } else {
      next = appendLog(
        next,
        updatedActive.name,
        `Rolled UNLOCK (d6: ${roll.securityDieValue}) — not in Jail, no movement.`,
        'info',
      );
      next = { ...next, hasMovedThisTurn: true, remainingSteps: 0, reachableNodes: [] };
    }
    return next;
  }

  // Step 4c: Numeric movement roll for non-jailed active agent
  if (roll.agentFace.kind === 'move' && !updatedActive.inJail) {
    const steps = roll.agentFace.value;
    const reachable = computeReachableNodes(next, updatedActive, steps);
    next = {
      ...next,
      remainingSteps: steps,
      reachableNodes: reachable,
    };
    next = appendLog(
      next,
      updatedActive.name,
      `Rolled ${steps} (Security d6: ${roll.securityDieValue}). Pick a tile or Stay Put.`,
      'info',
    );
  } else if (updatedActive.inJail) {
    next = { ...next, hasMovedThisTurn: true, remainingSteps: 0, reachableNodes: [] };
    next = appendLog(
      next,
      updatedActive.name,
      `In JAIL (d6: ${roll.securityDieValue}). Roll UNLOCK, use Lock Pick, or wait for Jail Release.`,
      'warning',
    );
  } else {
    next = { ...next, hasMovedThisTurn: true, remainingSteps: 0, reachableNodes: [] };
  }

  return next;
}

/**
 * Official Break the Safe rule:
 * "You may choose not to move, but you must always roll the dice."
 */
export function skipActiveAgentMove(state: GameState): GameState {
  if (state.matchOver || state.phase !== 'agent_action' || state.hasMovedThisTurn || state.turnActionsLocked) {
    return state;
  }
  const agent = state.agents[state.activeAgentIndex];
  let next: GameState = {
    ...state,
    hasMovedThisTurn: true,
    remainingSteps: 0,
    reachableNodes: [],
  };
  next = appendLog(next, agent.name, `${agent.name} chose not to move.`, 'info');
  return next;
}

/**
 * Moves the active agent to a legal reachable node, checking corridor pass-through
 * captures, Vault Room Booby Trap flips, and Jail Release triggers.
 */
export function moveActiveAgent(state: GameState, destinationNodeId: string): GameState {
  if (state.matchOver || state.phase !== 'agent_action' || state.hasMovedThisTurn || state.turnActionsLocked) {
    return state;
  }
  if (!state.reachableNodes.includes(destinationNodeId)) return state;

  const mapDef = getMapById(state.config.mapId);
  const nodeMap = getNodeMap(mapDef);
  const agent = state.agents[state.activeAgentIndex];
  const destNode = nodeMap.get(destinationNodeId);
  if (!destNode) return state;

  // Secret Passage teleportation bypasses all corridors safely
  const openPassages = getOpenSecretPassageNodes(state, mapDef);
  const isSecretTeleport =
    openPassages.includes(agent.nodeId) && openPassages.includes(destinationNodeId);

  // Check pass-through security capture along the corridor walk (prefer a safe route if one exists)
  let walkedPath: string[] = [agent.nodeId, destinationNodeId];
  if (!isSecretTeleport) {
    const safePath = findSingleTurnPath(
      mapDef,
      agent.nodeId,
      destinationNodeId,
      state,
      state.remainingSteps,
    );
    const usedPath =
      safePath ??
      findSingleTurnPath(mapDef, agent.nodeId, destinationNodeId, undefined, state.remainingSteps);

    if (usedPath) {
      walkedPath = usedPath;
      for (let i = 1; i < usedPath.length; i++) {
        const stepId = usedPath[i];
        const caughtBy = isAgentCaughtAtNode(state, mapDef, stepId);
        if (caughtBy) {
          const caughtState = sendAgentToJail(state, state.activeAgentIndex, caughtBy);
          const mSeq = nextMoveSeq(caughtState);
          return {
            ...caughtState,
            moveSeq: mSeq,
            lastAgentMove: {
              seq: mSeq,
              actor: 'agent',
              agentId: agent.id,
              nodeIds: [...usedPath.slice(0, i + 1), 'jail'],
              isCapture: true,
            },
            hasMovedThisTurn: true,
            remainingSteps: 0,
            reachableNodes: [],
          };
        }
      }
    }
  }

  const agents = state.agents.map((a, idx) =>
    idx === state.activeAgentIndex ? { ...a, nodeId: destinationNodeId } : a,
  );
  const mSeq = nextMoveSeq(state);
  let next: GameState = {
    ...state,
    agents,
    moveSeq: mSeq,
    lastAgentMove: {
      seq: mSeq,
      actor: 'agent',
      agentId: agent.id,
      nodeIds: walkedPath,
      isTeleport: isSecretTeleport,
    },
    hasMovedThisTurn: true,
    remainingSteps: 0,
    reachableNodes: [],
  };

  if (isSecretTeleport) {
    next = appendLog(
      next,
      agent.name,
      `Teleported via Secret Passage to ${destNode.label ?? destinationNodeId}.`,
      'info',
    );
  } else {
    next = appendLog(
      next,
      agent.name,
      `Moved to ${destNode.label ?? 'corridor space'}.`,
      'info',
    );
  }

  // Room entry triggers: flip face-down Booby Trap or trigger Jail Release
  if (destNode.kind === 'vault_room') {
    const room = next.rooms[destinationNodeId];
    if (room && !room.trapRevealed) {
      const updatedRooms = {
        ...next.rooms,
        [destinationNodeId]: { ...room, trapRevealed: true },
      };
      const trapInfo = BOOBY_TRAP_INFO[room.trap];
      next = { ...next, rooms: updatedRooms };
      next = appendLog(
        next,
        agent.name,
        `Flipped Booby Trap in ${room.label}: ${trapInfo.name}! (${trapInfo.hint})`,
        'warning',
      );
      next = emitVisual(next, 'trap_reveal', destinationNodeId, agent.id);
    }
  } else if (destNode.kind === 'jail_release') {
    next = releaseAllJailedAgents(
      next,
      `${agent.name} entered ${destNode.label ?? 'Jail Release'} — all jailed agents moved to OUT OF JAIL!`,
    );
  }

  return next;
}

/**
 * Checks whether the specified agent can currently disarm the revealed Booby Trap
 * in their room strictly per official Break the Safe rules.
 */
export function canDisarmCurrentRoom(
  state: GameState,
  agentIndex = state.activeAgentIndex,
): {
  canDisarm: boolean;
  method: 'card' | 'two_agents' | null;
  cardUid?: string;
} {
  if (state.turnActionsLocked && agentIndex === state.activeAgentIndex) {
    return { canDisarm: false, method: null };
  }
  const agent = state.agents[agentIndex];
  if (!agent || agent.inJail) return { canDisarm: false, method: null };
  const room = state.rooms[agent.nodeId];
  if (!room || !room.trapRevealed || room.trapDisarmed) {
    return { canDisarm: false, method: null };
  }

  // Official Rule: 500-Pound Weight requires 2 Agents in the room to disable it
  if (room.trap === 'heavy_weight') {
    const agentsInRoom = state.agents.filter((a) => !a.inJail && a.nodeId === room.nodeId);
    if (agentsInRoom.length >= 2) {
      return { canDisarm: true, method: 'two_agents' };
    }
    return { canDisarm: false, method: null };
  }

  // Standard Traps & Ring of Fire (Robot sacrifice)
  const requiredTool = BOOBY_TRAP_INFO[room.trap].requiredTool;
  const matchingCard = agent.cards.find((c) => c.type === requiredTool);
  if (matchingCard) {
    return { canDisarm: true, method: 'card', cardUid: matchingCard.uid };
  }
  return { canDisarm: false, method: null };
}

/**
 * Disarms the revealed Booby Trap in the active agent's current Vault Room
 * and flips the Top Secret tile hidden underneath it.
 */
export function disarmCurrentRoomTrap(state: GameState): GameState {
  if (state.matchOver || state.phase !== 'agent_action' || state.turnActionsLocked) return state;
  const agent = state.agents[state.activeAgentIndex];
  const room = state.rooms[agent.nodeId];
  if (!room || !room.trapRevealed || room.trapDisarmed) return state;

  const check = canDisarmCurrentRoom(state, state.activeAgentIndex);
  if (!check.canDisarm) return state;

  let robotDestroyed = state.robotDestroyed;
  let agents = [...state.agents];
  let methodNote = '';

  if (check.method === 'two_agents') {
    agents = agents.map((a, idx) =>
      idx === state.activeAgentIndex ? { ...a, trapsDisarmed: a.trapsDisarmed + 1 } : a,
    );
    methodNote = 'with two-agent teamwork';
  } else if (check.method === 'card' && check.cardUid) {
    const usedCard = agent.cards.find((c) => c.uid === check.cardUid)!;
    if (usedCard.type === 'robot') {
      // Official rule: Using Robot to defeat Ring of Fire destroys the Robot for the rest of the game
      robotDestroyed = true;
    }
    agents = agents.map((a, idx) =>
      idx === state.activeAgentIndex
        ? {
            ...a,
            cards: a.cards.filter((c) => c.uid !== check.cardUid),
            trapsDisarmed: a.trapsDisarmed + 1,
          }
        : a,
    );
    methodNote =
      usedCard.type === 'robot'
        ? 'by sacrificing the Robot (Robot destroyed)'
        : `with ${usedCard.name}`;
  } else {
    return state;
  }

  // Flip the Top Secret tile beneath the disarmed Booby Trap
  const updatedRoom: RoomState = {
    ...room,
    trapDisarmed: true,
    secretRevealed: true,
    keyCollected: room.secret === 'key',
    keyCollectorId: room.secret === 'key' ? agent.id : undefined,
  };

  const disarmedHeavyWeight = state.disarmedHeavyWeight || room.trap === 'heavy_weight';

  if (room.secret === 'key') {
    agents = agents.map((a, idx) =>
      idx === state.activeAgentIndex ? { ...a, keysHeld: a.keysHeld + 1 } : a,
    );
  } else if (room.secret === 'stun') {
    // Official rule: Anyone inside the room when Stun is turned over loses their next turn
    agents = agents.map((a) =>
      a.nodeId === room.nodeId ? { ...a, stunnedTurns: Math.max(a.stunnedTurns, 1) } : a,
    );
  }

  let next: GameState = {
    ...state,
    agents,
    rooms: { ...state.rooms, [room.nodeId]: updatedRoom },
    robotDestroyed,
    disarmedHeavyWeight,
    totalSquadTrapsDisarmed: state.totalSquadTrapsDisarmed + 1,
  };

  const trapName = BOOBY_TRAP_INFO[room.trap].name;
  next = appendLog(next, agent.name, `Disarmed ${trapName} ${methodNote}!`, 'success');

  if (room.secret === 'key') {
    const totalKeys = getTotalKeysCollected(next);
    next = appendLog(
      next,
      agent.name,
      `SAFE KEY FOUND! (${totalKeys}/4 keys recovered)`,
      'success',
    );
    next = emitVisual(next, 'key_found', room.nodeId, agent.id);
  } else if (room.secret === 'secret_passage') {
    next = appendLog(
      next,
      agent.name,
      `Top Secret: Secret Passage tile uncovered in ${room.label}!`,
      'info',
    );
    next = emitVisual(next, 'trap_disarm', room.nodeId, agent.id);
  } else if (room.secret === 'stun') {
    next = appendLog(
      next,
      agent.name,
      `Top Secret: Stun Tile! Everyone in ${room.label} loses their next turn.`,
      'danger',
    );
    next = emitVisual(next, 'stun', room.nodeId, agent.id);
  } else {
    next = appendLog(
      next,
      agent.name,
      `Top Secret: Empty Box — nothing inside ${room.label}.`,
      'info',
    );
    next = emitVisual(next, 'trap_disarm', room.nodeId, agent.id);
  }

  return next;
}

/**
 * Plays one of the 6 single-use Utility Tool Cards:
 *  - lock_pick: Opens Jail from inside (frees all jailed agents, ends turn)
 *  - telephone: Sends Guard back to his Desk
 *  - bone: Sends Dog back to his Kennel
 *  - radio_jammer: Moves Guard BACKWARDS the number rolled on the Guard/Dog die
 *  - dog_whistle: Moves Dog BACKWARDS the number rolled on the Guard/Dog die
 *  - jet_board: Doubles your movement roll on that turn
 */
export function playUtilityCard(state: GameState, cardUid: string): GameState {
  if (state.matchOver || state.phase !== 'agent_action' || state.turnActionsLocked) return state;
  const mapDef = getMapById(state.config.mapId);
  const agent = state.agents[state.activeAgentIndex];
  const card = agent.cards.find((c) => c.uid === cardUid);
  if (!card || card.category !== 'utility') return state;

  // Official Jail rule: ONLY Lock Pick may be played from inside Jail
  if (agent.inJail && card.type !== 'lock_pick') return state;
  if (!agent.inJail && card.type === 'lock_pick') return state;

  const consumeCard = (s: GameState): GameState => ({
    ...s,
    agents: s.agents.map((a, idx) =>
      idx === s.activeAgentIndex ? { ...a, cards: a.cards.filter((c) => c.uid !== cardUid) } : a,
    ),
  });

  if (card.type === 'lock_pick') {
    let next = consumeCard(state);
    next = releaseAllJailedAgents(
      next,
      `${agent.name} used Lock Pick from inside JAIL — all agents moved to OUT OF JAIL! Turn over.`,
    );
    return {
      ...next,
      hasMovedThisTurn: true,
      turnActionsLocked: true,
      remainingSteps: 0,
      reachableNodes: [],
    };
  }

  if (card.type === 'telephone') {
    if (!state.guard.awake) return state;
    let next = consumeCard(state);
    const mSeq = nextMoveSeq(next);
    next = {
      ...next,
      moveSeq: mSeq,
      lastGuardMove: {
        seq: mSeq,
        actor: 'guard',
        nodeIds: [state.guard.nodeId, 'guard_desk'],
        isTeleport: true,
      },
      usedGuardCounterCard: true,
      guard: { awake: false, patrolIndex: 0, nodeId: 'guard_desk', direction: 1 },
    };
    return appendLog(next, agent.name, 'Played Telephone — Guard sent back to his Desk!', 'success');
  }

  if (card.type === 'bone') {
    if (!state.dog.awake) return state;
    let next = consumeCard(state);
    const mSeq = nextMoveSeq(next);
    next = {
      ...next,
      moveSeq: mSeq,
      lastDogMove: {
        seq: mSeq,
        actor: 'dog',
        nodeIds: [state.dog.nodeId, 'dog_kennel'],
        isTeleport: true,
      },
      dog: { awake: false, patrolIndex: 0, nodeId: 'dog_kennel', direction: 1 },
    };
    return appendLog(next, agent.name, 'Played Bone — Dog sent back to his Kennel!', 'success');
  }

  if (card.type === 'radio_jammer') {
    if (!state.guard.awake) return state;
    const steps = state.lastRoll?.securityDieValue ?? 3;
    const len = mapDef.guardPatrolPath.length;
    const trail = buildPatrolTrail(mapDef.guardPatrolPath, state.guard.patrolIndex, steps, -1);
    const newIdx = (state.guard.patrolIndex - steps + len * 4) % len;
    let next = consumeCard(state);
    const mSeq = nextMoveSeq(next);
    next = {
      ...next,
      moveSeq: mSeq,
      lastGuardMove: { seq: mSeq, actor: 'guard', nodeIds: trail },
      usedGuardCounterCard: true,
      guard: { ...next.guard, patrolIndex: newIdx, nodeId: mapDef.guardPatrolPath[newIdx] },
    };
    next = appendLog(
      next,
      agent.name,
      `Played Radio Jammer — Guard pushed BACKWARDS ${steps} spaces.`,
      'success',
    );
    // Page 5: Any agent in range after Guard is moved is sent to Jail
    next = checkAllAgentsSecurityCatch(next);
    if (next.agents[next.activeAgentIndex].inJail) {
      next = { ...next, hasMovedThisTurn: true, remainingSteps: 0, reachableNodes: [] };
    }
    return next;
  }

  if (card.type === 'dog_whistle') {
    if (!state.dog.awake) return state;
    const steps = state.lastRoll?.securityDieValue ?? 3;
    const len = mapDef.dogPatrolPath.length;
    const trail = buildPatrolTrail(mapDef.dogPatrolPath, state.dog.patrolIndex, steps, -1);
    const newIdx = (state.dog.patrolIndex - steps + len * 4) % len;
    let next = consumeCard(state);
    const mSeq = nextMoveSeq(next);
    next = {
      ...next,
      moveSeq: mSeq,
      lastDogMove: { seq: mSeq, actor: 'dog', nodeIds: trail },
      dog: { ...next.dog, patrolIndex: newIdx, nodeId: mapDef.dogPatrolPath[newIdx] },
    };
    next = appendLog(
      next,
      agent.name,
      `Played Dog Whistle — Dog pushed BACKWARDS ${steps} spaces.`,
      'success',
    );
    // Page 5: Any agent in range after Dog is moved is sent to Jail
    next = checkAllAgentsSecurityCatch(next);
    if (next.agents[next.activeAgentIndex].inJail) {
      next = { ...next, hasMovedThisTurn: true, remainingSteps: 0, reachableNodes: [] };
    }
    return next;
  }

  if (card.type === 'jet_board') {
    if (state.hasMovedThisTurn || state.remainingSteps <= 0) return state;
    const doubled = state.remainingSteps * 2;
    let next = consumeCard(state);
    const updatedAgent = next.agents[next.activeAgentIndex];
    const reachable = computeReachableNodes(next, updatedAgent, doubled);
    next = {
      ...next,
      remainingSteps: doubled,
      movementDoubled: true,
      reachableNodes: reachable,
    };
    return appendLog(
      next,
      agent.name,
      `Activated Jet Board — movement doubled to ${doubled} spaces!`,
      'success',
    );
  }

  return state;
}

/**
 * Robot: Passes the Robot (plus optionally 1 Tool Card) to any other non-jailed agent.
 * Official rules:
 *  - May pass Robot alone or with 1 Tool Card.
 *  - Cannot send or receive the Robot if either agent is in Jail.
 */
export function useRobotRelay(
  state: GameState,
  targetAgentId: AgentId,
  attachedCardUid?: string,
): GameState {
  if (
    state.matchOver ||
    state.phase !== 'agent_action' ||
    state.robotPassedThisTurn ||
    state.turnActionsLocked
  ) {
    return state;
  }
  const sender = state.agents[state.activeAgentIndex];
  const targetIdx = state.agents.findIndex((a) => a.id === targetAgentId);
  if (targetIdx < 0 || targetIdx === state.activeAgentIndex) return state;
  const receiver = state.agents[targetIdx];
  if (sender.inJail || receiver.inJail) return state;

  const robotCard = sender.cards.find((c) => c.type === 'robot');
  if (!robotCard) return state;

  const attachedCard = attachedCardUid
    ? sender.cards.find((c) => c.uid === attachedCardUid && c.type !== 'robot')
    : undefined;

  const toTransfer = attachedCard ? [robotCard, attachedCard] : [robotCard];
  const transferUids = new Set(toTransfer.map((c) => c.uid));

  const agents = state.agents.map((a, idx) => {
    if (idx === state.activeAgentIndex) {
      return { ...a, cards: a.cards.filter((c) => !transferUids.has(c.uid)) };
    }
    if (idx === targetIdx) {
      return { ...a, cards: [...a.cards, ...toTransfer] };
    }
    return a;
  });

  let next: GameState = {
    ...state,
    agents,
    robotPassedThisTurn: true,
    usedRobotRelay: true,
  };
  next = appendLog(
    next,
    sender.name,
    attachedCard
      ? `Sent Robot carrying ${attachedCard.name} to ${receiver.name}.`
      : `Passed Robot to ${receiver.name}.`,
    'info',
  );
  return next;
}

/**
 * Checks whether the squad can insert all 4 Keys and stop the Safe countdown.
 * Official Rule: All 4 Keys must be uncovered AND all Agents must be in Start/Finish.
 */
export function canCrackSafe(state: GameState): { ready: boolean; reason: string } {
  const keys = getTotalKeysCollected(state);
  if (keys < 4) {
    return { ready: false, reason: `Find all 4 Safe Keys (${keys}/4 recovered).` };
  }
  const allInSafe = state.agents.every((a) => a.nodeId === 'safe');
  if (!allInSafe) {
    const missing = state.agents.filter((a) => a.nodeId !== 'safe').length;
    return {
      ready: false,
      reason: `All Agents must be in Start / Finish (${missing} outside).`,
    };
  }
  return { ready: true, reason: 'All 4 Keys & full team at Start / Finish!' };
}

/**
 * Inserts the 4 Safe Keys, turns the dial counter-clockwise, and wins the mission.
 */
export function crackSafeAndFinish(state: GameState): GameState {
  if (state.matchOver) return state;
  const check = canCrackSafe(state);
  if (!check.ready) return state;

  const human = state.agents[0];
  const reason = 'All 4 Keys inserted & dial turned counter-clockwise — countdown stopped!';

  let next: GameState = {
    ...state,
    matchOver: true,
    matchStats: {
      won: true,
      reason,
      winnerName: 'Agent Team',
      timeRemaining: Math.round(state.timerSeconds),
      totalTime: state.totalTimerSeconds,
      turnsTaken: state.turnNumber,
      keysFound: getTotalKeysCollected(state),
      trapsDisarmed: state.totalSquadTrapsDisarmed,
      timesJailed: human.timesJailed,
      newlyUnlockedChallenges: [],
      newlyUnlockedRewards: [],
      ranking: getMissionRanking(state.timerSeconds, state.totalTimerSeconds),
    },
  };
  next = appendLog(next, 'Team', reason, 'success');
  next = emitVisual(next, 'safe_cracked', 'safe', human.id);
  return next;
}

/**
 * Triggers mission failure when the Safe countdown hits 00:00.
 */
export function triggerTimeOutDefeat(state: GameState): GameState {
  if (state.matchOver) return state;
  const human = state.agents[0];
  let next: GameState = {
    ...state,
    timerSeconds: 0,
    matchOver: true,
    matchStats: {
      won: false,
      reason: 'The Safe self-destruct countdown reached 00:00. Mission failed.',
      winnerName: 'Facility Security',
      timeRemaining: 0,
      totalTime: state.totalTimerSeconds,
      turnsTaken: state.turnNumber,
      keysFound: getTotalKeysCollected(state),
      trapsDisarmed: state.totalSquadTrapsDisarmed,
      timesJailed: human.timesJailed,
      newlyUnlockedChallenges: [],
      newlyUnlockedRewards: [],
      ranking: 'Compromised',
    },
  };
  next = appendLog(next, 'Safe', 'TIME EXPIRED — Self-destruct sequence triggered!', 'danger');
  return next;
}

/**
 * Advances turn order clockwise to the next agent.
 */
export function endCurrentTurn(state: GameState): GameState {
  if (state.matchOver) return state;

  const safeCheck = canCrackSafe(state);
  if (safeCheck.ready && state.agents[state.activeAgentIndex].isCpu) {
    return crackSafeAndFinish(state);
  }

  const nextIdx = (state.activeAgentIndex + 1) % state.agents.length;
  const wrappedTurn = nextIdx === 0 ? state.turnNumber + 1 : state.turnNumber;

  return {
    ...state,
    activeAgentIndex: nextIdx,
    turnNumber: wrappedTurn,
    phase: 'await_roll',
    remainingSteps: 0,
    movementDoubled: false,
    hasMovedThisTurn: false,
    turnActionsLocked: false,
    reachableNodes: [],
    robotPassedThisTurn: false,
  };
}
