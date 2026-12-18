/**
 * ============================================================================
 * AAA DYNAMIC LIGHTING RIG & ATMOSPHERIC STUDIO MOOD CONTROLLER
 * ============================================================================
 * Manages:
 *  - 3-point studio lighting (shadow-casting warm Key, Hemisphere bounce, cool Rim)
 *  - GPU-only overhead RectAreaLight softboxes (skipped on software WebGL)
 *  - 4 dynamic unshadowed PointLights (strict budget):
 *      1. Vault Safe core glow (amber -> urgent crimson pulse -> emerald cracked)
 *      2. Guard dynamic flashlight pool (tracks officer facing while patrolling)
 *      3. Security Dog crimson-rose optic scanner light
 *      4. Dice Tray Banker's Lamp (warm felt spotlight, flares during dice rolls!)
 *  - Smooth live transition between 'studio' (warm archival tabletop) and
 *    'noir' (dramatic midnight heist chiaroscuro) lighting moods
 *  - Transient event flashes (key found, alarm caught, trap disarmed, safe cracked)
 *  - Subtle floating studio dust motes drifting across the board
 */

import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { BoardMapDef } from '../../game/types';

export type LightingMood = 'studio' | 'noir';

export interface LightingDynamicState {
  safeKeysFound: number;
  safeLowTime: boolean;
  safeCracked: boolean;
  guardAwake: boolean;
  guardPos: THREE.Vector3 | null;
  guardYaw: number;
  guardBeamHex: number;
  dogAwake: boolean;
  dogPos: THREE.Vector3 | null;
  dogScannerHex: number;
  diceTrayPos: THREE.Vector3;
  diceRolling: boolean;
}

const _tmpColorA = new THREE.Color();
const _tmpColorB = new THREE.Color();

export class LightingRig {
  private scene: THREE.Scene;
  private renderer: THREE.WebGLRenderer;
  private isSoftwareGl: boolean;

  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private softboxWarm: THREE.RectAreaLight | null = null;
  private softboxCool: THREE.RectAreaLight | null = null;

  // Strictly capped at 4 active unshadowed PointLights for silky GPU & software WebGL
  private safeLight: THREE.PointLight;
  private guardLight: THREE.PointLight;
  private dogLight: THREE.PointLight;
  private diceTrayLight: THREE.PointLight;

  // Ambient floating dust motes over the tabletop
  private dustPoints: THREE.Points;
  private dustBaseY: Float32Array;
  private dustPhase: Float32Array;
  private dustMat: THREE.PointsMaterial;

  private mood: LightingMood = 'studio';
  private noirBlend = 0; // 0 = studio, 1 = noir
  private outerFloorMat: THREE.MeshStandardMaterial | null = null;

  // Map theme targets
  private studioBg = new THREE.Color(0xddd6c7);
  private studioFog = new THREE.Color(0xddd6c7);
  private studioKeyColor = new THREE.Color(0xfff8ec);
  private studioHemiSky = new THREE.Color(0xf7f2e7);
  private studioHemiGround = new THREE.Color(0x6e6456);

  private readonly noirBg = new THREE.Color(0x090e1a);
  private readonly noirFog = new THREE.Color(0x0b1222);
  private readonly noirKeyColor = new THREE.Color(0x9bc4ff);
  private readonly noirHemiSky = new THREE.Color(0x28416e);
  private readonly noirHemiGround = new THREE.Color(0x0a0e18);

  // Transient dramatic event flash state
  private flashIntensity = 0;
  private flashColor = new THREE.Color(0xfacc15);
  private diceBounceBoost = 0;

  constructor(
    scene: THREE.Scene,
    renderer: THREE.WebGLRenderer,
    glowTex: THREE.Texture,
    isSoftwareGl: boolean,
  ) {
    this.scene = scene;
    this.renderer = renderer;
    this.isSoftwareGl = isSoftwareGl;

    // 1. Hemisphere ambient bounce
    this.hemiLight = new THREE.HemisphereLight(0xf7f2e7, 0x6e6456, 1.05);
    scene.add(this.hemiLight);

    // 2. Primary warm studio Key Light (sole shadow caster, crisp 2048x2048 on GPU)
    this.keyLight = new THREE.DirectionalLight(0xfff8ec, 1.65);
    this.keyLight.position.set(20, 38, 18);
    this.keyLight.castShadow = !isSoftwareGl;
    const shadowRes = isSoftwareGl ? 1024 : 2048;
    this.keyLight.shadow.mapSize.set(shadowRes, shadowRes);
    const frustum = 25.5;
    this.keyLight.shadow.camera.left = -frustum;
    this.keyLight.shadow.camera.right = frustum;
    this.keyLight.shadow.camera.top = frustum;
    this.keyLight.shadow.camera.bottom = -frustum;
    this.keyLight.shadow.camera.near = 6;
    this.keyLight.shadow.camera.far = 92;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.025;
    scene.add(this.keyLight);

    // 3. Cool studio Rim / Back Light for crisp silhouette separation
    this.rimLight = new THREE.DirectionalLight(0xcbe2ff, 0.58);
    this.rimLight.position.set(-20, 18, -22);
    scene.add(this.rimLight);

    // 4. Overhead GPU Softbox RectAreaLights (luxurious specular highlights on brass & lacquer)
    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      this.softboxWarm = new THREE.RectAreaLight(0xfff1d6, 1.4, 24, 16);
      this.softboxWarm.position.set(10, 20, 8);
      this.softboxWarm.lookAt(0, 0, 0);
      scene.add(this.softboxWarm);

      this.softboxCool = new THREE.RectAreaLight(0xc7e0ff, 0.85, 22, 14);
      this.softboxCool.position.set(-14, 18, -12);
      this.softboxCool.lookAt(0, 0, 0);
      scene.add(this.softboxCool);
    }

