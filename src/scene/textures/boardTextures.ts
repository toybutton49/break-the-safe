/**
 * ============================================================================
 * BOARD FLOOR PLAQUES, PATROL ARROWS & ARCHITECTURAL SIGNAGE TEXTURES
 * ============================================================================
 * High-contrast 512x512 screen-printed room plaques, razor-sharp Guard/Dog
 * corridor arrows, Out-of-Jail safe-zone stripes, and high-visibility tile art.
 */

import * as THREE from 'three';
import { configureSharpTexture } from './commonTextures';

/** High-DPI 512x512 Room Floor Plaque texture with crisp high-contrast lettering. */
export function createRoomTileTexture(
  title: string,
  subtitle: string,
  bgHex: string,
  borderHex: string,
  maxAnisotropy: number,
  icon?: 'lock' | 'hatch' | 'vault' | 'bars' | 'guard' | 'dog',
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, size, size);

  // Soft studio depth shading toward room perimeter
  const vig = ctx.createRadialGradient(size / 2, size / 2, 50, size / 2, size / 2, size * 0.65);
  vig.addColorStop(0, 'rgba(255,255,255,0.06)');
  vig.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, size, size);

  // Subtle architectural tile grid
  ctx.strokeStyle = 'rgba(255,255,255,0.075)';
  ctx.lineWidth = 3;
  for (let i = 64; i < size; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 28);
    ctx.lineTo(i, size - 28);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(28, i);
    ctx.lineTo(size - 28, i);
    ctx.stroke();
  }

  // Bold screen-printed room frame + inner architectural hairline
  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 30;
  ctx.strokeRect(18, 18, size - 36, size - 36);
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 4;
  ctx.strokeRect(42, 42, size - 84, size - 84);

  if (icon === 'lock') {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.arc(256, 144, 40, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = borderHex;
    ctx.fillRect(204, 150, 104, 78);
    ctx.fillStyle = '#14171c';
    ctx.beginPath();
    ctx.arc(256, 184, 12, 0, Math.PI * 2);
    ctx.fill();
  } else if (icon === 'hatch') {
    ctx.fillStyle = '#d93829';
    ctx.fillRect(186, 100, 140, 122);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 10;
    ctx.strokeRect(196, 110, 120, 102);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(276, 152, 24, 14);
  } else if (icon === 'vault') {
    ctx.strokeStyle = borderHex;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(256, 150, 58, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 72px "Barlow Condensed", "Arial Narrow", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', 256, 154);
  }

  // Crisp oversized screen-printed title + high-contrast subtitle
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.72)';
  ctx.lineWidth = 12;
  ctx.font = '900 74px "Barlow Condensed", "Arial Narrow", sans-serif';
  const titleY = icon ? 310 : 210;
  ctx.strokeText(title, size / 2, titleY);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(title, size / 2, titleY);

  // Use high-luminance subtitle ink so dark rooms stay effortless to read
  const subFill =
    icon === 'vault'
      ? '#ff8577'
      : icon === 'lock'
        ? '#fde047'
        : icon === 'hatch'
          ? '#86efac'
          : '#f8fafc';
  ctx.font = '800 50px "Barlow Condensed", "Arial Narrow", sans-serif';
  const subY = icon ? 392 : 302;
  ctx.strokeText(subtitle, size / 2, subY);
  ctx.fillStyle = subFill;
  ctx.fillText(subtitle, size / 2, subY);

  return configureSharpTexture(new THREE.CanvasTexture(canvas), maxAnisotropy);
}

/** Iconic high-contrast diagonal striped Out of Jail safe space texture. */
export function createOutOfJailTileTexture(
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#181b20';
  ctx.fillRect(0, 0, size, size);

  ctx.save();
  ctx.strokeStyle = '#f6f2e8';
  ctx.lineWidth = 46;
  for (let i = -size; i < size * 2; i += 104) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = '#15803d';
  ctx.lineWidth = 26;
  ctx.strokeRect(16, 16, size - 32, size - 32);

  ctx.fillStyle = '#12151a';
  ctx.fillRect(34, 168, size - 68, 176);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 8;
  ctx.strokeRect(34, 168, size - 68, 176);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 66px "Barlow Condensed", "Arial Narrow", sans-serif';
  ctx.fillText('OUT OF JAIL', size / 2, 228);
  ctx.fillStyle = '#4ade80';
  ctx.font = '800 44px "Barlow Condensed", "Arial Narrow", sans-serif';
  ctx.fillText('SAFE ZONE', size / 2, 300);

  return configureSharpTexture(new THREE.CanvasTexture(canvas), maxAnisotropy);
}

/**
 * High-DPI 512x512 corridor tile texture with razor-sharp directional patrol chevrons.
 * Guard arrows render in bright Signal Vermilion (#e03124).
 * Dog arrows render in deep Burgundy Crimson (#7c1030) with an inner ivory notch.
 */
