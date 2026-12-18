/**
 * ============================================================================
 * 3D ENTITY: PHYSICS DICE PAIR (D10 Agent Die + D6 Security Die) & DICE TRAY
 * ============================================================================
 * Owns everything needed to draw and dress the tactile dice system:
 *  - Procedural high-DPI D6 pip & corner-index textures (4 unlockable skins)
 *  - Procedural high-DPI D10 Spy-Fi face textures (move numbers, Guard, Dog, Unlock)
 *  - Multi-part faceted brass-capped D10 & lacquered casino-grade D6 meshes
 *  - Luxury mahogany/charcoal & billiard-baize 3D Physics Dice Tray with
 *    corner brass inlays and an arched Brass Banker's Lamp overhanging the felt!
 */

import * as THREE from 'three';
import { AGENT_DIE_FACES } from '../../game/catalog';
import { TRAY_HALF_X, TRAY_HALF_Z } from '../../game/dicePhysics';
import { DiceSkinId } from '../../game/types';
import { configureSharpTexture } from '../textures/commonTextures';

interface DiceSkinPalette {
  bg: string;
  border: string;
  ink: string;
  accent: string;
  capHex: number;
  metalness: number;
  roughness: number;
  clearcoat: number;
}

function getDiceSkinPalette(skin: DiceSkinId): DiceSkinPalette {
  if (skin === 'gold_filigree') {
    return {
      bg: '#d9a84c',
      border: '#47320d',
      ink: '#15120c',
      accent: '#b92b1d',
      capHex: 0xd9a84c,
      metalness: 0.78,
      roughness: 0.2,
      clearcoat: 0.6,
    };
  }
  if (skin === 'signal_vermilion') {
    return {
      bg: '#c92a1e',
      border: '#f6f2e8',
      ink: '#f6f2e8',
      accent: '#f5c242',
      capHex: 0x181b20,
      metalness: 0.24,
      roughness: 0.26,
      clearcoat: 0.85,
    };
  }
  if (skin === 'sapphire_blueprint') {
    return {
      bg: '#1c4480',
      border: '#f6f2e8',
      ink: '#f6f2e8',
      accent: '#f59e0b',
      capHex: 0x1e3a5f,
      metalness: 0.42,
      roughness: 0.24,
      clearcoat: 0.75,
    };
  }
  return {
    bg: '#f7f3ea',
    border: '#181b20',
    ink: '#16191d',
    accent: '#d93829',
    capHex: 0xc99a45,
    metalness: 0.08,
    roughness: 0.28,
    clearcoat: 0.7,
  };
}

function createD6Materials(
  skin: DiceSkinId,
  maxAnisotropy: number,
): THREE.MeshPhysicalMaterial[] {
  const pal = getDiceSkinPalette(skin);
  const faceValues = [1, 6, 2, 5, 3, 4];

  const pipCoords: Record<number, [number, number][]> = {
    1: [[0.5, 0.5]],
    2: [
      [0.28, 0.28],
      [0.72, 0.72],
    ],
    3: [
      [0.26, 0.26],
      [0.5, 0.5],
      [0.74, 0.74],
    ],
    4: [
      [0.28, 0.28],
      [0.72, 0.28],
      [0.28, 0.72],
      [0.72, 0.72],
    ],
    5: [
      [0.26, 0.26],
      [0.74, 0.26],
      [0.5, 0.5],
      [0.26, 0.74],
      [0.74, 0.74],
    ],
    6: [
      [0.28, 0.24],
      [0.72, 0.24],
      [0.28, 0.5],
      [0.72, 0.5],
      [0.28, 0.76],
      [0.72, 0.76],
    ],
  };

  return faceValues.map((val) => {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, size, size);

    // Inner recessed bevel frame
    ctx.strokeStyle = 'rgba(0,0,0,0.14)';
    ctx.lineWidth = 6;
    ctx.strokeRect(22, 22, size - 44, size - 44);

    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 14;
    ctx.strokeRect(10, 10, size - 20, size - 20);

    for (const [px, py] of pipCoords[val]) {
      // Subtle recessed rim shadow for tactile engraved pips
      ctx.beginPath();
      ctx.arc(px * size + 2, py * size + 2, 24, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(px * size, py * size, 23, 0, Math.PI * 2);
      ctx.fillStyle = val === 6 ? pal.accent : pal.ink;
      ctx.fill();
    }

    ctx.fillStyle = pal.ink;
    ctx.font = 'bold 28px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(String(val), 24, 46);

    const tex = configureSharpTexture(new THREE.CanvasTexture(canvas), maxAnisotropy);

    return new THREE.MeshPhysicalMaterial({
      map: tex,
      color: 0xffffff,
      roughness: pal.roughness,
      metalness: pal.metalness,
      clearcoat: pal.clearcoat,
      clearcoatRoughness: 0.16,
    });
  });
}

