import * as THREE from 'three';

function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

function hash2(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function fbm(x, y) {
  let v = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < 4; i++) {
    const xi = Math.floor(x * freq);
    const yi = Math.floor(y * freq);
    const xf = x * freq - xi;
    const yf = y * freq - yi;
    const u = xf * xf * (3 - 2 * xf);
    const w = yf * yf * (3 - 2 * yf);
    const a = hash2(xi, yi);
    const b = hash2(xi + 1, yi);
    const c = hash2(xi, yi + 1);
    const d = hash2(xi + 1, yi + 1);
    v += amp * ((a * (1 - u) + b * u) * (1 - w) + (c * (1 - u) + d * u) * w);
    freq *= 2.02;
    amp *= 0.5;
  }
  return v;
}

/**
 * 无缝水面法线贴图（供 Three.js Water 实时倒影水面采样微风涟漪）
 */
export function createWaterNormalTexture() {
  const size = 256;
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  const data = img.data;

  // Periodic multi-wave height field so wrapS/wrapT is 100% seamless
  function waveHeight(u, v) {
    const a = u * Math.PI * 2;
    const b = v * Math.PI * 2;
    return (
      Math.sin(a * 3 + b * 2) * 0.30 +
      Math.cos(a * 5 - b * 4) * 0.22 +
      Math.sin(a * 8 + b * 7) * 0.14 +
      Math.cos(a * 13 - b * 11) * 0.08 +
      Math.sin(a * 2 + b * 9) * 0.18
    );
  }

  const eps = 1 / size;
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const hL = waveHeight(u - eps, v);
      const hR = waveHeight(u + eps, v);
      const hD = waveHeight(u, v - eps);
      const hU = waveHeight(u, v + eps);

      const dx = (hL - hR) * 2.2;
      const dy = (hD - hU) * 2.2;
      const dz = 1.0;
      const len = Math.hypot(dx, dy, dz);

      const idx = (y * size + x) * 4;
      data[idx] = Math.floor(((dx / len) * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.floor(((dy / len) * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.floor(((dz / len) * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * 垂柳丝绦植物透明贴图（手绘柳枝与数百片细长柳叶）
 */
export function createWillowFoliageTexture() {
  const w = 512;
  const h = 512;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  const strandCount = 15;
  for (let s = 0; s < strandCount; s++) {
    const startX = 28 + (s / (strandCount - 1)) * (w - 56) + (hash2(s, 1.1) - 0.5) * 18;
    const sway = (hash2(s, 2.7) - 0.5) * 52;
    const endY = h * (0.72 + hash2(s, 4.3) * 0.25);

    // Slender olive-brown twig
    ctx.strokeStyle = 'rgba(72, 88, 54, 0.85)';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(startX, 4);
    ctx.quadraticCurveTo(startX + sway * 0.5, endY * 0.5, startX + sway, endY);
    ctx.stroke();

    // Fine lance-shaped willow leaves along the hanging twig
    const leafPairs = 16 + Math.floor(hash2(s, 6.1) * 8);
    for (let k = 1; k <= leafPairs; k++) {
      const t = k / (leafPairs + 1);
      const mt = 1 - t;
      const cx = mt * mt * startX + 2 * mt * t * (startX + sway * 0.5) + t * t * (startX + sway);
      const cy = mt * mt * 4 + 2 * mt * t * (endY * 0.5) + t * t * endY;

      for (const side of [-1, 1]) {
        if (hash2(s * 13 + k, side + 5) < 0.15) continue;
        const len = (17 + hash2(k, s * 3) * 14) * (1 - t * 0.25);
        const wid = 3.2 + hash2(s, k * 2) * 1.8;
        const ang = Math.PI * 0.5 + side * (0.28 + hash2(k * 5, s) * 0.34) + (sway / w) * 0.5;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(ang);

        const hue = 96 + (hash2(k, s + side) - 0.5) * 20;
        const sat = 28 + hash2(s * 2, k) * 16;
        const lit = 30 + hash2(k * 3, s * 2) * 16;
        ctx.fillStyle = `hsla(${hue}, ${sat}%, ${lit}%, 0.95)`;

        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(len * 0.45, -wid, len, 0);
        ctx.quadraticCurveTo(len * 0.45, wid, 0, 0);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 烟雨桃花 / 江南春梅花枝透明贴图（苍劲墨枝 + 粉白五瓣桃花）
 */
export function createPeachBlossomTexture() {
  const w = 512;
  const h = 512;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  // Gnarled ink twigs radiating from center-bottom
  function drawTwig(x0, y0, ang, len, thick, depth) {
    if (depth <= 0 || len < 16) return;
    const x1 = x0 + Math.cos(ang) * len;
    const y1 = y0 + Math.sin(ang) * len;

    ctx.strokeStyle = '#2a1d19';
    ctx.lineWidth = thick;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(
      (x0 + x1) * 0.5 + (hash2(x0, y0) - 0.5) * 18,
      (y0 + y1) * 0.5,
      x1,
      y1
    );
    ctx.stroke();

    // Blossoms along twig
    const blooms = 3 + Math.floor(hash2(x1, y1) * 4);
    for (let b = 0; b < blooms; b++) {
      const t = 0.25 + (b / blooms) * 0.75;
      const bx = x0 + (x1 - x0) * t + (hash2(b * 7, x0) - 0.5) * 26;
      const by = y0 + (y1 - y0) * t + (hash2(b * 11, y0) - 0.5) * 26;
      const r = 7 + hash2(bx, by) * 8;

      // 5 soft pink petals
      const tone = hash2(b, depth);
      const petalCol = tone > 0.6
        ? 'rgba(248, 206, 218, 0.96)'
        : tone > 0.25
          ? 'rgba(238, 158, 180, 0.95)'
          : 'rgba(218, 112, 142, 0.94)';

      for (let p = 0; p < 5; p++) {
        const pa = (p / 5) * Math.PI * 2 + bx * 0.1;
        ctx.fillStyle = petalCol;
        ctx.beginPath();
        ctx.arc(bx + Math.cos(pa) * r * 0.55, by + Math.sin(pa) * r * 0.55, r * 0.52, 0, Math.PI * 2);
        ctx.fill();
      }
      // Crimson-gold stamen center
      ctx.fillStyle = '#a83246';
      ctx.beginPath();
      ctx.arc(bx, by, r * 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f2d28b';
      ctx.beginPath();
      ctx.arc(bx + 1, by - 1, r * 0.12, 0, Math.PI * 2);
      ctx.fill();
    }

    drawTwig(x1, y1, ang - 0.42 - hash2(depth, x1) * 0.25, len * 0.72, thick * 0.68, depth - 1);
    drawTwig(x1, y1, ang + 0.38 + hash2(y1, depth) * 0.28, len * 0.74, thick * 0.68, depth - 1);
  }

  drawTwig(w * 0.5, h * 0.92, -Math.PI * 0.52, 125, 7, 4);
  drawTwig(w * 0.35, h * 0.85, -Math.PI * 0.66, 95, 5, 3);
  drawTwig(w * 0.66, h * 0.85, -Math.PI * 0.34, 95, 5, 3);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 水墨修竹枝叶透明贴图（个字/介字形苍翠竹叶）
 */
export function createBambooFoliageTexture() {
  const w = 512;
  const h = 512;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  for (let c = 0; c < 18; c++) {
    const cx = 70 + hash2(c, 1.9) * (w - 140);
    const cy = 65 + hash2(c, 5.3) * (h - 140);

    const blades = 4 + (c % 3);
    for (let b = 0; b < blades; b++) {
      const ang = Math.PI * 0.22 + (b / (blades - 1) - 0.5) * 1.25 + (hash2(c, b) - 0.5) * 0.2;
      const len = 58 + hash2(b * 3, c) * 42;
      const wid = 8.5 + hash2(c * 2, b) * 4.5;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang);

      const lit = 24 + hash2(c + b, 3.7) * 15;
      ctx.fillStyle = `hsla(134, 30%, ${lit}%, 0.95)`;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(len * 0.35, -wid, len, 0);
      ctx.quadraticCurveTo(len * 0.35, wid, 0, 0);
      ctx.fill();
      ctx.restore();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 手绘江南油纸伞伞面纹理（宣纸伞面 + 竹骨放射线 + 水墨桃花折枝）
 */
export function createUmbrellaTexture(baseColor = '#efe6d5', accentColor = '#c95b72') {
  const size = 256;
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 128);
  grad.addColorStop(0, '#3a2418');
  grad.addColorStop(0.09, baseColor);
  grad.addColorStop(0.85, baseColor);
  grad.addColorStop(1, '#cbbba0');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // 24 radial bamboo umbrella ribs
  ctx.strokeStyle = 'rgba(62, 40, 24, 0.32)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(128, 128);
    ctx.lineTo(128 + Math.cos(a) * 128, 128 + Math.sin(a) * 128);
    ctx.stroke();
  }

  // Painted floral motifs on umbrella skirt
  for (let i = 0; i < 14; i++) {
    const a = i * 0.45;
    const r = 62 + (i % 3) * 18;
    const px = 128 + Math.cos(a) * r;
    const py = 128 + Math.sin(a) * r;
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.arc(px, py, 5 + (i % 2) * 3, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 江南青黛筒瓦与凹凸贴图
 */
export function createRoofTileTextures() {
  const w = 512;
  const h = 512;
  const colorCanvas = makeCanvas(w, h);
  const bumpCanvas = makeCanvas(w, h);
  const ctx = colorCanvas.getContext('2d');
  const bctx = bumpCanvas.getContext('2d');

  ctx.fillStyle = '#1e252b';
  ctx.fillRect(0, 0, w, h);
  bctx.fillStyle = '#404040';
  bctx.fillRect(0, 0, w, h);

  const cols = 18;
  const rows = 16;
  const colW = w / cols;
  const rowH = h / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * colW;
      const y = r * rowH;
      const jitter = (hash2(c, r) - 0.5) * 8;

      const grad = ctx.createLinearGradient(x, y, x + colW, y);
      const baseL = 22 + jitter * 0.4;
      grad.addColorStop(0, `hsl(208, 15%, ${baseL - 4}%)`);
      grad.addColorStop(0.5, `hsl(206, 13%, ${baseL + 5}%)`);
      grad.addColorStop(1, `hsl(208, 15%, ${baseL - 5}%)`);
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, colW, rowH);

      // Cylindrical ridge tile (筒瓦)
      const ridgeW = colW * 0.36;
      const rGrad = ctx.createLinearGradient(x - ridgeW * 0.5, y, x + ridgeW * 0.5, y);
      rGrad.addColorStop(0, '#12171c');
      rGrad.addColorStop(0.45, '#3b4752');
      rGrad.addColorStop(1, '#141a20');
      ctx.fillStyle = rGrad;
      ctx.fillRect(x - ridgeW * 0.5, y, ridgeW, rowH);

      ctx.fillStyle = 'rgba(8, 11, 14, 0.72)';
      ctx.fillRect(x, y + rowH - 3, colW, 3);

      if (hash2(c * 3.1, r * 7.3) > 0.80) {
        ctx.fillStyle = 'rgba(66, 96, 70, 0.24)';
        ctx.fillRect(x + 2, y + 3, colW - 4, rowH - 6);
      }

      const bGrad = bctx.createLinearGradient(x, y, x + colW, y);
      bGrad.addColorStop(0, '#d8d8d8');
      bGrad.addColorStop(0.5, '#505050');
      bGrad.addColorStop(1, '#d8d8d8');
      bctx.fillStyle = bGrad;
      bctx.fillRect(x, y, colW, rowH - 3);
      bctx.fillStyle = '#181818';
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
 * 徽派粉墙纹理（温润宣白石灰 + 檐下雨水墨痕 + 底部青砖勒脚墙裙）
 */
export function createPlasterWallTexture() {
  const w = 512;
  const h = 512;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');

  const baseGrad = ctx.createLinearGradient(0, 0, 0, h);
  baseGrad.addColorStop(0, '#cbc9bf');
  baseGrad.addColorStop(0.12, '#e8e5dc');
  baseGrad.addColorStop(0.76, '#e2dfd4');
  baseGrad.addColorStop(0.84, '#b5b4aa');
  baseGrad.addColorStop(0.85, '#464e52');
  baseGrad.addColorStop(1, '#333b3e');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, w, h);

  // Organic FBM plaster mottling
  for (let y = 0; y < h * 0.84; y += 8) {
    for (let x = 0; x < w; x += 8) {
      const n = fbm(x * 0.015, y * 0.015);
      ctx.fillStyle = n > 0.5 ? `rgba(255,252,245,${(n - 0.5) * 0.14})` : `rgba(85,92,88,${(0.5 - n) * 0.14})`;
      ctx.fillRect(x, y, 8, 8);
    }
  }

  // Eave water stain streaks
  for (let i = 0; i < 48; i++) {
    const x = hash2(i * 5.2, 3.4) * w;
    const len = 45 + hash2(i, 8.2) * 150;
    const g = ctx.createLinearGradient(x, 0, x, len);
    g.addColorStop(0, 'rgba(62, 70, 68, 0.25)');
    g.addColorStop(1, 'rgba(62, 70, 68, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 2 + hash2(i, 6.1) * 4, len);
  }

  // Bottom grey-brick dado (青砖勒脚砖缝)
  const dadoTop = Math.floor(h * 0.85);
  ctx.strokeStyle = 'rgba(22, 26, 28, 0.55)';
  ctx.lineWidth = 2;
  for (let y = dadoTop; y < h; y += 16) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
    const off = ((y - dadoTop) / 16 % 2) * 24;
    for (let x = off; x < w; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 16);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 烟雨湿润青石板街面（带积水镜面粗糙度贴图与凹凸贴图）
 */
export function createBluestoneTextures() {
  const w = 512;
  const h = 512;
  const colorCanvas = makeCanvas(w, h);
  const roughCanvas = makeCanvas(w, h);
  const bumpCanvas = makeCanvas(w, h);
  const ctx = colorCanvas.getContext('2d');
  const rctx = roughCanvas.getContext('2d');
  const bctx = bumpCanvas.getContext('2d');

  ctx.fillStyle = '#1d2426';
  ctx.fillRect(0, 0, w, h);
  rctx.fillStyle = '#b0b0b0';
  rctx.fillRect(0, 0, w, h);
  bctx.fillStyle = '#181818';
  bctx.fillRect(0, 0, w, h);

  const rows = 10;
  const cols = 5;
  const rowH = h / rows;
  const colW = w / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + offset + 2.5;
      const y = r * rowH + 2.5;
      const sw = colW - 5;
      const sh = rowH - 5;

      const shade = 25 + hash2(c + 10, r + 20) * 11;
      const hue = 200 + (hash2(c * 2, r * 3) - 0.5) * 10;
      ctx.fillStyle = `hsl(${hue}, 10%, ${shade}%)`;
      ctx.fillRect(x, y, sw, sh);

      // Stone chisel texture
      ctx.strokeStyle = 'rgba(220, 235, 240, 0.045)';
      ctx.lineWidth = 1;
      for (let k = 4; k < sh; k += 6) {
        ctx.beginPath();
        ctx.moveTo(x + 2, y + k);
        ctx.lineTo(x + sw - 2, y + k);
        ctx.stroke();
      }

      // Moss along damp stone cracks
      if (hash2(c * 7.1, r * 4.3) > 0.54) {
        ctx.fillStyle = 'rgba(54, 86, 58, 0.42)';
        ctx.fillRect(x - 2.5, y + 4, 3.5, sh - 8);
      }

      const wetVal = Math.floor(32 + hash2(c * 4.7, r * 9.1) * 65);
      rctx.fillStyle = `rgb(${wetVal}, ${wetVal}, ${wetVal})`;
      rctx.fillRect(x, y, sw, sh);

      bctx.fillStyle = '#c4c4c4';
      bctx.fillRect(x + 1, y + 1, sw - 2, sh - 2);
    }
  }

  // Mirror-like rain puddles
  for (let i = 0; i < 16; i++) {
    const px = hash2(i, 12.4) * w;
    const py = hash2(i, 27.9) * h;
    const pr = 28 + hash2(i, 5.2) * 54;
    const rg = rctx.createRadialGradient(px, py, 2, px, py, pr);
    rg.addColorStop(0, 'rgb(10, 10, 10)');
    rg.addColorStop(0.7, 'rgb(22, 22, 22)');
    rg.addColorStop(1, 'rgba(50, 50, 50, 0)');
    rctx.fillStyle = rg;
    rctx.beginPath();
    rctx.arc(px, py, pr, 0, Math.PI * 2);
    rctx.fill();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  for (const t of [map, roughnessMap, bumpMap]) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
  }
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, roughnessMap, bumpMap };
}

/**
 * 老杉木 / 栗壳色梁柱木纹
 */
export function createAgedWoodTexture(tint = '#382419') {
  const w = 256;
  const h = 256;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 180; i++) {
    const y = (i / 180) * h;
    const alpha = 0.05 + hash2(i, 3.3) * 0.09;
    ctx.fillStyle = i % 2 === 0 ? `rgba(12, 6, 3, ${alpha})` : `rgba(145, 102, 70, ${alpha * 0.55})`;
    ctx.fillRect(0, y, w, 1 + hash2(i, 8.1) * 2.2);
  }
  ctx.fillStyle = 'rgba(10, 5, 2, 0.4)';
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
 * 乌篷船竹篾编织纹理
 */
export function createWovenMatTexture() {
  const w = 128;
  const h = 128;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#252019';
  ctx.fillRect(0, 0, w, h);

  const step = 16;
  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      const even = ((x + y) / step) % 2 === 0;
      ctx.fillStyle = even ? '#362d22' : '#2a221a';
      ctx.fillRect(x + 1, y + 1, step - 2, step - 2);
      ctx.strokeStyle = 'rgba(95, 78, 55, 0.35)';
      ctx.strokeRect(x + 1.5, y + 1.5, step - 3, step - 3);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 江南雕花木棂窗（冰裂纹 / 步步锦窗格 + 室内暖烛光发光贴图）
 */
export function createWindowLatticeTextures() {
  const w = 256;
  const h = 256;
  const colorCanvas = makeCanvas(w, h);
  const emissiveCanvas = makeCanvas(w, h);
  const ctx = colorCanvas.getContext('2d');
  const ectx = emissiveCanvas.getContext('2d');

  const paperGrad = ctx.createRadialGradient(w * 0.5, h * 0.56, 14, w * 0.5, h * 0.5, w * 0.68);
  paperGrad.addColorStop(0, '#fbe6bd');
  paperGrad.addColorStop(0.65, '#dfc08e');
  paperGrad.addColorStop(1, '#9e8259');
  ctx.fillStyle = paperGrad;
  ctx.fillRect(0, 0, w, h);

  const glowGrad = ectx.createRadialGradient(w * 0.5, h * 0.58, 12, w * 0.5, h * 0.5, w * 0.65);
  glowGrad.addColorStop(0, '#ffc46b');
  glowGrad.addColorStop(0.55, '#e38a30');
  glowGrad.addColorStop(1, '#522908');
  ectx.fillStyle = glowGrad;
  ectx.fillRect(0, 0, w, h);

  const drawLattice = (c, color) => {
    c.fillStyle = color;
    c.strokeStyle = color;
    const b = 16;
    c.fillRect(0, 0, w, b);
    c.fillRect(0, h - b, w, b);
    c.fillRect(0, 0, b, h);
    c.fillRect(w - b, 0, b, h);

    // Traditional "步步锦" stepped lattice
    c.lineWidth = 6;
    for (const p of [64, 128, 192]) {
      c.beginPath(); c.moveTo(p, b); c.lineTo(p, h - b); c.stroke();
      c.beginPath(); c.moveTo(b, p); c.lineTo(w - b, p); c.stroke();
    }
    c.lineWidth = 5;
    c.strokeRect(44, 44, w - 88, h - 88);
    c.strokeRect(86, 86, w - 172, h - 172);
  };

  drawLattice(ctx, '#291910');
  drawLattice(ectx, '#000000');

  const map = new THREE.CanvasTexture(colorCanvas);
  const emissiveMap = new THREE.CanvasTexture(emissiveCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  return { map, emissiveMap };
}

/**
 * 朱砂绢纱灯笼纹理
 */
export function createLanternTexture(label = '') {
  const w = 256;
  const h = 256;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#9e2614');
  grad.addColorStop(0.22, '#df5226');
  grad.addColorStop(0.5, '#ffaa4c');
  grad.addColorStop(0.78, '#df5226');
  grad.addColorStop(1, '#9e2614');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(52, 14, 6, 0.45)';
  ctx.lineWidth = 2.5;
  for (let y = 28; y < h; y += 28) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
  }
  for (let x = 0; x < w; x += 64) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
  }

  if (label) {
    ctx.fillStyle = 'rgba(35, 10, 5, 0.85)';
    ctx.font = 'bold 64px "Songti SC", "Noto Serif CJK SC", "STSong", serif';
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
 * 黑漆描金书法匾额纹理
 */
export function createSignboardTexture(text, opts = {}) {
  const { bg = '#18120e', border = '#9c7844', ink = '#ebd090', seal = '江湖' } = opts;
  const w = 512;
  const h = 160;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = border;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, w - 16, h - 16);
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, w - 36, h - 36);

  ctx.fillStyle = ink;
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = 4;
  ctx.font = 'bold 66px "Songti SC", "Noto Serif CJK SC", "STSong", "SimSun", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w * 0.47, h * 0.52);

  ctx.shadowBlur = 0;
  ctx.fillStyle = '#b52921';
  ctx.fillRect(w - 64, 34, 34, 34);
  ctx.fillStyle = '#f5ead6';
  ctx.font = 'bold 14px "Songti SC", serif';
  ctx.fillText(seal.slice(0, 2), w - 47, 52);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 布幌酒旗 / 茶旗纹理
 */
export function createBannerTexture(char, bgColor = '#e2d4b7', inkColor = '#1e1916') {
  const w = 256;
  const h = 512;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#283842';
  ctx.lineWidth = 18;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  ctx.strokeStyle = 'rgba(178, 44, 32, 0.78)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.44, 84, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = inkColor;
  ctx.font = 'bold 130px "Songti SC", "Noto Serif CJK SC", "STSong", serif';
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
  grad.addColorStop(0, '#2a4734');
  grad.addColorStop(0.45, '#4b7556');
  grad.addColorStop(1, '#233b2b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  for (let y = 64; y < h; y += 96) {
    ctx.fillStyle = '#192b1f';
    ctx.fillRect(0, y - 3, w, 6);
    ctx.fillStyle = 'rgba(215, 238, 210, 0.38)';
    ctx.fillRect(0, y + 3, w, 2.5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 柔和暖金灯笼辉光光晕贴图（用于 Additive Sprite 营造烟雨灯火朦胧感，无需重度后处理）
 */
export function createGlowHaloTexture() {
  const size = 128;
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d');

  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0.0, 'rgba(255, 224, 160, 0.92)');
  g.addColorStop(0.22, 'rgba(255, 152, 66, 0.52)');
  g.addColorStop(0.55, 'rgba(235, 92, 28, 0.16)');
  g.addColorStop(1.0, 'rgba(220, 70, 18, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 檐底飞椽木构纹理（1 个网格即可呈现密排飞椽，大幅降低 Draw Calls）
 */
export function createRafterSoffitTexture() {
  const w = 256;
  const h = 256;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#24160e';
  ctx.fillRect(0, 0, w, h);

  for (let x = 0; x < w; x += 16) {
    ctx.fillStyle = '#3b2518';
    ctx.fillRect(x + 3, 0, 9, h);
    ctx.fillStyle = 'rgba(10, 5, 2, 0.65)';
    ctx.fillRect(x, 0, 3, h);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

