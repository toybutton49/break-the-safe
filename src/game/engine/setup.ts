/**
 * ============================================================================
 * GAME ENGINE — Match Setup & Official Break the Safe Initialization
 * ============================================================================
 * Implements the official 9-step Break the Safe setup sequence:
 *  1. Place all Agents inside the central Start/Finish Safe Room.
 *  2. Shuffle 8 Top Secret Tiles (4 Keys, 2 Secret Passages, 1 Stun, 1 Empty Box)
 *     and 8 Booby Traps face-down into the 8 red-bordered Vault Rooms.
 *  3. Shuffle the 12 non-Robot Tool Cards and deal evenly face-up to all agents.
 *  4. Assign the Robot card to the agent who moves LAST (Rule #9).
 *  5. Place Guard at Guard Desk and Dog in Dog Kennel (both inactive).
 *  6. Arm the Safe Timer using official player-count presets:
 *     4 Agents = 30 min, 3 Agents = 22 min, 2 Agents = 15 min (scaled by map).
 */

import { AGENT_LIST } from '../catalog';
import { getMapById } from '../maps';
import {
  AgentPlayer,
  BoobyTrapType,
  GameConfig,
  GameState,
  RoomState,
  ToolCardType,
  TopSecretType,
} from '../types';
import { appendLog, makeToolCard, RngFn, shuffle } from './helpers';

/** Official Break the Safe countdown lengths by player count (seconds). */
const OFFICIAL_TIMER_BY_SQUAD: Record<2 | 3 | 4, number> = {
  2: 15 * 60, // 15 minutes
  3: 22 * 60, // 22 minutes
  4: 30 * 60, // 30 minutes
};

export function createInitialGameState(
  config: GameConfig,
  rng: RngFn = Math.random,
): GameState {
  const mapDef = getMapById(config.mapId);

  // 1. Shuffle the 8 Booby Traps and 8 official Top Secret tiles independently
  const allTraps: BoobyTrapType[] = shuffle(
    [
      'poison_gas',
      'killer_bees',
      'heat_sensor',
      'barbed_wire',
      'laser_web',
      'glass_case',
      'ring_of_fire',
      'heavy_weight',
    ],
    rng,
  );
  const allSecrets: TopSecretType[] = shuffle(
    ['key', 'key', 'key', 'key', 'secret_passage', 'secret_passage', 'stun', 'empty_box'],
    rng,
  );

  const vaultNodes = mapDef.nodes
    .filter((n) => n.kind === 'vault_room')
    .sort((a, b) => (a.roomIndex ?? 0) - (b.roomIndex ?? 0));

  const rooms: Record<string, RoomState> = {};
  vaultNodes.forEach((node, idx) => {
    rooms[node.id] = {
      nodeId: node.id,
      roomIndex: idx,
      label: node.label ?? `Vault ${idx + 1}`,
      trap: allTraps[idx],
      trapRevealed: false,
      trapDisarmed: false,
      secret: allSecrets[idx],
      secretRevealed: false,
      keyCollected: false,
    };
  });

  // 2. Official Rule #9: Blue Agent (Player) goes first, CPU Helpers move clockwise
  const selectedAgents = AGENT_LIST.slice(0, config.squadSize);
  const agents: AgentPlayer[] = selectedAgents.map((def, idx) => ({
    id: def.id,
    name: def.name,
    shortName: def.shortName,
    isCpu: idx > 0,
    nodeId: 'safe',
    inJail: false,
    stunnedTurns: 0,
    cards: [],
    keysHeld: 0,
    trapsDisarmed: 0,
    timesJailed: 0,
    accentHex: def.accentHex,
    accentNum: def.accentNum,
  }));

  // 3. Deal the 12 classic non-Robot Tool Cards evenly across the squad
  const deckTypes: ToolCardType[] = shuffle(
    [
      'gas_mask',
      'bug_spray',
      'ice_suit',
      'wire_cutters',
      'deflection_mirror',
      'glass_cutter',
      'telephone',
      'bone',
      'radio_jammer',
      'dog_whistle',
      'jet_board',
      'lock_pick',
    ],
    rng,
  );
  deckTypes.forEach((type, i) => {
    agents[i % agents.length].cards.push(makeToolCard(type, i));
  });

  // 4. Official Rule #9: The Agent who moves LAST gets the Robot card
  agents[agents.length - 1].cards.push(makeToolCard('robot', 99));

  // 5. Arm official 30/22/15 min Safe Timer scaled by map difficulty
  const officialBase = OFFICIAL_TIMER_BY_SQUAD[config.squadSize];
  const totalTimerSeconds = Math.round(officialBase * mapDef.timerScale);

  let state: GameState = {
    config,
    turnNumber: 1,
    activeAgentIndex: 0,
    phase: 'await_roll',
    timerSeconds: totalTimerSeconds,
    totalTimerSeconds,
    agents,
    rooms,
    guard: {
      awake: false,
      nodeId: 'guard_desk',
      patrolIndex: 0,
      direction: 1,
    },
    dog: {
      awake: false,
      nodeId: 'dog_kennel',
      patrolIndex: 0,
      direction: 1,
    },
    lastRoll: null,
    remainingSteps: 0,
    movementDoubled: false,
    hasMovedThisTurn: false,
    turnActionsLocked: false,
    reachableNodes: [],
    robotDestroyed: false,
    robotPassedThisTurn: false,
    logs: [],
    logSeq: 0,
    matchOver: false,
    matchStats: null,
    usedRobotRelay: false,
    escapedJailCount: 0,
    disarmedHeavyWeight: false,
    usedGuardCounterCard: false,
    caughtByHoundCount: 0,
    totalSquadTrapsDisarmed: 0,
  };

  const mins = Math.round(totalTimerSeconds / 60);
  state = appendLog(
    state,
    'Safe',
    `Safe armed (${mins}:00) on ${mapDef.name}. Find all 4 Keys and return every agent to Start/Finish!`,
    'warning',
  );
  return state;
}
