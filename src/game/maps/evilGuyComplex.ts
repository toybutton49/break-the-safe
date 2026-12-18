/**
 * ============================================================================
 * MAP 1: EVIL GUY COMPLEX (Classic EGC — Unlocked from Start)
 * ============================================================================
 * Faithful orthogonal recreation of the classic Break the Safe board:
 *  - 48-tile Outer Guard Patrol Loop (100% Guard arrows, zero overlap)
 *  - 32-tile Inner Dog Patrol Loop with West & East cross-alcoves (100% Dog arrows)
 *  - ZERO blank arrowless corridor tiles, ZERO skewed room entrances
 *  - 8 dual-door red-bordered Vault Rooms (including circular Command Hub)
 *  - 3 Jail Release rooms, 2 permanent Secret Passages, Jail, Out of Jail,
 *    Guard Desk (South), and Dog Kennel (North-West)
 */

import { BoardMapDef } from '../types';
import { assignPatrolArrows, createMapBuilder } from './mapHelpers';

export function buildEvilGuyComplexMap(): BoardMapDef {
  const { nodes, add, link } = createMapBuilder();

  // 1. Central Start / Finish Safe Room (connects orthogonally West & East to Inner Loop)
  add({ id: 'safe', kind: 'safe_room', x: 0, z: 0, label: 'Start / Finish' });

  // 2. Outer Perimeter Loop (48 integer tiles — 100% Guard Patrol Track, clockwise from GUARD AWAKE)
  const outerPoints: [number, number, string[]][] = [
    [1, 6, ['egc_south']], // 0: GUARD AWAKE (directly North of Guard Desk)
    [0, 6, ['egc_south']], // 1
    [-1, 6, ['egc_south']], // 2
    [-2, 6, ['egc_south']], // 3
    [-3, 6, ['egc_south']], // 4
    [-4, 6, ['egc_south']], // 5
    [-5, 6, ['egc_south']], // 6
    [-6, 6, ['egc_south', 'egc_west']], // 7: SW corner
    [-6, 5, ['egc_west']], // 8
    [-6, 4, ['egc_west']], // 9
    [-6, 3, ['egc_west']], // 10
    [-6, 2, ['egc_west']], // 11
    [-6, 1, ['egc_west']], // 12
    [-6, 0, ['egc_west']], // 13
    [-6, -1, ['egc_west']], // 14
    [-6, -2, ['egc_west']], // 15: connects East to West Dog Alcove (-5,-2)
    [-6, -3, ['egc_west']], // 16: connects East to West Dog Alcove (-5,-3)
    [-6, -4, ['egc_west']], // 17
    [-6, -5, ['egc_west']], // 18
    [-6, -6, ['egc_west', 'egc_north']], // 19: NW corner
    [-5, -6, ['egc_north']], // 20
    [-4, -6, ['egc_north']], // 21
    [-3, -6, ['egc_north']], // 22
    [-2, -6, ['egc_north']], // 23
    [-1, -6, ['egc_north']], // 24
    [0, -6, ['egc_north']], // 25
    [1, -6, ['egc_north']], // 26
    [2, -6, ['egc_north']], // 27
    [3, -6, ['egc_north']], // 28
    [4, -6, ['egc_north']], // 29
    [5, -6, ['egc_north']], // 30
    [6, -6, ['egc_north', 'egc_east']], // 31: NE corner
    [6, -5, ['egc_east']], // 32
    [6, -4, ['egc_east']], // 33
    [6, -3, ['egc_east']], // 34
    [6, -2, ['egc_east']], // 35
    [6, -1, ['egc_east']], // 36: connects West to East Dog Alcove (5,-1)
    [6, 0, ['egc_east']], // 37: connects West to East Dog Alcove (5,0)
    [6, 1, ['egc_east']], // 38
    [6, 2, ['egc_east']], // 39
    [6, 3, ['egc_east']], // 40
    [6, 4, ['egc_east']], // 41
    [6, 5, ['egc_east']], // 42
    [6, 6, ['egc_east', 'egc_south']], // 43: SE corner
    [5, 6, ['egc_south']], // 44
    [4, 6, ['egc_south']], // 45
    [3, 6, ['egc_south']], // 46
    [2, 6, ['egc_south']], // 47
  ];

  const outerIds: string[] = [];
  for (let i = 0; i < outerPoints.length; i++) {
    const [x, z, lines] = outerPoints[i];
    const id = `egc_g_${i}`;
    outerIds.push(id);
    add({
      id,
      kind: i === 0 ? 'guard_awake' : 'corridor',
      x,
      z,
      corridorLine: lines,
      label: i === 0 ? 'GUARD AWAKE' : undefined,
    });
  }
  for (let i = 0; i < outerIds.length; i++) {
    link(outerIds[i], outerIds[(i + 1) % outerIds.length]);
  }

  // 3. Inner Facility Loop with West & East Cross-Alcoves (32 tiles — 100% Dog Patrol Track)
  //    Every tile has a crisp Dog arrow, zero blank stub tiles, zero overlap with Guard!
  const innerPoints: [number, number, string[]][] = [
    [-4, -3, ['egc_in_n']], // 0: DOG AWAKE (directly South of Dog Kennel)
    [-3, -3, ['egc_in_n']], // 1
    [-2, -3, ['egc_in_n']], // 2
    [-1, -3, ['egc_in_n']], // 3
    [0, -3, ['egc_in_n']], // 4
    [1, -3, ['egc_in_n']], // 5
    [2, -3, ['egc_in_n']], // 6
    [3, -3, ['egc_in_n', 'egc_in_e']], // 7
    [3, -2, ['egc_in_e']], // 8
    [3, -1, ['egc_in_e', 'egc_alc_en']], // 9
    [4, -1, ['egc_alc_en']], // 10: East Alcove North
    [5, -1, ['egc_alc_en', 'egc_alc_ee']], // 11: links East -> egc_g_36 (6,-1)
    [5, 0, ['egc_alc_ee', 'egc_alc_es']], // 12: links East -> egc_g_37 (6,0)
    [4, 0, ['egc_alc_es']], // 13: East Alcove South
    [3, 0, ['egc_alc_es', 'egc_in_e']], // 14: links West -> safe (0,0)
    [3, 1, ['egc_in_e']], // 15
    [3, 2, ['egc_in_e']], // 16
    [3, 3, ['egc_in_e', 'egc_in_s']], // 17
    [2, 3, ['egc_in_s']], // 18
    [1, 3, ['egc_in_s']], // 19
    [0, 3, ['egc_in_s']], // 20
    [-1, 3, ['egc_in_s']], // 21
    [-2, 3, ['egc_in_s']], // 22
    [-3, 3, ['egc_in_s', 'egc_in_w']], // 23
    [-3, 2, ['egc_in_w']], // 24
    [-3, 1, ['egc_in_w']], // 25
    [-3, 0, ['egc_in_w']], // 26: links East -> safe (0,0)
    [-3, -1, ['egc_in_w']], // 27
    [-3, -2, ['egc_in_w', 'egc_alc_ws']], // 28
    [-4, -2, ['egc_alc_ws']], // 29: West Alcove South
    [-5, -2, ['egc_alc_ws', 'egc_alc_ww']], // 30: links West -> egc_g_15 (-6,-2)
    [-5, -3, ['egc_alc_ww', 'egc_in_n']], // 31: links West -> egc_g_16 (-6,-3)
  ];

  const innerIds: string[] = [];
  for (let i = 0; i < innerPoints.length; i++) {
    const [x, z, lines] = innerPoints[i];
    const id = `egc_d_${i}`;
    innerIds.push(id);
    add({
      id,
      kind: i === 0 ? 'dog_awake' : 'corridor',
      x,
      z,
      corridorLine: lines,
      label: i === 0 ? 'DOG AWAKE' : undefined,
    });
  }
  for (let i = 0; i < innerIds.length; i++) {
    link(innerIds[i], innerIds[(i + 1) % innerIds.length]);
  }

  // Orthogonal Direct Links: Safe <-> Inner Loop, and Inner Alcoves <-> Outer Loop
  link('safe', 'egc_d_26'); // West Safe doorway (-3, 0)
  link('safe', 'egc_d_14'); // East Safe doorway (3, 0)
  link('egc_d_30', 'egc_g_15'); // West corridor junction (-5,-2) <-> (-6,-2)
  link('egc_d_31', 'egc_g_16'); // West corridor junction (-5,-3) <-> (-6,-3)
  link('egc_d_11', 'egc_g_36'); // East corridor junction (5,-1) <-> (6,-1)
  link('egc_d_12', 'egc_g_37'); // East corridor junction (5,0) <-> (6,0)

  // 4. Eight Red-Bordered Vault Rooms (100% Orthogonal Flush Dual Doorways!)
  add({ id: 'room_0', kind: 'vault_room', roomIndex: 0, x: -2, z: -4.5, label: 'Laboratory' });
  link('room_0', 'egc_g_23'); // North (-2,-6)
  link('room_0', 'egc_d_2'); // South (-2,-3)

  add({ id: 'room_1', kind: 'vault_room', roomIndex: 1, x: 0, z: -4.5, label: 'Electronics' });
  link('room_1', 'egc_g_25'); // North (0,-6)
  link('room_1', 'egc_d_4'); // South (0,-3)

  add({ id: 'room_2', kind: 'vault_room', roomIndex: 2, x: 2, z: -4.5, label: 'Interrogation' });
  link('room_2', 'egc_g_27'); // North (2,-6)
  link('room_2', 'egc_d_6'); // South (2,-3)

  add({ id: 'room_3', kind: 'vault_room', roomIndex: 3, x: 4.5, z: -3, label: 'Weapons Room' });
  link('room_3', 'egc_g_34'); // East (6,-3)
  link('room_3', 'egc_d_7'); // West (3,-3)

  add({ id: 'room_4', kind: 'vault_room', roomIndex: 4, x: 4.5, z: 2, label: 'Mobile Control' });
  link('room_4', 'egc_g_39'); // East (6,2)
  link('room_4', 'egc_d_16'); // West (3,2)

  add({ id: 'room_5', kind: 'vault_room', roomIndex: 5, x: 3, z: 4.5, label: 'Vault Archive' });
  link('room_5', 'egc_d_17'); // North (3,3)
  link('room_5', 'egc_g_46'); // South (3,6)

  add({ id: 'room_6', kind: 'vault_room', roomIndex: 6, x: -4.5, z: 2, label: 'Library' });
  link('room_6', 'egc_g_11'); // West (-6,2)
  link('room_6', 'egc_d_24'); // East (-3,2)

  add({
    id: 'room_7',
    kind: 'vault_room',
    roomIndex: 7,
    x: -4.5,
    z: 0,
    label: 'Command Hub',
    isCircular: true,
  });
  link('room_7', 'egc_g_13'); // West (-6,0)
  link('room_7', 'egc_d_26'); // East (-3,0)

  // 5. Three Jail Release Rooms (100% Orthogonal Flush)
  add({ id: 'jail_release_nw', kind: 'jail_release', x: -6, z: -7.5, label: 'Jail Release' });
  link('jail_release_nw', 'egc_g_19'); // South (-6,-6)

  add({ id: 'jail_release_ne', kind: 'jail_release', x: 7.5, z: -4, label: 'Jail Release' });
  link('jail_release_ne', 'egc_g_33'); // West (6,-4)

  add({ id: 'jail_release_s', kind: 'jail_release', x: 1, z: 4.5, label: 'Jail Release' });
  link('jail_release_s', 'egc_d_19'); // North (1,3)
  link('jail_release_s', 'egc_g_0'); // South (1,6)

  // 6. Two Permanent Secret Passage Rooms (100% Orthogonal Flush)
  add({ id: 'secret_ne', kind: 'secret_room', x: 6, z: -7.5, label: 'Secret Passage' });
  link('secret_ne', 'egc_g_31'); // South (6,-6)

  add({ id: 'secret_sw', kind: 'secret_room', x: -7.5, z: 4, label: 'Secret Passage' });
  link('secret_sw', 'egc_g_9'); // East (-6,4)

  // 7. Detention (Jail), Safe Out-of-Jail Tile, Guard Desk, and Dog Kennel
  add({ id: 'jail', kind: 'jail', x: -3, z: 4.5, label: 'JAIL' });

  add({ id: 'out_of_jail', kind: 'out_of_jail', x: -1, z: 4.5, label: 'OUT OF JAIL' });
  link('out_of_jail', 'egc_d_21'); // North (-1,3)
  link('out_of_jail', 'egc_g_2'); // South (-1,6)

  add({ id: 'guard_desk', kind: 'guard_desk', x: 1, z: 7.5, label: 'GUARD DESK' });
  add({ id: 'dog_kennel', kind: 'dog_kennel', x: -4, z: -4.5, label: 'DOG KENNEL' });

  const guardPatrolPath = outerIds;
  const dogPatrolPath = innerIds;
  assignPatrolArrows(nodes, guardPatrolPath, dogPatrolPath);

  return {
    id: 'bedrock_complex',
    name: 'Evil Guy Complex',
    subtitle: 'Classic EGC Blueprint',
    difficultyLabel: 'Classic EGC',
    description:
      'Authentic EGC floorplan with 8 dual-door Vault Rooms, circular Command Hub, 3 Jail Releases, and completely separate Guard & Dog patrol tracks.',
    unlockHint: 'Unlocked from start',
    timerScale: 1.0,
    defaultTimerSeconds: 30 * 60,
    gridExtentX: 16,
    gridExtentZ: 16,
    nodes,
    guardPatrolPath,
    dogPatrolPath,
    theme: {
      backgroundHex: 0xddd6c7,
      fogHex: 0xddd6c7,
      tableHex: 0x22262c,
      corridorHex: 0xf4efe2,
      corridorAltHex: 0xebe4d3,
      wallHex: 0x181b20,
      trimBrassHex: 0xd93829,
      roomFloorHex: 0x2c3037,
      keyLightHex: 0xfff8ea,
      hemiSkyHex: 0xf7f2e7,
      hemiGroundHex: 0x6e6456,
    },
  };
}
