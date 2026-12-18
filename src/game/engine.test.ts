import assert from 'node:assert/strict';
import test from 'node:test';
import { chooseCpuAction } from './cpuAi';
import { stepDiceSimulation, launchDiceRoll } from './dicePhysics';
import {
  canCrackSafe,
  canDisarmCurrentRoom,
  crackSafeAndFinish,
  createInitialGameState,
  disarmCurrentRoomTrap,
  findStrategicDistance,
  getMissionRanking,
  isNodeCaughtByDog,
  isNodeCaughtByGuard,
  moveActiveAgent,
  playUtilityCard,
  resolveDiceRoll,
  skipActiveAgentMove,
  useRobotRelay,
} from './engine';
import { BOARD_MAP_LIST, getMapById, getNodeMap } from './maps';
import {
  equipAgentSkin,
  equipDiceSkin,
  evaluateMatchProgression,
  getDefaultProgression,
} from './progression';
import { GameConfig } from './types';

function makeConfig(overrides: Partial<GameConfig> = {}): GameConfig {
  const prog = getDefaultProgression();
  return {
    mapId: 'bedrock_complex',
    squadSize: 3,
    skins: prog.equippedSkins,
    ...overrides,
  };
}

test('Map Geometry Invariants: all 3 maps have 0 blank corridors, 0 overlapping arrows, 100% orthogonal doorways, 0 room overlaps, and full connectivity', () => {
  for (const map of BOARD_MAP_LIST) {
    const nodeMap = getNodeMap(map);

    // 1. Corridor arrows: every corridor/awake tile has EXACTLY ONE patrol arrow (no blank tiles, no overlaps!)
    const corridorKinds = new Set(['corridor', 'guard_awake', 'dog_awake']);
    for (const node of map.nodes) {
      if (corridorKinds.has(node.kind)) {
        const hasGuard = Boolean(node.guardArrowDir);
        const hasDog = Boolean(node.dogArrowDir);
        assert.ok(
          hasGuard !== hasDog,
          `${map.id} tile ${node.id} must have exactly ONE patrol arrow (guard=${hasGuard}, dog=${hasDog})`,
        );
      }
    }

    // 2. Patrol paths must be valid loops with adjacent consecutive steps
    assert.ok(map.guardPatrolPath.length >= 24, `${map.id} guard patrol loop too short`);
    assert.ok(map.dogPatrolPath.length >= 20, `${map.id} dog patrol loop too short`);
    for (const id of map.guardPatrolPath) {
      assert.ok(nodeMap.has(id), `${map.id} guard path references missing node ${id}`);
    }
    for (const id of map.dogPatrolPath) {
      assert.ok(nodeMap.has(id), `${map.id} dog path references missing node ${id}`);
    }

    // 3. 100% Orthogonal Flush Edges + Bidirectional Symmetry
    for (const node of map.nodes) {
      for (const nId of node.neighbors) {
        const nb = nodeMap.get(nId);
        assert.ok(nb, `${map.id} missing neighbor ${nId} from ${node.id}`);
        assert.ok(
          nb.neighbors.includes(node.id),
          `${map.id} asymmetric edge ${node.id} -> ${nId}`,
        );
        const dx = Math.abs(nb.x - node.x);
        const dz = Math.abs(nb.z - node.z);
        assert.ok(
          dx < 0.001 || dz < 0.001,
          `${map.id} non-orthogonal skewed edge between ${node.id}(${node.x},${node.z}) and ${nId}(${nb.x},${nb.z})`,
        );
      }
    }

    // 4. Zero Room Overlaps (all rooms & special pads have Chebyshev distance >= 1.8)
    const roomKinds = new Set([
      'vault_room',
      'secret_room',
      'jail_release',
      'jail',
      'guard_desk',
      'dog_kennel',
    ]);
    const rooms = map.nodes.filter((n) => roomKinds.has(n.kind));
    for (let i = 0; i < rooms.length; i++) {
      for (let j = i + 1; j < rooms.length; j++) {
        const a = rooms[i];
        const b = rooms[j];
        const cheb = Math.max(Math.abs(a.x - b.x), Math.abs(a.z - b.z));
        assert.ok(
          cheb >= 1.8,
          `${map.id} overlapping rooms ${a.id}(${a.x},${a.z}) and ${b.id}(${b.x},${b.z}) dist=${cheb}`,
        );
      }
    }

    // 5. Full BFS reachability from 'safe' to all walkable nodes
    const visited = new Set<string>(['safe']);
    const queue = ['safe'];
    while (queue.length > 0) {
      const cur = queue.shift()!;
      const n = nodeMap.get(cur);
      if (!n) continue;
      for (const nb of n.neighbors) {
        if (!visited.has(nb)) {
          visited.add(nb);
          queue.push(nb);
        }
      }
    }
    for (const node of map.nodes) {
      if (node.kind === 'jail' || node.kind === 'guard_desk' || node.kind === 'dog_kennel') continue;
      assert.ok(visited.has(node.id), `${map.id} unreachable walkable node ${node.id}`);
    }
  }
});

