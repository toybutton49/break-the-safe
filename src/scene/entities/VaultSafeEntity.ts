/**
 * ============================================================================
 * 3D ENTITY: CENTRAL MECHANICAL VAULT SAFE (Hero Centerpiece)
 * ============================================================================
 * 14-part hero mechanical centerpiece placed in Start / Finish:
 *  - Stepped octagonal iron plinth & riveted brushed-steel armored drum
 *  - Heavy vault door hinges, locking bolts & chamfered brass collar
 *  - Dynamic emissive status halo (amber -> urgent crimson -> emerald cracked)
 *  - 6-spoke machined brass wheel with upright spinner handles
 *  - 4 chamfered keyhole escutcheons with physical 3D ornate golden keys
 *    that smoothly drop into place as keys are recovered
 *  - Angled front LED Countdown Display with protective recessed bezel
 *  - Additive tabletop glow aura reacting to Safe tension state
 */

import * as THREE from 'three';
import { SafeTimerDisplay } from '../textures/safeDisplayTexture';
import { addContactShadow, createFloorGlowDisc } from './shared';

export interface VaultSafeHandle {
  group: THREE.Group;
  wheel: THREE.Group;
  keys: THREE.Group[];
  keyLedMats: THREE.MeshStandardMaterial[];
  keyAnimProgress: number[];
  statusRingMat: THREE.MeshStandardMaterial;
  ambientGlow: THREE.Mesh;
}

