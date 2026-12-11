import * as THREE from 'three';
import {
  CENTER_CIRCLE_RADIUS,
  PENALTY_ARC_RADIUS,
  PENALTY_BOX_DEPTH,
  PENALTY_BOX_HALF_Z,
  PENALTY_SPOT_DIST,
  PITCH_LENGTH,
  PITCH_WIDTH,
  SIX_YARD_DEPTH,
  SIX_YARD_HALF_Z,
} from './rules';

export function createPitchTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  const w = canvas.width;
  const h = canvas.height;

  // Deep stadium apron grass outside the chalk lines
  ctx.fillStyle = '#17542a';
  ctx.fillRect(0, 0, w, h);

  // Mowed turf stripes (18 vertical bands + subtle horizontal cross-cut sheen like FIFA/PES)
  const marginX = 94;
  const marginZ = 66;
  const playW = w - marginX * 2;
  const playH = h - marginZ * 2;
  const stripeCount = 18;
  const stripeW = playW / stripeCount;

  // Inner lush base
  ctx.fillStyle = '#1e6e36';
  ctx.fillRect(marginX - 24, marginZ - 24, playW + 48, playH + 48);

  for (let i = 0; i < stripeCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#247d3e' : '#1b6431';
    ctx.fillRect(marginX + i * stripeW, marginZ, stripeW + 1, playH);
  }

  // Subtle horizontal cross-cut mow bands for authentic pro turf checkering
  const rowBands = 10;
  const rowH = playH / rowBands;
  for (let r = 0; r < rowBands; r++) {
    ctx.fillStyle =
      r % 2 === 0 ? 'rgba(255, 255, 255, 0.024)' : 'rgba(0, 0, 0, 0.028)';
    ctx.fillRect(marginX, marginZ + r * rowH, playW, rowH);
  }

  // Subtle organic grass blade speckle & subtle goal-mouth wear
  for (let i = 0; i < 24000; i++) {
    const gx = Math.random() * w;
    const gy = Math.random() * h;
    ctx.fillStyle =
      Math.random() > 0.5 ? 'rgba(255,255,255,0.032)' : 'rgba(0,0,0,0.045)';
    ctx.fillRect(gx, gy, 2, 2);
  }

  // Crisp stadium chalk pitch markings synced 1:1 with rules.ts constants
  const scaleX = playW / PITCH_LENGTH;
  const scaleZ = playH / PITCH_WIDTH;
  const toPxX = (worldX: number) => marginX + (worldX + PITCH_LENGTH / 2) * scaleX;
  const toPxZ = (worldZ: number) => marginZ + (worldZ + PITCH_WIDTH / 2) * scaleZ;

  ctx.strokeStyle = 'rgba(248, 250, 252, 0.94)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Touchlines & Goal lines
  ctx.strokeRect(marginX, marginZ, playW, playH);

  // Halfway line
  ctx.beginPath();
  ctx.moveTo(toPxX(0), marginZ);
  ctx.lineTo(toPxX(0), marginZ + playH);
  ctx.stroke();

  // Center circle & spot (radius in meters -> elliptical correction if aspect differs)
  const cy = toPxZ(0);
  ctx.beginPath();
  ctx.ellipse(
    toPxX(0),
    cy,
    CENTER_CIRCLE_RADIUS * scaleX,
    CENTER_CIRCLE_RADIUS * scaleZ,
    0,
    0,
    Math.PI * 2,
  );
  ctx.stroke();

  ctx.fillStyle = 'rgba(248, 250, 252, 0.96)';
  ctx.beginPath();
  ctx.arc(toPxX(0), cy, 6.5, 0, Math.PI * 2);
  ctx.fill();

  // Penalty boxes & 6-yard boxes (Left = Home -X, Right = Away +X)
  const penDepth = PENALTY_BOX_DEPTH * scaleX;
  const penHalfH = PENALTY_BOX_HALF_Z * scaleZ;
  const sixDepth = SIX_YARD_DEPTH * scaleX;
  const sixHalfH = SIX_YARD_HALF_Z * scaleZ;

  // Left Penalty Box
  ctx.strokeRect(marginX, cy - penHalfH, penDepth, penHalfH * 2);
  ctx.strokeRect(marginX, cy - sixHalfH, sixDepth, sixHalfH * 2);
  // Left Penalty Spot & Arc
  const leftSpotX = toPxX(-PITCH_LENGTH / 2 + PENALTY_SPOT_DIST);
  ctx.beginPath();
  ctx.arc(leftSpotX, cy, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(
    leftSpotX,
    cy,
    PENALTY_ARC_RADIUS * scaleX,
    PENALTY_ARC_RADIUS * scaleZ,
    0,
    -0.98,
    0.98,
  );
  ctx.stroke();
  // Cleanly mask arc inside the penalty box
  // (re-draw box interior arc cleanly via clipping is unnecessary since -0.98..0.98 starts outside 15m from 10.5m spot: cos(0.98)*8.4 = 4.68 > 4.5!)

  // Right Penalty Box
  ctx.strokeRect(marginX + playW - penDepth, cy - penHalfH, penDepth, penHalfH * 2);
  ctx.strokeRect(marginX + playW - sixDepth, cy - sixHalfH, sixDepth, sixHalfH * 2);
  // Right Penalty Spot & Arc
  const rightSpotX = toPxX(PITCH_LENGTH / 2 - PENALTY_SPOT_DIST);
  ctx.beginPath();
  ctx.arc(rightSpotX, cy, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(
    rightSpotX,
    cy,
    PENALTY_ARC_RADIUS * scaleX,
    PENALTY_ARC_RADIUS * scaleZ,
    0,
    Math.PI - 0.98,
    Math.PI + 0.98,
  );
  ctx.stroke();

  // Corner arcs
  const cornerRx = 1.4 * scaleX;
  const cornerRz = 1.4 * scaleZ;
  const corners: Array<[number, number, number, number]> = [
    [marginX, marginZ, 0, Math.PI / 2],
    [marginX + playW, marginZ, Math.PI / 2, Math.PI],
    [marginX + playW, marginZ + playH, Math.PI, Math.PI * 1.5],
    [marginX, marginZ + playH, Math.PI * 1.5, Math.PI * 2],
  ];
  corners.forEach(([cx, cz, a0, a1]) => {
    ctx.beginPath();
    ctx.ellipse(cx, cz, cornerRx, cornerRz, 0, a0, a1);
    ctx.stroke();
  });

  // Technical area dashed boxes along north touchline (-Z = top of canvas)
  ctx.save();
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.55)';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 6]);
  const techW = 9.0 * scaleX;
  const techH = 2.6 * scaleZ;
  ctx.strokeRect(toPxX(-15.5), marginZ - techH - 10, techW, techH);
  ctx.strokeRect(toPxX(6.5), marginZ - techH - 10, techW, techH);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createGrassBumpTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4500; i++) {
    const v = 95 + Math.floor(Math.random() * 75);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 3);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(34, 22);
  return tex;
}

