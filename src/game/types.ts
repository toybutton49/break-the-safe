/**
 * ============================================================================
 * BREAK THE SAFE 3D — Core Domain Types
 * ============================================================================
 * Pure digital recreation of the classic Break the Safe cooperative board game
 * with challenge-driven cosmetic & map unlocks (zero economy, zero perks).
 */

export type ShellState = 'title' | 'playing' | 'paused' | 'gameover';

/**
 * The 4 classic color-coded Break the Safe Agent movers.
 * Official Rule #9: Blue Agent goes first (Player), play moves clockwise,
 * and the last Agent in turn order receives the Relay Robot.
 */
export type AgentId = 'blue' | 'yellow' | 'red' | 'green';

export interface AgentColorDef {
  id: AgentId;
  name: string;
  shortName: string;
  accentHex: string;
  accentNum: number;
  coatNum: number;
  silhouette: 'fedora' | 'goggles' | 'beret' | 'monocle';
}

/**
 * The 8 classic Break the Safe Booby Traps hidden on top of Top Secret tiles.
 */
export type BoobyTrapType =
  | 'poison_gas'
  | 'killer_bees'
  | 'heat_sensor'
  | 'barbed_wire'
  | 'laser_web'
  | 'glass_case'
  | 'ring_of_fire'
  | 'heavy_weight';

/**
 * The 13 classic Break the Safe Tool Cards:
 * - 6 Trap Disarmers (Gas Mask, Bug Spray, Ice Suit, Wire Cutters, Deflection Mirror, Glass Cutter)
 * - 1 Relay Robot (passes 1 Tool Card to another agent OR sacrifices to disarm Ring of Fire)
 * - 6 Utility Cards (Telephone, Bone, Radio Jammer, Dog Whistle, Jet Board, Lock Pick)
 */
export type ToolCardType =
  | 'gas_mask'
  | 'bug_spray'
  | 'ice_suit'
  | 'wire_cutters'
  | 'deflection_mirror'
  | 'glass_cutter'
  | 'robot'
  | 'telephone'
  | 'bone'
  | 'radio_jammer'
  | 'dog_whistle'
  | 'jet_board'
  | 'lock_pick';

export interface ToolCard {
  uid: string;
  type: ToolCardType;
  name: string;
  description: string;
  disarms?: BoobyTrapType;
  category: 'disarm' | 'utility' | 'robot';
}

/**
 * The 8 official Top Secret Tiles placed beneath Booby Traps in the 8 Vault Rooms:
 * - 4 Key Tiles (used to stop the Safe Countdown)
 * - 2 Secret Passage Tiles (open permanent teleport links to all Secret Passages)
 * - 1 Stun Tile (stuns anyone in the room for their next turn)
 * - 1 Empty Box (contains nothing)
 */
export type TopSecretType = 'key' | 'secret_passage' | 'stun' | 'empty_box';

export type NodeKind =
  | 'corridor'
  | 'safe_room'
  | 'vault_room'
  | 'secret_room'
  | 'jail'
  | 'out_of_jail'
  | 'jail_release'
  | 'guard_desk'
  | 'guard_awake'
  | 'dog_kennel'
  | 'dog_awake';

/**
 * A single discrete walkable or usable board space.
 */
export interface BoardNode {
  id: string;
  kind: NodeKind;
  /** Grid X coordinate centered around 0 */
  x: number;
  /** Grid Z coordinate centered around 0 */
  z: number;
  /** Adjacent connected node IDs */
  neighbors: string[];
  /** Human-readable name shown on 3D plaques and HUD */
  label?: string;
  /**
   * Straight corridor line identifiers this tile belongs to.
   * Used by the Patrol Guard's line-of-sight catch rule.
   */
  corridorLine?: string[];
  /** Index 0..7 for the 8 Vault Rooms */
  roomIndex?: number;
  /** Optional circular room architecture (e.g. Command Hub) */
  isCircular?: boolean;
  /** Direction vector (dx, dz) of the Guard's patrol arrow on this tile */
  guardArrowDir?: [number, number];
  /** Direction vector (dx, dz) of the Dog's patrol arrow on this tile */
  dogArrowDir?: [number, number];
}

export interface MapTheme {
  backgroundHex: number;
  fogHex: number;
  tableHex: number;
  corridorHex: number;
  corridorAltHex: number;
  wallHex: number;
  trimBrassHex: number;
  roomFloorHex: number;
  keyLightHex: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
}

export interface BoardMapDef {
  id: string;
  name: string;
  subtitle: string;
  difficultyLabel: string;
  description: string;
  /** ID of the map that must be beaten to unlock this map (undefined = unlocked from start) */
  unlockAfterMapId?: string;
  unlockHint: string;
  /** Multiplier applied to official 30/22/15 min Break the Safe base timer */
  timerScale: number;
  defaultTimerSeconds: number;
  gridExtentX: number;
  gridExtentZ: number;
  nodes: BoardNode[];
  /** Ordered corridor node IDs forming the Patrol Guard's directional loop */
  guardPatrolPath: string[];
  /** Ordered corridor node IDs forming the Guard Hound's directional loop */
  dogPatrolPath: string[];
  theme: MapTheme;
}

export type AgentDieFace =
  | { kind: 'move'; value: number; label: string }
  | { kind: 'guard'; label: string }
  | { kind: 'dog'; label: string }
  | { kind: 'unlock'; label: string };

export interface DiceRollResult {
  agentDieIndex: number; // 0..9
  agentFace: AgentDieFace;
  securityDieValue: number; // 1..6
}

