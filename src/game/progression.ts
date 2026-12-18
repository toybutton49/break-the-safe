/**
 * ============================================================================
 * CHALLENGE-BASED UNLOCK PROGRESSION & OFFICIAL MISSION LOG (localStorage)
 * ============================================================================
 * Replaces the credits/Armory economy with pure milestone & challenge unlocks:
 *  - Start with 1 Map (Evil Guy Complex) + 1 default skin per category
 *    (Classic Enamel Agents, Security Blue Guard, Classic Doberman Hound, Archival Ivory Dice).
 *  - Beat each map to unlock the next map in sequence.
 *  - Complete missions, time ranks, and tactical challenges to unlock new
 *    Agent, Guard, Hound, and Dice cosmetic skins!
 */

import {
  AGENT_SKINS,
  CHALLENGES,
  DICE_SKINS,
  GUARD_SKINS,
  HOUND_SKINS,
} from './catalog';
import { getMissionRanking } from './engine';
import { BOARD_MAP_LIST, getMapById } from './maps';
import {
  AgentSkinId,
  ChallengeDef,
  DiceSkinId,
  GameState,
  GuardSkinId,
  HoundSkinId,
  MissionLogRecord,
  PlayerProgression,
} from './types';

const STORAGE_KEY = 'break_the_safe_3d_progression_v3';

export function getDefaultProgression(): PlayerProgression {
  return {
    unlockedMapIds: ['bedrock_complex'],
    completedMapIds: [],
    unlockedAgentSkins: ['classic_enamel'],
    unlockedGuardSkins: ['security_blue'],
    unlockedHoundSkins: ['classic_doberman'],
    unlockedDiceSkins: ['ivory_brass'],
    unlockedChallengeIds: [],
    equippedSkins: {
      agentSkin: 'classic_enamel',
      guardSkin: 'security_blue',
      houndSkin: 'classic_doberman',
      diceSkin: 'ivory_brass',
    },
    missionsPlayed: 0,
    missionsWon: 0,
    bestTimeRemaining: 0,
    missionLog: [],
  };
}

export function loadProgression(): PlayerProgression {
  if (typeof window === 'undefined' || !window.localStorage) {
    return getDefaultProgression();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultProgression();
    const parsed = JSON.parse(raw) as Partial<PlayerProgression>;
    const d = getDefaultProgression();

    const unlockedMapIds = Array.isArray(parsed.unlockedMapIds)
      ? Array.from(new Set([...d.unlockedMapIds, ...parsed.unlockedMapIds]))
      : d.unlockedMapIds;
    const unlockedAgentSkins = Array.isArray(parsed.unlockedAgentSkins)
      ? (Array.from(new Set([...d.unlockedAgentSkins, ...parsed.unlockedAgentSkins])) as AgentSkinId[])
      : d.unlockedAgentSkins;
    const unlockedGuardSkins = Array.isArray(parsed.unlockedGuardSkins)
      ? (Array.from(new Set([...d.unlockedGuardSkins, ...parsed.unlockedGuardSkins])) as GuardSkinId[])
      : d.unlockedGuardSkins;
    const unlockedHoundSkins = Array.isArray(parsed.unlockedHoundSkins)
      ? (Array.from(new Set([...d.unlockedHoundSkins, ...parsed.unlockedHoundSkins])) as HoundSkinId[])
      : d.unlockedHoundSkins;
    const unlockedDiceSkins = Array.isArray(parsed.unlockedDiceSkins)
      ? (Array.from(new Set([...d.unlockedDiceSkins, ...parsed.unlockedDiceSkins])) as DiceSkinId[])
      : d.unlockedDiceSkins;

    const eq = parsed.equippedSkins;
    return {
      unlockedMapIds,
      completedMapIds: Array.isArray(parsed.completedMapIds) ? parsed.completedMapIds : [],
      unlockedAgentSkins,
      unlockedGuardSkins,
      unlockedHoundSkins,
      unlockedDiceSkins,
      unlockedChallengeIds: Array.isArray(parsed.unlockedChallengeIds)
        ? parsed.unlockedChallengeIds
        : [],
      equippedSkins: {
        agentSkin:
          eq?.agentSkin && unlockedAgentSkins.includes(eq.agentSkin)
            ? eq.agentSkin
            : d.equippedSkins.agentSkin,
        guardSkin:
          eq?.guardSkin && unlockedGuardSkins.includes(eq.guardSkin)
            ? eq.guardSkin
            : d.equippedSkins.guardSkin,
        houndSkin:
          eq?.houndSkin && unlockedHoundSkins.includes(eq.houndSkin)
            ? eq.houndSkin
            : d.equippedSkins.houndSkin,
        diceSkin:
          eq?.diceSkin && unlockedDiceSkins.includes(eq.diceSkin)
            ? eq.diceSkin
            : d.equippedSkins.diceSkin,
      },
      missionsPlayed: typeof parsed.missionsPlayed === 'number' ? parsed.missionsPlayed : 0,
      missionsWon: typeof parsed.missionsWon === 'number' ? parsed.missionsWon : 0,
      bestTimeRemaining:
        typeof parsed.bestTimeRemaining === 'number' ? parsed.bestTimeRemaining : 0,
      missionLog: Array.isArray(parsed.missionLog) ? parsed.missionLog.slice(0, 20) : [],
    };
  } catch {
    return getDefaultProgression();
  }
}