function createD10SideMaterial(
  skin: DiceSkinId,
  maxAnisotropy: number,
): THREE.MeshPhysicalMaterial {
  const pal = getDiceSkinPalette(skin);
  const w = 1280;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, w, h);

  const cellW = w / 10;
  for (let i = 0; i < 10; i++) {
    const x0 = i * cellW;
    const face = AGENT_DIE_FACES[i];

    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 6;
    ctx.strokeRect(x0 + 4, 8, cellW - 8, h - 16);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (face.kind === 'move') {
      ctx.fillStyle = pal.ink;
      ctx.font = 'bold 96px sans-serif';
      ctx.fillText(face.label, x0 + cellW / 2, h / 2 + 4);
    } else if (face.kind === 'guard') {
      ctx.fillStyle = pal.accent;
      ctx.beginPath();
      ctx.arc(x0 + cellW / 2, h / 2 - 22, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 34px sans-serif';
      ctx.fillText('★', x0 + cellW / 2, h / 2 - 20);
      ctx.fillStyle = pal.accent;
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText('GUARD', x0 + cellW / 2, h / 2 + 44);
    } else if (face.kind === 'dog') {
      ctx.fillStyle = '#7c1030';
      ctx.beginPath();
      ctx.arc(x0 + cellW / 2, h / 2 - 22, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 32px sans-serif';
      ctx.fillText('◈', x0 + cellW / 2, h / 2 - 20);
      ctx.fillStyle = '#7c1030';
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText('DOG', x0 + cellW / 2, h / 2 + 44);
    } else {
      ctx.fillStyle = '#157f4d';
      ctx.beginPath();
      ctx.arc(x0 + cellW / 2, h / 2 - 22, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 34px sans-serif';
      ctx.fillText('⚿', x0 + cellW / 2, h / 2 - 20);
      ctx.fillStyle = '#157f4d';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText('UNLOCK', x0 + cellW / 2, h / 2 + 44);
    }
  }

  const tex = configureSharpTexture(new THREE.CanvasTexture(canvas), maxAnisotropy);

  return new THREE.MeshPhysicalMaterial({
    map: tex,
    color: 0xffffff,
    roughness: pal.roughness,
    metalness: pal.metalness,
    clearcoat: pal.clearcoat,
    clearcoatRoughness: 0.18,
  });
}

export interface DicePairHandle {
  agentDie: THREE.Group;
  securityDie: THREE.Group;
}

/**
 * Creates the composite 3D Agent Die (faceted brass-capped D10) and Security Die (lacquered D6).
 */
export function createDicePairEntity(
  skin: DiceSkinId,
  maxAnisotropy: number,
): DicePairHandle {
  const pal = getDiceSkinPalette(skin);

  // 1. Agent 10-sided Die (faceted drum + machined brass crown caps + equatorial trim)
  const agentDie = new THREE.Group();
  const sideMat = createD10SideMaterial(skin, maxAnisotropy);
  const capMat = new THREE.MeshStandardMaterial({
    color: pal.capHex,
    roughness: 0.22,
    metalness: 0.88,
  });
  const prism = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.45, 0.56, 10, 1, false),
    [sideMat, capMat, capMat],
  );
  prism.castShadow = true;
  agentDie.add(prism);

  const topCone = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.24, 10), capMat);
  topCone.position.y = 0.4;
  topCone.castShadow = true;
  agentDie.add(topCone);

  const botCone = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.24, 10), capMat);
  botCone.rotation.x = Math.PI;
  botCone.position.y = -0.4;
  agentDie.add(botCone);

  for (const ry of [-0.28, 0.28]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.02, 8, 10), capMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = ry;
    agentDie.add(rim);
  }

  // 2. Security 6-sided Die (crisp lacquered core + chamfered metallic corner frame)
  const securityDie = new THREE.Group();
  const d6Mats = createD6Materials(skin, maxAnisotropy);
  const core = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.78, 0.78), d6Mats);
  core.castShadow = true;
  securityDie.add(core);

  const cornerGeo = new THREE.SphereGeometry(0.065, 8, 8);
  const cornerMat = new THREE.MeshStandardMaterial({
    color: pal.capHex,
    roughness: 0.24,
    metalness: 0.85,
  });
  for (const sx of [-0.36, 0.36]) {
    for (const sy of [-0.36, 0.36]) {
      for (const sz of [-0.36, 0.36]) {
        const rivet = new THREE.Mesh(cornerGeo, cornerMat);
        rivet.position.set(sx, sy, sz);
        securityDie.add(rivet);
      }
    }
  }

  return { agentDie, securityDie };
}

