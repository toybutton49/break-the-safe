/**
 * ============================================================================
 * LIVE MECHANICAL SAFE LED COUNTDOWN TEXTURE
 * ============================================================================
 * Dynamically paints the illuminated LED timer panel mounted on the front face
 * of the 3D central Vault Safe with ultra-crisp oversized numerals and 4 key bars.
 */

import * as THREE from 'three';
import { configureSharpTexture } from './commonTextures';

export interface SafeTimerDisplay {
  texture: THREE.CanvasTexture;
  update: (seconds: number, keysFound: number, cracked: boolean) => void;
}

export function createSafeTimerDisplay(maxAnisotropy: number): SafeTimerDisplay {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const texture = configureSharpTexture(new THREE.CanvasTexture(canvas), maxAnisotropy);

  let lastKey = '';

  const update = (seconds: number, keysFound: number, cracked: boolean) => {
    const secs = Math.max(0, Math.floor(seconds));
    const key = `${secs}|${keysFound}|${cracked}`;
    if (key === lastKey) return;
    lastKey = key;

    const mm = String(Math.floor(secs / 60)).padStart(2, '0');
    const ss = String(secs % 60).padStart(2, '0');
    const urgent = !cracked && secs < 120;

    // Deep high-contrast LED housing background
    ctx.fillStyle = cracked ? '#0b2217' : urgent ? '#240b0b' : '#0f1218';
    ctx.fillRect(0, 0, 512, 256);

    // Crisp outer LED bezel frame
    const accent = cracked ? '#22c55e' : urgent ? '#ff4438' : '#facc15';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 12;
    ctx.strokeRect(10, 10, 492, 236);

    // Header label
    ctx.fillStyle = '#e5e0d4';
    ctx.font = '800 30px "Barlow Condensed", "Arial Narrow", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(cracked ? 'VAULT DISARMED' : 'SAFE COUNTDOWN', 256, 46);

    // Razor-sharp oversized digital timer readout
    ctx.save();
    ctx.shadowColor = accent;
    ctx.shadowBlur = 10;
    ctx.fillStyle = cracked ? '#4ade80' : urgent ? '#ff5f52' : '#ffffff';
    ctx.font = '800 124px "IBM Plex Mono", ui-monospace, monospace';
    ctx.fillText(cracked ? 'OPEN' : `${mm}:${ss}`, 256, 134);
    ctx.restore();

    // 4 Illuminated Key Recovery Bars
    const barW = 82;
    const gap = 18;
    const startX = (512 - (barW * 4 + gap * 3)) / 2;
    for (let i = 0; i < 4; i++) {
      const lit = i < keysFound;
      ctx.fillStyle = lit ? (cracked ? '#22c55e' : '#facc15') : '#232833';
      ctx.fillRect(startX + i * (barW + gap), 198, barW, 24);
      ctx.strokeStyle = lit ? '#ffffff' : '#737a87';
      ctx.lineWidth = 3;
      ctx.strokeRect(startX + i * (barW + gap), 198, barW, 24);
    }

    texture.needsUpdate = true;
  };

  update(1800, 0, false);
  return { texture, update };
}