export function saveProgression(prog: PlayerProgression): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prog));
  } catch {
    // Restricted storage environment
  }
}

export function equipAgentSkin(prog: PlayerProgression, skin: AgentSkinId): PlayerProgression {
  if (!prog.unlockedAgentSkins.includes(skin)) return prog;
  return { ...prog, equippedSkins: { ...prog.equippedSkins, agentSkin: skin } };
}

export function equipGuardSkin(prog: PlayerProgression, skin: GuardSkinId): PlayerProgression {
  if (!prog.unlockedGuardSkins.includes(skin)) return prog;
  return { ...prog, equippedSkins: { ...prog.equippedSkins, guardSkin: skin } };
}

export function equipHoundSkin(prog: PlayerProgression, skin: HoundSkinId): PlayerProgression {
  if (!prog.unlockedHoundSkins.includes(skin)) return prog;
  return { ...prog, equippedSkins: { ...prog.equippedSkins, houndSkin: skin } };
}

export function equipDiceSkin(prog: PlayerProgression, skin: DiceSkinId): PlayerProgression {
  if (!prog.unlockedDiceSkins.includes(skin)) return prog;
  return { ...prog, equippedSkins: { ...prog.equippedSkins, diceSkin: skin } };
}

/**
 * Evaluates completed challenges, sequential map unlocks, and cosmetic skin unlocks
 * at the end of a mission, and appends an entry to the official Break the Safe Mission Log.
 */
