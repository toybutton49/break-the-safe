/**
 * ============================================================================
 * MAP 3: CLOCKWORK CITADEL (Unlocked by beating Meridian Treasury)
 * ============================================================================
 * Alpine clocktower blueprint featuring counter-clockwise Guard & Dog patrols,
 * a 4-way Start/Finish Safe hub, West Guard Desk, South Dog Kennel, and
 * high-pressure 75% countdown timer.
 *  - 48-tile Outer Guard Patrol Loop (counter-clockwise, 100% Guard arrows)
 *  - 32-tile Inner Dog Patrol Loop with NW & SE cross-alcoves (100% Dog arrows)
 *  - ZERO blank arrowless corridor tiles, ZERO skewed doors, ZERO overlapping arrows
 */

import { BoardMapDef } from '../types';
import { assignPatrolArrows, createMapBuilder } from './mapHelpers';

export function buildClockworkCitadelMap(): BoardMapDef {
  const { nodes, add, link } = createMapBuilder();

  // 1. Central Start / Finish Safe Room (4-way orthogonal entrances!)
  add({ id: 'safe', kind: 'safe_room', x: 0, z: 0, label: 'Start / Finish' });

  // 2. Outer Perimeter Guard Patrol Loop (48 tiles, counter-clockwise from West GUARD AWAKE)
  const outerPoints: [number, number, string[]][] = [
    [-6, 1, ['cc_west']], // 0: GUARD AWAKE (directly East of West Guard Desk)
    [-6, 2, ['cc_west']], // 1
    [-6, 3, ['cc_west']], // 2
    [-6, 4, ['cc_west']], // 3
    [-6, 5, ['cc_west']], // 4
    [-6, 6, ['cc_west', 'cc_south']], // 5: SW corner
    [-5, 6, ['cc_south']], // 6
    [-4, 6, ['cc_south']], // 7
    [-3, 6, ['cc_south']], // 8
    [-2, 6, ['cc_south']], // 9
    [-1, 6, ['cc_south']], // 10
    [0, 6, ['cc_south']], // 11
    [1, 6, ['cc_south']], // 12
    [2, 6, ['cc_south']], // 13
    [3, 6, ['cc_south']], // 14
    [4, 6, ['cc_south']], // 15
    [5, 6, ['cc_south']], // 16
    [6, 6, ['cc_south', 'cc_east']], // 17: SE corner
    [6, 5, ['cc_east']], // 18
    [6, 4, ['cc_east']], // 19
    [6, 3, ['cc_east']], // 20
    [6, 2, ['cc_east']], // 21: connects West to East Dog Alcove (5,2)
    [6, 1, ['cc_east']], // 22: connects West to East Dog Alcove (5,1)
    [6, 0, ['cc_east']], // 23
    [6, -1, ['cc_east']], // 24
    [6, -2, ['cc_east']], // 25
    [6, -3, ['cc_east']], // 26
    [6, -4, ['cc_east']], // 27
    [6, -5, ['cc_east']], // 28
    [6, -6, ['cc_east', 'cc_north']], // 29: NE corner
    [5, -6, ['cc_north']], // 30
    [4, -6, ['cc_north']], // 31
    [3, -6, ['cc_north']], // 32
    [2, -6, ['cc_north']], // 33
    [1, -6, ['cc_north']], // 34
    [0, -6, ['cc_north']], // 35
    [-1, -6, ['cc_north']], // 36: connects South to North Dog Alcove (-1,-5)
    [-2, -6, ['cc_north']], // 37: connects South to North Dog Alcove (-2,-5)
    [-3, -6, ['cc_north']], // 38
    [-4, -6, ['cc_north']], // 39
    [-5, -6, ['cc_north']], // 40
    [-6, -6, ['cc_north', 'cc_west']], // 41: NW corner
    [-6, -5, ['cc_west']], // 42
    [-6, -4, ['cc_west']], // 43
    [-6, -3, ['cc_west']], // 44
    [-6, -2, ['cc_west']], // 45
    [-6, -1, ['cc_west']], // 46
    [-6, 0, ['cc_west']], // 47
  ];

  const outerIds: string[] = [];
  for (let i = 0; i < outerPoints.length; i++) {
    const [x, z, lines] = outerPoints[i];
    const id = `cc_g_${i}`;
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

  // 3. Inner Dog Patrol Loop (32 tiles, counter-clockwise from South DOG AWAKE)
  const innerPoints: [number, number, string[]][] = [
    [0, 3, ['cc_in_s']], // 0: DOG AWAKE (directly North of South Dog Kennel)
    [1, 3, ['cc_in_s']], // 1
    [2, 3, ['cc_in_s']], // 2
    [3, 3, ['cc_in_s', 'cc_in_e']], // 3
    [3, 2, ['cc_in_e', 'cc_alc_es']], // 4
    [4, 2, ['cc_alc_es']], // 5: East Alcove South
    [5, 2, ['cc_alc_es', 'cc_alc_ee']], // 6: links East -> cc_g_21 (6,2)
    [5, 1, ['cc_alc_ee', 'cc_alc_en']], // 7: links East -> cc_g_22 (6,1)
    [4, 1, ['cc_alc_en']], // 8: East Alcove North
    [3, 1, ['cc_alc_en', 'cc_in_e']], // 9
    [3, 0, ['cc_in_e']], // 10: links West -> safe (0,0)
    [3, -1, ['cc_in_e']], // 11
    [3, -2, ['cc_in_e']], // 12
    [3, -3, ['cc_in_e', 'cc_in_n']], // 13
    [2, -3, ['cc_in_n']], // 14
    [1, -3, ['cc_in_n']], // 15
    [0, -3, ['cc_in_n']], // 16: links South -> safe (0,0)
    [-1, -3, ['cc_in_n', 'cc_alc_ne']], // 17
    [-1, -4, ['cc_alc_ne']], // 18: North Alcove East
    [-1, -5, ['cc_alc_ne', 'cc_alc_nn']], // 19: links North -> cc_g_36 (-1,-6)
    [-2, -5, ['cc_alc_nn', 'cc_alc_nw']], // 20: links North -> cc_g_37 (-2,-6)
    [-2, -4, ['cc_alc_nw']], // 21: North Alcove West
    [-2, -3, ['cc_alc_nw', 'cc_in_n']], // 22
    [-3, -3, ['cc_in_n', 'cc_in_w']], // 23
    [-3, -2, ['cc_in_w']], // 24
    [-3, -1, ['cc_in_w']], // 25
    [-3, 0, ['cc_in_w']], // 26: links East -> safe (0,0)
    [-3, 1, ['cc_in_w']], // 27
    [-3, 2, ['cc_in_w']], // 28
    [-3, 3, ['cc_in_w', 'cc_in_s']], // 29
    [-2, 3, ['cc_in_s']], // 30
    [-1, 3, ['cc_in_s']], // 31
  ];

  const innerIds: string[] = [];
  for (let i = 0; i < innerPoints.length; i++) {
    const [x, z, lines] = innerPoints[i];
    const id = `cc_d_${i}`;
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

  // Orthogonal Links: 4-Way Safe Doors & Alcoves <-> Outer Perimeter
  link('safe', 'cc_d_16'); // North (0,-3)
  link('safe', 'cc_d_0'); // South (0,3)
  link('safe', 'cc_d_10'); // East (3,0)
  link('safe', 'cc_d_26'); // West (-3,0)
  link('cc_d_6', 'cc_g_21'); // East junction (5,2) <-> (6,2)
  link('cc_d_7', 'cc_g_22'); // East junction (5,1) <-> (6,1)
  link('cc_d_19', 'cc_g_36'); // North junction (-1,-5) <-> (-1,-6)
  link('cc_d_20', 'cc_g_37'); // North junction (-2,-5) <-> (-2,-6)

  // 4. Eight Citadel Vault Rooms (100% Orthogonal Flush Dual Doorways!)
  add({ id: 'room_0', kind: 'vault_room', roomIndex: 0, x: 1, z: -4.5, label: 'Pendulum Hall' });
  link('room_0', 'cc_g_34'); // North (1,-6)
  link('room_0', 'cc_d_15'); // South (1,-3)

  add({ id: 'room_1', kind: 'vault_room', roomIndex: 1, x: 3, z: -4.5, label: 'Gear Foundry' });
  link('room_1', 'cc_g_32'); // North (3,-6)
  link('room_1', 'cc_d_13'); // South (3,-3)

  add({
    id: 'room_2',
    kind: 'vault_room',
    roomIndex: 2,
    x: 4.5,
    z: -2,
    label: 'Chronometer Core',
    isCircular: true,
  });
  link('room_2', 'cc_g_25'); // East (6,-2)
  link('room_2', 'cc_d_12'); // West (3,-2)

  add({ id: 'room_3', kind: 'vault_room', roomIndex: 3, x: 4.5, z: 0, label: 'Belfry Vault' });
  link('room_3', 'cc_g_23'); // East (6,0)
  link('room_3', 'cc_d_10'); // West (3,0)

  add({ id: 'room_4', kind: 'vault_room', roomIndex: 4, x: -3, z: 4.5, label: 'Escapement Room' });
  link('room_4', 'cc_d_29'); // North (-3,3)
  link('room_4', 'cc_g_8'); // South (-3,6)

  add({ id: 'room_5', kind: 'vault_room', roomIndex: 5, x: -4.5, z: 2, label: 'Spring Chamber' });
  link('room_5', 'cc_g_1'); // West (-6,2)
  link('room_5', 'cc_d_28'); // East (-3,2)

  add({ id: 'room_6', kind: 'vault_room', roomIndex: 6, x: -4.5, z: 0, label: 'Aether Turbine' });
  link('room_6', 'cc_g_47'); // West (-6,0)
  link('room_6', 'cc_d_26'); // East (-3,0)

  add({ id: 'room_7', kind: 'vault_room', roomIndex: 7, x: -4.5, z: -2, label: 'Clocktower Study' });
  link('room_7', 'cc_g_45'); // West (-6,-2)
  link('room_7', 'cc_d_24'); // East (-3,-2)

  // 5. Three Jail Release Rooms
  add({ id: 'jail_release_nw', kind: 'jail_release', x: -6, z: -7.5, label: 'Jail Release' });
  link('jail_release_nw', 'cc_g_41'); // South (-6,-6)

  add({ id: 'jail_release_ne', kind: 'jail_release', x: 7.5, z: -4, label: 'Jail Release' });
  link('jail_release_ne', 'cc_g_27'); // West (6,-4)

  add({ id: 'jail_release_se', kind: 'jail_release', x: 6, z: 7.5, label: 'Jail Release' });
  link('jail_release_se', 'cc_g_17'); // North (6,6)

  // 6. Two Permanent Secret Passages
  add({ id: 'secret_nw', kind: 'secret_room', x: -3, z: -4.5, label: 'Secret Passage' });
  link('secret_nw', 'cc_g_38'); // North (-3,-6)
  link('secret_nw', 'cc_d_23'); // South (-3,-3)

  add({ id: 'secret_sw', kind: 'secret_room', x: -6, z: 7.5, label: 'Secret Passage' });
  link('secret_sw', 'cc_g_5'); // North (-6,6)

  // 7. Jail, Out of Jail, Guard Desk, and Dog Kennel
  add({ id: 'dog_kennel', kind: 'dog_kennel', x: 0, z: 4.5, label: 'DOG KENNEL' });

  add({ id: 'out_of_jail', kind: 'out_of_jail', x: 2, z: 4.5, label: 'OUT OF JAIL' });
  link('out_of_jail', 'cc_d_2'); // North (2,3)
  link('out_of_jail', 'cc_g_13'); // South (2,6)

  add({ id: 'jail', kind: 'jail', x: 4, z: 4.5, label: 'JAIL' });

  add({ id: 'guard_desk', kind: 'guard_desk', x: -7.5, z: 1, label: 'GUARD DESK' });

  const guardPatrolPath = outerIds;
  const dogPatrolPath = innerIds;
  assignPatrolArrows(nodes, guardPatrolPath, dogPatrolPath);

  return {
    id: 'clockwork_citadel',
    name: 'Clockwork Citadel',
    subtitle: 'Alpine Watchtower',
    difficultyLabel: 'Master Clock',
    description:
      'Counter-clockwise Guard & Dog patrols, 4-way central Safe hub, and an intense 75% self-destruct clock.',
    unlockAfterMapId: 'meridian_vault',
    unlockHint: 'Beat Meridian Treasury to unlock',
    timerScale: 0.75,
    defaultTimerSeconds: Math.round(30 * 60 * 0.75),
    gridExtentX: 16,
    gridExtentZ: 16,
    nodes,
    guardPatrolPath,
    dogPatrolPath,
    theme: {
      backgroundHex: 0xd8dce0,
      fogHex: 0xd8dce0,
      tableHex: 0x1c2b3a,
      corridorHex: 0xeff2f6,
      corridorAltHex: 0xdbe0e6,
      wallHex: 0x151e28,
      trimBrassHex: 0xe05a2b,
      roomFloorHex: 0x263442,
      keyLightHex: 0xfef9f0,
      hemiSkyHex: 0xedf2f7,
      hemiGroundHex: 0x5d6774,
    },
  };
}