export interface RoomState {
  nodeId: string;
  roomIndex: number;
  label: string;
  trap: BoobyTrapType;
  trapRevealed: boolean;
  trapDisarmed: boolean;
  secret: TopSecretType;
  secretRevealed: boolean;
  keyCollected: boolean;
  keyCollectorId?: string;
}

export interface AgentPlayer {
  id: AgentId;
  name: string;
  shortName: string;
  isCpu: boolean;
  nodeId: string;
  inJail: boolean;
  stunnedTurns: number;
  cards: ToolCard[];
  keysHeld: number;
  trapsDisarmed: number;
  timesJailed: number;
  accentHex: string;
  accentNum: number;
}

export interface SecurityUnitState {
  awake: boolean;
  nodeId: string;
  patrolIndex: number;
  /** 1 = forward along marked arrows, -1 = reversed */
  direction: 1 | -1;
}

export type TurnPhase = 'await_roll' | 'rolling_dice' | 'agent_action';

// ============================================================================
// CHALLENGE-DRIVEN COSMETIC SKINS (Replaces Credits/Armory Economy)
// ============================================================================

export type AgentSkinId =
  | 'classic_enamel'
  | 'stealth_obsidian'
  | 'tuxedo_noir'
  | 'gold_bullion';

export type GuardSkinId =
  | 'security_blue'
  | 'tactical_crimson'
  | 'gilded_warden';

export type HoundSkinId =
  | 'classic_doberman'
  | 'arctic_husky'
  | 'clockwork_brass';

export type DiceSkinId =
  | 'ivory_brass'
  | 'sapphire_blueprint'
  | 'signal_vermilion'
  | 'gold_filigree';

export type CosmeticCategory = 'agent' | 'guard' | 'hound' | 'dice';

export interface CosmeticSkinDef<T extends string = string> {
  id: T;
  category: CosmeticCategory;
  name: string;
  description: string;
  unlockRequirement: string;
  swatchHex: string;
  accentHex: string;
}

export interface EquippedSkins {
  agentSkin: AgentSkinId;
  guardSkin: GuardSkinId;
  houndSkin: HoundSkinId;
  diceSkin: DiceSkinId;
}

export interface ChallengeDef {
  id: string;
  title: string;
  description: string;
  rewardLabel: string;
}

export interface ActionLogEntry {
  id: number;
  turn: number;
  actor: string;
  text: string;
  tone: 'info' | 'warning' | 'success' | 'danger';
}

export interface GameConfig {
  mapId: string;
  squadSize: 2 | 3 | 4;
  skins: EquippedSkins;
}

export interface MatchStats {
  won: boolean;
  reason: string;
  winnerName: string;
  timeRemaining: number;
  totalTime: number;
  turnsTaken: number;
  keysFound: number;
  trapsDisarmed: number;
  timesJailed: number;
  newlyUnlockedChallenges: ChallengeDef[];
  newlyUnlockedRewards: string[];
  ranking: string;
}

export interface MissionLogRecord {
  id: string;
  dateIso: string;
  mapName: string;
  agents: string[];
  won: boolean;
  timeRemaining: number;
  ranking: string;
}

export interface VisualEventCue {
  seq: number;
  type:
    | 'trap_reveal'
    | 'trap_disarm'
    | 'key_found'
    | 'caught'
    | 'jailbreak'
    | 'safe_cracked'
    | 'stun';
  nodeId?: string;
  agentId?: AgentId;
}

export interface MoveTrail {
  seq: number;
  actor: 'agent' | 'guard' | 'dog';
  agentId?: AgentId;
  nodeIds: string[];
  isTeleport?: boolean;
  isCapture?: boolean;
}

export interface GameState {
  config: GameConfig;
  turnNumber: number;
  activeAgentIndex: number;
  phase: TurnPhase;
  timerSeconds: number;
  totalTimerSeconds: number;
  agents: AgentPlayer[];
  rooms: Record<string, RoomState>;
  guard: SecurityUnitState;
  dog: SecurityUnitState;
  lastRoll: DiceRollResult | null;
  remainingSteps: number;
  movementDoubled: boolean;
  hasMovedThisTurn: boolean;
  /** True when the official rule ends the turn immediately (Stun recovery, Jail UNLOCK roll, or Lock Pick). */
  turnActionsLocked: boolean;
  reachableNodes: string[];
  robotDestroyed: boolean;
  robotPassedThisTurn: boolean;
  logs: ActionLogEntry[];
  logSeq: number;
  matchOver: boolean;
  matchStats: MatchStats | null;
  // Challenge tracking flags for unlock evaluation
  usedRobotRelay: boolean;
  escapedJailCount: number;
  disarmedHeavyWeight: boolean;
  usedGuardCounterCard: boolean;
  caughtByHoundCount: number;
  totalSquadTrapsDisarmed: number;
  // Exact corridor waypoint trails for non-clipping 3D animation & visual flow
  moveSeq?: number;
  lastAgentMove?: MoveTrail;
  lastGuardMove?: MoveTrail;
  lastDogMove?: MoveTrail;
  // Transient visual event cue consumed by 3D scene & Web Audio foley
  lastVisualEvent?: VisualEventCue;
}

export interface PlayerProgression {
  unlockedMapIds: string[];
  completedMapIds: string[];
  unlockedAgentSkins: AgentSkinId[];
  unlockedGuardSkins: GuardSkinId[];
  unlockedHoundSkins: HoundSkinId[];
  unlockedDiceSkins: DiceSkinId[];
  unlockedChallengeIds: string[];
  equippedSkins: EquippedSkins;
  missionsPlayed: number;
  missionsWon: number;
  bestTimeRemaining: number;
  missionLog: MissionLogRecord[];
}