export function evaluateMatchProgression(
  prog: PlayerProgression,
  state: GameState,
  won: boolean,
): {
  progression: PlayerProgression;
  newlyUnlockedChallenges: ChallengeDef[];
  newlyUnlockedRewards: string[];
} {
  const human = state.agents[0];
  const mapDef = getMapById(state.config.mapId);

  const unlockedMaps = new Set(prog.unlockedMapIds);
  const completedMaps = new Set(prog.completedMapIds);
  const agentSkins = new Set<AgentSkinId>(prog.unlockedAgentSkins);
  const guardSkins = new Set<GuardSkinId>(prog.unlockedGuardSkins);
  const houndSkins = new Set<HoundSkinId>(prog.unlockedHoundSkins);
  const diceSkins = new Set<DiceSkinId>(prog.unlockedDiceSkins);
  const challengeIds = new Set(prog.unlockedChallengeIds);

  const newlyUnlockedChallenges: ChallengeDef[] = [];
  const newlyUnlockedRewards: string[] = [];

  const grantChallenge = (id: string) => {
    if (challengeIds.has(id)) return;
    const def = CHALLENGES.find((c) => c.id === id);
    if (!def) return;
    challengeIds.add(id);
    newlyUnlockedChallenges.push(def);
  };

  const unlockMap = (mapId: string) => {
    if (unlockedMaps.has(mapId)) return;
    unlockedMaps.add(mapId);
    const m = getMapById(mapId);
    newlyUnlockedRewards.push(`Map: ${m.name}`);
  };

  const unlockAgentSkin = (id: AgentSkinId) => {
    if (agentSkins.has(id)) return;
    agentSkins.add(id);
    const s = AGENT_SKINS.find((x) => x.id === id);
    if (s) newlyUnlockedRewards.push(`Agent Skin: ${s.name}`);
  };

  const unlockGuardSkin = (id: GuardSkinId) => {
    if (guardSkins.has(id)) return;
    guardSkins.add(id);
    const s = GUARD_SKINS.find((x) => x.id === id);
    if (s) newlyUnlockedRewards.push(`Guard Skin: ${s.name}`);
  };

  const unlockHoundSkin = (id: HoundSkinId) => {
    if (houndSkins.has(id)) return;
    houndSkins.add(id);
    const s = HOUND_SKINS.find((x) => x.id === id);
    if (s) newlyUnlockedRewards.push(`Dog Skin: ${s.name}`);
  };

  const unlockDiceSkin = (id: DiceSkinId) => {
    if (diceSkins.has(id)) return;
    diceSkins.add(id);
    const s = DICE_SKINS.find((x) => x.id === id);
    if (s) newlyUnlockedRewards.push(`Dice Skin: ${s.name}`);
  };

  // Evaluate trap specialist even if squad disarms 4+ traps
  if (state.totalSquadTrapsDisarmed >= 4) {
    grantChallenge('trap_specialist');
    unlockDiceSkin('signal_vermilion');
  }

  if (won) {
    completedMaps.add(mapDef.id);

    // Sequential map progression: beat previous map to unlock the next
    for (const candidate of BOARD_MAP_LIST) {
      if (candidate.unlockAfterMapId === mapDef.id) {
        unlockMap(candidate.id);
      }
    }

    // 1. First Breach -> Blueprint Cobalt Dice + Meridian Treasury
    grantChallenge('first_breach');
    unlockDiceSkin('sapphire_blueprint');

    // 2. Map-specific milestones
    if (mapDef.id === 'meridian_vault') {
      grantChallenge('meridian_cleared');
      unlockGuardSkin('gilded_warden');
    }
    if (mapDef.id === 'clockwork_citadel') {
      grantChallenge('citadel_cleared');
      unlockHoundSkin('clockwork_brass');
    }
    if (BOARD_MAP_LIST.every((m) => completedMaps.has(m.id))) {
      grantChallenge('all_maps_cleared');
      unlockAgentSkin('gold_bullion');
    }

    // 3. Tactical & Speed Challenges
    if (human.timesJailed === 0) {
      grantChallenge('ghost_protocol');
      unlockAgentSkin('stealth_obsidian');
    }
    const timeRatio = state.timerSeconds / Math.max(1, state.totalTimerSeconds);
    if (timeRatio >= 0.5) {
      grantChallenge('instructor_rank');
      unlockAgentSkin('tuxedo_noir');
    }
    if (timeRatio >= 0.6) {
      grantChallenge('beat_the_clock');
      unlockDiceSkin('gold_filigree');
    }
    if (state.usedGuardCounterCard) {
      grantChallenge('guard_outsmarted');
      unlockGuardSkin('tactical_crimson');
    }
    if (state.caughtByHoundCount === 0) {
      grantChallenge('hound_evaded');
      unlockHoundSkin('arctic_husky');
    }
  }

  const logRecord: MissionLogRecord = {
    id: `ml_${Date.now()}`,
    dateIso: new Date().toISOString().slice(0, 10),
    mapName: mapDef.name,
    agents: state.agents.map((a) => a.shortName),
    won,
    timeRemaining: Math.round(state.timerSeconds),
    ranking: won ? getMissionRanking(state.timerSeconds, state.totalTimerSeconds) : 'Compromised',
  };

  const next: PlayerProgression = {
    unlockedMapIds: Array.from(unlockedMaps),
    completedMapIds: Array.from(completedMaps),
    unlockedAgentSkins: Array.from(agentSkins),
    unlockedGuardSkins: Array.from(guardSkins),
    unlockedHoundSkins: Array.from(houndSkins),
    unlockedDiceSkins: Array.from(diceSkins),
    unlockedChallengeIds: Array.from(challengeIds),
    equippedSkins: prog.equippedSkins,
    missionsPlayed: prog.missionsPlayed + 1,
    missionsWon: prog.missionsWon + (won ? 1 : 0),
    bestTimeRemaining: won
      ? Math.max(prog.bestTimeRemaining, Math.round(state.timerSeconds))
      : prog.bestTimeRemaining,
    missionLog: [logRecord, ...prog.missionLog].slice(0, 20),
  };

  return { progression: next, newlyUnlockedChallenges, newlyUnlockedRewards };
}
