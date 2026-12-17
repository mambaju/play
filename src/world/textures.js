import * as THREE from 'three';

function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

// Deterministic pseudo-random helper for rich organic grain
function hash2(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

/**
 * 江南青黛瓦片纹理 + 凹凸贴图
 */
export function createRoofTileTextures() {
  const w = 512;
  const h = 512;
  const colorCanvas = makeCanvas(w, h);
  const bumpCanvas = makeCanvas(w, h);
  const ctx = colorCanvas.getContext('2d');
  const bctx = bumpCanvas.getContext('2d');

  ctx.fillStyle = '#252d34';
  ctx.fillRect(0, 0, w, h);
  bctx.fillStyle = '#404040';
  bctx.fillRect(0, 0, w, h);

  const cols = 16;
  const rows = 14;
  const colW = w / cols;
  const rowH = h / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * colW;
      const y = r * rowH;
      const jitter = (hash2(c, r) - 0.5) * 14;

      // Pan tile trough (板瓦)
      const grad = ctx.createLinearGradient(x, y, x + colW, y);
      const baseL = 33 + jitter * 0.4;
      grad.addColorStop(0, `hsl(206, 16%, ${baseL - 5}%)`);
      grad.addColorStop(0.5, `hsl(205, 14%, ${baseL + 4}%)`);
      grad.addColorStop(1, `hsl(206, 16%, ${baseL - 6}%)`);
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, colW, rowH);

      // Ridge roll tile (筒瓦)
      const ridgeW = colW * 0.34;
      const rGrad = ctx.createLinearGradient(x - ridgeW * 0.5, y, x + ridgeW * 0.5, y);
      rGrad.addColorStop(0, '#192026');
      rGrad.addColorStop(0.45, '#46545f');
      rGrad.addColorStop(1, '#1b2228');
      ctx.fillStyle = rGrad;
      ctx.fillRect(x - ridgeW * 0.5, y, ridgeW, rowH);

      // Horizontal overlap lip shadow
      ctx.fillStyle = 'rgba(12, 16, 20, 0.62)';
      ctx.fillRect(x, y + rowH - 3.5, colW, 3.5);
      ctx.fillStyle = 'rgba(130, 152, 168, 0.16)';
      ctx.fillRect(x, y + rowH - 5.5, colW, 2);

      // Subtle moss flecks on older tiles
      if (hash2(c * 3.1, r * 7.3) > 0.78) {
        ctx.fillStyle = 'rgba(66, 94, 72, 0.26)';
        ctx.beginPath();
        ctx.arc(x + colW * 0.5, y + rowH * 0.6, colW * 0.28, 0, Math.PI * 2);
        ctx.fill();
      }

      // Bump height
      const bGrad = bctx.createLinearGradient(x, y, x + colW, y);
      bGrad.addColorStop(0, '#c8c8c8');
      bGrad.addColorStop(0.2, '#787878');
      bGrad.addColorStop(0.5, '#525252');
      bGrad.addColorStop(0.8, '#787878');
      bGrad.addColorStop(1, '#c8c8c8');
      bctx.fillStyle = bGrad;
      bctx.fillRect(x, y, colW, rowH - 3);
      bctx.fillStyle = '#1e1e1e';
      bctx.fillRect(x, y + rowH - 3, colW, 3);
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  for (const t of [map, bumpMap]) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(3, 2);
  }
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, bumpMap };
}

/**
 * 徽派粉墙（带雨水洇痕与青苔墙裙）
 */
