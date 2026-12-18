/**
 * ============================================================================
 * 3D TABLETOP SCENE ORCHESTRATOR (Three.js + WebGL)
 * ============================================================================
 * Clean, modular orchestrator delegating entity geometry, per-map 3D worlds,
 * AAA dynamic lighting, particles, motion, and tile highlights to dedicated
 * single-responsibility modules under src/scene/:
 *  - src/scene/entities/*    (Agent, Guard, Dog, Dice & Tray, Vault Safe, Traps)
 *  - src/scene/maps/*        (Per-map 3D scenes & animated architectural decor)
 *  - src/scene/lighting/*    (LightingRig: Studio/Noir moods, 4 dynamic lights, dust)
 *  - src/scene/effects/*     (ParticleSystem, ActorMotionController, BoardHighlightController)
 *  - src/scene/textures/*    (Procedural high-DPI canvas & bump textures)
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { AGENT_LIST, BOOBY_TRAP_INFO } from '../game/catalog';
import {
  createIdleDiceSim,
  DiceTraySimulation,
  launchDiceRoll,
  stepDiceSimulation,
} from '../game/dicePhysics';
import {
  getTotalKeysCollected,
  isNodeCaughtByDog,
  isNodeCaughtByGuard,
} from '../game/engine';
import { getMapById, getNodeMap } from '../game/maps';
import {
  AgentId,
  BoardMapDef,
  DiceRollResult,
  DiceSkinId,
  EquippedSkins,
  GameState,
  ShellState,
} from '../game/types';
import { getNodeSurfaceY, getSafeRoomSlotOffset, gridToWorld } from './constants';
import {
  ActorMotion,
  createStaticMotion,
  enqueueActorMotion,
  stepActorMotion,
} from './effects/ActorMotionController';
import { BoardHighlightController } from './effects/BoardHighlightController';
import { BoardLabelLayer } from './effects/BoardLabelLayer';
import { ParticleSystem } from './effects/ParticleSystem';
import {
  AgentEntityHandle,
  animateAgentEntity,
  animateBoobyTrapEntity,
  animateDogEntity,
  animateGuardEntity,
  animateVaultSafeEntity,
  buildDiceTrayEntity,
  createAgentEntity,
  createBoobyTrapEntity,
  createDicePairEntity,
  createDogEntity,
  createGuardEntity,
  DiceTrayHandle,
  disposeObjectTree,
  DogEntityHandle,
  GuardEntityHandle,
  VaultSafeHandle,
} from './entities';
import { LightingMood, LightingRig } from './lighting/LightingRig';
import { buildMapScene, CorridorMatEntry, RoomVisual } from './maps';
import {
  createArchitecturalStoneBumpTexture,
  createBrushedMetalBumpTexture,
  createMicroGrainBumpTexture,
  createRadialShadowTexture,
  createSoftGlowTexture,
  createWoodGrainBumpTexture,
} from './textures/commonTextures';
import { createSafeTimerDisplay, SafeTimerDisplay } from './textures/safeDisplayTexture';

export type CameraPreset = 'tactical' | 'overhead' | 'cinematic';
export type { LightingMood } from './lighting/LightingRig';

const _v3A = new THREE.Vector3();
const _v3B = new THREE.Vector3();

export interface BoardSceneCallbacks {
  onSelectNode: (nodeId: string) => void;
  onDiceBounce: () => void;
  onDiceSettled: (roll: DiceRollResult) => void;
}

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class BoardScene3D {
  private container: HTMLElement;
  private callbacks: BoardSceneCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;

  private lastTickMs = 0;
  private elapsedSec = 0;
  private frameId = 0;
  private disposed = false;

  // Shared procedural textures & subsystems
  private shadowTex: THREE.CanvasTexture;
  private glowTex: THREE.CanvasTexture;
  private bumpTex: THREE.CanvasTexture;
  private brushedBumpTex: THREE.CanvasTexture;
  private stoneBumpTex: THREE.CanvasTexture;
  private woodBumpTex: THREE.CanvasTexture;
  private safeTimerDisplay: SafeTimerDisplay;
  private maxAnisotropy = 1;

  private lightingRig: LightingRig;
  private particles: ParticleSystem;
  private highlights: BoardHighlightController;
  private labelLayer: BoardLabelLayer;

  // Scene hierarchy groups
  private boardGroup = new THREE.Group();
  private actorsGroup = new THREE.Group();
  private diceTrayGroup = new THREE.Group();
  private diceTrayHandle: DiceTrayHandle;

  // Active map visuals & decor ticker
  private currentMapId = '';
  private safeModel: VaultSafeHandle | null = null;
  private roomVisuals = new Map<string, RoomVisual>();
  private corridorFloorMats = new Map<string, CorridorMatEntry>();
  private animateMapDecor: (dt: number, elapsed: number) => void = () => {};

  // Cosmetic skins
  private currentSkins: EquippedSkins = {
    agentSkin: 'classic_enamel',
    guardSkin: 'security_blue',
    houndSkin: 'classic_doberman',
    diceSkin: 'ivory_brass',
  };

  // Modular Entity Handles & Motion State
  private agents = new Map<AgentId, AgentEntityHandle>();
  private agentMotion = new Map<AgentId, ActorMotion>();
  private guard: GuardEntityHandle | null = null;
  private guardMotion: ActorMotion | null = null;
  private dog: DogEntityHandle | null = null;
  private dogMotion: ActorMotion | null = null;

  // Physics Dice Pair
  private diceSim: DiceTraySimulation = createIdleDiceSim();
  private agentDieMesh: THREE.Group | null = null;
  private securityDieMesh: THREE.Group | null = null;

  // Pointer & Raycasting
  private hoveredNodeId: string | null = null;
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2(-99, -99);
  private lastRaycastMs = 0;

  // Sync sequence tracking
  private lastProcessedAgentMoveSeq = 0;
  private lastProcessedGuardMoveSeq = 0;
  private lastProcessedDogMoveSeq = 0;
  private lastVisualEventSeq = 0;

  // Camera state
  private shellState: ShellState = 'title';
  private cameraPreset: CameraPreset = 'tactical';
  private cameraGoalPos = new THREE.Vector3(2.2, 35.8, 33.8);
  private cameraGoalTarget = new THREE.Vector3(2.2, 0.2, 1.5);
  private userControllingCamera = false;
  private cameraTransitioning = false;
  private trauma = 0;
  private activeState: GameState | null = null;

  private resizeObserver: ResizeObserver;

  constructor(container: HTMLElement, callbacks: BoardSceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    this.renderer.setSize(w, h);
    container.appendChild(this.renderer.domElement);

    this.maxAnisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xddd6c7);
    this.scene.fog = new THREE.Fog(0xddd6c7, 92, 195);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.5, 220);
    this.camera.position.set(22, 22, 26);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.07;
    this.controls.maxPolarAngle = Math.PI * 0.46;
    this.controls.minPolarAngle = 0.22;
    this.controls.minDistance = 8;
    this.controls.maxDistance = 64;
    this.controls.target.set(0, 0.5, 0.8);
    this.controls.addEventListener('start', () => {
      this.userControllingCamera = true;
      this.cameraTransitioning = false;
    });

    // Build shared procedural textures once
    this.shadowTex = createRadialShadowTexture();
    this.glowTex = createSoftGlowTexture();
    this.bumpTex = createMicroGrainBumpTexture();
    this.brushedBumpTex = createBrushedMetalBumpTexture();
    this.stoneBumpTex = createArchitecturalStoneBumpTexture();
    this.woodBumpTex = createWoodGrainBumpTexture();
    this.safeTimerDisplay = createSafeTimerDisplay(this.maxAnisotropy);

    // Initialize AAA modular subsystems
    this.lightingRig = new LightingRig(this.scene, this.renderer, this.glowTex, this.isSoftwareGl);
    this.particles = new ParticleSystem(this.scene, this.isSoftwareGl ? 72 : 120);
    this.highlights = new BoardHighlightController(this.scene, this.glowTex);
    this.labelLayer = new BoardLabelLayer(container);
    this.diceTrayHandle = buildDiceTrayEntity(
      this.diceTrayGroup,
      this.bumpTex,
      this.glowTex,
      this.woodBumpTex,
    );
    this.diceTrayGroup.scale.setScalar(1.3);

    this.scene.add(this.boardGroup);
    this.scene.add(this.actorsGroup);
    this.scene.add(this.diceTrayGroup);

    this.loadMap('bedrock_complex');
    this.rebuildDiceMeshes(this.currentSkins.diceSkin);
    this.populateTitlePreviewAgents();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.renderer.domElement.addEventListener('pointermove', this.onPointerMove);
    this.renderer.domElement.addEventListener('pointerup', this.onPointerUp);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.lastTickMs = performance.now();
    this.tick();
  }

  public setLightingMood(mood: LightingMood): void {
    this.lightingRig.setMood(mood);
  }

  public rebuildDiceMeshes(skin: DiceSkinId): void {
    if (this.agentDieMesh) {
      this.diceTrayGroup.remove(this.agentDieMesh);
      disposeObjectTree(this.agentDieMesh);
      this.agentDieMesh = null;
    }
    if (this.securityDieMesh) {
      this.diceTrayGroup.remove(this.securityDieMesh);
      disposeObjectTree(this.securityDieMesh);
      this.securityDieMesh = null;
    }
    this.currentSkins.diceSkin = skin;
    const pair = createDicePairEntity(skin, this.maxAnisotropy);
    this.agentDieMesh = pair.agentDie;
    this.securityDieMesh = pair.securityDie;
    this.diceTrayGroup.add(this.agentDieMesh);
    this.diceTrayGroup.add(this.securityDieMesh);
    this.syncDiceTransforms();
  }

  public applySkins(skins: EquippedSkins): void {
    const agentChanged = skins.agentSkin !== this.currentSkins.agentSkin;
    const guardChanged = skins.guardSkin !== this.currentSkins.guardSkin;
    const houndChanged = skins.houndSkin !== this.currentSkins.houndSkin;
    const diceChanged = skins.diceSkin !== this.currentSkins.diceSkin;

    this.currentSkins = { ...skins };

    if (diceChanged) {
      this.rebuildDiceMeshes(skins.diceSkin);
    }

    if (guardChanged && this.guard) {
      const oldPos = this.guard.group.position.clone();
      const oldRotY = this.guard.group.rotation.y;
      const oldBeamVis = this.guard.beam.visible;
      this.actorsGroup.remove(this.guard.group);
      disposeObjectTree(this.guard.group);
      this.guard = createGuardEntity(this.shadowTex, this.glowTex, skins.guardSkin);
      this.guard.group.position.copy(oldPos);
      this.guard.group.rotation.y = oldRotY;
      this.guard.beam.visible = oldBeamVis;
      this.actorsGroup.add(this.guard.group);
    }

    if (houndChanged && this.dog) {
      const oldPos = this.dog.group.position.clone();
      const oldRotY = this.dog.group.rotation.y;
      const oldAuraVis = this.dog.scentAura.visible;
      this.actorsGroup.remove(this.dog.group);
      disposeObjectTree(this.dog.group);
      this.dog = createDogEntity(this.shadowTex, this.glowTex, skins.houndSkin);
      this.dog.group.position.copy(oldPos);
      this.dog.group.rotation.y = oldRotY;
      this.dog.scentAura.visible = oldAuraVis;
      this.actorsGroup.add(this.dog.group);
    }

    if (agentChanged) {
      for (const id of Array.from(this.agents.keys())) {
        const oldHandle = this.agents.get(id)!;
        const oldPos = oldHandle.group.position.clone();
        const oldActive = oldHandle.activeHalo.visible;
        this.actorsGroup.remove(oldHandle.group);
        disposeObjectTree(oldHandle.group);
        const fresh = createAgentEntity(id, this.shadowTex, this.glowTex, skins.agentSkin);
        fresh.group.position.copy(oldPos);
        fresh.activeHalo.visible = oldActive;
        fresh.activeOuterRing.visible = oldActive;
        fresh.activeGlow.visible = oldActive;
        this.actorsGroup.add(fresh.group);
        this.agents.set(id, fresh);
      }
    }
  }

  private populateTitlePreviewAgents(): void {
    if (this.activeState) return;
    AGENT_LIST.forEach((def, idx) => {
      if (this.agents.has(def.id)) return;
      const handle = createAgentEntity(
        def.id,
        this.shadowTex,
        this.glowTex,
        this.currentSkins.agentSkin,
      );
      const offset = getSafeRoomSlotOffset(idx, AGENT_LIST.length);
      const pos = new THREE.Vector3(offset.x, 0.365, offset.z);
      handle.group.position.copy(pos);
      this.actorsGroup.add(handle.group);
      this.agents.set(def.id, handle);
      this.agentMotion.set(def.id, createStaticMotion(pos, 'safe', 1.22));
    });
  }

  public loadMap(mapId: string): void {
    if (this.currentMapId === mapId && this.boardGroup.children.length > 0) return;
    this.currentMapId = mapId;
    const mapDef: BoardMapDef = getMapById(mapId);

    this.lightingRig.applyMapTheme(mapDef);

    // Dispose previous map geometry/materials cleanly
    while (this.boardGroup.children.length > 0) {
      const child = this.boardGroup.children[0];
      this.boardGroup.remove(child);
      disposeObjectTree(child);
    }

    const built = buildMapScene(this.boardGroup, mapDef, {
      safeTimerDisplay: this.safeTimerDisplay,
      shadowTex: this.shadowTex,
      glowTex: this.glowTex,
      bumpTex: this.bumpTex,
      brushedBumpTex: this.brushedBumpTex,
      stoneBumpTex: this.stoneBumpTex,
      maxAnisotropy: this.maxAnisotropy,
    });

    this.safeModel = built.safeModel;
    this.roomVisuals = built.roomVisuals;
    this.corridorFloorMats = built.corridorFloorMats;
    this.animateMapDecor = built.animateDecor;
    this.lightingRig.setOuterFloorMaterial(built.outerFloorMat);
    this.labelLayer.setLabels(built.labels);

    this.diceTrayGroup.position.set(built.diceTrayX, 0.24, 0.8);
    this.ensureSecurityActors(mapDef);
  }

  private ensureSecurityActors(mapDef: BoardMapDef): void {
    const nodeMap = getNodeMap(mapDef);
    if (!this.guard) {
      this.guard = createGuardEntity(this.shadowTex, this.glowTex, this.currentSkins.guardSkin);
      this.actorsGroup.add(this.guard.group);
    }
    const gNode = nodeMap.get('guard_desk') ?? mapDef.nodes[0];
    const gPos = gridToWorld(gNode.x, gNode.z);
    gPos.y = getNodeSurfaceY(gNode);
    this.guard.group.position.copy(gPos);
    this.guardMotion = createStaticMotion(gPos, gNode.id, 1.24, true);

    if (!this.dog) {
      this.dog = createDogEntity(this.shadowTex, this.glowTex, this.currentSkins.houndSkin);
      this.actorsGroup.add(this.dog.group);
    }
    const dNode = nodeMap.get('dog_kennel') ?? mapDef.nodes[0];
    const dPos = gridToWorld(dNode.x, dNode.z);
    dPos.y = getNodeSurfaceY(dNode);
    this.dog.group.position.copy(dPos);
    this.dogMotion = createStaticMotion(dPos, dNode.id, 1.24, true);
  }

  public setShellState(shellState: ShellState, previewMapId?: string): void {
    this.shellState = shellState;
    if (previewMapId && previewMapId !== this.currentMapId) {
      this.loadMap(previewMapId);
    }
    if (shellState === 'playing') {
      this.userControllingCamera = false;
      this.applyCameraPreset(this.cameraPreset, true);
    }
  }

  public setCameraPreset(preset: CameraPreset): void {
    this.cameraPreset = preset;
    this.userControllingCamera = false;
    this.applyCameraPreset(preset, true);
  }

  private applyCameraPreset(preset: CameraPreset, animate: boolean): void {
    if (preset === 'overhead') {
      this.cameraGoalPos.set(1.6, 42.0, 8.2);
      this.cameraGoalTarget.set(1.6, 0.2, 1.0);
    } else if (preset === 'cinematic') {
      const active = this.activeState?.agents[this.activeState.activeAgentIndex];
      const motion = active ? this.agentMotion.get(active.id) : null;
      const focus = motion ? motion.targetPos : new THREE.Vector3(0, 0.5, 0);
      this.cameraGoalPos.set(focus.x + 7.2, 11.4, focus.z + 11.8);
      this.cameraGoalTarget.set(focus.x, 0.8, focus.z);
    } else {
      // Tactical view frames both the entire expanded board and the right-side Dice Tray + Banker's Lamp
      this.cameraGoalPos.set(2.2, 35.8, 33.8);
      this.cameraGoalTarget.set(2.2, 0.2, 1.5);
    }
    this.cameraTransitioning = animate;
  }

  public launchPhysicsDice(roll: DiceRollResult): void {
    this.diceSim = launchDiceRoll(roll);
    this.trauma = Math.min(1, this.trauma + 0.14);
    this.lightingRig.triggerDiceBouncePulse();
  }

  private updateRoomBillboardSign(rv: RoomVisual, subtitle: string, accentHex: string): void {
    this.labelLayer.updateLabel(rv.nodeId, subtitle, accentHex);
  }

  public syncGameState(state: GameState): void {
    this.activeState = state;
    if (state.config.mapId !== this.currentMapId) {
      this.loadMap(state.config.mapId);
    }
    this.applySkins(state.config.skins);

    const mapDef = getMapById(state.config.mapId);
    const nodeMap = getNodeMap(mapDef);

    // 1. Safe Timer Display
    const keysFound = getTotalKeysCollected(state);
    this.safeTimerDisplay.update(
      state.timerSeconds,
      keysFound,
      Boolean(state.matchOver && state.matchStats?.won),
    );

    // 2. Vault Rooms (Booby Trap props, Top Secret beacons, and live readable signage)
    for (const room of Object.values(state.rooms)) {
      const rv = this.roomVisuals.get(room.nodeId);
      if (!rv) continue;

      rv.coverPlate.visible = !room.trapRevealed;

      if (room.trapRevealed && !room.trapDisarmed) {
        if (!rv.trapGroup || rv.trapType !== room.trap) {
          if (rv.trapGroup && rv.coverPlate.parent) {
            rv.coverPlate.parent.remove(rv.trapGroup);
            disposeObjectTree(rv.trapGroup);
          }
          rv.trapGroup = createBoobyTrapEntity(room.trap);
          rv.trapGroup.position.y = 0.14;
          rv.trapType = room.trap;
          rv.coverPlate.parent?.add(rv.trapGroup);
        }
        rv.trapGroup.visible = true;
        this.updateRoomBillboardSign(rv, BOOBY_TRAP_INFO[room.trap].name, '#c95a10');
      } else {
        if (rv.trapGroup) rv.trapGroup.visible = false;
        if (!room.trapRevealed) {
          this.updateRoomBillboardSign(rv, 'SEALED', '#c92a1e');
        }
      }

      if (room.secretRevealed) {
        rv.secretBeacon.visible = true;
        if (room.secret === 'key') {
          rv.statusLightMat.color.setHex(0xd98218);
          rv.statusLightMat.emissive.setHex(0xd98218);
          rv.secretBeacon.visible = !room.keyCollected;
          this.updateRoomBillboardSign(rv, 'KEY RECOVERED', '#c97810');
        } else if (room.secret === 'secret_passage') {
          rv.statusLightMat.color.setHex(0x157f4d);
          rv.statusLightMat.emissive.setHex(0x157f4d);
          this.updateRoomBillboardSign(rv, 'SECRET PASSAGE', '#157f4d');
        } else if (room.secret === 'empty_box') {
          rv.statusLightMat.color.setHex(0x64748b);
          rv.statusLightMat.emissive.setHex(0x475569);
          rv.secretBeacon.visible = false;
          this.updateRoomBillboardSign(rv, 'EMPTY BOX', '#475569');
        } else {
          rv.statusLightMat.color.setHex(0xc92a1e);
          rv.statusLightMat.emissive.setHex(0xc92a1e);
          this.updateRoomBillboardSign(rv, 'STUN CLEARED', '#c92a1e');
        }
      } else {
        rv.secretBeacon.visible = false;
      }
    }

    // 3. Agent Entities & Waypoint Corridor Walking
    const activeIds = new Set(state.agents.map((a) => a.id));
    for (const [id, handle] of this.agents.entries()) {
      if (!activeIds.has(id)) {
        this.actorsGroup.remove(handle.group);
        disposeObjectTree(handle.group);
        this.agents.delete(id);
        this.agentMotion.delete(id);
      }
    }

    const nodeOccupancy = new Map<string, AgentId[]>();
    for (const agent of state.agents) {
      const list = nodeOccupancy.get(agent.nodeId) ?? [];
      list.push(agent.id);
      nodeOccupancy.set(agent.nodeId, list);
    }

    const freshAgentTrail =
      state.lastAgentMove && state.lastAgentMove.seq > this.lastProcessedAgentMoveSeq
        ? state.lastAgentMove
        : null;
    if (freshAgentTrail) {
      this.lastProcessedAgentMoveSeq = freshAgentTrail.seq;
      if (!freshAgentTrail.isTeleport && freshAgentTrail.nodeIds.length > 1) {
        this.highlights.showMoveTrail(
          freshAgentTrail.nodeIds,
          mapDef,
          freshAgentTrail.isCapture ? 0xd93829 : 0x157f4d,
        );
      }
    }

    state.agents.forEach((agent) => {
      let handle = this.agents.get(agent.id);
      if (!handle) {
        handle = createAgentEntity(
          agent.id,
          this.shadowTex,
          this.glowTex,
          this.currentSkins.agentSkin,
        );
        this.agents.set(agent.id, handle);
        this.actorsGroup.add(handle.group);
      }

      const node = nodeMap.get(agent.nodeId);
      if (node) {
        const room = state.rooms[node.id];
        const target = gridToWorld(node.x, node.z);
        target.y = getNodeSurfaceY(node, room);
        const occupants = nodeOccupancy.get(agent.nodeId) ?? [agent.id];
        const slotIdx = occupants.indexOf(agent.id);

        if (node.kind === 'safe_room') {
          const offset = getSafeRoomSlotOffset(slotIdx, occupants.length);
          target.x += offset.x;
          target.z += offset.z;
        } else if (node.kind === 'jail') {
          if (occupants.length > 1) {
            const angle = (slotIdx / occupants.length) * Math.PI * 2 + Math.PI * 0.25;
            target.x += Math.cos(angle) * 0.48;
            target.z += Math.sin(angle) * 0.48;
          }
        } else if (node.kind === 'vault_room' && room?.trapRevealed && !room.trapDisarmed) {
          const angle = (slotIdx / Math.max(1, occupants.length)) * Math.PI * 2 + Math.PI * 0.28;
          target.x += Math.cos(angle) * 0.8;
          target.z += Math.sin(angle) * 0.8;
        } else if (occupants.length > 1) {
          const angle = (slotIdx / Math.max(1, occupants.length)) * Math.PI * 2 + Math.PI * 0.25;
          target.x += Math.cos(angle) * 0.56;
          target.z += Math.sin(angle) * 0.56;
        }

        let motion = this.agentMotion.get(agent.id);
        if (!motion) {
          motion = createStaticMotion(target, agent.nodeId, 1.22);
          handle.group.position.copy(target);
          this.agentMotion.set(agent.id, motion);
        } else if (motion.lastNodeId !== agent.nodeId) {
          const movedByTrail = freshAgentTrail && freshAgentTrail.agentId === agent.id;
          if (movedByTrail && freshAgentTrail.isTeleport) {
            enqueueActorMotion(motion, [target], { isTeleport: true, stepSpeed: 4.5 });
          } else if (movedByTrail && freshAgentTrail.nodeIds.length > 1) {
            const pts: THREE.Vector3[] = [];
            for (let i = 1; i < freshAgentTrail.nodeIds.length; i++) {
              const nid = freshAgentTrail.nodeIds[i];
              if (i === freshAgentTrail.nodeIds.length - 1) {
                pts.push(target.clone());
              } else {
                const n = nodeMap.get(nid);
                if (n) {
                  const p = gridToWorld(n.x, n.z);
                  p.y = getNodeSurfaceY(n, state.rooms[n.id]);
                  pts.push(p);
                }
              }
            }
            enqueueActorMotion(motion, pts, {
              arcHeight: freshAgentTrail.isCapture ? 2.6 : 0.38,
              stepSpeed: 6.2,
            });
          } else if (agent.nodeId === 'jail' || agent.nodeId === 'out_of_jail') {
            enqueueActorMotion(motion, [target], { arcHeight: 2.8, stepSpeed: 3.4 });
          } else {
            enqueueActorMotion(motion, [target], { arcHeight: 0.6, stepSpeed: 4.8 });
          }
          motion.lastNodeId = agent.nodeId;
        } else if (
          motion.waypoints.length === 0 &&
          motion.targetPos.distanceToSquared(target) > 0.01
        ) {
          enqueueActorMotion(motion, [target], { arcHeight: 0.16, stepSpeed: 6.0 });
        }
      }
    });

    // 4. Guard & Dog Patrol Movement
    if (this.guard && this.guardMotion) {
      const gNode = nodeMap.get(state.guard.nodeId);
      if (gNode) {
        const gTarget = gridToWorld(gNode.x, gNode.z);
        gTarget.y = getNodeSurfaceY(gNode);
        const freshGuard =
          state.lastGuardMove && state.lastGuardMove.seq > this.lastProcessedGuardMoveSeq
            ? state.lastGuardMove
            : null;
        if (freshGuard) {
          this.lastProcessedGuardMoveSeq = freshGuard.seq;
          if (freshGuard.isTeleport) {
            enqueueActorMotion(this.guardMotion, [gTarget], { arcHeight: 2.4, stepSpeed: 3.6 });
          } else if (freshGuard.nodeIds.length > 1) {
            const pts: THREE.Vector3[] = [];
            for (let i = 1; i < freshGuard.nodeIds.length; i++) {
              const n = nodeMap.get(freshGuard.nodeIds[i]);
              if (n) {
                const p = gridToWorld(n.x, n.z);
                p.y = getNodeSurfaceY(n);
                pts.push(p);
              }
            }
            enqueueActorMotion(this.guardMotion, pts, { arcHeight: 0.22, stepSpeed: 6.0 });
          }
          this.guardMotion.lastNodeId = state.guard.nodeId;
        } else if (this.guardMotion.lastNodeId !== state.guard.nodeId) {
          enqueueActorMotion(this.guardMotion, [gTarget], { arcHeight: 1.8, stepSpeed: 4.0 });
          this.guardMotion.lastNodeId = state.guard.nodeId;
        }

        const nextIdx = (state.guard.patrolIndex + 1) % mapDef.guardPatrolPath.length;
        const nextPatrolNode = nodeMap.get(mapDef.guardPatrolPath[nextIdx]);
        if (state.guard.awake && nextPatrolNode && this.guardMotion.waypoints.length === 0) {
          const np = gridToWorld(nextPatrolNode.x, nextPatrolNode.z);
          this.guard.group.rotation.y = Math.atan2(np.x - gTarget.x, np.z - gTarget.z);
        }
      }
    }

    if (this.dog && this.dogMotion) {
      const dNode = nodeMap.get(state.dog.nodeId);
      if (dNode) {
        const dTarget = gridToWorld(dNode.x, dNode.z);
        dTarget.y = getNodeSurfaceY(dNode);
        const freshDog =
          state.lastDogMove && state.lastDogMove.seq > this.lastProcessedDogMoveSeq
            ? state.lastDogMove
            : null;
        if (freshDog) {
          this.lastProcessedDogMoveSeq = freshDog.seq;
          if (freshDog.isTeleport) {
            enqueueActorMotion(this.dogMotion, [dTarget], { arcHeight: 2.4, stepSpeed: 3.6 });
          } else if (freshDog.nodeIds.length > 1) {
            const pts: THREE.Vector3[] = [];
            for (let i = 1; i < freshDog.nodeIds.length; i++) {
              const n = nodeMap.get(freshDog.nodeIds[i]);
              if (n) {
                const p = gridToWorld(n.x, n.z);
                p.y = getNodeSurfaceY(n);
                pts.push(p);
              }
            }
            enqueueActorMotion(this.dogMotion, pts, { arcHeight: 0.22, stepSpeed: 6.4 });
          }
          this.dogMotion.lastNodeId = state.dog.nodeId;
        } else if (this.dogMotion.lastNodeId !== state.dog.nodeId) {
          enqueueActorMotion(this.dogMotion, [dTarget], { arcHeight: 1.8, stepSpeed: 4.0 });
          this.dogMotion.lastNodeId = state.dog.nodeId;
        }

        const nextIdx = (state.dog.patrolIndex + 1) % mapDef.dogPatrolPath.length;
        const nextPatrolNode = nodeMap.get(mapDef.dogPatrolPath[nextIdx]);
        if (state.dog.awake && nextPatrolNode && this.dogMotion.waypoints.length === 0) {
          const np = gridToWorld(nextPatrolNode.x, nextPatrolNode.z);
          this.dog.group.rotation.y = Math.atan2(np.x - dTarget.x, np.z - dTarget.z);
        }
      }
    }

    // 5. Corridor Threat Highlighting (2-shade distinct crimson lighting)
    for (const [nodeId, info] of this.corridorFloorMats.entries()) {
      const guardThreat = isNodeCaughtByGuard(state, mapDef, nodeId);
      const dogThreat = isNodeCaughtByDog(state, mapDef, nodeId);
      if (guardThreat) {
        info.mat.color.setHex(0xff8e84);
        info.mat.emissive.setHex(0x9e1b14);
        info.mat.emissiveIntensity = 0.42;
      } else if (dogThreat) {
        info.mat.color.setHex(0xe89eb2);
        info.mat.emissive.setHex(0x6b0f2c);
        info.mat.emissiveIntensity = 0.42;
      } else {
        info.mat.color.setHex(info.baseHex);
        info.mat.emissive.setHex(0x000000);
        info.mat.emissiveIntensity = 0;
      }
    }

    // 6. Reachable Destination Rings
    this.highlights.rebuildReachable(state, mapDef);

    // 7. Visual Particle Bursts & Dramatic Event Lighting Flashes
    if (state.lastVisualEvent && state.lastVisualEvent.seq !== this.lastVisualEventSeq) {
      this.lastVisualEventSeq = state.lastVisualEvent.seq;
      const ev = state.lastVisualEvent;
      const evNode = ev.nodeId ? nodeMap.get(ev.nodeId) : null;
      const evPos = evNode ? gridToWorld(evNode.x, evNode.z) : new THREE.Vector3(0, 0.6, 0);

      if (ev.type === 'key_found' || ev.type === 'safe_cracked') {
        this.particles.spawnBurst(evPos, 0xfacc15, ev.type === 'safe_cracked' ? 42 : 24, 1.15);
        this.lightingRig.triggerEventFlash(ev.type === 'safe_cracked' ? 0x22c55e : 0xfacc15, 5.2);
        this.trauma = Math.min(1, this.trauma + 0.34);
      } else if (ev.type === 'trap_disarm' || ev.type === 'jailbreak') {
        this.particles.spawnBurst(evPos, 0x34d399, 22);
        this.lightingRig.triggerEventFlash(0x34d399, 3.2);
      } else if (ev.type === 'caught' || ev.type === 'stun') {
        this.particles.spawnBurst(evPos, 0xef4444, 26);
        this.lightingRig.triggerEventFlash(0xef4444, 4.8);
        this.trauma = Math.min(1, this.trauma + 0.44);
      } else if (ev.type === 'trap_reveal') {
        this.particles.spawnBurst(evPos, 0xf97316, 16);
        this.lightingRig.triggerEventFlash(0xf97316, 2.4);
      }
    }

    if (
      this.cameraPreset === 'cinematic' &&
      this.shellState === 'playing' &&
      !this.userControllingCamera
    ) {
      this.applyCameraPreset('cinematic', true);
    }
  }

  private syncDiceTransforms(): void {
    if (this.agentDieMesh) {
      const d = this.diceSim.agentDie;
      this.agentDieMesh.position.set(d.pos.x, d.pos.y, d.pos.z);
      this.agentDieMesh.rotation.set(d.rot.x, d.rot.y, d.rot.z);
    }
    if (this.securityDieMesh) {
      const d = this.diceSim.securityDie;
      this.securityDieMesh.position.set(d.pos.x, d.pos.y, d.pos.z);
      this.securityDieMesh.rotation.set(d.rot.x, d.rot.y, d.rot.z);
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed) return;

    const nowMs = performance.now();
    const rawDt = Math.max(0.001, (nowMs - this.lastTickMs) / 1000);
    this.lastTickMs = nowMs;
    const realDt = Math.min(rawDt, 0.35);
    const dt = Math.min(rawDt, 0.05);
    this.elapsedSec += realDt;
    const elapsed = this.elapsedSec;

    const st = this.activeState;
    const keysFound = st ? getTotalKeysCollected(st) : 0;
    const safeCracked = Boolean(st?.matchOver && st.matchStats?.won);
    const safeLowTime = Boolean(st && st.timerSeconds < 120);

    // 1. Animate Vault Safe Centerpiece
    if (this.safeModel) {
      animateVaultSafeEntity(this.safeModel, keysFound, safeLowTime, safeCracked, realDt, elapsed);
    }

    // 2. Animate Map-Specific Architectural Props (Cameras, Clockwork Gears, Lanterns)
    this.animateMapDecor(realDt, elapsed);

    // 3. Animate Revealed Booby Traps & Top-Secret Beacons
    for (const rv of this.roomVisuals.values()) {
      if (rv.secretBeacon.visible) {
        rv.secretBeacon.rotation.y = elapsed * 1.8;
        rv.secretBeacon.position.y = 0.68 + Math.sin(elapsed * 3.0) * 0.1;
      }
      if (rv.trapGroup && rv.trapGroup.visible) {
        animateBoobyTrapEntity(rv.trapGroup, elapsed);
      }
    }

    // 4. Step 3D Physics Dice & Banker's Lamp Response
    if (this.diceSim.active) {
      const { bounced, justFinished } = stepDiceSimulation(this.diceSim, realDt);
      if (bounced) {
        this.callbacks.onDiceBounce();
        this.lightingRig.triggerDiceBouncePulse();
        this.particles.spawnDiceSparks(this.diceTrayGroup.position);
      }
      if (justFinished && this.diceSim.roll) {
        this.callbacks.onDiceSettled(this.diceSim.roll);
      }
    }
    this.syncDiceTransforms();

    const lampGlow = this.diceSim.active ? 2.8 + Math.sin(elapsed * 18) * 0.3 : 1.9;
    this.diceTrayHandle.lampBulbMat.emissiveIntensity = lampGlow;
    const feltGlowMat = this.diceTrayHandle.feltGlow.material as THREE.MeshBasicMaterial;
    feltGlowMat.opacity = this.diceSim.active ? 0.44 : 0.28 + Math.sin(elapsed * 1.8) * 0.03;

    // 5. Step Actor Motions & Idle Animations
    let agentIdx = 0;
    for (const [id, motion] of this.agentMotion.entries()) {
      const handle = this.agents.get(id);
      if (handle) {
        const landed = stepActorMotion(motion, handle.group, realDt);
        if (landed) {
          this.particles.spawnLandingPuff(motion.targetPos, handle.accentHex);
        }
        const isActive = Boolean(
          st && !st.matchOver && st.agents[st.activeAgentIndex]?.id === id,
        );
        animateAgentEntity(handle, isActive, elapsed, agentIdx * 1.3);
      }
      agentIdx++;
    }

    if (this.guard && this.guardMotion) {
      stepActorMotion(this.guardMotion, this.guard.group, realDt);
      animateGuardEntity(this.guard, Boolean(st?.guard.awake), elapsed);
    }

    if (this.dog && this.dogMotion) {
      stepActorMotion(this.dogMotion, this.dog.group, realDt);
      animateDogEntity(this.dog, Boolean(st?.dog.awake), elapsed);
    }

    // 6. Update Reachable Highlights, Hover Path Preview, Particles & AAA Lighting Rig
    this.highlights.update(realDt, elapsed, st, this.hoveredNodeId);
    this.particles.update(dt);

    this.lightingRig.update(realDt, elapsed, {
      safeKeysFound: keysFound,
      safeLowTime,
      safeCracked,
      guardAwake: Boolean(st?.guard.awake),
      guardPos: this.guard ? this.guard.group.position : null,
      guardYaw: this.guard ? this.guard.group.rotation.y : 0,
      guardBeamHex: this.guard ? this.guard.beamHex : 0xfff0b3,
      dogAwake: Boolean(st?.dog.awake),
      dogPos: this.dog ? this.dog.group.position : null,
      dogScannerHex: this.dog ? this.dog.scannerHex : 0xff335c,
      diceTrayPos: this.diceTrayGroup.position,
      diceRolling: this.diceSim.active,
    });

    // 7. Camera Framing & Subtle Event Shake
    if (this.shellState === 'title') {
      const orbitAngle = elapsed * 0.13 + 0.55;
      _v3A.set(Math.sin(orbitAngle) * 27.5, 18.8, Math.cos(orbitAngle) * 27.5);
      _v3B.set(-2.8, 0.9, 0.4);
      const damp = 1 - Math.exp(-3.5 * dt);
      this.camera.position.lerp(_v3A, damp);
      this.controls.target.lerp(_v3B, damp);
      this.camera.lookAt(this.controls.target);
    } else {
      if (this.cameraTransitioning && !this.userControllingCamera) {
        const damp = 1 - Math.exp(-5.0 * dt);
        this.camera.position.lerp(this.cameraGoalPos, damp);
        this.controls.target.lerp(this.cameraGoalTarget, damp);
        if (this.camera.position.distanceToSquared(this.cameraGoalPos) < 0.02) {
          this.cameraTransitioning = false;
        }
      }
      this.controls.update();
    }

    if (this.trauma > 0.001) {
      this.trauma = Math.max(0, this.trauma - dt * 1.8);
      const shake = this.trauma * this.trauma * 0.24;
      this.camera.position.x += (Math.random() - 0.5) * shake;
      this.camera.position.y += (Math.random() - 0.5) * shake;
    }

    this.renderer.render(this.scene, this.camera);
    this.labelLayer.project(
      this.camera,
      this.container.clientWidth,
      this.container.clientHeight,
    );

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private updatePointerNdc(e: PointerEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private onPointerMove = (e: PointerEvent): void => {
    if (this.shellState !== 'playing' || this.highlights.interactables.length === 0) {
      this.hoveredNodeId = null;
      this.renderer.domElement.style.cursor = 'grab';
      return;
    }
    const now = performance.now();
    if (now - this.lastRaycastMs < 45) return;
    this.lastRaycastMs = now;

    this.updatePointerNdc(e);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.highlights.interactables, false);
    if (hits.length > 0) {
      this.hoveredNodeId = hits[0].object.userData.nodeId as string;
      this.renderer.domElement.style.cursor = 'pointer';
    } else {
      this.hoveredNodeId = null;
      this.renderer.domElement.style.cursor = 'grab';
    }
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (this.shellState !== 'playing' || this.highlights.interactables.length === 0) return;
    this.updatePointerNdc(e);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.highlights.interactables, false);
    if (hits.length > 0) {
      const nodeId = hits[0].object.userData.nodeId as string;
      if (nodeId) this.callbacks.onSelectNode(nodeId);
    }
  };

  private onContextLost = (e: Event): void => {
    e.preventDefault();
  };

  private handleResize(): void {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  public dispose(): void {
    this.disposed = true;
    if (this.isSoftwareGl) {
      window.clearTimeout(this.frameId);
    } else {
      cancelAnimationFrame(this.frameId);
    }
    this.resizeObserver.disconnect();
    this.renderer.domElement.removeEventListener('pointermove', this.onPointerMove);
    this.renderer.domElement.removeEventListener('pointerup', this.onPointerUp);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);

    this.lightingRig.dispose();
    this.particles.dispose();
    this.highlights.dispose();
    this.labelLayer.dispose();
    disposeObjectTree(this.boardGroup);
    disposeObjectTree(this.actorsGroup);
    disposeObjectTree(this.diceTrayGroup);
    this.shadowTex.dispose();
    this.glowTex.dispose();
    this.bumpTex.dispose();
    this.brushedBumpTex.dispose();
    this.stoneBumpTex.dispose();
    this.woodBumpTex.dispose();
    this.safeTimerDisplay.texture.dispose();

    this.controls.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
  }
}
