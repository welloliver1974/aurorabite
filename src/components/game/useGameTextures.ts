'use client';

import { useTexture } from '@react-three/drei';
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';

const FILES = {
  idleFront: './assets/sprites/player_idle_front.png',
  idleSide: './assets/sprites/player_idle_side.png',
  jump: './assets/sprites/player_jump_vertical.png',
  walk1: './assets/sprites/player_walk_1.png',
  walk2: './assets/sprites/player_walk_2.png',
  walk3: './assets/sprites/player_walk_3.png',
  walk4: './assets/sprites/player_walk_4.png',
  walk5: './assets/sprites/player_walk_5.png',
  collect: './assets/sprites/player_collect_block.png',
  crab: './assets/sprites/enemy_crab.png',
  clamClosed: './assets/sprites/enemy_clam_closed.png',
  clamOpen: './assets/sprites/enemy_clam_open.png',
  clamSnap: './assets/sprites/enemy_clam_snap.png',
  gooseUp: './assets/sprites/enemy_goose_up.png',
  gooseDown: './assets/sprites/enemy_goose_down.png',
  gooseSnap: './assets/sprites/enemy_goose_snap.png',
  fish: './assets/sprites/golden_fish.png',
  splash: './assets/sprites/water_splash.png',
  bear: './assets/sprites/polar_bear.png',
  iceBlock: './assets/sprites/ice_block.png',
  iceFloe: './assets/sprites/ice_floe_vertical.png',
  igloo1: './assets/sprites/igloo_stage_1.png',
  igloo2: './assets/sprites/igloo_stage_2.png',
  igloo3: './assets/sprites/igloo_stage_3.png',
  igloo4: './assets/sprites/igloo_stage_4.png',
  igloo5: './assets/sprites/igloo_stage_5.png',
  iglooComplete: './assets/sprites/igloo_complete.png',
} as const;

export type GameTextures = Record<keyof typeof FILES, THREE.Texture>;

const OUTLINE_KEYS = new Set<keyof typeof FILES>([
  'idleFront',
  'idleSide',
  'jump',
  'walk1',
  'walk2',
  'walk3',
  'walk4',
  'walk5',
  'collect',
  'crab',
  'clamClosed',
  'clamOpen',
  'clamSnap',
  'gooseUp',
  'gooseDown',
  'gooseSnap',
  'fish',
  'bear',
]);

function buildOutlinedTexture(
  source: THREE.Texture,
  outlineRadius: number,
  cropRightRatio = 1,
  islandMinRatio = 0.012,
  islandMinFloor = 36,
  islandMinCap = 80,
): THREE.Texture {
  const image = source.image as HTMLImageElement | HTMLCanvasElement | undefined;
  if (!image || !('width' in image) || !image.width || !image.height || typeof document === 'undefined') {
    return source;
  }

  const srcW = Math.max(1, Math.floor(image.width * cropRightRatio));
  const srcH = image.height;
  const pad = outlineRadius + 2;
  const w = srcW + pad * 2;
  const h = srcH + pad * 2;

  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const wctx = work.getContext('2d');
  if (!wctx) return source;

  wctx.drawImage(image, 0, 0, srcW, srcH, pad, pad, srcW, srcH);
  const srcData = wctx.getImageData(0, 0, w, h);
  const s = srcData.data;

  // Clean stray dark semi-transparent fringes and isolated speckle islands via BFS connected components
  let totalOpaque = 0;
  for (let i = 0; i < s.length; i += 4) {
    const a = s[i + 3];
    const maxRgb = Math.max(s[i], s[i + 1], s[i + 2]);
    if (a < 64 || (a < 150 && maxRgb < 55)) {
      s[i + 3] = 0;
    } else {
      totalOpaque += 1;
    }
  }

  const minIsland = Math.min(islandMinCap, Math.max(islandMinFloor, Math.floor(totalOpaque * islandMinRatio)));
  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);

  for (let start = 0; start < w * h; start += 1) {
    if (visited[start] || s[start * 4 + 3] <= 64) continue;
    let head = 0;
    let tail = 0;
    queue[tail++] = start;
    visited[start] = 1;

    while (head < tail) {
      const curr = queue[head++];
      const cx = curr % w;
      const cy = (curr - cx) / w;
      for (let dy = -1; dy <= 1; dy += 1) {
        const ny = cy + dy;
        if (ny < 0 || ny >= h) continue;
        for (let dx = -1; dx <= 1; dx += 1) {
          if (dx === 0 && dy === 0) continue;
          const nx = cx + dx;
          if (nx < 0 || nx >= w) continue;
          const next = ny * w + nx;
          if (!visited[next] && s[next * 4 + 3] > 64) {
            visited[next] = 1;
            queue[tail++] = next;
          }
        }
      }
    }

    if (tail < minIsland) {
      for (let i = 0; i < tail; i += 1) {
        s[queue[i] * 4 + 3] = 0;
      }
    }
  }

  const outData = wctx.createImageData(w, h);
  const o = outData.data;
  const r2 = outlineRadius * outlineRadius;

  // Paint crisp #06121f dark ink outline around opaque pixels
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const idx = (y * w + x) * 4;
      if (s[idx + 3] > 64) {
        o[idx] = s[idx];
        o[idx + 1] = s[idx + 1];
        o[idx + 2] = s[idx + 2];
        o[idx + 3] = s[idx + 3];
        continue;
      }

      let hit = false;
      for (let dy = -outlineRadius; dy <= outlineRadius && !hit; dy += 1) {
        const ny = y + dy;
        if (ny < 0 || ny >= h) continue;
        for (let dx = -outlineRadius; dx <= outlineRadius; dx += 1) {
          if (dx * dx + dy * dy > r2) continue;
          const nx = x + dx;
          if (nx < 0 || nx >= w) continue;
          if (s[(ny * w + nx) * 4 + 3] > 110) {
            hit = true;
            break;
          }
        }
      }
      if (hit) {
        o[idx] = 6;
        o[idx + 1] = 18;
        o[idx + 2] = 31;
        o[idx + 3] = 245;
      }
    }
  }

  wctx.putImageData(outData, 0, 0);
  const tex = new THREE.CanvasTexture(work);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function useGameTextures(): GameTextures {
  const raw = useTexture(FILES) as GameTextures;

  const processed = useMemo(() => {
    const result = { ...raw } as GameTextures;
    (Object.keys(FILES) as Array<keyof typeof FILES>).forEach((key) => {
      const tex = raw[key];
      if (!tex) return;
      if (OUTLINE_KEYS.has(key)) {
        const radius = key === 'bear' ? 2 : 3;
        const crop = key === 'bear' ? 0.72 : 1;
        result[key] =
          key === 'bear'
            ? buildOutlinedTexture(tex, radius, crop, 0.03, 180, 420)
            : buildOutlinedTexture(tex, radius, crop);
      } else {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.anisotropy = 4;
        tex.needsUpdate = true;
      }
    });
    return result;
  }, [raw]);

  useEffect(() => {
    return () => {
      (Object.keys(FILES) as Array<keyof typeof FILES>).forEach((key) => {
        if (OUTLINE_KEYS.has(key) && processed[key] && processed[key] !== raw[key]) {
          processed[key].dispose();
        }
      });
    };
  }, [processed, raw]);

  return processed;
}

export const WALK_FRAMES = ['walk1', 'walk2', 'walk3', 'walk4', 'walk5'] as const;