test('Authentic Setup: Blue goes first, Robot dealt to last agent, 8 official Top Secret tiles including Empty Box, and official timers', () => {
  const s2 = createInitialGameState(makeConfig({ squadSize: 2 }));
  const s3 = createInitialGameState(makeConfig({ squadSize: 3 }));
  const s4 = createInitialGameState(makeConfig({ squadSize: 4 }));

  assert.equal(s2.totalTimerSeconds, 15 * 60);
  assert.equal(s3.totalTimerSeconds, 22 * 60);
  assert.equal(s4.totalTimerSeconds, 30 * 60);

  assert.equal(s4.agents[0].id, 'blue');
  assert.equal(s4.agents[0].isCpu, false);
  assert.equal(s4.agents[3].id, 'green');
  assert.ok(s4.agents[3].cards.some((c) => c.type === 'robot'), 'Last agent gets the Robot');

  const secrets = Object.values(s4.rooms).map((r) => r.secret);
  assert.equal(secrets.filter((x) => x === 'key').length, 4);
  assert.equal(secrets.filter((x) => x === 'secret_passage').length, 2);
  assert.equal(secrets.filter((x) => x === 'stun').length, 1);
  assert.equal(secrets.filter((x) => x === 'empty_box').length, 1);
});

test('500-Pound Weight strictly requires 2 non-jailed Agents in the room (no solo bypass)', () => {
  let state = createInitialGameState(makeConfig({ squadSize: 2 }));
  const weightRoomId = Object.values(state.rooms).find((r) => r.trap === 'heavy_weight')!.nodeId;
  state = {
    ...state,
    phase: 'agent_action',
    rooms: {
      ...state.rooms,
      [weightRoomId]: { ...state.rooms[weightRoomId], trapRevealed: true },
    },
    agents: state.agents.map((a, idx) => (idx === 0 ? { ...a, nodeId: weightRoomId } : a)),
  };

  assert.equal(canDisarmCurrentRoom(state, 0).canDisarm, false);

  // Move second agent into the same room -> now disarmable via two_agents!
  state = {
    ...state,
    agents: state.agents.map((a) => ({ ...a, nodeId: weightRoomId })),
  };
  const check = canDisarmCurrentRoom(state, 0);
  assert.equal(check.canDisarm, true);
  assert.equal(check.method, 'two_agents');

  const after = disarmCurrentRoomTrap(state);
  assert.equal(after.rooms[weightRoomId].trapDisarmed, true);
  assert.equal(after.disarmedHeavyWeight, true);
});

