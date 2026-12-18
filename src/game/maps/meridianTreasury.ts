/**
 * ============================================================================
 * MAP 2: MERIDIAN TREASURY (Unlocked by beating Evil Guy Complex)
 * ============================================================================
 * Swiss Bank architectural blueprint with North-South Vault Rotunda entrances,
 * Guard Desk in the North wing, Dog Kennel in the NE wing, and flanking
 * East/West Treasury Vault rows.
 *  - 48-tile Outer Guard Patrol Loop (100% Guard arrows)
 *  - 32-tile Inner Dog Patrol Loop with North & South cross-alcoves (100% Dog arrows)
 *  - ZERO blank arrowless corridor tiles, ZERO skewed doors, ZERO overlapping arrows
 */

import { BoardMapDef } from '../types';
import { assignPatrolArrows, createMapBuilder } from './mapHelpers';

export function buildMeridianTreasuryMap(): BoardMapDef {
  const { nodes, add, link } = createMapBuilder();

  // 1. Central Start / Finish Safe Room (connects North & South to Inner Loop)
  add({ id: 'safe', kind: 'safe_room', x: 0, z: 0, label: 'Start / Finish' });

  // 2. Outer Perimeter Guard Patrol Loop (48 integer tiles, clockwise from North GUARD AWAKE)
  const outerPoints: [number, number, string[]][] = [
    [-1, -6, ['mt_north']], // 0: GUARD AWAKE (directly South of North Guard Desk)
    [0, -6, ['mt_north']], // 1
    [1, -6, ['mt_north']], // 2: connects South to North Dog Alcove (1,-5)
    [2, -6, ['mt_north']], // 3: connects South to North Dog Alcove (2,-5)
    [3, -6, ['mt_north']], // 4
    [4, -6, ['mt_north']], // 5
    [5, -6, ['mt_north']], // 6
    [6, -6, ['mt_north', 'mt_east']], // 7: NE corner
    [6, -5, ['mt_east']], // 8
    [6, -4, ['mt_east']], // 9
    [6, -3, ['mt_east']], // 10
    [6, -2, ['mt_east']], // 11
    [6, -1, ['mt_east']], // 12
    [6, 0, ['mt_east']], // 13
    [6, 1, ['mt_east']], // 14
    [6, 2, ['mt_east']], // 15
    [6, 3, ['mt_east']], // 16
    [6, 4, ['mt_east']], // 17
    [6, 5, ['mt_east']], // 18
    [6, 6, ['mt_east', 'mt_south']], // 19: SE corner
    [5, 6, ['mt_south']], // 20
    [4, 6, ['mt_south']], // 21
    [3, 6, ['mt_south']], // 22
    [2, 6, ['mt_south']], // 23: connects North to South Dog Alcove (2,5)
    [1, 6, ['mt_south']], // 24: connects North to South Dog Alcove (1,5)
    [0, 6, ['mt_south']], // 25
    [-1, 6, ['mt_south']], // 26
    [-2, 6, ['mt_south']], // 27
    [-3, 6, ['mt_south']], // 28
    [-4, 6, ['mt_south']], // 29
    [-5, 6, ['mt_south']], // 30
    [-6, 6, ['mt_south', 'mt_west']], // 31: SW corner
    [-6, 5, ['mt_west']], // 32
    [-6, 4, ['mt_west']], // 33
    [-6, 3, ['mt_west']], // 34
    [-6, 2, ['mt_west']], // 35
    [-6, 1, ['mt_west']], // 36
    [-6, 0, ['mt_west']], // 37
    [-6, -1, ['mt_west']], // 38
    [-6, -2, ['mt_west']], // 39
    [-6, -3, ['mt_west']], // 40
    [-6, -4, ['mt_west']], // 41
    [-6, -5, ['mt_west']], // 42
    [-6, -6, ['mt_west', 'mt_north']], // 43: NW corner
    [-5, -6, ['mt_north']], // 44
    [-4, -6, ['mt_north']], // 45
    [-3, -6, ['mt_north']], // 46
    [-2, -6, ['mt_north']], // 47
  ];

  const outerIds: string[] = [];
  for (let i = 0; i < outerPoints.length; i++) {
    const [x, z, lines] = outerPoints[i];
    const id = `mt_g_${i}`;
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

  // 3. Inner Dog Patrol Loop with North & South Cross-Alcoves (32 tiles — 100% Dog Track)
  const innerPoints: [number, number, string[]][] = [
    [3, -3, ['mt_in_n', 'mt_in_e']], // 0: DOG AWAKE (directly South of NE Dog Kennel)
    [3, -2, ['mt_in_e']], // 1
    [3, -1, ['mt_in_e']], // 2
    [3, 0, ['mt_in_e']], // 3
    [3, 1, ['mt_in_e']], // 4
    [3, 2, ['mt_in_e']], // 5
    [3, 3, ['mt_in_e', 'mt_in_s']], // 6
    [2, 3, ['mt_in_s', 'mt_alc_se']], // 7
    [2, 4, ['mt_alc_se']], // 8: South Alcove East
    [2, 5, ['mt_alc_se', 'mt_alc_ss']], // 9: links South -> mt_g_23 (2,6)
    [1, 5, ['mt_alc_ss', 'mt_alc_sw']], // 10: links South -> mt_g_24 (1,6)
    [1, 4, ['mt_alc_sw']], // 11: South Alcove West
    [1, 3, ['mt_alc_sw', 'mt_in_s']], // 12
    [0, 3, ['mt_in_s']], // 13: links North -> safe (0,0)
    [-1, 3, ['mt_in_s']], // 14
    [-2, 3, ['mt_in_s']], // 15
    [-3, 3, ['mt_in_s', 'mt_in_w']], // 16
    [-3, 2, ['mt_in_w']], // 17
    [-3, 1, ['mt_in_w']], // 18
    [-3, 0, ['mt_in_w']], // 19
    [-3, -1, ['mt_in_w']], // 20
    [-3, -2, ['mt_in_w']], // 21
    [-3, -3, ['mt_in_w', 'mt_in_n']], // 22
    [-2, -3, ['mt_in_n']], // 23
    [-1, -3, ['mt_in_n']], // 24
    [0, -3, ['mt_in_n']], // 25: links South -> safe (0,0)
    [1, -3, ['mt_in_n', 'mt_alc_nw']], // 26
    [1, -4, ['mt_alc_nw']], // 27: North Alcove West
    [1, -5, ['mt_alc_nw', 'mt_alc_nn']], // 28: links North -> mt_g_2 (1,-6)
    [2, -5, ['mt_alc_nn', 'mt_alc_ne']], // 29: links North -> mt_g_3 (2,-6)
    [2, -4, ['mt_alc_ne']], // 30: North Alcove East
    [2, -3, ['mt_alc_ne', 'mt_in_n']], // 31
  ];

  const innerIds: string[] = [];
  for (let i = 0; i < innerPoints.length; i++) {
    const [x, z, lines] = innerPoints[i];
    const id = `mt_d_${i}`;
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

  // Orthogonal Direct Links: Safe (North/South) & Alcoves <-> Outer Perimeter
  link('safe', 'mt_d_25'); // North Safe door (0,-3)
  link('safe', 'mt_d_13'); // South Safe door (0,3)
  link('mt_d_28', 'mt_g_2'); // North corridor junction (1,-5) <-> (1,-6)
  link('mt_d_29', 'mt_g_3'); // North corridor junction (2,-5) <-> (2,-6)
  link('mt_d_9', 'mt_g_23'); // South corridor junction (2,5) <-> (2,6)
  link('mt_d_10', 'mt_g_24'); // South corridor junction (1,5) <-> (1,6)

  // 4. Eight Treasury Vault Rooms (100% Orthogonal Flush Dual Doorways!)
  add({ id: 'room_0', kind: 'vault_room', roomIndex: 0, x: -3, z: -4.5, label: 'Director Study' });
  link('room_0', 'mt_g_46'); // North (-3,-6)
  link('room_0', 'mt_d_22'); // South (-3,-3)

  add({ id: 'room_1', kind: 'vault_room', roomIndex: 1, x: 4.5, z: -2, label: 'Emerald Ledger' });
  link('room_1', 'mt_g_11'); // East (6,-2)
  link('room_1', 'mt_d_1'); // West (3,-2)

  add({
    id: 'room_2',
    kind: 'vault_room',
    roomIndex: 2,
    x: 4.5,
    z: 0,
    label: 'Mint Press',
    isCircular: true,
  });
  link('room_2', 'mt_g_13'); // East (6,0)
  link('room_2', 'mt_d_3'); // West (3,0)

  add({ id: 'room_3', kind: 'vault_room', roomIndex: 3, x: 4.5, z: 2, label: 'Diamond Suite' });
  link('room_3', 'mt_g_15'); // East (6,2)
  link('room_3', 'mt_d_5'); // West (3,2)

  add({ id: 'room_4', kind: 'vault_room', roomIndex: 4, x: 3, z: 4.5, label: 'Bond Reserve' });
  link('room_4', 'mt_d_6'); // North (3,3)
  link('room_4', 'mt_g_22'); // South (3,6)

  add({ id: 'room_5', kind: 'vault_room', roomIndex: 5, x: -4.5, z: 2, label: 'Sovereign Box' });
  link('room_5', 'mt_g_35'); // West (-6,2)
  link('room_5', 'mt_d_17'); // East (-3,2)

  add({ id: 'room_6', kind: 'vault_room', roomIndex: 6, x: -4.5, z: 0, label: 'Crown Jewels' });
  link('room_6', 'mt_g_37'); // West (-6,0)
  link('room_6', 'mt_d_19'); // East (-3,0)

  add({ id: 'room_7', kind: 'vault_room', roomIndex: 7, x: -4.5, z: -2, label: 'Bullion Cage' });
  link('room_7', 'mt_g_39'); // West (-6,-2)
  link('room_7', 'mt_d_21'); // East (-3,-2)

  // 5. Three Jail Release Rooms
  add({ id: 'jail_release_n', kind: 'jail_release', x: -1, z: -4.5, label: 'Jail Release' });
  link('jail_release_n', 'mt_g_0'); // North (-1,-6)
  link('jail_release_n', 'mt_d_24'); // South (-1,-3)

  add({ id: 'jail_release_w', kind: 'jail_release', x: -7.5, z: -4, label: 'Jail Release' });
  link('jail_release_w', 'mt_g_41'); // East (-6,-4)

  add({ id: 'jail_release_e', kind: 'jail_release', x: 7.5, z: 4, label: 'Jail Release' });
  link('jail_release_e', 'mt_g_17'); // West (6,4)

  // 6. Two Permanent Secret Passages
  add({ id: 'secret_ne', kind: 'secret_room', x: 6, z: -7.5, label: 'Secret Passage' });
  link('secret_ne', 'mt_g_7'); // South (6,-6)

  add({ id: 'secret_sw', kind: 'secret_room', x: -6, z: 7.5, label: 'Secret Passage' });
  link('secret_sw', 'mt_g_31'); // North (-6,6)

  // 7. Jail, Out of Jail, Guard Desk, and Dog Kennel
  add({ id: 'jail', kind: 'jail', x: -3, z: 4.5, label: 'JAIL' });

  add({ id: 'out_of_jail', kind: 'out_of_jail', x: -1, z: 4.5, label: 'OUT OF JAIL' });
  link('out_of_jail', 'mt_d_14'); // North (-1,3)
  link('out_of_jail', 'mt_g_26'); // South (-1,6)

  add({ id: 'guard_desk', kind: 'guard_desk', x: -1, z: -7.5, label: 'GUARD DESK' });
  add({ id: 'dog_kennel', kind: 'dog_kennel', x: 3, z: -4.5, label: 'DOG KENNEL' });

  const guardPatrolPath = outerIds;
  const dogPatrolPath = innerIds;
  assignPatrolArrows(nodes, guardPatrolPath, dogPatrolPath);

  return {
    id: 'meridian_vault',
    name: 'Meridian Treasury',
    subtitle: 'Swiss Bank Rotunda',
    difficultyLabel: 'Tighter Clock',
    description:
      'Symmetrical bank treasury with North-South Safe doors, flanking East & West vault wings, and a tighter 85% countdown clock.',
    unlockAfterMapId: 'bedrock_complex',
    unlockHint: 'Beat Evil Guy Complex to unlock',
    timerScale: 0.85,
    defaultTimerSeconds: Math.round(30 * 60 * 0.85),
    gridExtentX: 16,
    gridExtentZ: 16,
    nodes,
    guardPatrolPath,
    dogPatrolPath,
    theme: {
      backgroundHex: 0xddd7cb,
      fogHex: 0xddd7cb,
      tableHex: 0x163831,
      corridorHex: 0xf2ede0,
      corridorAltHex: 0xe6e0d2,
      wallHex: 0x122320,
      trimBrassHex: 0xc96b38,
      roomFloorHex: 0x1f3631,
      keyLightHex: 0xfff8ec,
      hemiSkyHex: 0xf4f0e4,
      hemiGroundHex: 0x5c6258,
    },
  };
}
