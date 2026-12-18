/**
 * ============================================================================
 * BOARD HIGHLIGHT & PATH PREVIEW CONTROLLER
 * ============================================================================
 * Manages glowing reachable destination rings, additive tile glow discs,
 * invisible raycast hit volumes, and animated emerald/crimson corridor route
 * previews when hovering destinations or executing moves.
 */

import * as THREE from 'three';
import {
  findSingleTurnPath,
  getOpenSecretPassageNodes,
  isAgentCaughtAtNode,
} from '../../game/engine';
import { getMapById, getNodeMap } from '../../game/maps';
import { BoardMapDef, GameState } from '../../game/types';
import { gridToWorld } from '../constants';
import { disposeObjectTree } from '../entities/shared';

export class BoardHighlightController {
  public readonly highlightsGroup = new THREE.Group();
  public readonly pathPreviewGroup = new THREE.Group();
  public interactables: THREE.Mesh[] = [];

  private glowTex: THREE.Texture;
  private lastPreviewKey = '';
  private activeTrailTimer = 0;

  // Shared geometries reused across rebuilds
  private corridorRingGeo = new THREE.RingGeometry(0.58, 0.88, 28);
  private roomRingGeo = new THREE.RingGeometry(0.74, 1.08, 32);
  private glowDiscGeo = new THREE.PlaneGeometry(2.05, 2.05);
  private hitGeo = new THREE.CylinderGeometry(1.12, 1.12, 0.55, 16);
  private pathDotGeo = new THREE.CylinderGeometry(0.22, 0.24, 0.06, 14);

  constructor(scene: THREE.Scene, glowTex: THREE.Texture) {
    this.glowTex = glowTex;
    scene.add(this.highlightsGroup);
    scene.add(this.pathPreviewGroup);
  }