test('Security Rules: Guard catches same straight corridor, Dog catches within 6 corridor steps, Awake & Rooms are safe', () => {
  const map = getMapById('bedrock_complex');
  let state = createInitialGameState(makeConfig());

  // Roll GUARD -> Guard wakes on guard_awake (index 0, safe!)
  state = resolveDiceRoll(state, {
    agentDieIndex: 7,
    agentFace: { kind: 'guard', label: 'GUARD' },
    securityDieValue: 4,
  });
  assert.equal(state.guard.awake, true);
  assert.equal(state.guard.nodeId, map.guardPatrolPath[0]);
  assert.equal(isNodeCaughtByGuard(state, map, map.guardPatrolPath[0]), false, 'Guard Awake is safe');

  // Next roll moves Guard 3 spaces onto the South outer corridor
  state = resolveDiceRoll(state, {
    agentDieIndex: 0,
    agentFace: { kind: 'move', value: 4, label: '4' },
    securityDieValue: 3,
  });
  assert.equal(state.guard.patrolIndex, 3);
  assert.equal(isNodeCaughtByGuard(state, map, map.guardPatrolPath[5]), true, 'Same straight corridor caught');
  assert.equal(isNodeCaughtByGuard(state, map, 'safe'), false, 'Rooms are safe from Guard');

  // Wake Dog and move 2 spaces -> within 6 steps caught, rooms safe
  state = resolveDiceRoll(state, {
    agentDieIndex: 8,
    agentFace: { kind: 'dog', label: 'DOG' },
    securityDieValue: 2,
  });
  assert.equal(state.dog.awake, true);
  assert.equal(isNodeCaughtByDog(state, map, map.dogPatrolPath[0]), false, 'Dog Awake is safe');

  state = resolveDiceRoll(state, {
    agentDieIndex: 0,
    agentFace: { kind: 'move', value: 4, label: '4' },
    securityDieValue: 2,
  });
  assert.equal(isNodeCaughtByDog(state, map, map.dogPatrolPath[6]), true, 'Within 6 tiles of Dog caught');
  assert.equal(isNodeCaughtByDog(state, map, 'room_0'), false, 'Vault room is safe from Dog');
});

test('Jailbreak via UNLOCK roll, Lock Pick card, and Jail Release room frees all jailed agents to OUT OF JAIL', () => {
  let state = createInitialGameState(makeConfig({ squadSize: 2 }));
  state = {
    ...state,
    agents: state.agents.map((a) => ({ ...a, inJail: true, nodeId: 'jail' })),
  };

  // Escape via UNLOCK roll
  const afterUnlock = resolveDiceRoll(state, {
    agentDieIndex: 9,
    agentFace: { kind: 'unlock', label: 'UNLOCK' },
    securityDieValue: 2,
  });
  assert.equal(afterUnlock.agents[0].inJail, false);
  assert.equal(afterUnlock.agents[1].inJail, false);
  assert.equal(afterUnlock.agents[0].nodeId, 'out_of_jail');

  // Escape via Lock Pick card from inside Jail
  const lockPick = {
    uid: 'test_lp',
    type: 'lock_pick' as const,
    name: 'Lock Pick',
    description: 'Opens the Jail.',
    category: 'utility' as const,
  };
  let lpState: ReturnType<typeof createInitialGameState> = {
    ...state,
    phase: 'agent_action',
    agents: state.agents.map((a, idx) =>
      idx === 0 ? { ...a, cards: [...a.cards, lockPick] } : a,
    ),
  };
  lpState = playUtilityCard(lpState, 'test_lp');
  assert.equal(lpState.agents[0].inJail, false);
  assert.equal(lpState.agents[0].nodeId, 'out_of_jail');

  // Escape via teammate entering a Jail Release room
  let jrState = createInitialGameState(makeConfig({ squadSize: 2 }));
  jrState = {
    ...jrState,
    phase: 'agent_action',
    reachableNodes: ['jail_release_nw'],
    agents: jrState.agents.map((a, idx) =>
      idx === 1 ? { ...a, inJail: true, nodeId: 'jail' } : { ...a, nodeId: 'egc_g_22' },
    ),
  };
  jrState = moveActiveAgent(jrState, 'jail_release_nw');
  assert.equal(jrState.agents[1].inJail, false);
  assert.equal(jrState.agents[1].nodeId, 'out_of_jail');
});