export function createVaultSafeEntity(
  timerDisplay: SafeTimerDisplay,
  shadowTex: THREE.Texture,
  glowTex: THREE.Texture,
  brushedBumpTex: THREE.Texture,
  brassHex: number,
): VaultSafeHandle {
  const group = new THREE.Group();
  group.scale.setScalar(1.22);
  addContactShadow(group, shadowTex, 1.92, 0.58);

  const ambientGlow = createFloorGlowDisc(glowTex, 2.55, 0xf5b841, 0.28);
  group.add(ambientGlow);

  const steelMat = new THREE.MeshPhysicalMaterial({
    color: 0x26303d,
    roughness: 0.36,
    metalness: 0.78,
    bumpMap: brushedBumpTex,
    bumpScale: 0.008,
    clearcoat: 0.22,
  });
  const darkIronMat = new THREE.MeshStandardMaterial({
    color: 0x131821,
    roughness: 0.58,
    metalness: 0.52,
  });
  const brassMat = new THREE.MeshPhysicalMaterial({
    color: brassHex,
    roughness: 0.16,
    metalness: 0.94,
    bumpMap: brushedBumpTex,
    bumpScale: 0.005,
    clearcoat: 0.45,
    clearcoatRoughness: 0.18,
  });
  const goldKeyMat = new THREE.MeshPhysicalMaterial({
    color: 0xffd557,
    roughness: 0.12,
    metalness: 0.96,
    emissive: 0x704a06,
    emissiveIntensity: 0.52,
    clearcoat: 0.55,
  });

  // 1. Heavy octagonal stepped plinth base
  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(1.46, 1.64, 0.34, 8),
    darkIronMat,
  );
  plinth.position.y = 0.17;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  const baseTrim = new THREE.Mesh(
    new THREE.TorusGeometry(1.5, 0.045, 8, 8),
    brassMat,
  );
  baseTrim.rotation.x = Math.PI / 2;
  baseTrim.rotation.z = Math.PI / 8;
  baseTrim.position.y = 0.34;
  group.add(baseTrim);

  // 2. Main armored octagonal vault drum
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(1.22, 1.32, 0.78, 8),
    steelMat,
  );
  body.position.y = 0.72;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // 3. 8 heavy armored corner locking bolts & vertical hinge pins around the drum
  const boltGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.7, 10);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const bolt = new THREE.Mesh(boltGeo, darkIronMat);
    bolt.position.set(Math.cos(a) * 1.24, 0.72, Math.sin(a) * 1.24);
    group.add(bolt);
    const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), brassMat);
    rivet.position.set(Math.cos(a) * 1.24, 1.07, Math.sin(a) * 1.24);
    group.add(rivet);
  }

  // 4. Machined brass collar ring
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(1.19, 0.085, 14, 36),
    brassMat,
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.12;
  group.add(collar);

  // 5. Emissive status ring (amber -> urgent crimson -> emerald when cracked)
  const statusRingMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.15,
    roughness: 0.2,
    metalness: 0.25,
  });
  const statusRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.04, 0.04, 10, 36),
    statusRingMat,
  );
  statusRing.rotation.x = Math.PI / 2;
  statusRing.position.y = 1.15;
  group.add(statusRing);

  // 6. Recessed top vault door plate
  const topPlate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.98, 1.0, 0.12, 24),
    darkIronMat,
  );
  topPlate.position.y = 1.13;
  group.add(topPlate);

  // 7. Rotating Brass Locking Wheel (6 spokes + rim + central dial + vertical grips)
  const wheel = new THREE.Group();
  wheel.position.y = 1.38;
  const wheelRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.55, 0.068, 14, 32),
    brassMat,
  );
  wheelRim.rotation.x = Math.PI / 2;
  wheelRim.castShadow = true;
  wheel.add(wheelRim);

  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.17, 0.2, 0.3, 18),
    brassMat,
  );
  hub.position.y = -0.06;
  wheel.add(hub);

  const dialCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.13, 0.05, 18),
    darkIronMat,
  );
  dialCap.position.y = 0.11;
  wheel.add(dialCap);

  const spokeGeo = new THREE.CylinderGeometry(0.032, 0.032, 1.06, 8);
  const gripGeo = new THREE.CylinderGeometry(0.038, 0.03, 0.14, 10);
  for (let i = 0; i < 3; i++) {
    const angle = (i * Math.PI) / 3;
    const spoke = new THREE.Mesh(spokeGeo, brassMat);
    spoke.rotation.z = Math.PI / 2;
    spoke.rotation.y = angle;
    wheel.add(spoke);

    for (const sign of [-1, 1]) {
      const grip = new THREE.Mesh(gripGeo, brassMat);
      grip.position.set(
        Math.cos(angle) * 0.55 * sign,
        0.09,
        -Math.sin(angle) * 0.55 * sign,
      );
      wheel.add(grip);
    }
  }
  group.add(wheel);

  // 8. 4 Keyhole Sockets, Key Lock LEDs & Physical 3D Ornate Golden Keys
  const keys: THREE.Group[] = [];
  const keyLedMats: THREE.MeshStandardMaterial[] = [];
  const keyAnimProgress = [0, 0, 0, 0];
  const keyAngles = [
    Math.PI * 0.25,
    Math.PI * 0.75,
    Math.PI * 1.25,
    Math.PI * 1.75,
  ];
  for (let i = 0; i < 4; i++) {
    const a = keyAngles[i];
    const kx = Math.cos(a) * 0.84;
    const kz = Math.sin(a) * 0.84;

    const socket = new THREE.Mesh(
      new THREE.CylinderGeometry(0.135, 0.155, 0.12, 14),
      brassMat,
    );
    socket.position.set(kx, 1.19, kz);
    group.add(socket);

    // Keyhole Lock Status LED bead (warm amber when locked -> glowing emerald when key inserted)
    const ledMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.9,
      roughness: 0.18,
    });
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), ledMat);
    led.position.set(Math.cos(a) * 1.01, 1.2, Math.sin(a) * 1.01);
    group.add(led);
    keyLedMats.push(ledMat);

    const slot = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.14, 0.11),
      darkIronMat,
    );
    slot.position.set(kx, 1.2, kz);
    slot.rotation.y = -a;
    group.add(slot);

    const keyGroup = new THREE.Group();
    keyGroup.position.set(kx, 1.26, kz);
    keyGroup.rotation.y = -a;

    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 0.36, 8),
      goldKeyMat,
    );
    shaft.position.y = 0.18;
    keyGroup.add(shaft);

    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.08, 0.07), goldKeyMat);
    tooth.position.set(0, 0.09, 0.045);
    keyGroup.add(tooth);

    const bow = new THREE.Mesh(
      new THREE.TorusGeometry(0.115, 0.032, 10, 18),
      goldKeyMat,
    );
    bow.position.y = 0.44;
    keyGroup.add(bow);

    keyGroup.visible = false;
    group.add(keyGroup);
    keys.push(keyGroup);
  }

  // 9. Angled Front Illuminated LED Countdown Panel
  const panelHousing = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 0.58, 0.15),
    darkIronMat,
  );
  panelHousing.position.set(0, 0.78, 1.19);
  panelHousing.rotation.x = -0.45;
  group.add(panelHousing);

  const panelFrame = new THREE.Mesh(
    new THREE.BoxGeometry(1.24, 0.62, 0.06),
    brassMat,
  );
  panelFrame.position.set(0, 0.76, 1.15);
  panelFrame.rotation.x = -0.45;
  group.add(panelFrame);

  const screenMat = new THREE.MeshBasicMaterial({
    map: timerDisplay.texture,
    toneMapped: false,
  });
  const screenPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.49), screenMat);
  screenPlane.position.set(0, 0.815, 1.265);
  screenPlane.rotation.x = -0.45;
  group.add(screenPlane);

  return { group, wheel, keys, keyLedMats, keyAnimProgress, statusRingMat, ambientGlow };
}

