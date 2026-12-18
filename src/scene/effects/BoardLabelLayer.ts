/**
 * ============================================================================
 * CRISP 3D-PROJECTED BOARD LANDMARK & VAULT LABEL LAYER
 * ============================================================================
 * Projects 3D world anchor points onto razor-sharp subpixel-rendered DOM
 * architectural placards directly inside the canvas container (below HUD z-20).
 * Eliminates WebGL sprite mipmap blur and tone-mapping washout so every room
 * name and live Vault status reads cleanly at any zoom level or lighting mood.
 */

import * as THREE from 'three';

export interface BoardLabelSpec {
  id: string;
  title: string;
  subtitle: string;
  accentHex: string;
  worldPos: THREE.Vector3;
  compact?: boolean;
}

interface LabelEntry {
  spec: BoardLabelSpec;
  el: HTMLDivElement;
  accentEl: HTMLDivElement;
  titleEl: HTMLDivElement;
  subEl: HTMLDivElement;
  lastKey: string;
}

const _proj = new THREE.Vector3();

export class BoardLabelLayer {
  private root: HTMLDivElement;
  private entries = new Map<string, LabelEntry>();

  constructor(container: HTMLElement) {
    this.root = document.createElement('div');
    this.root.dataset.testid = 'board-label-layer';
    this.root.style.position = 'absolute';
    this.root.style.inset = '0';
    this.root.style.pointerEvents = 'none';
    this.root.style.overflow = 'hidden';
    this.root.style.zIndex = '1';
    this.root.style.userSelect = 'none';
    container.appendChild(this.root);
  }

  public setLabels(specs: BoardLabelSpec[]): void {
    this.clear();
    for (const spec of specs) {
      const el = document.createElement('div');
      el.style.position = 'absolute';
      el.style.left = '0';
      el.style.top = '0';
      el.style.willChange = 'transform';
      el.style.backgroundColor = '#faf7f0';
      el.style.border = '1.5px solid #14171c';
      el.style.borderRadius = '3px';
      el.style.boxShadow = '0 2px 6px rgba(10, 12, 18, 0.38), 1.5px 1.5px 0 #14171c';
      el.style.padding = spec.compact ? '2px 5px 2px' : '2.5px 6px 2.5px';
      el.style.textAlign = 'center';
      el.style.whiteSpace = 'nowrap';
      el.style.lineHeight = '1.08';
      el.style.overflow = 'hidden';

      const accentEl = document.createElement('div');
      accentEl.style.position = 'absolute';
      accentEl.style.left = '0';
      accentEl.style.right = '0';
      accentEl.style.top = '0';
      accentEl.style.height = '3px';
      accentEl.style.backgroundColor = spec.accentHex;
      el.appendChild(accentEl);

      const titleEl = document.createElement('div');
      titleEl.style.marginTop = '2px';
      titleEl.style.fontFamily = '"Barlow Condensed", "Arial Narrow", system-ui, sans-serif';
      titleEl.style.fontWeight = '800';
      titleEl.style.fontSize = spec.compact ? '10.5px' : '12px';
      titleEl.style.letterSpacing = '0.03em';
      titleEl.style.color = '#12151a';
      titleEl.style.textTransform = 'uppercase';
      titleEl.textContent = spec.title;
      el.appendChild(titleEl);

      const subEl = document.createElement('div');
      subEl.style.fontFamily = '"IBM Plex Mono", ui-monospace, monospace';
      subEl.style.fontWeight = '700';
      subEl.style.fontSize = spec.compact ? '8px' : '8.5px';
      subEl.style.letterSpacing = '0.02em';
      subEl.style.color = spec.accentHex;
      subEl.style.textTransform = 'uppercase';
      subEl.textContent = spec.subtitle;
      subEl.style.display = spec.subtitle ? 'block' : 'none';
      el.appendChild(subEl);

      this.root.appendChild(el);
      this.entries.set(spec.id, {
        spec,
        el,
        accentEl,
        titleEl,
        subEl,
        lastKey: `${spec.title}|${spec.subtitle}|${spec.accentHex}`,
      });
    }
  }

  public updateLabel(id: string, subtitle: string, accentHex: string): void {
    const entry = this.entries.get(id);
    if (!entry) return;
    const key = `${entry.spec.title}|${subtitle}|${accentHex}`;
    if (entry.lastKey === key) return;
    entry.lastKey = key;
    entry.spec.subtitle = subtitle;
    entry.spec.accentHex = accentHex;
    entry.accentEl.style.backgroundColor = accentHex;
    entry.subEl.style.color = accentHex;
    entry.subEl.textContent = subtitle;
    entry.subEl.style.display = subtitle ? 'block' : 'none';
  }

  public project(camera: THREE.Camera, width: number, height: number): void {
    if (width <= 0 || height <= 0) return;
    const halfW = width * 0.5;
    const halfH = height * 0.5;
    const camPos = camera.position;

    for (const entry of this.entries.values()) {
      const wp = entry.spec.worldPos;
      _proj.copy(wp).project(camera);

      // Hide if behind camera or clipped outside view frustum
      if (_proj.z > 1 || _proj.x < -1.12 || _proj.x > 1.12 || _proj.y < -1.12 || _proj.y > 1.12) {
        if (entry.el.style.display !== 'none') {
          entry.el.style.display = 'none';
        }
        continue;
      }

      if (entry.el.style.display === 'none') {
        entry.el.style.display = 'block';
      }

      const sx = Math.round((_proj.x * halfW + halfW) * 2) / 2;
      const sy = Math.round((-_proj.y * halfH + halfH) * 2) / 2;

      // Subtle distance-aware scale so zoomed-in views feel rich while tactical stays compact
      const dist = camPos.distanceTo(wp);
      const scale = THREE.MathUtils.clamp(45 / Math.max(14, dist), 0.86, 1.16);

      entry.el.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -50%) scale(${scale.toFixed(3)})`;
      // Closer landmarks layer cleanly in front of farther ones
      entry.el.style.zIndex = String(Math.max(1, Math.round((1 - _proj.z) * 10000)));
    }
  }

  public clear(): void {
    this.entries.clear();
    this.root.textContent = '';
  }

  public dispose(): void {
    this.clear();
    if (this.root.parentNode) {
      this.root.parentNode.removeChild(this.root);
    }
  }
}