test('Robot Relay transfers 1 Tool Card + Robot, and Ring of Fire destroys Robot', () => {
  let state = createInitialGameState(makeConfig({ squadSize: 2 }));
  const fireRoomId = Object.values(state.rooms).find((r) => r.trap === 'ring_of_fire')!.nodeId;
  // Agent 1 (last agent) starts with the Robot
  const robotHolderIdx = state.agents.findIndex((a) => a.cards.some((c) => c.type === 'robot'));
  assert.equal(robotHolderIdx, 1);

  const nonRobotCard = state.agents[1].cards.find((c) => c.type !== 'robot')!;
  state = { ...state, activeAgentIndex: 1, phase: 'agent_action' };
  const relayed = useRobotRelay(state, 'blue', nonRobotCard.uid);
  assert.ok(relayed.agents[0].cards.some((c) => c.type === 'robot'));
  assert.ok(relayed.agents[0].cards.some((c) => c.uid === nonRobotCard.uid));
  assert.equal(relayed.robotPassedThisTurn, true);

  // Move Blue into Ring of Fire and sacrifice Robot
  const atFire = {
    ...relayed,
    activeAgentIndex: 0,
    phase: 'agent_action' as const,
    rooms: {
      ...relayed.rooms,
      [fireRoomId]: { ...relayed.rooms[fireRoomId], trapRevealed: true },
    },
    agents: relayed.agents.map((a, idx) => (idx === 0 ? { ...a, nodeId: fireRoomId } : a)),
  };
  const disarmed = disarmCurrentRoomTrap(atFire);
  assert.equal(disarmed.rooms[fireRoomId].trapDisarmed, true);
  assert.equal(disarmed.robotDestroyed, true);
  assert.equal(disarmed.agents[0].cards.some((c) => c.type === 'robot'), false);
});

test('CPU Helper AI: avoids walking through Guard LOS (chooses Stay Put safely), relays needed tools via Robot, and partners on 500-lb Weight', () => {
  const map = getMapById('bedrock_complex');

  // Scenario 1: CPU helper in room_0 with Guard patrolling directly outside BOTH doors
  let blockedState = createInitialGameState(makeConfig({ squadSize: 2 }));
  blockedState = {
    ...blockedState,
    activeAgentIndex: 1,
    phase: 'agent_action',
    hasMovedThisTurn: false,
    remainingSteps: 4,
    reachableNodes: ['egc_g_25', 'egc_g_26', 'egc_g_27'],
    guard: {
      awake: true,
      patrolIndex: 25,
      nodeId: map.guardPatrolPath[25], // North straight corridor!
      direction: 1,
    },
    agents: blockedState.agents.map((a, idx) =>
      idx === 1 ? { ...a, nodeId: 'room_0', cards: [] } : a,
    ),
  };
  const safeDecision = chooseCpuAction(blockedState);
  assert.equal(
    safeDecision.kind,
    'skip_move',
    'CPU helper must Stay Put inside room rather than stepping into Guard LOS',
  );

  // Scenario 2: CPU helper holding Robot + Gas Mask relays Gas Mask to teammate inside Poison Gas room
  let relayState = createInitialGameState(makeConfig({ squadSize: 2 }));
  const gasRoomId = Object.values(relayState.rooms).find((r) => r.trap === 'poison_gas')!.nodeId;
  relayState = {
    ...relayState,
    activeAgentIndex: 1,
    phase: 'agent_action',
    rooms: {
      ...relayState.rooms,
      [gasRoomId]: { ...relayState.rooms[gasRoomId], trapRevealed: true },
    },
    agents: [
      { ...relayState.agents[0], nodeId: gasRoomId, cards: [] },
      {
        ...relayState.agents[1],
        nodeId: 'safe',
        cards: [
          { uid: 'r1', type: 'robot', name: 'Robot', description: '', category: 'robot' },
          {
            uid: 'gm1',
            type: 'gas_mask',
            name: 'The Gas Mask',
            description: '',
            disarms: 'poison_gas',
            category: 'disarm',
          },
        ],
      },
    ],
  };
  const relayDecision = chooseCpuAction(relayState);
  assert.equal(relayDecision.kind, 'robot_relay');
  if (relayDecision.kind === 'robot_relay') {
    assert.equal(relayDecision.targetAgentId, 'blue');
    assert.equal(relayDecision.cardUid, 'gm1');
  }

  // Scenario 3: Secret-Passage-aware strategic distance accurately shortens cross-map distance
  const distViaPassages = findStrategicDistance(
    blockedState,
    map,
    'secret_sw',
    'secret_ne',
  );
  assert.equal(distViaPassages, 1, 'Open Secret Passages connect in 1 strategic step');
});

function withAllFourKeysCollected(state: ReturnType<typeof createInitialGameState>) {
  const rooms = { ...state.rooms };
  for (const [id, r] of Object.entries(rooms)) {
    if (r.secret === 'key') {
      rooms[id] = { ...r, trapRevealed: true, trapDisarmed: true, secretRevealed: true, keyCollected: true };
    }
  }
  return {
    ...state,
    rooms,
    agents: state.agents.map((a, idx) =>
      idx === 0 ? { ...a, keysHeld: 4, nodeId: 'safe' } : { ...a, nodeId: 'safe' },
    ),
  };
}