export function createPlasterWallTexture() {
  const w = 512;
  const h = 512;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');

  // Base warm rice-lime plaster
  const baseGrad = ctx.createLinearGradient(0, 0, 0, h);
  baseGrad.addColorStop(0, '#d7d6ce');
  baseGrad.addColorStop(0.14, '#eae8e0');
  baseGrad.addColorStop(0.75, '#e3e0d6');
  baseGrad.addColorStop(0.9, '#b8b7ad');
  baseGrad.addColorStop(1, '#797e77');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle plaster trowel mottling
  for (let i = 0; i < 1600; i++) {
    const x = hash2(i, 1.3) * w;
    const y = hash2(i, 9.7) * h;
    const r = 4 + hash2(i, 4.1) * 22;
    const dark = hash2(i, 2.8) > 0.5;
    ctx.fillStyle = dark ? 'rgba(95, 102, 98, 0.032)' : 'rgba(255, 253, 246, 0.045)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Vertical rain-drip streaks from eaves
  for (let i = 0; i < 42; i++) {
    const x = hash2(i * 5.2, 3.4) * w;
    const len = 60 + hash2(i, 8.2) * 190;
    const g = ctx.createLinearGradient(x, 0, x, len);
    g.addColorStop(0, 'rgba(72, 82, 78, 0.22)');
    g.addColorStop(1, 'rgba(72, 82, 78, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 2 + hash2(i, 6.1) * 5, len);
  }

  // Damp moss near stone plinth bottom
  for (let i = 0; i < 85; i++) {
    const x = hash2(i * 2.1, 7.7) * w;
    const y = h - hash2(i, 5.5) * 65;
    const r = 6 + hash2(i, 3.9) * 18;
    ctx.fillStyle = 'rgba(64, 84, 66, 0.14)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 烟雨湿润青石板路面纹理 + 粗糙度贴图（产生雨后水洼倒影感）
 */
export function createBluestoneTextures() {
  const w = 512;
  const h = 512;
  const colorCanvas = makeCanvas(w, h);
  const roughCanvas = makeCanvas(w, h);
  const ctx = colorCanvas.getContext('2d');
  const rctx = roughCanvas.getContext('2d');

  // Mortar & moss crevices
  ctx.fillStyle = '#232b2d';
  ctx.fillRect(0, 0, w, h);
  rctx.fillStyle = '#d0d0d0';
  rctx.fillRect(0, 0, w, h);

  const rows = 8;
  const cols = 4;
  const rowH = h / rows;
  const colW = w / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + offset + 3;
      const y = r * rowH + 3;
      const sw = colW - 6;
      const sh = rowH - 6;

      const shade = 29 + hash2(c + 10, r + 20) * 11;
      const hue = 198 + (hash2(c * 2, r * 3) - 0.5) * 12;
      ctx.fillStyle = `hsl(${hue}, 11%, ${shade}%)`;
      ctx.fillRect(x, y, sw, sh);

      // Subtle chisel grain lines across stone slab
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
      ctx.lineWidth = 1;
      for (let k = 4; k < sh; k += 7) {
        ctx.beginPath();
        ctx.moveTo(x + 2, y + k);
        ctx.lineTo(x + sw - 2, y + k + (hash2(k, r) - 0.5) * 2);
        ctx.stroke();
      }

      // Bevel highlight
      ctx.strokeStyle = 'rgba(180, 205, 215, 0.12)';
      ctx.strokeRect(x + 0.5, y + 0.5, sw - 1, sh - 1);

      // Moss in joints
      if (hash2(c * 7.1, r * 4.3) > 0.52) {
        ctx.fillStyle = 'rgba(56, 86, 61, 0.45)';
        ctx.fillRect(x - 3, y + sh * 0.2, 4, sh * 0.6);
      }

      // Wet stone specular / roughness variation (darker = glossier wet puddle)
      const wetVal = Math.floor(42 + hash2(c * 4.7, r * 9.1) * 75);
      rctx.fillStyle = `rgb(${wetVal}, ${wetVal}, ${wetVal})`;
      rctx.fillRect(x, y, sw, sh);
    }
  }

  // Glossy rain puddles across slabs
  for (let i = 0; i < 14; i++) {
    const px = hash2(i, 12.4) * w;
    const py = hash2(i, 27.9) * h;
    const pr = 24 + hash2(i, 5.2) * 48;
    const rg = rctx.createRadialGradient(px, py, 2, px, py, pr);
    rg.addColorStop(0, 'rgb(14, 14, 14)');
    rg.addColorStop(0.75, 'rgb(28, 28, 28)');
    rg.addColorStop(1, 'rgba(60, 60, 60, 0)');
    rctx.fillStyle = rg;
    rctx.beginPath();
    rctx.arc(px, py, pr, 0, Math.PI * 2);
    rctx.fill();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  for (const t of [map, roughnessMap]) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
  }
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, roughnessMap };
}

/**
 * 老杉木/楠木纹理
 */
export function createAgedWoodTexture(tint = '#3e291d') {
  const w = 256;
  const h = 256;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 180; i++) {
    const y = (i / 180) * h;
    const alpha = 0.04 + hash2(i, 3.3) * 0.09;
    ctx.fillStyle = i % 2 === 0 ? `rgba(16, 9, 5, ${alpha})` : `rgba(140, 98, 68, ${alpha * 0.6})`;
    ctx.fillRect(0, y, w, 1 + hash2(i, 8.1) * 2.5);
  }

  // Plank seams
  ctx.fillStyle = 'rgba(12, 7, 4, 0.45)';
  for (let y = 64; y < h; y += 64) {
    ctx.fillRect(0, y, w, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 江南雕花木格窗（内衬暖黄宣纸烛光）
 */
export function createWindowLatticeTextures() {
  const w = 256;
  const h = 256;
  const colorCanvas = makeCanvas(w, h);
  const emissiveCanvas = makeCanvas(w, h);
  const ctx = colorCanvas.getContext('2d');
  const ectx = emissiveCanvas.getContext('2d');

  // Warm rice-paper backing
  const paperGrad = ctx.createRadialGradient(w * 0.5, h * 0.55, 16, w * 0.5, h * 0.5, w * 0.65);
  paperGrad.addColorStop(0, '#f7dfb0');
  paperGrad.addColorStop(0.65, '#d9bc8a');
  paperGrad.addColorStop(1, '#9e845c');
  ctx.fillStyle = paperGrad;
  ctx.fillRect(0, 0, w, h);

  const glowGrad = ectx.createRadialGradient(w * 0.5, h * 0.58, 10, w * 0.5, h * 0.5, w * 0.6);
  glowGrad.addColorStop(0, '#ffb957');
  glowGrad.addColorStop(0.6, '#d9822b');
  glowGrad.addColorStop(1, '#4a2608');
  ectx.fillStyle = glowGrad;
  ectx.fillRect(0, 0, w, h);

  // Dark carved wooden lattice frame (冰裂纹 / 回纹窗格)
  const drawFrame = (c, color) => {
    c.fillStyle = color;
    c.strokeStyle = color;
    const border = 16;
    c.fillRect(0, 0, w, border);
    c.fillRect(0, h - border, w, border);
    c.fillRect(0, 0, border, h);
    c.fillRect(w - border, 0, border, h);

    // Mullions
    c.lineWidth = 7;
    for (let x = 64; x < w; x += 64) {
      c.beginPath();
      c.moveTo(x, border);
      c.lineTo(x, h - border);
      c.stroke();
    }
    for (let y = 64; y < h; y += 64) {
      c.beginPath();
      c.moveTo(border, y);
      c.lineTo(w - border, y);
      c.stroke();
    }

    // Center diamond lattice ornament
    c.lineWidth = 5;
    c.strokeRect(w * 0.28, h * 0.28, w * 0.44, h * 0.44);
    c.save();
    c.translate(w * 0.5, h * 0.5);
    c.rotate(Math.PI / 4);
    c.strokeRect(-w * 0.2, -h * 0.2, w * 0.4, h * 0.4);
    c.restore();
  };

  drawFrame(ctx, '#2f1e14');
  drawFrame(ectx, '#000000');

  const map = new THREE.CanvasTexture(colorCanvas);
  const emissiveMap = new THREE.CanvasTexture(emissiveCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  return { map, emissiveMap };
}

/**
 * 朱砂宣纸灯笼纹理
 */
export function createLanternTexture(label = '') {
  const w = 256;
  const h = 256;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#b5331d');
  grad.addColorStop(0.22, '#e35b2b');
  grad.addColorStop(0.5, '#ff9c42');
  grad.addColorStop(0.78, '#e05528');
  grad.addColorStop(1, '#9e2816');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Horizontal bamboo ribs
  ctx.strokeStyle = 'rgba(55, 16, 8, 0.48)';
  ctx.lineWidth = 3;
  for (let y = 32; y < h; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Vertical ribs
  ctx.lineWidth = 2.5;
  for (let x = 0; x < w; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }

  if (label) {
    ctx.fillStyle = 'rgba(32, 10, 6, 0.86)';
    ctx.font = 'bold 68px "Songti SC", "Noto Serif CJK SC", "STSong", "SimSun", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, w * 0.25, h * 0.52);
    ctx.fillText(label, w * 0.75, h * 0.52);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 匾额书法纹理（黑漆描金 + 朱砂印章）
 */
export function createSignboardTexture(text, opts = {}) {
  const {
    bg = '#1b1410',
    border = '#8c6a3e',
    ink = '#e6c580',
    seal = '江湖'
  } = opts;

  const w = 512;
  const h = 160;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');

  // Lacquered wood background
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle wood grain lines
  ctx.strokeStyle = 'rgba(255, 220, 160, 0.04)';
  for (let y = 0; y < h; y += 6) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Double gold/bronze border
  ctx.strokeStyle = border;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, w - 16, h - 16);
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, w - 36, h - 36);

  // Main calligraphic inscription
  ctx.fillStyle = ink;
  ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
  ctx.shadowBlur = 4;
  ctx.font = 'bold 68px "Songti SC", "Noto Serif CJK SC", "STSong", "SimSun", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w * 0.48, h * 0.52);

  // Cinnabar red seal stamp (朱砂印)
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#b62921';
  ctx.fillRect(w - 64, 34, 34, 34);
  ctx.fillStyle = '#f5ead6';
  ctx.font = 'bold 14px "Songti SC", "Noto Serif CJK SC", serif';
  ctx.fillText(seal.slice(0, 2), w - 47, 52);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 迎风招展的酒旗 / 茶旗 / 剑旗纹理
 */
export function createBannerTexture(char, bgColor = '#dfd3bc', inkColor = '#211c19') {
  const w = 256;
  const h = 512;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, w, h);

  // Cloth weave texture
  ctx.fillStyle = 'rgba(40, 32, 24, 0.04)';
  for (let y = 0; y < h; y += 4) {
    ctx.fillRect(0, y, w, 1.5);
  }

  // Indigo or cinnabar trim border
  ctx.strokeStyle = '#2d3c47';
  ctx.lineWidth = 18;
  ctx.strokeRect(12, 12, w - 24, h - 24);

  // Ink circle + character
  ctx.strokeStyle = 'rgba(176, 44, 33, 0.72)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.44, 86, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = inkColor;
  ctx.font = 'bold 132px "Songti SC", "Noto Serif CJK SC", "STSong", "SimSun", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(char, w * 0.5, h * 0.45);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 翠竹竹节纹理
 */
export function createBambooTexture() {
  const w = 128;
  const h = 512;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, '#2e4a38');
  grad.addColorStop(0.45, '#4c7356');
  grad.addColorStop(1, '#273f30');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Bamboo nodes (竹节环)
  for (let y = 64; y < h; y += 96) {
    ctx.fillStyle = '#1f3326';
    ctx.fillRect(0, y - 3, w, 6);
    ctx.fillStyle = 'rgba(215, 235, 210, 0.35)';
    ctx.fillRect(0, y + 3, w, 2.5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
