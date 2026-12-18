/**
 * ============================================================================
 * 3D ENTITY: SPY AGENT MINIATURE (Player & Cooperative Squad Pawns)
 * ============================================================================
 * Bespoke multi-part composite miniature built per Agent color & silhouette:
 *  - Blue:   Classic Spy-Fi Fedora & brass-clasped briefcase
 *  - Yellow: Tactical Aviator Goggles & swept cap
 *  - Red:    Angled Commando Beret & shoulder strap
 *  - Green:  Brass Monocle & sleek Homburg hat
 * Supports live cosmetic skins (Classic Enamel, Stealth Obsidian, Tuxedo Noir,
 * Gold Bullion), glowing turn halo, floor glow aura, and subtle idle breathing.
 */

import * as THREE from 'three';
import { AGENT_COLORS } from '../../game/catalog';
import { AgentId, AgentSkinId } from '../../game/types';
import { addContactShadow, createFloorGlowDisc } from './shared';

export interface AgentEntityHandle {
  id: AgentId;
  group: THREE.Group;
  bodyRoot: THREE.Group;
  activeHalo: THREE.Mesh;
  activeOuterRing: THREE.Group;
  activeGlow: THREE.Mesh;
  accentHex: number;
}

export function createAgentEntity(
  agentId: AgentId,
  shadowTex: THREE.Texture,
  glowTex: THREE.Texture,
  skin: AgentSkinId = 'classic_enamel',
): AgentEntityHandle {
  const colorDef = AGENT_COLORS[agentId];
  const group = new THREE.Group();
  group.scale.setScalar(1.22);
  addContactShadow(group, shadowTex, 0.56, 0.54);

  const bodyRoot = new THREE.Group();
  group.add(bodyRoot);

  // Skin-driven PBR finishes while keeping each Agent's color identity unmistakable
  const baseColor =
    skin === 'gold_bullion'
      ? 0xd8a84a
      : skin === 'stealth_obsidian'
        ? 0x161a22
        : skin === 'tuxedo_noir'
          ? 0xf4efe4
          : 0xd4a446;

  const coatColor =
    skin === 'stealth_obsidian'
      ? 0x1e2430
      : skin === 'tuxedo_noir'
        ? 0x14171e
        : skin === 'gold_bullion'
          ? 0xc99638
          : colorDef.coatNum;

  const coatMetalness =
    skin === 'gold_bullion' ? 0.88 : skin === 'stealth_obsidian' ? 0.38 : 0.16;
  const coatRoughness =
    skin === 'gold_bullion' ? 0.18 : skin === 'tuxedo_noir' ? 0.34 : 0.46;

  const baseMat = new THREE.MeshPhysicalMaterial({
    color: baseColor,
    roughness: 0.18,
    metalness: 0.88,
    clearcoat: 0.45,
    clearcoatRoughness: 0.18,
  });
  const coatMat = new THREE.MeshPhysicalMaterial({
    color: coatColor,
    roughness: coatRoughness,
    metalness: coatMetalness,
    clearcoat: skin === 'classic_enamel' ? 0.6 : 0.3,
    clearcoatRoughness: 0.2,
  });
  const accentMat = new THREE.MeshPhysicalMaterial({
    color: colorDef.accentNum,
    roughness: 0.22,
    metalness: 0.3,
    emissive: colorDef.accentNum,
    emissiveIntensity: 0.3,
    clearcoat: 0.55,
    clearcoatRoughness: 0.18,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: skin === 'gold_bullion' ? 0xeac76d : 0xe9cca8,
    roughness: skin === 'gold_bullion' ? 0.2 : 0.52,
    metalness: skin === 'gold_bullion' ? 0.82 : 0.04,
  });
  const hatMat = new THREE.MeshPhysicalMaterial({
    color:
      skin === 'classic_enamel'
        ? 0x171b22
        : skin === 'tuxedo_noir'
          ? 0xf6f2e8
          : coatColor,
    roughness: 0.32,
    metalness: skin === 'gold_bullion' ? 0.86 : 0.24,
    clearcoat: 0.35,
  });
  const brassMat = new THREE.MeshPhysicalMaterial({
    color: 0xd9ad4e,
    roughness: 0.16,
    metalness: 0.94,
    clearcoat: 0.4,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x14171d,
    roughness: 0.32,
    metalness: 0.65,
  });

  // 1. Stepped weighted pedestal base
  const baseLower = new THREE.Mesh(
    new THREE.CylinderGeometry(0.39, 0.44, 0.1, 22),
    baseMat,
  );
  baseLower.position.y = 0.05;
  baseLower.castShadow = true;
  baseLower.receiveShadow = true;
  bodyRoot.add(baseLower);

  const baseUpper = new THREE.Mesh(
    new THREE.CylinderGeometry(0.33, 0.38, 0.07, 22),
    darkMetalMat,
  );
  baseUpper.position.y = 0.135;
  bodyRoot.add(baseUpper);

  // 2. High-contrast Agent identity ring around pedestal
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.39, 0.052, 10, 26),
    accentMat,
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.145;
  bodyRoot.add(ring);

  // 3. Tailored Spy Trenchcoat silhouette via LatheGeometry
  const coatProfile = [
    new THREE.Vector2(0.0, 0.16),
    new THREE.Vector2(0.32, 0.16),
    new THREE.Vector2(0.28, 0.42),
    new THREE.Vector2(0.21, 0.66),
    new THREE.Vector2(0.27, 0.96),
    new THREE.Vector2(0.16, 1.07),
    new THREE.Vector2(0.0, 1.07),
  ];
  const coat = new THREE.Mesh(new THREE.LatheGeometry(coatProfile, 20), coatMat);
  coat.castShadow = true;
  coat.receiveShadow = true;
  bodyRoot.add(coat);

  // 4. Trenchcoat belt & brass buckle
  const belt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.228, 0.236, 0.075, 18),
    darkMetalMat,
  );
  belt.position.y = 0.64;
  bodyRoot.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.085, 0.06), brassMat);
  buckle.position.set(0, 0.64, 0.225);
  bodyRoot.add(buckle);

  // 5. Color-coded espionage scarf / popped collar
  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.195, 0.26, 0.14, 18),
    accentMat,
  );
  collar.position.y = 1.04;
  bodyRoot.add(collar);

  // 6. Sculpted miniature spy briefcase carried at the right hip
  const briefcase = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.22, 0.28),
    darkMetalMat,
  );
  briefcase.position.set(0.31, 0.48, 0.02);
  briefcase.rotation.z = -0.14;
  briefcase.castShadow = true;
  bodyRoot.add(briefcase);

  const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.035, 0.09), brassMat);
  clasp.position.set(0.31, 0.56, 0.02);
  bodyRoot.add(clasp);

  // 7. Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.185, 18, 14), skinMat);
  head.position.y = 1.25;
  head.castShadow = true;
  bodyRoot.add(head);

  // 8. Signature silhouette headgear & eyepiece per Agent
  if (colorDef.silhouette === 'goggles') {
    // Agent Yellow: Sleek cap + gleaming brass aviator goggles
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.195, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), hatMat);
    cap.position.y = 1.27;
    bodyRoot.add(cap);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.03, 0.16), accentMat);
    visor.position.set(0, 1.32, 0.15);
    visor.rotation.x = 0.15;
    bodyRoot.add(visor);

    const lensMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.65,
      roughness: 0.1,
      metalness: 0.7,
    });
    for (const gx of [-0.075, 0.075]) {
      const goggleRim = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.015, 8, 14), brassMat);
      goggleRim.position.set(gx, 1.37, 0.165);
      bodyRoot.add(goggleRim);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.045, 12), lensMat);
      lens.position.set(gx, 1.37, 0.172);
      bodyRoot.add(lens);
    }
  } else if (colorDef.silhouette === 'beret') {
    // Agent Red: Jaunty tilted espionage beret + gold insignia pin
    const beret = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.11, 18), accentMat);
    beret.position.set(-0.04, 1.4, 0.0);
    beret.rotation.z = 0.24;
    beret.rotation.x = 0.08;
    bodyRoot.add(beret);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.06, 6), accentMat);
    stem.position.set(-0.06, 1.47, 0);
    bodyRoot.add(stem);

    const pin = new THREE.Mesh(new THREE.OctahedronGeometry(0.038), brassMat);
    pin.position.set(0.09, 1.39, 0.175);
    bodyRoot.add(pin);
  } else if (colorDef.silhouette === 'monocle') {
    // Agent Green: Homburg hat + gleaming brass monocle
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.31, 0.04, 18), hatMat);
    brim.position.set(0, 1.37, 0.01);
    bodyRoot.add(brim);

    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.2, 16), hatMat);
    crown.position.set(0, 1.48, 0.0);
    bodyRoot.add(crown);

    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.192, 0.198, 0.055, 16), accentMat);
    band.position.set(0, 1.41, 0.0);
    bodyRoot.add(band);

    const monocleRim = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 8, 16), brassMat);
    monocleRim.position.set(0.075, 1.27, 0.18);
    bodyRoot.add(monocleRim);
  } else {
    // Agent Blue: Iconic Spy-Fi Fedora with vibrant color-coded band + dark shades
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.36, 0.045, 20), hatMat);
    brim.position.set(0, 1.36, 0.02);
    brim.rotation.x = 0.12;
    bodyRoot.add(brim);

    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.208, 0.19, 16), hatMat);
    crown.position.set(0, 1.46, 0.0);
    crown.rotation.x = 0.08;
    bodyRoot.add(crown);

    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.204, 0.214, 0.055, 18), accentMat);
    band.position.set(0, 1.4, 0.0);
    bodyRoot.add(band);

    const shades = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.055, 0.06), darkMetalMat);
    shades.position.set(0, 1.27, 0.165);
    bodyRoot.add(shades);
  }

  // 9. Active turn indicator halo, rotating notched compass ticks & additive ground aura
  const activeHalo = new THREE.Mesh(
    new THREE.RingGeometry(0.49, 0.62, 32),
    new THREE.MeshBasicMaterial({
      color: colorDef.accentNum,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    }),
  );
  activeHalo.rotation.x = -Math.PI / 2;
  activeHalo.position.y = 0.042;
  activeHalo.name = 'activeHalo';
  activeHalo.visible = false;
  group.add(activeHalo);

  const activeOuterRing = new THREE.Group();
  activeOuterRing.position.y = 0.046;
  activeOuterRing.visible = false;
  const tickMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
  });
  for (let i = 0; i < 4; i++) {
    const arc = new THREE.Mesh(
      new THREE.RingGeometry(0.67, 0.74, 10, 1, i * (Math.PI / 2) + 0.2, Math.PI * 0.28),
      tickMat,
    );
    arc.rotation.x = -Math.PI / 2;
    activeOuterRing.add(arc);
  }
  group.add(activeOuterRing);

  const activeGlow = createFloorGlowDisc(glowTex, 0.98, colorDef.accentNum, 0.5);
  activeGlow.visible = false;
  group.add(activeGlow);

  return {
    id: agentId,
    group,
    bodyRoot,
    activeHalo,
    activeOuterRing,
    activeGlow,
    accentHex: colorDef.accentNum,
  };
}

/** Updates active agent idle breathing, aura pulsing, and rotating compass halo. */
export function animateAgentEntity(
  handle: AgentEntityHandle,
  isActive: boolean,
  elapsed: number,
  indexOffset: number,
): void {
  handle.activeHalo.visible = isActive;
  handle.activeOuterRing.visible = isActive;
  handle.activeGlow.visible = isActive;

  if (isActive) {
    const pulse = 1 + Math.sin(elapsed * 4.2) * 0.08;
    handle.activeHalo.scale.set(pulse, pulse, 1);
    handle.activeOuterRing.rotation.y = elapsed * 1.15;
    handle.activeGlow.scale.setScalar(1 + Math.sin(elapsed * 3.4) * 0.12);
    handle.bodyRoot.position.y = Math.sin(elapsed * 3.0) * 0.035;
  } else {
    handle.bodyRoot.position.y = Math.sin(elapsed * 1.6 + indexOffset) * 0.012;
  }
}