  private clearGroupShallow(group: THREE.Group): void {
    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        if (
          mesh.geometry !== this.corridorRingGeo &&
          mesh.geometry !== this.roomRingGeo &&
          mesh.geometry !== this.glowDiscGeo &&
          mesh.geometry !== this.hitGeo &&
          mesh.geometry !== this.pathDotGeo
        ) {
          mesh.geometry.dispose();
        }
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const m of mats) m.dispose();
      }
    }
  }

  public rebuildReachable(state: GameState, mapDef: BoardMapDef): void {
    this.clearGroupShallow(this.highlightsGroup);
    this.interactables = [];

    const active = state.agents[state.activeAgentIndex];
    if (
      state.matchOver ||
      state.phase !== 'agent_action' ||
      active.isCpu ||
      state.hasMovedThisTurn ||
      state.reachableNodes.length === 0
    ) {
      return;
    }

    const nodeMap = getNodeMap(mapDef);

    for (const nodeId of state.reachableNodes) {
      const node = nodeMap.get(nodeId);
      if (!node) continue;
      const wp = gridToWorld(node.x, node.z);
      const isRoom =
        node.kind === 'vault_room' ||
        node.kind === 'safe_room' ||
        node.kind === 'secret_room' ||
        node.kind === 'jail_release';

      const ringColor = isRoom ? 0x16a34a : 0xf59e0b;
      const ringMat = new THREE.MeshBasicMaterial({
        color: ringColor,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(isRoom ? this.roomRingGeo : this.corridorRingGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(wp.x, isRoom ? 0.51 : 0.37, wp.z);
      ring.userData.nodeId = nodeId;
      this.highlightsGroup.add(ring);

      const glowDisc = new THREE.Mesh(
        this.glowDiscGeo,
        new THREE.MeshBasicMaterial({
          map: this.glowTex,
          color: ringColor,
          transparent: true,
          opacity: 0.36,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      glowDisc.rotation.x = -Math.PI / 2;
      glowDisc.position.set(wp.x, isRoom ? 0.5 : 0.36, wp.z);
      this.highlightsGroup.add(glowDisc);

      const hitMesh = new THREE.Mesh(this.hitGeo, new THREE.MeshBasicMaterial({ visible: false }));
      hitMesh.position.set(wp.x, isRoom ? 0.58 : 0.48, wp.z);
      hitMesh.userData.nodeId = nodeId;
      hitMesh.userData.visualRing = ring;
      hitMesh.userData.glowDisc = glowDisc;
      this.highlightsGroup.add(hitMesh);
      this.interactables.push(hitMesh);
    }
  }

  public showMoveTrail(nodeIds: string[], mapDef: BoardMapDef, hexColor: number): void {
    this.renderPathPreview(nodeIds, mapDef, hexColor);
    this.activeTrailTimer = 1.65;
  }

  private renderPathPreview(nodeIds: string[], mapDef: BoardMapDef, hexColor: number): void {
    this.clearGroupShallow(this.pathPreviewGroup);
    if (nodeIds.length < 2) return;
    const nodeMap = getNodeMap(mapDef);
    const mat = new THREE.MeshBasicMaterial({
      color: hexColor,
      transparent: true,
      opacity: 0.9,
    });

    const pts: THREE.Vector3[] = [];
    for (const id of nodeIds) {
      const n = nodeMap.get(id);
      if (!n) continue;
      const p = gridToWorld(n.x, n.z);
      p.y = n.kind === 'vault_room' ? 0.54 : 0.42;
      pts.push(p);
      const dot = new THREE.Mesh(this.pathDotGeo, mat.clone());
      dot.position.copy(p);
      this.pathPreviewGroup.add(dot);
    }

    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const dist = a.distanceTo(b);
      if (dist < 0.05 || dist > 12) continue;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, dist), mat.clone());
      bar.position.set((a.x + b.x) / 2, Math.max(a.y, b.y) - 0.01, (a.z + b.z) / 2);
      bar.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
      this.pathPreviewGroup.add(bar);
    }
    mat.dispose();
  }

  private renderTeleportArcPreview(
    fromNodeId: string,
    toNodeId: string,
    mapDef: BoardMapDef,
  ): void {
    this.clearGroupShallow(this.pathPreviewGroup);
    const nodeMap = getNodeMap(mapDef);
    const nA = nodeMap.get(fromNodeId);
    const nB = nodeMap.get(toNodeId);
    if (!nA || !nB) return;

    const pA = gridToWorld(nA.x, nA.z);
    const pB = gridToWorld(nB.x, nB.z);
    const segments = 14;
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const x = THREE.MathUtils.lerp(pA.x, pB.x, t);
      const z = THREE.MathUtils.lerp(pA.z, pB.z, t);
      const y = 0.56 + Math.sin(t * Math.PI) * 3.1;
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(i === 0 || i === segments ? 0.22 : 0.13, 10, 8),
        new THREE.MeshBasicMaterial({
          color: 0x34d399,
          transparent: true,
          opacity: 0.88,
        }),
      );
      orb.position.set(x, y, z);
      this.pathPreviewGroup.add(orb);
    }
  }

  public update(
    dt: number,
    elapsed: number,
    activeState: GameState | null,
    hoveredNodeId: string | null,
  ): void {
    for (let i = 0; i < this.interactables.length; i++) {
      const ring = this.interactables[i].userData.visualRing as THREE.Mesh | undefined;
      const glow = this.interactables[i].userData.glowDisc as THREE.Mesh | undefined;
      if (!ring) continue;
      const isHover = ring.userData.nodeId === hoveredNodeId;
      const pulse = isHover ? 1.2 : 1 + Math.sin(elapsed * 4.2 + i * 0.45) * 0.07;
      ring.scale.set(pulse, pulse, 1);
      if (glow) {
        const gScale = isHover ? 1.35 : 0.95 + Math.sin(elapsed * 3.8 + i * 0.45) * 0.1;
        glow.scale.set(gScale, gScale, 1);
      }
    }

    if (this.activeTrailTimer > 0) {
      this.activeTrailTimer = Math.max(0, this.activeTrailTimer - dt);
      if (this.activeTrailTimer <= 0 && !hoveredNodeId) {
        this.clearGroupShallow(this.pathPreviewGroup);
      }
    }

    if (!activeState || this.interactables.length === 0) {
      if (this.activeTrailTimer <= 0 && this.pathPreviewGroup.children.length > 0) {
        this.clearGroupShallow(this.pathPreviewGroup);
        this.lastPreviewKey = '';
      }
      return;
    }

    const key = `${activeState.activeAgentIndex}|${hoveredNodeId ?? ''}`;
    if (key === this.lastPreviewKey) return;
    this.lastPreviewKey = key;

    if (!hoveredNodeId) {
      if (this.activeTrailTimer <= 0) {
        this.clearGroupShallow(this.pathPreviewGroup);
      }
      return;
    }

    const mapDef = getMapById(activeState.config.mapId);
    const active = activeState.agents[activeState.activeAgentIndex];

    // Check Secret Passage teleport preview first (Page 3 & 5)
    const openPassages = getOpenSecretPassageNodes(activeState, mapDef);
    if (openPassages.includes(active.nodeId) && openPassages.includes(hoveredNodeId)) {
      this.renderTeleportArcPreview(active.nodeId, hoveredNodeId, mapDef);
      return;
    }

    const safePath = findSingleTurnPath(
      mapDef,
      active.nodeId,
      hoveredNodeId,
      activeState,
      activeState.remainingSteps,
    );
    const path =
      safePath ??
      findSingleTurnPath(
        mapDef,
        active.nodeId,
        hoveredNodeId,
        undefined,
        activeState.remainingSteps,
      );
    if (!path) {
      this.clearGroupShallow(this.pathPreviewGroup);
      return;
    }
    const isDanger = path.slice(1).some((nid) => isAgentCaughtAtNode(activeState, mapDef, nid));
    this.renderPathPreview(path, mapDef, isDanger ? 0xe03124 : 0x16a34a);
  }

  public dispose(): void {
    disposeObjectTree(this.highlightsGroup);
    disposeObjectTree(this.pathPreviewGroup);
    this.corridorRingGeo.dispose();
    this.roomRingGeo.dispose();
    this.glowDiscGeo.dispose();
    this.hitGeo.dispose();
    this.pathDotGeo.dispose();
  }
}