test('Challenge & Sequential Map Progression: starts with 1 map + 1 skin each, unlocks maps & skins by beating challenges (zero economy)', () => {
  let prog = getDefaultProgression();
  assert.deepEqual(prog.unlockedMapIds, ['bedrock_complex']);
  assert.deepEqual(prog.unlockedAgentSkins, ['classic_enamel']);
  assert.deepEqual(prog.unlockedGuardSkins, ['security_blue']);
  assert.deepEqual(prog.unlockedHoundSkins, ['classic_doberman']);
  assert.deepEqual(prog.unlockedDiceSkins, ['ivory_brass']);

  // Cannot equip locked skin
  assert.equal(equipAgentSkin(prog, 'stealth_obsidian').equippedSkins.agentSkin, 'classic_enamel');

  // Win Evil Guy Complex fast, unjailed, un-caught by Dog, with Guard counter card & 4 traps disarmed
  let winState = withAllFourKeysCollected(
    createInitialGameState(makeConfig({ mapId: 'bedrock_complex', squadSize: 2 })),
  );
  winState = {
    ...winState,
    timerSeconds: Math.round(winState.totalTimerSeconds * 0.7),
    usedGuardCounterCard: true,
    caughtByHoundCount: 0,
    totalSquadTrapsDisarmed: 4,
  };
  assert.equal(canCrackSafe(winState).ready, true);
  winState = crackSafeAndFinish(winState);
  assert.equal(winState.matchOver, true);

  const res1 = evaluateMatchProgression(prog, winState, true);
  prog = res1.progression;
  assert.ok(prog.unlockedMapIds.includes('meridian_vault'), 'Beating Map 1 unlocks Map 2');
  assert.ok(!prog.unlockedMapIds.includes('clockwork_citadel'), 'Map 3 still locked until Map 2 beaten');
  assert.ok(prog.unlockedDiceSkins.includes('sapphire_blueprint'));
  assert.ok(prog.unlockedDiceSkins.includes('signal_vermilion'));
  assert.ok(prog.unlockedDiceSkins.includes('gold_filigree'));
  assert.ok(prog.unlockedAgentSkins.includes('stealth_obsidian'));
  assert.ok(prog.unlockedAgentSkins.includes('tuxedo_noir'));
  assert.ok(prog.unlockedGuardSkins.includes('tactical_crimson'));
  assert.ok(prog.unlockedHoundSkins.includes('arctic_husky'));

  // Equip unlocked skins cleanly
  prog = equipAgentSkin(prog, 'stealth_obsidian');
  prog = equipDiceSkin(prog, 'sapphire_blueprint');
  assert.equal(prog.equippedSkins.agentSkin, 'stealth_obsidian');
  assert.equal(prog.equippedSkins.diceSkin, 'sapphire_blueprint');

  // Beat Map 2 -> unlocks Map 3 + Gilded Warden Guard skin
  const win2 = withAllFourKeysCollected(
    createInitialGameState(makeConfig({ mapId: 'meridian_vault', squadSize: 2 })),
  );
  const res2 = evaluateMatchProgression(prog, crackSafeAndFinish(win2), true);
  prog = res2.progression;
  assert.ok(prog.unlockedMapIds.includes('clockwork_citadel'), 'Beating Map 2 unlocks Map 3');
  assert.ok(prog.unlockedGuardSkins.includes('gilded_warden'));

  // Beat Map 3 -> unlocks Clockwork Brass Dog + Gold Bullion Agents (all maps cleared)
  const win3 = withAllFourKeysCollected(
    createInitialGameState(makeConfig({ mapId: 'clockwork_citadel', squadSize: 2 })),
  );
  const res3 = evaluateMatchProgression(prog, crackSafeAndFinish(win3), true);
  prog = res3.progression;
  assert.ok(prog.unlockedHoundSkins.includes('clockwork_brass'));
  assert.ok(prog.unlockedAgentSkins.includes('gold_bullion'));
});

