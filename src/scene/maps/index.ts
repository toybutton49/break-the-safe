/**
 * ============================================================================
 * 3D MAP SCENE REGISTRY
 * ============================================================================
 * Dispatches each map ID to its own dedicated 3D architectural builder file.
 */

import * as THREE from 'three';
import { BoardMapDef } from '../../game/types';
import { buildClockworkCitadelScene } from './clockworkCitadelScene';
import { buildEvilGuyComplexScene } from './evilGuyComplexScene';
import { buildMeridianTreasuryScene } from './meridianTreasuryScene';
import { BuiltBoardHandles, MapBuildAssets } from './sharedMapArchitecture';

export * from './sharedMapArchitecture';

export function buildMapScene(
  boardGroup: THREE.Group,
  mapDef: BoardMapDef,
  assets: MapBuildAssets,
): BuiltBoardHandles {
  switch (mapDef.id) {
    case 'meridian_vault':
      return buildMeridianTreasuryScene(boardGroup, mapDef, assets);
    case 'clockwork_citadel':
      return buildClockworkCitadelScene(boardGroup, mapDef, assets);
    case 'bedrock_complex':
    default:
      return buildEvilGuyComplexScene(boardGroup, mapDef, assets);
  }
}
