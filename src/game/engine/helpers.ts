/**
 * ============================================================================
 * GAME ENGINE — Shared Pure Helpers
 * ============================================================================
 * Deterministic utilities for shuffling, tool card instantiation, mission feed
 * logging, visual event cues, key counting, and official Break the Safe rankings.
 */

import { AGENT_DIE_FACES, TOOL_CARD_DEFS } from '../catalog';
import {
  ActionLogEntry,
  AgentId,
  BoardMapDef,
  BoardNode,
  DiceRollResult,
  GameState,
  ToolCard,
  ToolCardType,
  VisualEventCue,
} from '../types';

export type RngFn = () => number;

/**
 * Fisher-Yates shuffle returning a new array without mutating input.
 */
export function shuffle<T>(items: T[], rng: RngFn): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Instantiates a Tool Card instance from the static catalog definition.
 */
export function makeToolCard(type: ToolCardType, idx: number): ToolCard {
  const def = TOOL_CARD_DEFS[type];
  return {
    uid: `${type}_${idx}`,
    type,
    name: def.name,
    description: def.description,
    disarms: def.disarms,
    category: def.category,
  };
}

/**
 * Appends a structured event entry to the Mission Feed (newest first, capped at 50).
 */
export function appendLog(
  state: GameState,
  actor: string,
  text: string,
  tone: ActionLogEntry['tone'] = 'info',
): GameState {
  const seq = state.logSeq + 1;
  const entry: ActionLogEntry = {
    id: seq,
    turn: state.turnNumber,
    actor,
    text,
    tone,
  };
  const logs = [entry, ...state.logs].slice(0, 50);
  return { ...state, logSeq: seq, logs };
}

/**
 * Emits a discrete visual/audio cue consumed once by BoardScene3D and SoundEngine.
 */
export function emitVisual(
  state: GameState,
  type: VisualEventCue['type'],
  nodeId?: string,
  agentId?: AgentId,
): GameState {
  const seq = (state.lastVisualEvent?.seq ?? 0) + 1;
  return {
    ...state,
    lastVisualEvent: { seq, type, nodeId, agentId },
  };
}

/**
 * Rolls the 10-sided Agent Die (3..10, Guard, Dog, Unlock) and 6-sided Security Die (1..6).
 */
export function rollDice(rng: RngFn = Math.random): DiceRollResult {
  const agentDieIndex = Math.floor(rng() * AGENT_DIE_FACES.length);
  const securityDieValue = Math.floor(rng() * 6) + 1;
  return {
    agentDieIndex,
    agentFace: AGENT_DIE_FACES[agentDieIndex],
    securityDieValue,
  };
}

export function isRoomKind(kind: BoardNode['kind']): boolean {
  return (
    kind === 'safe_room' ||
    kind === 'vault_room' ||
    kind === 'secret_room' ||
    kind === 'jail_release' ||
    kind === 'jail' ||
    kind === 'out_of_jail' ||
    kind === 'guard_desk' ||
    kind === 'dog_kennel'
  );
}

export function isCorridorKind(kind: BoardNode['kind']): boolean {
  return kind === 'corridor' || kind === 'guard_awake' || kind === 'dog_awake';
}

/**
 * Returns every currently open Secret Passage room node ID:
 * the 2 permanent green Secret Passage rooms + any Vault Room whose Top Secret
 * tile was revealed to be a Secret Passage.
 */
export function getOpenSecretPassageNodes(state: GameState, mapDef: BoardMapDef): string[] {
  const ids: string[] = mapDef.nodes
    .filter((n) => n.kind === 'secret_room')
    .map((n) => n.id);
  for (const room of Object.values(state.rooms)) {
    if (room.secretRevealed && room.secret === 'secret_passage') {
      ids.push(room.nodeId);
    }
  }
  return ids;
}

export function getTotalKeysCollected(state: GameState): number {
  return Object.values(state.rooms).filter((r) => r.keyCollected).length;
}

/**
 * Official Break the Safe Time Remaining Ranking table (Page 8 of manual):
 *   25–30 min -> Legend (>= 25/30)
 *   15–24 min -> Instructor (>= 15/30)
 *   10–14 min -> Special Agent (>= 10/30)
 *   5–9 min   -> Trainee (>= 5/30)
 *   1–4 min   -> Recruit (> 0)
 * Proportional ratios scale identically for 2-player (15m), 3-player (22m), and 4-player (30m) games.
 */
export function getMissionRanking(timeRemaining: number, totalTime: number): string {
  const ratio = timeRemaining / Math.max(1, totalTime);
  const eps = 1e-6;
  if (ratio >= 25 / 30 - eps) return 'Legend';
  if (ratio >= 15 / 30 - eps) return 'Instructor';
  if (ratio >= 10 / 30 - eps) return 'Special Agent';
  if (ratio >= 5 / 30 - eps) return 'Trainee';
  return 'Recruit';
}