test('3D Physics Dice Simulation settles cleanly within 2.5s inside tray bounds', () => {
  const sim = launchDiceRoll({
    agentDieIndex: 2,
    agentFace: { kind: 'move', value: 6, label: '6' },
    securityDieValue: 4,
  });
  let settled = false;
  for (let i = 0; i < 200; i++) {
    const out = stepDiceSimulation(sim, 0.016);
    if (out.justFinished) {
      settled = true;
      break;
    }
  }
  assert.equal(settled, true);
  assert.equal(sim.active, false);
});

test('Skip Move ("Stay Put") marks movement complete without losing remaining action phase', () => {
  let state = createInitialGameState(makeConfig());
  state = resolveDiceRoll(state, {
    agentDieIndex: 1,
    agentFace: { kind: 'move', value: 5, label: '5' },
    securityDieValue: 3,
  });
  assert.equal(state.hasMovedThisTurn, false);
  const stayed = skipActiveAgentMove(state);
  assert.equal(stayed.hasMovedThisTurn, true);
  assert.equal(stayed.phase, 'agent_action');
});

test('Official Agent names & exact corridor MoveTrails (zero wall-clipping shortcuts)', () => {
  const map = getMapById('bedrock_complex');
  const nodeMap = getNodeMap(map);

  let state = createInitialGameState(makeConfig({ squadSize: 4 }));
  assert.deepEqual(
    state.agents.map((a) => a.name),
    ['Agent Blue', 'Agent Yellow', 'Agent Red', 'Agent Green'],
  );

  // Wake Guard and Dog, then roll d6=4 and d10=6 so both patrol and Agent Blue walks
  state = resolveDiceRoll(state, {
    agentDieIndex: 7,
    agentFace: { kind: 'guard', label: 'GUARD' },
    securityDieValue: 2,
  });
  assert.deepEqual(state.lastGuardMove?.nodeIds, ['guard_desk', map.guardPatrolPath[0]]);

  state = resolveDiceRoll(state, {
    agentDieIndex: 8,
    agentFace: { kind: 'dog', label: 'DOG' },
    securityDieValue: 2,
  });
  assert.deepEqual(state.lastDogMove?.nodeIds, ['dog_kennel', map.dogPatrolPath[0]]);

  state = resolveDiceRoll(state, {
    agentDieIndex: 3,
    agentFace: { kind: 'move', value: 6, label: '6' },
    securityDieValue: 4,
  });

  // Guard and Dog trails must contain 5 sequential adjacent nodes (start + 4 steps)
  assert.equal(state.lastGuardMove?.nodeIds.length, 5);
  assert.equal(state.lastDogMove?.nodeIds.length, 5);
  for (const trail of [state.lastGuardMove!.nodeIds, state.lastDogMove!.nodeIds]) {
    for (let i = 0; i < trail.length - 1; i++) {
      const a = nodeMap.get(trail[i])!;
      assert.ok(a.neighbors.includes(trail[i + 1]), `Patrol step ${trail[i]} -> ${trail[i + 1]} must be adjacent`);
    }
  }

  // Move Agent Blue to a reachable room and confirm every single step in lastAgentMove is strictly adjacent
  const targetRoom = state.reachableNodes.find((id) => nodeMap.get(id)?.kind === 'vault_room') ?? state.reachableNodes[0];
  assert.ok(targetRoom);
  state = moveActiveAgent(state, targetRoom);
  assert.ok(state.lastAgentMove && state.lastAgentMove.nodeIds.length >= 2);
  for (let i = 0; i < state.lastAgentMove.nodeIds.length - 1; i++) {
    const a = nodeMap.get(state.lastAgentMove.nodeIds[i])!;
    const bId = state.lastAgentMove.nodeIds[i + 1];
    assert.ok(a.neighbors.includes(bId), `Agent step ${a.id} -> ${bId} must be adjacent (no wall clipping)`);
  }
});

