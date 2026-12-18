/**
 * ============================================================================
 * 3D ASSET: LABORATORY EQUIPMENT (Glowing Specimen Tubes & Bench)
 * ============================================================================
 * Modular perimeter room prop featuring a stainless laboratory bench,
 * illuminated cyan/emerald specimen cylinders, beaker rack, and brass microscope.
 */

import * as THREE from 'three';

export interface AnimatedAssetHandle {
  group: THREE.Group;
  animate?: (dt: number, elapsed: number) => void;
}

export function createLabEquipmentAsset(): AnimatedAssetHandle {
  const group = new THREE.Group();

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x3a4350,
    roughness: 0.32,
    metalness: 0.78,
  });
  const counterMat = new THREE.MeshStandardMaterial({
    color: 0xdbe2ea,
    roughness: 0.36,
    metalness: 0.2,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a446,
    roughness: 0.22,
    metalness: 0.88,
  });
  const cyanFluidMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 1.35,
    roughness: 0.16,
  });
  const greenFluidMat = new THREE.MeshStandardMaterial({
    color: 0x4ade80,
    emissive: 0x16a34a,
    emissiveIntensity: 1.35,
    roughness: 0.16,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.4,
    roughness: 0.08,
    clearcoat: 1.0,
    depthWrite: false,
  });

  // Lab counter cabinet
  const cabinet = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.44, 0.38), steelMat);
  cabinet.position.set(0, 0.22, 0);
  cabinet.castShadow = true;
  cabinet.receiveShadow = true;
  group.add(cabinet);

  const counter = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.06, 0.42), counterMat);
  counter.position.set(0, 0.47, 0);
  group.add(counter);

  // Twin glowing cryo/specimen cylinders
  const fluids = [cyanFluidMat, greenFluidMat];
  const tubeOffsets = [-0.46, -0.14];
  const fluidMeshes: THREE.Mesh[] = [];

  for (let i = 0; i < 2; i++) {
    const x = tubeOffsets[i];
    const capBot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.05, 14), brassMat);
    capBot.position.set(x, 0.525, 0);
    group.add(capBot);

    const fluid = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.4, 12), fluids[i]);
    fluid.position.set(x, 0.74, 0);
    group.add(fluid);
    fluidMeshes.push(fluid);

    const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.46, 14), glassMat);
    shell.position.set(x, 0.76, 0);
    group.add(shell);

    const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 14), brassMat);
    capTop.position.set(x, 1.01, 0);
    group.add(capTop);
  }

  // Test tube rack with miniature vials
  const rack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.12), brassMat);
  rack.position.set(0.22, 0.56, 0.03);
  group.add(rack);
  for (let i = 0; i < 3; i++) {
    const vial = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.22, 8),
      i === 1 ? greenFluidMat : cyanFluidMat,
    );
    vial.position.set(0.13 + i * 0.09, 0.65, 0.03);
    group.add(vial);
  }

  // Brass spy microscope on right end
  const scopeBase = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.18), steelMat);
  scopeBase.position.set(0.54, 0.52, 0.02);
  group.add(scopeBase);
  const scopeArm = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.26, 8), brassMat);
  scopeArm.position.set(0.54, 0.66, -0.02);
  scopeArm.rotation.x = 0.22;
  group.add(scopeArm);
  const scopeTube = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.026, 0.24, 10), steelMat);
  scopeTube.position.set(0.54, 0.76, 0.04);
  scopeTube.rotation.x = -0.35;
  group.add(scopeTube);

  return {
    group,
    animate: (_dt, elapsed) => {
      cyanFluidMat.emissiveIntensity = 1.15 + Math.sin(elapsed * 2.8) * 0.35;
      greenFluidMat.emissiveIntensity = 1.15 + Math.cos(elapsed * 2.4) * 0.35;
      fluidMeshes[0].scale.y = 0.96 + Math.sin(elapsed * 3.1) * 0.04;
      fluidMeshes[1].scale.y = 0.96 + Math.cos(elapsed * 2.7) * 0.04;
    },
  };
}