    // 5. Four Dynamic Practical Tabletop PointLights
    this.safeLight = new THREE.PointLight(0xf5b841, 3.6, 22.0, 1.3);
    this.safeLight.position.set(0, 3.6, 0);
    scene.add(this.safeLight);

    this.guardLight = new THREE.PointLight(0xfff0b3, 0, 15.5, 1.4);
    this.guardLight.position.set(0, 2.0, 0);
    scene.add(this.guardLight);

    this.dogLight = new THREE.PointLight(0xff335c, 0, 13.5, 1.45);
    this.dogLight.position.set(0, 1.6, 0);
    scene.add(this.dogLight);

    this.diceTrayLight = new THREE.PointLight(0xffd275, 4.0, 16.5, 1.35);
    this.diceTrayLight.position.set(19.5, 3.2, 0.8);
    scene.add(this.diceTrayLight);

    // 6. Subtle Floating Golden Studio Dust Motes
    const dustCount = isSoftwareGl ? 36 : 96;
    const positions = new Float32Array(dustCount * 3);
    this.dustBaseY = new Float32Array(dustCount);
    this.dustPhase = new Float32Array(dustCount);

    let seed = 4242;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < dustCount; i++) {
      positions[i * 3] = (rand() - 0.5) * 38;
      const y = 1.6 + rand() * 9.0;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = (rand() - 0.5) * 34;
      this.dustBaseY[i] = y;
      this.dustPhase[i] = rand() * Math.PI * 2;
    }

    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.dustMat = new THREE.PointsMaterial({
      map: glowTex,
      color: 0xffe8b6,
      size: 0.24,
      transparent: true,
      opacity: 0.26,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.dustPoints = new THREE.Points(dustGeo, this.dustMat);
    scene.add(this.dustPoints);
  }

  public getMood(): LightingMood {
    return this.mood;
  }

  public setMood(mood: LightingMood): void {
    this.mood = mood;
  }

  public setOuterFloorMaterial(mat: THREE.MeshStandardMaterial): void {
    this.outerFloorMat = mat;
    this.syncEnvironmentColors();
  }

  public applyMapTheme(mapDef: BoardMapDef): void {
    const t = mapDef.theme;
    this.studioBg.setHex(t.backgroundHex);
    this.studioFog.setHex(t.fogHex);
    this.studioKeyColor.setHex(t.keyLightHex);
    this.studioHemiSky.setHex(t.hemiSkyHex);
    this.studioHemiGround.setHex(t.hemiGroundHex);
    this.syncEnvironmentColors();
  }

  /** Triggers a brief cinematic lighting surge for heist events (key found, caught, cracked). */
  public triggerEventFlash(hexColor: number, peakIntensity = 4.2): void {
    this.flashColor.setHex(hexColor);
    this.flashIntensity = Math.max(this.flashIntensity, peakIntensity);
  }

  /** Brief banker's lamp pulse when physics dice clatter against the tray walls. */
  public triggerDiceBouncePulse(): void {
    this.diceBounceBoost = 2.8;
  }

  private syncEnvironmentColors(): void {
    const k = this.noirBlend;
    if (!(this.scene.background instanceof THREE.Color)) {
      this.scene.background = new THREE.Color();
    }
    this.scene.background.lerpColors(this.studioBg, this.noirBg, k);

    if (this.outerFloorMat) {
      this.outerFloorMat.color.lerpColors(this.studioBg, this.noirBg, k);
    }

    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.color.lerpColors(this.studioFog, this.noirFog, k);
      this.scene.fog.near = THREE.MathUtils.lerp(92, 46, k);
      this.scene.fog.far = THREE.MathUtils.lerp(195, 118, k);
    }

    this.keyLight.color.lerpColors(this.studioKeyColor, this.noirKeyColor, k);
    this.hemiLight.color.lerpColors(this.studioHemiSky, this.noirHemiSky, k);
    this.hemiLight.groundColor.lerpColors(this.studioHemiGround, this.noirHemiGround, k);
  }

  public update(dt: number, elapsed: number, state: LightingDynamicState): void {
    const targetNoir = this.mood === 'noir' ? 1 : 0;
    const damp = 1 - Math.exp(-6.5 * dt);
    if (Math.abs(this.noirBlend - targetNoir) > 0.0005) {
      this.noirBlend = THREE.MathUtils.lerp(this.noirBlend, targetNoir, damp);
    } else {
      this.noirBlend = targetNoir;
    }

    const k = this.noirBlend;
    this.syncEnvironmentColors();

    // Exposure, IBL environment intensity & dramatic Studio vs Noir contrast
    this.scene.environmentIntensity = THREE.MathUtils.lerp(0.74, 0.19, k);
    this.renderer.toneMappingExposure = THREE.MathUtils.lerp(1.08, 0.98, k);
    this.hemiLight.intensity = THREE.MathUtils.lerp(0.9, 0.24, k);
    this.keyLight.intensity = THREE.MathUtils.lerp(1.54, 0.36, k);
    this.rimLight.intensity = THREE.MathUtils.lerp(0.62, 0.94, k);

    if (this.softboxWarm) {
      this.softboxWarm.intensity = THREE.MathUtils.lerp(1.25, 0.16, k);
    }
    if (this.softboxCool) {
      this.softboxCool.intensity = THREE.MathUtils.lerp(0.75, 0.42, k);
    }

    // Decay transient event flashes
    if (this.flashIntensity > 0.01) {
      this.flashIntensity = Math.max(0, this.flashIntensity - dt * 6.5);
    } else {
      this.flashIntensity = 0;
    }
    if (this.diceBounceBoost > 0.01) {
      this.diceBounceBoost = Math.max(0, this.diceBounceBoost - dt * 10.0);
    } else {
      this.diceBounceBoost = 0;
    }

    // 1. Vault Safe Core PointLight
    const safeBaseHex = state.safeCracked
      ? 0x22c55e
      : state.safeLowTime
        ? 0xef4444
        : 0xf5b841;
    _tmpColorA.setHex(safeBaseHex);
    if (this.flashIntensity > 0.1) {
      const flashMix = Math.min(0.85, this.flashIntensity / 4.2);
      _tmpColorA.lerp(this.flashColor, flashMix);
    }
    this.safeLight.color.copy(_tmpColorA);

    const safePulse = state.safeLowTime
      ? Math.sin(elapsed * 8.0) * 2.0
      : Math.sin(elapsed * 2.2) * 0.45;
    const safeMoodBase = THREE.MathUtils.lerp(3.2, 9.8, k);
    const keyBonus = state.safeKeysFound * 0.55;
    this.safeLight.intensity =
      safeMoodBase + keyBonus + safePulse + this.flashIntensity * 1.5;

    // 2. Guard Flashlight Pool PointLight (projects slightly ahead of the Officer)
    if (state.guardAwake && state.guardPos) {
      const sweepYaw = state.guardYaw + Math.sin(elapsed * 1.9) * 0.22;
      const forwardX = Math.sin(sweepYaw) * 2.3;
      const forwardZ = Math.cos(sweepYaw) * 2.3;
      this.guardLight.position.set(
        state.guardPos.x + forwardX,
        1.85,
        state.guardPos.z + forwardZ,
      );
      this.guardLight.color.setHex(state.guardBeamHex);
      this.guardLight.intensity = THREE.MathUtils.lerp(2.6, 8.8, k);
    } else {
      this.guardLight.intensity = 0;
    }

    // 3. Security Dog Crimson Optic Scanner PointLight
    if (state.dogAwake && state.dogPos) {
      this.dogLight.position.set(state.dogPos.x, 1.45, state.dogPos.z);
      this.dogLight.color.setHex(state.dogScannerHex);
      const dogPulse = 0.85 + Math.sin(elapsed * 5.2) * 0.22;
      this.dogLight.intensity = THREE.MathUtils.lerp(2.2, 7.6, k) * dogPulse;
    } else {
      this.dogLight.intensity = 0;
    }

    // 4. Dice Tray Banker's Lamp PointLight
    this.diceTrayLight.position.set(
      state.diceTrayPos.x,
      state.diceTrayPos.y + 3.1,
      state.diceTrayPos.z,
    );
    const rollBoost = state.diceRolling ? 2.4 : 0;
    this.diceTrayLight.intensity =
      THREE.MathUtils.lerp(3.4, 9.2, k) + rollBoost + this.diceBounceBoost;

    // Subtle rim light tint feedback during dramatic flashes
    if (this.flashIntensity > 0.1) {
      _tmpColorB.setHex(0xcbe2ff).lerp(this.flashColor, Math.min(0.6, this.flashIntensity / 4.2));
      this.rimLight.color.copy(_tmpColorB);
    } else {
      this.rimLight.color.setHex(k > 0.5 ? 0x6ba6ff : 0xcbe2ff);
    }

    // Gentle floating golden studio dust motes
    const posAttr = this.dustPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < this.dustBaseY.length; i++) {
      const ph = this.dustPhase[i];
      posAttr.setY(i, this.dustBaseY[i] + Math.sin(elapsed * 0.65 + ph) * 0.35);
    }
    posAttr.needsUpdate = true;
    this.dustPoints.rotation.y = elapsed * 0.018;
    this.dustMat.opacity = THREE.MathUtils.lerp(0.22, 0.42, k);
  }

  public dispose(): void {
    this.dustPoints.geometry.dispose();
    this.dustMat.dispose();
  }
}
