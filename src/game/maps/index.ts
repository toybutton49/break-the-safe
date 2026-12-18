/**
 * ============================================================================
 * BOARD MAP REGISTRY
 * ============================================================================
 * Central access point for all playable 3D facility blueprints.
 */

import { BoardMapDef, BoardNode } from '../types';
import { buildClockworkCitadelMap } from './clockworkCitadel';
import { buildEvilGuyComplexMap } from './evilGuyComplex';
import { buildMeridianTreasuryMap } from './meridianTreasury';

export const BOARD_MAPS: Record<string, BoardMapDef> = {
  bedrock_complex: buildEvilGuyComplexMap(),
  meridian_vault: buildMeridianTreasuryMap(),
  clockwork_citadel: buildClockworkCitadelMap(),
};

export const BOARD_MAP_LIST: BoardMapDef[] = [
  BOARD_MAPS.bedrock_complex,
  BOARD_MAPS.meridian_vault,
  BOARD_MAPS.clockwork_citadel,
];

export function getMapById(mapId: string): BoardMapDef {
  return BOARD_MAPS[mapId] ?? BOARD_MAPS.bedrock_complex;
}

export function getNodeMap(mapDef: BoardMapDef): Map<string, BoardNode> {
  const m = new Map<string, BoardNode>();
  for (const n of mapDef.nodes) {
    m.set(n.id, n);
  }
  return m;
}