export function createSoccerBallTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 256);

  // Classic stitched pentagon panels arranged cleanly in UV space
  const drawPentagon = (cx: number, cy: number, r: number, color: string) => {
    ctx.fillStyle = color;
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };

  // Seam lines
  ctx.strokeStyle = 'rgba(100,116,139,0.45)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= 512; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }

  for (let row = 0; row < 3; row++) {
    const y = 46 + row * 82;
    const offset = row % 2 === 0 ? 32 : 64;
    for (let x = offset; x < 512; x += 96) {
      drawPentagon(x, y, 21, '#18181b');
    }
  }

  // Subtle metallic accent ring
  ctx.strokeStyle = 'rgba(234, 179, 8, 0.5)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 128);
  ctx.lineTo(512, 128);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0,0,0,0.55)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.22)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createJerseyTorsoTexture(
  num: number,
  primaryColor: string,
  secondaryColor: string,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Base jersey fabric
  ctx.fillStyle = primaryColor;
  ctx.fillRect(0, 0, 512, 256);

  // Subtle breathable mesh micro-weave
  ctx.fillStyle = 'rgba(255,255,255,0.045)';
  for (let y = 0; y < 256; y += 6) {
    ctx.fillRect(0, y, 512, 2);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  for (let x = 0; x < 512; x += 8) {
    ctx.fillRect(x, 0, 2, 256);
  }

  // Side ventilation panels
  ctx.fillStyle = secondaryColor;
  ctx.globalAlpha = 0.22;
  ctx.fillRect(118, 30, 20, 226);
  ctx.fillRect(374, 30, 20, 226);
  ctx.globalAlpha = 1;

  // Front chest (centered around x=128 in cylinder UV wrap depending on rotation; we map +X forward!)
  // Let's place Front (+X) at x=256 and Back (-X) at x=0/512 cleanly:
  // Actually for CylinderGeometry rotated so seam is at -Z:
  // Back badge (x = 128) & Front chest crest + sponsor stripe (x = 384)
  // Front crest
  ctx.fillStyle = secondaryColor;
  ctx.beginPath();
  ctx.arc(364, 78, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Subtle chest band
  ctx.fillStyle = secondaryColor;
  ctx.globalAlpha = 0.16;
  ctx.fillRect(310, 108, 148, 22);
  ctx.globalAlpha = 1;

  // Back number (crisp athletic typography with subtle outline)
  ctx.font = '800 96px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(0,0,0,0.42)';
  ctx.strokeText(String(num), 128, 128);
  ctx.fillStyle = secondaryColor;
  ctx.fillText(String(num), 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createHumanFaceTexture(
  skinColor: string,
  hairColor: string,
  hasBeard = false,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = skinColor;
  ctx.fillRect(0, 0, 256, 128);

  // Anatomical brow, cheekbone, and jawline shading
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, 'rgba(0,0,0,0.09)');
  grad.addColorStop(0.38, 'rgba(255,255,255,0.05)');
  grad.addColorStop(0.68, 'rgba(0,0,0,0.04)');
  grad.addColorStop(1, 'rgba(0,0,0,0.2)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  // Back & side hairline + natural fade taper
  ctx.fillStyle = hairColor;
  ctx.fillRect(0, 0, 64, 102);
  ctx.fillRect(192, 0, 64, 102);
  ctx.fillRect(0, 0, 256, 26);

  ctx.beginPath();
  ctx.moveTo(62, 26);
  ctx.quadraticCurveTo(128, 15, 194, 26);
  ctx.lineTo(194, 0);
  ctx.lineTo(62, 0);
  ctx.closePath();
  ctx.fill();

  // Sideburns
  ctx.fillRect(74, 26, 8, 36);
  ctx.fillRect(174, 26, 8, 36);

  // Subtle realistic stubble / athletic beard on half the players
  if (hasBeard) {
    ctx.fillStyle = 'rgba(24, 24, 27, 0.16)';
    ctx.beginPath();
    ctx.moveTo(86, 68);
    ctx.quadraticCurveTo(128, 124, 170, 68);
    ctx.lineTo(170, 118);
    ctx.lineTo(86, 118);
    ctx.closePath();
    ctx.fill();
  }

  // Natural athletic eyebrows
  ctx.strokeStyle = hairColor;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(103, 50);
  ctx.quadraticCurveTo(112, 47, 120, 50);
  ctx.moveTo(136, 50);
  ctx.quadraticCurveTo(144, 47, 153, 50);
  ctx.stroke();

  // Realistic human eye proportions
  [112, 144].forEach((ex) => {
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(ex, 57, 4.4, 2.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#291d16';
    ctx.beginPath();
    ctx.arc(ex, 57, 1.9, 0, Math.PI * 2);
    ctx.fill();
  });

  // Subtle nose shadow & natural mouth contour
  ctx.strokeStyle = 'rgba(85,42,28,0.24)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(128, 55);
  ctx.lineTo(126, 71);
  ctx.lineTo(130, 72);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(115,55,48,0.42)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(120, 86);
  ctx.quadraticCurveTo(128, 88, 136, 86);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createAdBoardTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#090e1a';
  ctx.fillRect(0, 0, 1024, 128);

  const banners = [
    { text: 'SAHA 3D STADYUMU', bg: '#065f46', accent: '#34d399', fg: '#ffffff' },
    { text: 'ŞAMPİYONLAR LİGİ', bg: '#1e3a8a', accent: '#facc15', fg: '#facc15' },
    { text: 'ADİL OYUN · RESPECT', bg: '#0f172a', accent: '#38bdf8', fg: '#38bdf8' },
    { text: 'SÜPER FİNAL 3D', bg: '#881337', accent: '#fbbf24', fg: '#ffffff' },
  ];

  banners.forEach((b, i) => {
    const x = i * 256;
    ctx.fillStyle = b.bg;
    ctx.fillRect(x + 6, 8, 244, 112);
    ctx.fillStyle = b.accent;
    ctx.fillRect(x + 6, 8, 244, 6);
    ctx.fillRect(x + 6, 114, 244, 6);
    ctx.fillStyle = b.fg;
    ctx.font = '800 22px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(b.text, x + 128, 66);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(6, 1);
  return tex;
}