export interface DiceTrayHandle {
  lampBulbMat: THREE.MeshStandardMaterial;
  feltGlow: THREE.Mesh;
}

/**
 * Builds the luxury matte-walnut & emerald billiard-baize Physics Dice Tray,
 * crowned by an arched vintage Spy-Fi Brass Banker's Lamp!
 */
export function buildDiceTrayEntity(
  diceTrayGroup: THREE.Group,
  bumpTex: THREE.Texture,
  glowTex: THREE.Texture,
  woodBumpTex?: THREE.Texture,
): DiceTrayHandle {
  diceTrayGroup.rotation.y = -Math.PI / 2;
  diceTrayGroup.scale.set(1.26, 1.26, 1.26);

  const frameMat = new THREE.MeshPhysicalMaterial({
    color: 0x2a1f1b,
    roughness: 0.36,
    metalness: 0.14,
    bumpMap: woodBumpTex ?? bumpTex,
    bumpScale: 0.012,
    clearcoat: 0.42,
    clearcoatRoughness: 0.26,
  });
  const brassMat = new THREE.MeshPhysicalMaterial({
    color: 0xd4a446,
    roughness: 0.18,
    metalness: 0.94,
    clearcoat: 0.45,
  });
  const feltMat = new THREE.MeshStandardMaterial({
    color: 0x154d3d,
    roughness: 0.92,
    metalness: 0.02,
    bumpMap: bumpTex,
    bumpScale: 0.014,
  });
  const cornerMat = new THREE.MeshPhysicalMaterial({
    color: 0xd93829,
    roughness: 0.26,
    metalness: 0.38,
    clearcoat: 0.45,
  });

  const w = TRAY_HALF_X * 2 + 0.56;
  const d = TRAY_HALF_Z * 2 + 0.56;

  // Weighted mahogany/obsidian tray plinth
  const base = new THREE.Mesh(new THREE.BoxGeometry(w, 0.24, d), frameMat);
  base.position.y = -0.12;
  base.receiveShadow = true;
  base.castShadow = true;
  diceTrayGroup.add(base);

  // Billiard baize felt cushion
  const felt = new THREE.Mesh(
    new THREE.BoxGeometry(TRAY_HALF_X * 2, 0.04, TRAY_HALF_Z * 2),
    feltMat,
  );
  felt.position.y = 0.02;
  felt.receiveShadow = true;
  diceTrayGroup.add(felt);

  // Warm overhead lamp pool projected directly onto the felt
  const feltGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(TRAY_HALF_X * 1.9, TRAY_HALF_Z * 1.9),
    new THREE.MeshBasicMaterial({
      map: glowTex,
      color: 0xffe4a3,
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  feltGlow.rotation.x = -Math.PI / 2;
  feltGlow.position.y = 0.045;
  diceTrayGroup.add(feltGlow);

  // Sculpted perimeter walls with machined brass top inlay rails
  const wallH = 0.5;
  const wallT = 0.28;
  const wallN = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, wallT), frameMat);
  wallN.position.set(0, wallH / 2 - 0.04, -TRAY_HALF_Z - wallT / 2);
  wallN.castShadow = true;
  wallN.receiveShadow = true;
  diceTrayGroup.add(wallN);

  const wallS = wallN.clone();
  wallS.position.z = TRAY_HALF_Z + wallT / 2;
  diceTrayGroup.add(wallS);

  const wallW = new THREE.Mesh(new THREE.BoxGeometry(wallT, wallH, d), frameMat);
  wallW.position.set(-TRAY_HALF_X - wallT / 2, wallH / 2 - 0.04, 0);
  wallW.castShadow = true;
  wallW.receiveShadow = true;
  diceTrayGroup.add(wallW);

  const wallE = wallW.clone();
  wallE.position.x = TRAY_HALF_X + wallT / 2;
  diceTrayGroup.add(wallE);

  // Machined brass top molding inlay rails running cleanly between the 4 corner brackets
  const railNS = new THREE.Mesh(new THREE.BoxGeometry(w - 0.52, 0.032, 0.09), brassMat);
  railNS.position.set(0, wallH - 0.024, -TRAY_HALF_Z - wallT / 2);
  diceTrayGroup.add(railNS);
  const railS = railNS.clone();
  railS.position.z = TRAY_HALF_Z + wallT / 2;
  diceTrayGroup.add(railS);

  const railWE = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.032, d - 0.52), brassMat);
  railWE.position.set(-TRAY_HALF_X - wallT / 2, wallH - 0.024, 0);
  diceTrayGroup.add(railWE);
  const railE = railWE.clone();
  railE.position.x = TRAY_HALF_X + wallT / 2;
  diceTrayGroup.add(railE);

  // Corner vermilion + brass brackets
  const bracketGeo = new THREE.BoxGeometry(0.34, 0.54, 0.34);
  const capGeo = new THREE.BoxGeometry(0.36, 0.06, 0.36);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const br = new THREE.Mesh(bracketGeo, cornerMat);
      br.position.set(sx * (TRAY_HALF_X + 0.14), 0.2, sz * (TRAY_HALF_Z + 0.14));
      diceTrayGroup.add(br);
      const cap = new THREE.Mesh(capGeo, brassMat);
      cap.position.set(sx * (TRAY_HALF_X + 0.14), 0.49, sz * (TRAY_HALF_Z + 0.14));
      diceTrayGroup.add(cap);
    }
  }

  // Vintage Spy-Fi Brass Banker's Lamp mounted on the rear tray rim
  const lampGroup = new THREE.Group();
  lampGroup.position.set(0, 0.46, -TRAY_HALF_Z - 0.14);
  diceTrayGroup.add(lampGroup);

  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.12, 16), brassMat);
  lampBase.position.y = 0.06;
  lampGroup.add(lampBase);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 1.75, 12), brassMat);
  stem.position.set(0, 0.96, 0);
  stem.castShadow = true;
  lampGroup.add(stem);

  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 1.3, 10), brassMat);
  arm.rotation.x = Math.PI / 2;
  arm.position.set(0, 1.82, 0.62);
  lampGroup.add(arm);

  // Classic emerald glass banker's shade
  const shadeMat = new THREE.MeshPhysicalMaterial({
    color: 0x166534,
    roughness: 0.18,
    metalness: 0.15,
    clearcoat: 0.9,
    emissive: 0x0f4c28,
    emissiveIntensity: 0.45,
  });
  const shade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.34, 1.15, 16, 1, true, 0, Math.PI),
    shadeMat,
  );
  shade.rotation.z = Math.PI / 2;
  shade.rotation.x = Math.PI;
  shade.position.set(0, 1.78, 1.24);
  lampGroup.add(shade);

  // Warm glowing filament bulb beneath shade
  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff3c4,
    emissive: 0xffd275,
    emissiveIntensity: 2.0,
    roughness: 0.1,
  });
  const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.85, 12), lampBulbMat);
  bulb.rotation.z = Math.PI / 2;
  bulb.position.set(0, 1.7, 1.24);
  lampGroup.add(bulb);

  return { lampBulbMat, feltGlow };
}
