/**
 * ============================================================================
 * 3D VAULT ROOM ARCHITECTURAL BUILDER
 * ============================================================================
 * Constructs richly detailed rectangular and circular Vault Rooms with:
 *  - Stepped architectural floor slabs and recessed brass floor inlays
 *  - Tall paneled perimeter walls with wainscoting, cornice trim, and corner pilasters
 *  - Framed doorway archways (twin jambs, wing walls, overhead lintel & LED header strip)
 *  - Theme-matched modular interior furniture assets placed cleanly along solid walls
 *  - Centered face-down Booby Trap mystery plate and animated Top-Secret beacon
 */

import * as THREE from 'three';
import { BoardMapDef, BoardNode } from '../../game/types';
import {
  AnimatedAssetHandle,
  createBookshelfDeskAsset,
  createInterrogationConsoleAsset,
  createLabEquipmentAsset,
  createServerRackAsset,
  createTreasuryDisplayAsset,
  createWeaponsRackAsset,
} from '../assets';
import { gridToWorld, TILE_SCALE } from '../constants';
import { BoardLabelSpec } from '../effects/BoardLabelLayer';

export interface VaultRoomBuildResult {
  roomGroup: THREE.Group;
  coverPlate: THREE.Mesh;
  secretBeacon: THREE.Mesh;
  statusLightMat: THREE.MeshStandardMaterial;
  labelSpec: BoardLabelSpec;
  roomLabel: string;
  animate: (dt: number, elapsed: number) => void;
}

export interface VaultRoomSharedMaterials {
  wallMat: THREE.MeshStandardMaterial;
  wainscotMat: THREE.MeshStandardMaterial;
  redTrimMat: THREE.MeshStandardMaterial;
  brassTrimMat: THREE.MeshPhysicalMaterial;
  jambMat: THREE.MeshStandardMaterial;
  mysteryTex: THREE.CanvasTexture;
  stoneBumpTex: THREE.Texture;
}

type AssetFactory = () => AnimatedAssetHandle;

/** Picks a primary and complementary interior furniture asset pair matching the room's heist theme. */
function pickRoomAssetFactories(label: string): [AssetFactory, AssetFactory] {
  const lower = label.toLowerCase();
  if (lower.includes('lab') || lower.includes('aether') || lower.includes('spring')) {
    return [createLabEquipmentAsset, createServerRackAsset];
  }
  if (
    lower.includes('electronic') ||
    lower.includes('control') ||
    lower.includes('command') ||
    lower.includes('telegraph')
  ) {
    return [createServerRackAsset, createInterrogationConsoleAsset];
  }
  if (lower.includes('weapon') || lower.includes('bullion') || lower.includes('archive')) {
    return [createWeaponsRackAsset, createTreasuryDisplayAsset];
  }
  if (
    lower.includes('library') ||
    lower.includes('study') ||
    lower.includes('ledger') ||
    lower.includes('office')
  ) {
    return [createBookshelfDeskAsset, createInterrogationConsoleAsset];
  }
  if (
    lower.includes('interrogation') ||
    lower.includes('bond') ||
    lower.includes('escapement')
  ) {
    return [createInterrogationConsoleAsset, createBookshelfDeskAsset];
  }
  if (
    lower.includes('diamond') ||
    lower.includes('jewel') ||
    lower.includes('sovereign') ||
    lower.includes('mint') ||
    lower.includes('chronometer') ||
    lower.includes('pendulum') ||
    lower.includes('foundry') ||
    lower.includes('belfry') ||
    lower.includes('treasury')
  ) {
    return [createTreasuryDisplayAsset, createWeaponsRackAsset];
  }
  return [createLabEquipmentAsset, createBookshelfDeskAsset];
}

interface CardinalSide {
  key: string;
  dirX: number;
  dirZ: number;
  /** Y rotation that faces local +Z inward toward the room center */
  inwardRotY: number;
}

const CARDINAL_SIDES: CardinalSide[] = [
  { key: '0,-1', dirX: 0, dirZ: -1, inwardRotY: 0 },
  { key: '0,1', dirX: 0, dirZ: 1, inwardRotY: Math.PI },
  { key: '-1,0', dirX: -1, dirZ: 0, inwardRotY: Math.PI / 2 },
  { key: '1,0', dirX: 1, dirZ: 0, inwardRotY: -Math.PI / 2 },
];