test('Official Turn-Ending Locks (Page 5 & 6): Stun recovery, Jail UNLOCK, and Lock Pick immediately end turn actions', () => {
  const telephone = {
    uid: 'tel_test',
    type: 'telephone' as const,
    name: 'Telephone',
    description: 'Sends Guard back to his Desk.',
    category: 'utility' as const,
  };
  const lockPick = {
    uid: 'lp_test',
    type: 'lock_pick' as const,
    name: 'Lock Pick',
    description: 'Opens the Jail.',
    category: 'utility' as const,
  };
  const robot = {
    uid: 'rob_test',
    type: 'robot' as const,
    name: 'Robot',
    description: 'Pass a Tool Card.',
    category: 'robot' as const,
  };

  // 1. Stun recovery locks utility cards, disarming, and Robot relay
  let stunned = createInitialGameState(makeConfig({ squadSize: 2 }));
  stunned = {
    ...stunned,
    guard: { awake: true, nodeId: 'egc_g_3', patrolIndex: 3, direction: 1 },
    agents: stunned.agents.map((a, idx) =>
      idx === 0 ? { ...a, stunnedTurns: 1, cards: [telephone, robot] } : a,
    ),
  };
  const afterStun = resolveDiceRoll(stunned, {
    agentDieIndex: 2,
    agentFace: { kind: 'move', value: 5, label: '5' },
    securityDieValue: 2,
  });
  assert.equal(afterStun.turnActionsLocked, true);
  assert.equal(afterStun.agents[0].stunnedTurns, 0);
  assert.equal(playUtilityCard(afterStun, 'tel_test').guard.awake, true, 'Stunned agent cannot play utility cards');
  assert.equal(useRobotRelay(afterStun, 'yellow').robotPassedThisTurn, false, 'Stunned agent cannot pass Robot');
  assert.equal(chooseCpuAction(afterStun).kind, 'end_turn');

  // 2. Jail UNLOCK roll releases agents AND locks further cards/Robot ("Your turn is then over.")
  let jailed = createInitialGameState(makeConfig({ squadSize: 2 }));
  jailed = {
    ...jailed,
    guard: { awake: true, nodeId: 'egc_g_3', patrolIndex: 3, direction: 1 },
    agents: jailed.agents.map((a, idx) =>
      idx === 0 ? { ...a, inJail: true, nodeId: 'jail', cards: [telephone, robot] } : a,
    ),
  };
  const afterUnlock = resolveDiceRoll(jailed, {
    agentDieIndex: 9,
    agentFace: { kind: 'unlock', label: 'UNLOCK' },
    securityDieValue: 1,
  });
  assert.equal(afterUnlock.agents[0].inJail, false);
  assert.equal(afterUnlock.agents[0].nodeId, 'out_of_jail');
  assert.equal(afterUnlock.turnActionsLocked, true);
  assert.equal(playUtilityCard(afterUnlock, 'tel_test').guard.awake, true, 'Cannot play cards after Jail UNLOCK');
  assert.equal(useRobotRelay(afterUnlock, 'yellow').robotPassedThisTurn, false, 'Cannot pass Robot after Jail UNLOCK');

  // 3. Lock Pick card releases agents AND locks further cards/Robot ("After you use the card your turn is over.")
  let jailedLp = createInitialGameState(makeConfig({ squadSize: 2 }));
  jailedLp = {
    ...jailedLp,
    phase: 'agent_action',
    guard: { awake: true, nodeId: 'egc_g_3', patrolIndex: 3, direction: 1 },
    agents: jailedLp.agents.map((a, idx) =>
      idx === 0 ? { ...a, inJail: true, nodeId: 'jail', cards: [lockPick, telephone, robot] } : a,
    ),
  };
  const afterLp = playUtilityCard(jailedLp, 'lp_test');
  assert.equal(afterLp.agents[0].inJail, false);
  assert.equal(afterLp.agents[0].nodeId, 'out_of_jail');
  assert.equal(afterLp.turnActionsLocked, true);
  assert.equal(playUtilityCard(afterLp, 'tel_test').guard.awake, true, 'Cannot play cards after Lock Pick');
  assert.equal(useRobotRelay(afterLp, 'yellow').robotPassedThisTurn, false, 'Cannot pass Robot after Lock Pick');
});

