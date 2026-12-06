import * as THREE from 'three';

function canvasTexture(
  draw: (ctx: CanvasRenderingContext2D, size: number) => void,
  size = 256,
  colorSpace: THREE.ColorSpace = THREE.SRGBColorSpace,
) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);
  draw(ctx, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = colorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

export function makeIceTexture() {
  return canvasTexture((ctx, size) => {
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, '#e8fbff');
    grad.addColorStop(0.42, '#a9e6ff');
    grad.addColorStop(1, '#5bb6e8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    ctx.globalAlpha = 0.32;
    for (let i = 0; i < 26; i += 1) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const r = 6 + Math.random() * 26;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(255,255,255,0.9)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = 'rgba(44,116,158,0.55)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 14; i += 1) {
      let x = Math.random() * size;
      let y = Math.random() * size;
      ctx.beginPath();
      ctx.moveTo(x, y);
      const steps = 2 + Math.floor(Math.random() * 3);
      for (let s = 0; s < steps; s += 1) {
        x += (Math.random() - 0.5) * 42;
        y += (Math.random() - 0.5) * 42;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    ctx.globalAlpha = 0.18;
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 80; i += 1) {
      ctx.fillRect(Math.random() * size, Math.random() * size, 1.5, 1.5);
    }
    ctx.globalAlpha = 1;
  });
}

export function makeSnowTexture() {
  return canvasTexture(
    (ctx, size) => {
      const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.35, 'rgba(230,250,255,0.85)');
      g.addColorStop(1, 'rgba(200,240,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
    },
    64,
  );
}

export function makeGlowTexture() {
  return canvasTexture(
    (ctx, size) => {
      const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.22, 'rgba(180,255,230,0.65)');
      g.addColorStop(0.55, 'rgba(90,220,255,0.18)');
      g.addColorStop(1, 'rgba(40,120,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
    },
    128,
  );
}

export function makeShadowTexture() {
  return canvasTexture(
    (ctx, size) => {
      const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      g.addColorStop(0, 'rgba(0,10,24,0.55)');
      g.addColorStop(0.55, 'rgba(0,10,24,0.25)');
      g.addColorStop(1, 'rgba(0,10,24,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
    },
    128,
  );
}

export function makeRimTexture() {
  return canvasTexture(
    (ctx, size) => {
      ctx.clearRect(0, 0, size, size);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, size - 6, size - 6);
    },
    128,
  );
}

export function makeCrackTexture() {
  return canvasTexture(
    (ctx, size) => {
      ctx.clearRect(0, 0, size, size);
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#06121f';
      ctx.lineWidth = 3.2;
      for (let i = 0; i < 6; i += 1) {
        let x = size * (0.25 + (i % 3) * 0.25);
        let y = size * (0.3 + Math.floor(i / 3) * 0.4);
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let s = 0; s < 5; s += 1) {
          x += (Math.random() - 0.5) * 44;
          y += (Math.random() - 0.5) * 44;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    },
    128,
  );
}