/** Updates Safe wheel rotation, key drop-in animations, and pulsing status ring. */
export function animateVaultSafeEntity(
  handle: VaultSafeHandle,
  keysFound: number,
  lowTime: boolean,
  cracked: boolean,
  dt: number,
  elapsed: number,
): void {
  handle.wheel.rotation.y += dt * (cracked ? -3.4 : lowTime ? 0.75 : 0.3);

  const ringHex = cracked ? 0x22c55e : lowTime ? 0xef4444 : 0xf5b841;
  handle.statusRingMat.color.setHex(ringHex);
  handle.statusRingMat.emissive.setHex(ringHex);
  handle.statusRingMat.emissiveIntensity = cracked
    ? 1.65
    : lowTime
      ? 1.15 + Math.sin(elapsed * 8.0) * 0.55
      : 1.0 + Math.sin(elapsed * 2.2) * 0.18;

  const glowMat = handle.ambientGlow.material as THREE.MeshBasicMaterial;
  glowMat.color.setHex(ringHex);
  glowMat.opacity = cracked
    ? 0.45
    : lowTime
      ? 0.25 + Math.abs(Math.sin(elapsed * 4.5)) * 0.22
      : 0.26 + Math.sin(elapsed * 2.0) * 0.05;

  // Smooth drop-in & spin animation whenever a new golden key is inserted + LED lock state
  for (let i = 0; i < 4; i++) {
    const shouldShow = i < keysFound;
    const keyMesh = handle.keys[i];
    const ledMat = handle.keyLedMats[i];
    if (shouldShow) {
      keyMesh.visible = true;
      handle.keyAnimProgress[i] = Math.min(1, handle.keyAnimProgress[i] + dt * 2.4);
      const p = handle.keyAnimProgress[i];
      const ease = 1 - Math.pow(1 - p, 3);
      keyMesh.position.y = 1.26 + (1 - ease) * 0.95;
      keyMesh.rotation.y = -(Math.PI * (0.25 + i * 0.5)) + (1 - ease) * Math.PI * 2;
      if (ledMat) {
        ledMat.color.setHex(0x22c55e);
        ledMat.emissive.setHex(0x16a34a);
        ledMat.emissiveIntensity = 1.9;
      }
    } else {
      keyMesh.visible = false;
      handle.keyAnimProgress[i] = 0;
      if (ledMat) {
        ledMat.color.setHex(lowTime ? 0xef4444 : 0xf59e0b);
        ledMat.emissive.setHex(lowTime ? 0xdc2626 : 0xb45309);
        ledMat.emissiveIntensity = lowTime ? 1.3 : 0.75;
      }
    }
  }
}