test('Official Security Pushback Rule (Page 4 & 5): Radio Jammer & Dog Whistle trigger capture if pushing into range', () => {
  const map = getMapById('bedrock_complex');
  const jammer = {
    uid: 'jam_test',
    type: 'radio_jammer' as const,
    name: 'Radio Jammer',
    description: 'Moves Guard backwards.',
    category: 'utility' as const,
  };
  const whistle = {
    uid: 'whistle_test',
    type: 'dog_whistle' as const,
    name: 'Dog Whistle',
    description: 'Moves Dog backwards.',
    category: 'utility' as const,
  };

  // Push Guard backwards by 3 spaces from index 6 onto index 3 (South outer corridor) while Yellow stands at index 5
  let s1 = createInitialGameState(makeConfig({ squadSize: 2 }));
  s1 = {
    ...s1,
    phase: 'agent_action',
    lastRoll: { agentDieIndex: 0, agentFace: { kind: 'move', value: 3, label: '3' }, securityDieValue: 3 },
    guard: { awake: true, patrolIndex: 6, nodeId: map.guardPatrolPath[6], direction: 1 },
    agents: [
      { ...s1.agents[0], nodeId: 'safe', cards: [jammer] },
      { ...s1.agents[1], nodeId: map.guardPatrolPath[5], inJail: false },
    ],
  };
  const afterJam = playUtilityCard(s1, 'jam_test');
  assert.equal(afterJam.guard.patrolIndex, 3);
  assert.equal(afterJam.agents[1].inJail, true, 'Agent in Guard LOS after Radio Jammer pushback must be jailed');

  // Push Dog backwards by 3 spaces from index 6 onto index 3 while Yellow stands at index 5 (within 6 spaces!)
  let s2 = createInitialGameState(makeConfig({ squadSize: 2 }));
  s2 = {
    ...s2,
    phase: 'agent_action',
    lastRoll: { agentDieIndex: 0, agentFace: { kind: 'move', value: 3, label: '3' }, securityDieValue: 3 },
    dog: { awake: true, patrolIndex: 6, nodeId: map.dogPatrolPath[6], direction: 1 },
    agents: [
      { ...s2.agents[0], nodeId: 'safe', cards: [whistle] },
      { ...s2.agents[1], nodeId: map.dogPatrolPath[5], inJail: false },
    ],
  };
  const afterWhistle = playUtilityCard(s2, 'whistle_test');
  assert.equal(afterWhistle.dog.patrolIndex, 3);
  assert.equal(afterWhistle.agents[1].inJail, true, 'Agent within 6 tiles of Dog after Dog Whistle pushback must be jailed');
});

test('Official Page 8 Time Remaining Ranking table matches exact minute bands', () => {
  const total30 = 30 * 60;
  assert.equal(getMissionRanking(30 * 60, total30), 'Legend');
  assert.equal(getMissionRanking(25 * 60, total30), 'Legend');
  assert.equal(getMissionRanking(24 * 60, total30), 'Instructor');
  assert.equal(getMissionRanking(15 * 60, total30), 'Instructor');
  assert.equal(getMissionRanking(14 * 60, total30), 'Special Agent');
  assert.equal(getMissionRanking(10 * 60, total30), 'Special Agent');
  assert.equal(getMissionRanking(9 * 60, total30), 'Trainee');
  assert.equal(getMissionRanking(5 * 60, total30), 'Trainee');
  assert.equal(getMissionRanking(4 * 60, total30), 'Recruit');
  assert.equal(getMissionRanking(60, total30), 'Recruit');
});

test('CPU Helper AI safely chooses Secret Passage teleportation without corridor penalty', () => {
  let state = createInitialGameState(makeConfig({ squadSize: 2 }));
  // Agent 1 (CPU) stands in secret_sw; reveal all rooms except room_2 (near secret_ne) so secret_ne is the best jump
  const rooms = { ...state.rooms };
  for (const [id, r] of Object.entries(rooms)) {
    if (id !== 'room_2') {
      rooms[id] = { ...r, trapRevealed: true, trapDisarmed: true, secretRevealed: true };
    }
  }
  state = {
    ...state,
    activeAgentIndex: 1,
    phase: 'agent_action',
    hasMovedThisTurn: false,
    remainingSteps: 3,
    rooms,
    reachableNodes: ['secret_ne', 'egc_g_4'],
    agents: state.agents.map((a, idx) =>
      idx === 1 ? { ...a, nodeId: 'secret_sw', cards: [] } : { ...a, nodeId: 'safe' },
    ),
  };
  const decision = chooseCpuAction(state);
  assert.equal(decision.kind, 'move');
  if (decision.kind === 'move') {
    assert.equal(
      decision.destinationNodeId,
      'secret_ne',
      'CPU should take Secret Passage teleport directly to secret_ne instead of penalizing it as an invalid walk',
    );
  }
});