export function createCorridorArrowTexture(
  baseHex: number,
  guardDir: [number, number] | undefined,
  dogDir: [number, number] | undefined,
  maxAnisotropy: number,
  awakeLabel?: string,
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const GUARD_RED = '#e03124';
  const DOG_CRIMSON = '#7c1030';

  const baseColor = new THREE.Color(baseHex);
  ctx.fillStyle = awakeLabel
    ? awakeLabel.startsWith('GUARD')
      ? '#facc15'
      : '#f9a8d4'
    : `#${baseColor.getHexString()}`;
  ctx.fillRect(0, 0, size, size);

  // Subtle stone tile depth gradient & micro-bevel
  const tileGrad = ctx.createLinearGradient(0, 0, size, size);
  tileGrad.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
  tileGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.0)');
  tileGrad.addColorStop(1, 'rgba(15, 20, 28, 0.12)');
  ctx.fillStyle = tileGrad;
  ctx.fillRect(0, 0, size, size);

  // Subtle terrazzo mineral flecks on non-awake stone corridor tiles
  if (!awakeLabel) {
    let seed = (baseHex ^ 0x5f37) & 0xffff;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 90; i++) {
      const fx = 28 + rand() * (size - 56);
      const fy = 28 + rand() * (size - 56);
      const fr = 1.6 + rand() * 3.2;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(24,27,32,0.08)';
      ctx.beginPath();
      ctx.arc(fx, fy, fr, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Subtle architectural bevel inset (bright top/left rim, dark bottom/right rim)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(24, size - 24);
  ctx.lineTo(24, 24);
  ctx.lineTo(size - 24, 24);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(24, 27, 32, 0.22)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(size - 24, 24);
  ctx.lineTo(size - 24, size - 24);
  ctx.lineTo(24, size - 24);
  ctx.stroke();

  // Crisp architectural inked tile grout border
  ctx.strokeStyle = awakeLabel ? '#14171c' : 'rgba(24, 27, 32, 0.42)';
  ctx.lineWidth = awakeLabel ? 26 : 12;
  ctx.strokeRect(10, 10, size - 20, size - 20);

  const drawSharpArrow = (
    cx: number,
    cy: number,
    dx: number,
    dz: number,
    fillColor: string,
    scale = 1,
    isDog = false,
  ) => {
    const angle = Math.atan2(dz, dx);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.scale(scale, scale);

    // Subtle recessed enamel contact shadow
    ctx.save();
    ctx.translate(5, 6);
    ctx.fillStyle = 'rgba(18, 20, 26, 0.24)';
    ctx.beginPath();
    ctx.moveTo(118, 0);
    ctx.lineTo(14, -74);
    ctx.lineTo(14, -30);
    ctx.lineTo(-108, -30);
    ctx.lineTo(-108, 30);
    ctx.lineTo(14, 30);
    ctx.lineTo(14, 74);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = fillColor;
    ctx.beginPath();
    ctx.moveTo(118, 0);
    ctx.lineTo(14, -74);
    ctx.lineTo(14, -30);
    ctx.lineTo(-108, -30);
    ctx.lineTo(-108, 30);
    ctx.lineTo(14, 30);
    ctx.lineTo(14, 74);
    ctx.closePath();
    ctx.fill();

    // Crisp specular center highlight stripe
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-92, -14);
    ctx.lineTo(26, -14);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(24, 27, 32, 0.72)';
    ctx.lineWidth = 7;
    ctx.stroke();

    if (isDog) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-44, 0, 15, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  };

  if (awakeLabel) {
    const isGuard = awakeLabel.startsWith('GUARD');
    ctx.fillStyle = '#111318';
    ctx.font = '900 94px "Barlow Condensed", "Arial Narrow", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const parts = awakeLabel.split(' ');
    ctx.fillText(parts[0] ?? awakeLabel, size / 2, 128);
    ctx.fillText(parts[1] ?? 'AWAKE', size / 2, 224);
    if (guardDir) {
      drawSharpArrow(size / 2, 368, guardDir[0], guardDir[1], GUARD_RED, 0.86, false);
    } else if (dogDir) {
      drawSharpArrow(
        size / 2,
        368,
        dogDir[0],
        dogDir[1],
        isGuard ? GUARD_RED : DOG_CRIMSON,
        0.86,
        !isGuard,
      );
    }
  } else if (guardDir && dogDir) {
    const sameDir = guardDir[0] === dogDir[0] && guardDir[1] === dogDir[1];
    if (sameDir) {
      drawSharpArrow(size / 2, size / 2, guardDir[0], guardDir[1], GUARD_RED, 0.92, false);
    } else {
      const isVertical = Math.abs(guardDir[1]) > Math.abs(guardDir[0]);
      if (isVertical) {
        drawSharpArrow(150, size / 2, guardDir[0], guardDir[1], GUARD_RED, 0.62, false);
        drawSharpArrow(362, size / 2, dogDir[0], dogDir[1], DOG_CRIMSON, 0.62, true);
      } else {
        drawSharpArrow(size / 2, 150, guardDir[0], guardDir[1], GUARD_RED, 0.62, false);
        drawSharpArrow(size / 2, 362, dogDir[0], dogDir[1], DOG_CRIMSON, 0.62, true);
      }
    }
  } else if (guardDir) {
    drawSharpArrow(size / 2, size / 2, guardDir[0], guardDir[1], GUARD_RED, 1.04, false);
  } else if (dogDir) {
    drawSharpArrow(size / 2, size / 2, dogDir[0], dogDir[1], DOG_CRIMSON, 1.04, true);
  }

  return configureSharpTexture(new THREE.CanvasTexture(canvas), maxAnisotropy);
}