export function buildVaultRoom(
  node: BoardNode,
  mapDef: BoardMapDef,
  nodeMap: Map<string, BoardNode>,
  mats: VaultRoomSharedMaterials,
): VaultRoomBuildResult {
  const wp = gridToWorld(node.x, node.z);
  const t = mapDef.theme;
  const roomGroup = new THREE.Group();
  roomGroup.position.set(wp.x, 0.24, wp.z);

  const animators: Array<(dt: number, elapsed: number) => void> = [];
  const roomLabel = node.label ?? `Vault ${(node.roomIndex ?? 0) + 1}`;
  const [primaryFactory, secondaryFactory] = pickRoomAssetFactories(roomLabel);

  // Determine which cardinal edges connect to doorways
  const doorDirs = new Set<string>();
  for (const nId of node.neighbors) {
    const nb = nodeMap.get(nId);
    if (!nb) continue;
    const dx = nb.x - node.x;
    const dz = nb.z - node.z;
    if (Math.abs(dx) >= Math.abs(dz)) {
      doorDirs.add(`${Math.sign(dx)},0`);
    } else {
      doorDirs.add(`0,${Math.sign(dz)}`);
    }
  }

  // Shared per-room doorway LED strip material
  const doorHeaderLightMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 1.1,
    roughness: 0.2,
  });

  if (node.isCircular) {
    const outerR = TILE_SCALE * 0.91;
    const innerR = outerR - 0.14;

    // Stepped circular rotunda plinth + architectural floor inlay
    const baseFloor = new THREE.Mesh(
      new THREE.CylinderGeometry(outerR, outerR + 0.06, 0.12, 36),
      mats.wainscotMat,
    );
    baseFloor.position.y = 0.05;
    baseFloor.receiveShadow = true;
    roomGroup.add(baseFloor);

    const innerFloor = new THREE.Mesh(
      new THREE.CylinderGeometry(innerR, innerR, 0.05, 36),
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(t.roomFloorHex).lerp(new THREE.Color(0xc8c2b4), 0.28),
        roughness: 0.4,
        metalness: 0.14,
        bumpMap: mats.stoneBumpTex,
        bumpScale: 0.006,
        clearcoat: 0.24,
        clearcoatRoughness: 0.32,
      }),
    );
    innerFloor.position.y = 0.12;
    innerFloor.receiveShadow = true;
    roomGroup.add(innerFloor);

    const floorInlay = new THREE.Mesh(
      new THREE.TorusGeometry(innerR - 0.12, 0.032, 8, 40),
      mats.brassTrimMat,
    );
    floorInlay.rotation.x = Math.PI / 2;
    floorInlay.position.y = 0.145;
    roomGroup.add(floorInlay);

    // Segmented curved wainscoting wall leaving clean open doorway bays
    const segments = 20;
    const doorAngles: number[] = [];
    for (const s of CARDINAL_SIDES) {
      if (doorDirs.has(s.key)) {
        doorAngles.push(Math.atan2(s.dirX, s.dirZ));
      }
    }

    const segArc = (Math.PI * 2) / segments;
    const segLen = 2 * (outerR - 0.06) * Math.sin(segArc / 2) + 0.04;
    for (let i = 0; i < segments; i++) {
      const angle = (i + 0.5) * segArc;
      const isDoorGap = doorAngles.some((da) => {
        let diff = Math.abs(angle - da) % (Math.PI * 2);
        if (diff > Math.PI) diff = Math.PI * 2 - diff;
        return diff < 0.46;
      });
      if (isDoorGap) continue;

      const sx = Math.sin(angle) * (outerR - 0.07);
      const sz = Math.cos(angle) * (outerR - 0.07);

      const segWall = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.54, 0.14), mats.wallMat);
      segWall.position.set(sx, 0.34, sz);
      segWall.rotation.y = angle;
      segWall.castShadow = true;
      segWall.receiveShadow = true;
      roomGroup.add(segWall);

      const segCap = new THREE.Mesh(new THREE.BoxGeometry(segLen + 0.02, 0.07, 0.17), mats.redTrimMat);
      segCap.position.set(sx, 0.64, sz);
      segCap.rotation.y = angle;
      roomGroup.add(segCap);
    }

    // Doorway pilasters & lintel headers on circular doorway axes
    for (const s of CARDINAL_SIDES) {
      if (!doorDirs.has(s.key)) continue;
      const doorGroup = new THREE.Group();
      doorGroup.rotation.y = Math.atan2(s.dirX, s.dirZ);
      doorGroup.position.set(s.dirX * (outerR - 0.08), 0, s.dirZ * (outerR - 0.08));

      for (const sideX of [-0.74, 0.74]) {
        const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.78, 0.2), mats.jambMat);
        jamb.position.set(sideX, 0.44, 0);
        jamb.castShadow = true;
        doorGroup.add(jamb);
      }
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.12, 0.22), mats.wallMat);
      lintel.position.set(0, 0.85, 0);
      lintel.castShadow = true;
      doorGroup.add(lintel);

      const lightBar = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.04, 0.08), doorHeaderLightMat);
      lightBar.position.set(0, 0.78, 0);
      doorGroup.add(lightBar);

      roomGroup.add(doorGroup);
    }

    // Place 2 themed perimeter assets cleanly against the non-door walls of the circular rotunda
    const solidSides = CARDINAL_SIDES.filter((s) => !doorDirs.has(s.key));
    const factories = [primaryFactory, secondaryFactory];
    solidSides.slice(0, 2).forEach((s, idx) => {
      const asset = factories[idx % factories.length]();
      const inset = outerR - 0.45;
      asset.group.position.set(s.dirX * inset, 0.145, s.dirZ * inset);
      asset.group.rotation.y = s.inwardRotY;
      asset.group.scale.set(0.92, 1.06, 0.94);
      roomGroup.add(asset.group);
      if (asset.animate) animators.push(asset.animate);
    });
  } else {
    // Spacious rectangular architectural Vault Room
    const span = TILE_SCALE * 1.80; // ~3.384 world units
    const half = span / 2;

    // 1. Stepped architectural floor + recessed inner room slab + brass floor inlay
    const baseFloor = new THREE.Mesh(
      new THREE.BoxGeometry(span, 0.12, span),
      mats.wainscotMat,
    );
    baseFloor.position.y = 0.05;
    baseFloor.receiveShadow = true;
    roomGroup.add(baseFloor);

    const innerFloor = new THREE.Mesh(
      new THREE.BoxGeometry(span - 0.18, 0.05, span - 0.18),
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(t.roomFloorHex).lerp(new THREE.Color(0xc8c2b4), 0.28),
        roughness: 0.4,
        metalness: 0.14,
        bumpMap: mats.stoneBumpTex,
        bumpScale: 0.006,
        clearcoat: 0.24,
        clearcoatRoughness: 0.32,
      }),
    );
    innerFloor.position.y = 0.12;
    innerFloor.receiveShadow = true;
    roomGroup.add(innerFloor);

    // Subtle brass floor trim border & corner rosettes around the central tile bay
    const borderSpan = span - 0.52;
    for (const bz of [-borderSpan / 2, borderSpan / 2]) {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(borderSpan, 0.015, 0.04),
        mats.brassTrimMat,
      );
      strip.position.set(0, 0.15, bz);
      roomGroup.add(strip);
    }
    for (const bx of [-borderSpan / 2, borderSpan / 2]) {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, 0.015, borderSpan),
        mats.brassTrimMat,
      );
      strip.position.set(bx, 0.15, 0);
      roomGroup.add(strip);
      for (const bz of [-borderSpan / 2, borderSpan / 2]) {
        const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.025, 10), mats.brassTrimMat);
        stud.position.set(bx, 0.155, bz);
        roomGroup.add(stud);
      }
    }

    // 2. Four Heavy Corner Architectural Pilasters with Brass Capitals
    const pilasterGeo = new THREE.BoxGeometry(0.24, 0.78, 0.24);
    const capGeo = new THREE.BoxGeometry(0.28, 0.07, 0.28);
    for (const cx of [-half + 0.08, half - 0.08]) {
      for (const cz of [-half + 0.08, half - 0.08]) {
        const pilaster = new THREE.Mesh(pilasterGeo, mats.wainscotMat);
        pilaster.position.set(cx, 0.43, cz);
        pilaster.castShadow = true;
        pilaster.receiveShadow = true;
        roomGroup.add(pilaster);

        const cap = new THREE.Mesh(capGeo, mats.brassTrimMat);
        cap.position.set(cx, 0.85, cz);
        roomGroup.add(cap);
      }
    }

    // 3. Perimeter Walls (Solid Paneled Walls vs Framed Doorway Archways)
    const wallOffset = half - 0.07;
    let solidWallIdx = 0;
    const factories = [primaryFactory, secondaryFactory];

    for (const s of CARDINAL_SIDES) {
      const isZEdge = s.dirZ !== 0;
      const wallGroup = new THREE.Group();
      wallGroup.position.set(s.dirX * wallOffset, 0, s.dirZ * wallOffset);
      wallGroup.rotation.y = isZEdge ? 0 : Math.PI / 2;
      roomGroup.add(wallGroup);

      if (doorDirs.has(s.key)) {
        // Wing walls flanking the doorway opening
        const wingW = 0.64;
        const wingOffset = half - 0.14 - wingW / 2;
        for (const sideSign of [-1, 1]) {
          const wing = new THREE.Mesh(new THREE.BoxGeometry(wingW, 0.64, 0.15), mats.wallMat);
          wing.position.set(sideSign * wingOffset, 0.36, 0);
          wing.castShadow = true;
          wing.receiveShadow = true;
          wallGroup.add(wing);

          const wingCap = new THREE.Mesh(
            new THREE.BoxGeometry(wingW + 0.02, 0.07, 0.18),
            mats.redTrimMat,
          );
          wingCap.position.set(sideSign * wingOffset, 0.71, 0);
          wallGroup.add(wingCap);

          // Ivory architectural doorway jamb pilaster
          const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.82, 0.21), mats.jambMat);
          jamb.position.set(sideSign * (wingOffset - wingW / 2 - 0.04), 0.45, 0);
          jamb.castShadow = true;
          wallGroup.add(jamb);
        }

        // Overhead doorway lintel header & warm security threshold light bar
        const lintelSpan = (wingOffset - wingW / 2) * 2 + 0.24;
        const lintel = new THREE.Mesh(
          new THREE.BoxGeometry(lintelSpan, 0.13, 0.23),
          mats.wallMat,
        );
        lintel.position.set(0, 0.89, 0);
        lintel.castShadow = true;
        wallGroup.add(lintel);

        const lintelCap = new THREE.Mesh(
          new THREE.BoxGeometry(lintelSpan + 0.04, 0.05, 0.25),
          mats.brassTrimMat,
        );
        lintelCap.position.set(0, 0.98, 0);
        wallGroup.add(lintelCap);

        const headerLight = new THREE.Mesh(
          new THREE.BoxGeometry(lintelSpan * 0.65, 0.04, 0.08),
          doorHeaderLightMat,
        );
        headerLight.position.set(0, 0.81, 0);
        wallGroup.add(headerLight);
      } else {
        // Full paneled solid wall with lower wainscoting dado & crimson cornice cap
        const mainWall = new THREE.Mesh(
          new THREE.BoxGeometry(span - 0.18, 0.64, 0.15),
          mats.wallMat,
        );
        mainWall.position.set(0, 0.36, 0);
        mainWall.castShadow = true;
        mainWall.receiveShadow = true;
        wallGroup.add(mainWall);

        const dado = new THREE.Mesh(
          new THREE.BoxGeometry(span - 0.24, 0.22, 0.19),
          mats.wainscotMat,
        );
        dado.position.set(0, 0.2, 0);
        wallGroup.add(dado);

        const cornice = new THREE.Mesh(
          new THREE.BoxGeometry(span - 0.14, 0.08, 0.19),
          mats.redTrimMat,
        );
        cornice.position.set(0, 0.72, 0);
        wallGroup.add(cornice);

        // Place bespoke modular room furniture cleanly against this solid wall facing inward!
        const asset = factories[solidWallIdx % factories.length]();
        solidWallIdx++;
        const inset = half - 0.37; // Inner edge at ~1.09, leaving wide center clearance for trap & agents
        asset.group.position.set(s.dirX * inset, 0.145, s.dirZ * inset);
        asset.group.rotation.y = s.inwardRotY;
        asset.group.scale.set(1.1, 1.14, 1.06);
        roomGroup.add(asset.group);
        if (asset.animate) animators.push(asset.animate);
      }
    }
  }

  // 4. Centered Face-Down Booby Trap Mystery Plate with glossy enamel clearcoat & chamfered rim
  const coverPlate = new THREE.Mesh(
    new THREE.BoxGeometry(1.52, 0.09, 1.52),
    new THREE.MeshPhysicalMaterial({
      map: mats.mysteryTex,
      color: 0xffffff,
      roughness: 0.34,
      metalness: 0.14,
      clearcoat: 0.42,
      clearcoatRoughness: 0.2,
    }),
  );
  coverPlate.position.y = 0.175;
  coverPlate.castShadow = true;
  coverPlate.receiveShadow = true;
  roomGroup.add(coverPlate);

  // 5. Floating Top-Secret Beacon (visible when Key or Secret Passage revealed)
  const statusLightMat = new THREE.MeshStandardMaterial({
    color: 0xd93829,
    emissive: 0xd93829,
    emissiveIntensity: 0.9,
    roughness: 0.22,
    metalness: 0.65,
  });
  const secretBeacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.3), statusLightMat);
  secretBeacon.position.y = 0.72;
  secretBeacon.visible = false;
  roomGroup.add(secretBeacon);

  const labelSpec: BoardLabelSpec = {
    id: node.id,
    title: roomLabel,
    subtitle: 'SEALED',
    accentHex: '#c92a1e',
    worldPos: new THREE.Vector3(wp.x, 2.28, wp.z - 1.08),
    compact: true,
  };

  return {
    roomGroup,
    coverPlate,
    secretBeacon,
    statusLightMat,
    labelSpec,
    roomLabel,
    animate: (dt: number, elapsed: number) => {
      for (const fn of animators) fn(dt, elapsed);
    },
  };
}
