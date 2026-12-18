/**
 * ============================================================================
 * 3D ASSET: MAINFRAME SERVER RACK & SPY CRT CONSOLE
 * ============================================================================
 * Vintage 1960s Spy-Fi computer mainframe with twin spinning tape reels,
 * blinking amber/green telemetry LEDs, and a glowing phosphor CRT terminal.
 */

import * as THREE from 'three';
import { AnimatedAssetHandle } from './LabEquipmentAsset';

export function createServerRackAsset(): AnimatedAssetHandle {
  const group = new THREE.Group();

  const chassisMat = new THREE.MeshStandardMaterial({
    color: 0x1d232d,
    roughness: 0.42,
    metalness: 0.68,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.3,
    metalness: 0.8,
  });
  const screenMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x16a34a,
    emissiveIntensity: 1.5,
    roughness: 0.14,
  });
  const ledAmberMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.6,
    roughness: 0.2,
  });
  const ledRedMat = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: 0xd93829,
    emissiveIntensity: 1.6,
    roughness: 0.2,
  });

  // Left tall reel-to-reel mainframe cabinet
  const rack = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.06, 0.36), chassisMat);
  rack.position.set(-0.38, 0.53, 0);
  rack.castShadow = true;
  rack.receiveShadow = true;
  group.add(rack);

  const rackFace = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.96, 0.04), trimMat);
  rackFace.position.set(-0.38, 0.54, 0.17);
  group.add(rackFace);

  // Twin rotating magnetic tape reels
  const reels: THREE.Mesh[] = [];
  for (const rx of [-0.52, -0.24]) {
    const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 14), chassisMat);
    reel.rotation.x = Math.PI / 2;
    reel.position.set(rx, 0.82, 0.2);
    group.add(reel);
    const hub = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.025, 0.05), ledAmberMat);
    reel.add(hub);
    reels.push(reel);
  }

  // Blinking telemetry LED bank
  for (let i = 0; i < 4; i++) {
    const led = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.045, 0.04),
      i % 2 === 0 ? ledAmberMat : ledRedMat,
    );
    led.position.set(-0.54 + i * 0.11, 0.58, 0.2);
    group.add(led);
  }

  // Right angled spy operator console & glowing green CRT monitor
  const desk = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.44, 0.38), chassisMat);
  desk.position.set(0.38, 0.22, 0);
  desk.castShadow = true;
  group.add(desk);

  const crtBody = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.42, 0.3), chassisMat);
  crtBody.position.set(0.38, 0.65, -0.02);
  crtBody.castShadow = true;
  group.add(crtBody);

  const crtScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.3), screenMat);
  crtScreen.position.set(0.38, 0.66, 0.135);
  group.add(crtScreen);

  const keyboard = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.04, 0.16), trimMat);
  keyboard.position.set(0.38, 0.46, 0.1);
  keyboard.rotation.x = 0.18;
  group.add(keyboard);

  return {
    group,
    animate: (dt, elapsed) => {
      reels[0].rotation.y += dt * 1.9;
      reels[1].rotation.y -= dt * 1.5;
      ledAmberMat.emissiveIntensity = 1.0 + Math.abs(Math.sin(elapsed * 4.5)) * 1.1;
      ledRedMat.emissiveIntensity = 1.0 + Math.abs(Math.cos(elapsed * 3.8)) * 1.1;
      screenMat.emissiveIntensity = 1.3 + Math.sin(elapsed * 6.0) * 0.18;
    },
  };
}
