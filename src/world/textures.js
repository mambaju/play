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
 * 将高度灰度画布转换为高精细度切线空间法线贴图（Tangent-Space Normal Map）
 */
export function heightCanvasToNormalTexture(heightCanvas, strength = 2.4) {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const hctx = heightCanvas.getContext('2d');
  const src = hctx.getImageData(0, 0, w, h).data;

  const outCanvas = makeCanvas(w, h);
  const octx = outCanvas.getContext('2d');
  const outImg = octx.createImageData(w, h);
  const dst = outImg.data;

  const sampleH = (x, y) => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return src[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      // 3x3 Sobel gradient for smooth, crisp 3D relief
      const tl = sampleH(x - 1, y - 1);
      const t = sampleH(x, y - 1);
      const tr = sampleH(x + 1, y - 1);
      const l = sampleH(x - 1, y);
      const r = sampleH(x + 1, y);
      const bl = sampleH(x - 1, y + 1);
      const b = sampleH(x, y + 1);
      const br = sampleH(x + 1, y + 1);

      const dX = (tr + 2 * r + br) - (tl + 2 * l + bl);
      const dY = (bl + 2 * b + br) - (tl + 2 * t + tr);

      const nx = -dX * strength;
      const ny = dY * strength;
      const nz = 1.0;
      const invLen = 1.0 / Math.hypot(nx, ny, nz);

      const idx = (y * w + x) * 4;
      dst[idx] = Math.floor(((nx * invLen) * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.floor(((ny * invLen) * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.floor(((nz * invLen) * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }

  octx.putImageData(outImg, 0, 0);
  const normalTex = new THREE.CanvasTexture(outCanvas);
  normalTex.wrapS = THREE.RepeatWrapping;
  normalTex.wrapT = THREE.RepeatWrapping;
  return normalTex;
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
 * 手绘江南油纸伞伞面纹理（512px 宣纸纤维伞面 + 28 根细竹骨 + 青丝绕线 + 水墨折枝寒梅桃花）
 */
export function createUmbrellaTexture(baseColor = '#efe6d5', accentColor = '#c95b72') {
  const size = 512;
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const c = size * 0.5;

  const grad = ctx.createRadialGradient(c, c, 12, c, c, c);
  grad.addColorStop(0, '#301d12');
  grad.addColorStop(0.06, '#6e4c30');
  grad.addColorStop(0.08, baseColor);
  grad.addColorStop(0.86, baseColor);
  grad.addColorStop(0.96, '#cbb89b');
  grad.addColorStop(1, '#8c7252');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle translucent tung-oil xuan-paper fiber mottling
  for (let i = 0; i < 240; i++) {
    const rx = hash2(i, 1.7) * size;
    const ry = hash2(i, 4.9) * size;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,250,240,0.08)' : 'rgba(130,100,65,0.04)';
    ctx.beginPath();
    ctx.arc(rx, ry, 6 + hash2(i, 8.3) * 18, 0, Math.PI * 2);
    ctx.fill();
  }

  // Concentric decorative silk rib-binding threads near hub & rim
  for (const [rad, col, lw] of [
    [54, 'rgba(158, 52, 42, 0.48)', 2.0],
    [62, 'rgba(54, 96, 84, 0.42)', 1.5],
    [232, 'rgba(72, 52, 34, 0.35)', 2.0]
  ]) {
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.arc(c, c, rad, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 28 radial bamboo umbrella ribs
  ctx.strokeStyle = 'rgba(68, 44, 24, 0.34)';
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(c, c);
    ctx.lineTo(c + Math.cos(a) * c, c + Math.sin(a) * c);
    ctx.stroke();
  }

  // Ink-wash sweeping plum/peach boughs painted across two quadrants of the umbrella
  function paintBranch(startAng, sweepSign) {
    ctx.strokeStyle = 'rgba(38, 30, 28, 0.72)';
    ctx.lineCap = 'round';
    let px = c + Math.cos(startAng) * 212;
    let py = c + Math.sin(startAng) * 212;
    for (let seg = 0; seg < 6; seg++) {
      const t = (seg + 1) / 6;
      const ang = startAng + sweepSign * t * 0.85;
      const rad = 212 - t * 118;
      const nx = c + Math.cos(ang) * rad;
      const ny = c + Math.sin(ang) * rad;
      ctx.lineWidth = 4.6 * (1 - t * 0.65);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.quadraticCurveTo((px + nx) * 0.5 + sweepSign * 8, (py + ny) * 0.5 - 6, nx, ny);
      ctx.stroke();

      // Five-petal blossoms & buds along the ink branch
      for (let b = 0; b < 3; b++) {
        const bx = nx + (hash2(seg * 7 + b, startAng) - 0.5) * 32;
        const by = ny + (hash2(b * 11, seg + 2) - 0.5) * 32;
        const br = 5.5 + hash2(bx, by) * 5.5;
        ctx.fillStyle = accentColor;
        ctx.globalAlpha = 0.78;
        for (let p = 0; p < 5; p++) {
          const pa = (p / 5) * Math.PI * 2 + seg;
          ctx.beginPath();
          ctx.arc(bx + Math.cos(pa) * br * 0.55, by + Math.sin(pa) * br * 0.55, br * 0.48, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#f5dc98';
        ctx.beginPath();
        ctx.arc(bx, by, br * 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1.0;
      }
      px = nx;
      py = ny;
    }
  }
  paintBranch(0.4, 1);
  paintBranch(Math.PI + 0.35, -1);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 江南青黛筒瓦与切线空间法线/粗糙度贴图（立体弧形板瓦与筒瓦沟槽）
 */
export function createRoofTileTextures() {
  const w = 512;
  const h = 512;
  const colorCanvas = makeCanvas(w, h);
  const bumpCanvas = makeCanvas(w, h);
  const roughCanvas = makeCanvas(w, h);
  const ctx = colorCanvas.getContext('2d');
  const bctx = bumpCanvas.getContext('2d');
  const rctx = roughCanvas.getContext('2d');

  ctx.fillStyle = '#1b2228';
  ctx.fillRect(0, 0, w, h);
  bctx.fillStyle = '#404040';
  bctx.fillRect(0, 0, w, h);
  rctx.fillStyle = '#787878';
  rctx.fillRect(0, 0, w, h);

  const cols = 16;
  const rows = 16;
  const colW = w / cols;
  const rowH = h / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * colW;
      const y = r * rowH;
      const jitter = (hash2(c, r) - 0.5) * 9;

      // Concave pan tile (板瓦水沟)
      const grad = ctx.createLinearGradient(x, y, x + colW, y);
      const baseL = 21 + jitter * 0.45;
      grad.addColorStop(0, `hsl(208, 16%, ${baseL - 5}%)`);
      grad.addColorStop(0.5, `hsl(205, 14%, ${baseL + 6}%)`);
      grad.addColorStop(1, `hsl(208, 16%, ${baseL - 5}%)`);
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, colW, rowH);

      // Raised cylindrical cover tile ridge (凸起筒瓦)
      const ridgeW = colW * 0.38;
      const rGrad = ctx.createLinearGradient(x - ridgeW * 0.5, y, x + ridgeW * 0.5, y);
      rGrad.addColorStop(0, '#10151a');
      rGrad.addColorStop(0.46, '#465460');
      rGrad.addColorStop(1, '#12181e');
      ctx.fillStyle = rGrad;
      ctx.fillRect(x - ridgeW * 0.5, y, ridgeW, rowH);

      // Overlapping tile lip shadow
      ctx.fillStyle = 'rgba(6, 9, 12, 0.82)';
      ctx.fillRect(x, y + rowH - 3.5, colW, 3.5);

      // Damp moss tint in older tile joints
      if (hash2(c * 3.1, r * 7.3) > 0.78) {
        ctx.fillStyle = 'rgba(64, 98, 68, 0.28)';
        ctx.fillRect(x + 2, y + 3, colW - 4, rowH - 6);
      }

      // Height profile for normal map: deep valley in pan tile, high rounded crown on cover ridge, sharp step at tile lip
      const bGrad = bctx.createLinearGradient(x, y, x + colW, y);
      bGrad.addColorStop(0, '#dcdcdc');
      bGrad.addColorStop(0.22, '#7c7c7c');
      bGrad.addColorStop(0.5, '#424242');
      bGrad.addColorStop(0.78, '#7c7c7c');
      bGrad.addColorStop(1, '#dcdcdc');
      bctx.fillStyle = bGrad;
      bctx.fillRect(x, y, colW, rowH - 3);

      const crownGrad = bctx.createLinearGradient(x - ridgeW * 0.5, y, x + ridgeW * 0.5, y);
      crownGrad.addColorStop(0, '#a8a8a8');
      crownGrad.addColorStop(0.5, '#ffffff');
      crownGrad.addColorStop(1, '#a8a8a8');
      bctx.fillStyle = crownGrad;
      bctx.fillRect(x - ridgeW * 0.5, y, ridgeW, rowH - 2);

      bctx.fillStyle = '#121212';
      bctx.fillRect(x, y + rowH - 3, colW, 3);

      // Water drains along the concave valley -> lower roughness (wetter sheen) in tile channels!
      const rg = rctx.createLinearGradient(x, y, x + colW, y);
      rg.addColorStop(0, '#969696');
      rg.addColorStop(0.5, '#444444');
      rg.addColorStop(1, '#969696');
      rctx.fillStyle = rg;
      rctx.fillRect(x, y, colW, rowH);
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  const normalMap = heightCanvasToNormalTexture(bumpCanvas, 2.8);
  for (const t of [map, bumpMap, roughnessMap, normalMap]) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(3, 2);
  }
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, bumpMap, normalMap, roughnessMap };
}

/**
 * 徽派岁月包浆粉墙纹理（檐下深褐色雨水流痕 + 墙根潮气返碱与剥落灰泥露青砖）
 */
export function createPlasterWallTexture() {
  const w = 512;
  const h = 512;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');

  const baseGrad = ctx.createLinearGradient(0, 0, 0, h);
  baseGrad.addColorStop(0, '#c2beb2');
  baseGrad.addColorStop(0.14, '#e6e2d7');
  baseGrad.addColorStop(0.72, '#dedad0');
  baseGrad.addColorStop(0.83, '#aba89e');
  baseGrad.addColorStop(0.85, '#434b4f');
  baseGrad.addColorStop(1, '#2f373a');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, w, h);

  // Organic FBM plaster mottling ("时间的包浆")
  for (let y = 0; y < h * 0.84; y += 8) {
    for (let x = 0; x < w; x += 8) {
      const n = fbm(x * 0.016, y * 0.016);
      ctx.fillStyle =
        n > 0.5
          ? `rgba(254, 251, 243, ${(n - 0.5) * 0.16})`
          : `rgba(74, 80, 76, ${(0.5 - n) * 0.19})`;
      ctx.fillRect(x, y, 8, 8);
    }
  }

  // Deep brown rainwater streaks beneath eave drip-lines (屋檐滴水线正下方的深褐色雨水流痕)
  for (let i = 0; i < 64; i++) {
    const x = hash2(i * 5.2, 3.4) * w;
    const len = 55 + hash2(i, 8.2) * 195;
    const wid = 2 + hash2(i, 6.1) * 5.5;
    const g = ctx.createLinearGradient(x, 0, x, len);
    g.addColorStop(0, 'rgba(64, 48, 36, 0.36)');
    g.addColorStop(0.45, 'rgba(72, 60, 48, 0.18)');
    g.addColorStop(1, 'rgba(72, 64, 56, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, wid, len);
  }

  // Peeling damp lime plaster near base exposing inner grey bricks + white efflorescence (潮气返碱与剥落灰泥)
  const dadoTop = Math.floor(h * 0.85);
  for (let i = 0; i < 18; i++) {
    const px = hash2(i * 3.7, 9.1) * (w - 40);
    const py = dadoTop - 10 - hash2(i, 4.4) * 58;
    const pw = 18 + hash2(i, 2.3) * 38;
    const ph = 12 + hash2(i, 7.8) * 26;

    // White alkaline efflorescence halo (返碱白斑)
    ctx.fillStyle = 'rgba(246, 246, 242, 0.34)';
    ctx.beginPath();
    ctx.ellipse(px + pw * 0.5, py + ph * 0.5, pw * 0.78, ph * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();

    // Exposed inner weathered grey brick patch (剥落露砖)
    if (i % 2 === 0) {
      ctx.fillStyle = '#565d5f';
      ctx.fillRect(px, py, pw, ph);
      ctx.strokeStyle = 'rgba(28, 32, 34, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(px, py, pw, ph);
      ctx.beginPath();
      ctx.moveTo(px, py + ph * 0.5);
      ctx.lineTo(px + pw, py + ph * 0.5);
      ctx.stroke();
    }
  }

  // Damp moss creeping up from base plinth
  for (let i = 0; i < 42; i++) {
    const mx = hash2(i * 4.1, 1.7) * w;
    const my = dadoTop + (hash2(i, 6.6) - 0.35) * 36;
    const mr = 8 + hash2(i, 2.9) * 18;
    ctx.fillStyle = 'rgba(42, 72, 46, 0.24)';
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Bottom grey-brick dado (青砖勒脚砖缝)
  ctx.strokeStyle = 'rgba(20, 24, 26, 0.58)';
  ctx.lineWidth = 2;
  for (let y = dadoTop; y < h; y += 16) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
    const off = (((y - dadoTop) / 16) % 2) * 24;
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
 * 烟雨湿润青石板街面（带高度凹陷贴图 heightMap：车辙凹槽与脚印洼地自动积水成镜，凸起处保留石材颗粒感）
 */
export function createBluestoneTextures() {
  const w = 512;
  const h = 512;
  const colorCanvas = makeCanvas(w, h);
  const roughCanvas = makeCanvas(w, h);
  const bumpCanvas = makeCanvas(w, h);
  const heightCanvas = makeCanvas(w, h);
  const ctx = colorCanvas.getContext('2d');
  const rctx = roughCanvas.getContext('2d');
  const bctx = bumpCanvas.getContext('2d');
  const hctx = heightCanvas.getContext('2d');

  ctx.fillStyle = '#1b2224';
  ctx.fillRect(0, 0, w, h);
  rctx.fillStyle = '#a8a8a8';
  rctx.fillRect(0, 0, w, h);
  bctx.fillStyle = '#181818';
  bctx.fillRect(0, 0, w, h);
  // Low joints collect water first (dark = low elevation)
  hctx.fillStyle = 'rgb(45, 45, 45)';
  hctx.fillRect(0, 0, w, h);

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

      // Granular stone chisel lines on raised faces
      ctx.strokeStyle = 'rgba(220, 235, 240, 0.055)';
      ctx.lineWidth = 1;
      for (let k = 4; k < sh; k += 5) {
        ctx.beginPath();
        ctx.moveTo(x + 2, y + k);
        ctx.lineTo(x + sw - 2, y + k);
        ctx.stroke();
      }

      if (hash2(c * 7.1, r * 4.3) > 0.50) {
        ctx.fillStyle = 'rgba(50, 84, 55, 0.46)';
        ctx.fillRect(x - 2.5, y + 4, 3.5, sh - 8);
      }

      const roughVal = Math.floor(110 + hash2(c * 4.7, r * 9.1) * 75);
      rctx.fillStyle = `rgb(${roughVal}, ${roughVal}, ${roughVal})`;
      rctx.fillRect(x, y, sw, sh);

      bctx.fillStyle = '#d4d4d4';
      bctx.fillRect(x + 1, y + 1, sw - 2, sh - 2);
      // Chisel striations & surface grain for crisp normal map relief
      bctx.strokeStyle = 'rgba(130, 130, 130, 0.55)';
      bctx.lineWidth = 1;
      for (let k = 3; k < sh - 2; k += 4) {
        bctx.beginPath();
        bctx.moveTo(x + 2, y + k);
        bctx.lineTo(x + sw - 2, y + k + (hash2(c, k) - 0.5) * 1.5);
        bctx.stroke();
      }

      // Slab elevation (165..235 = raised stone grain)
      const elev = Math.floor(168 + hash2(c * 9.3, r * 5.7) * 65);
      hctx.fillStyle = `rgb(${elev}, ${elev}, ${elev})`;
      hctx.fillRect(x + 1, y + 1, sw - 2, sh - 2);
    }
  }

  // Worn cart wheel-ruts running lengthwise along the street (车辙凹陷积水带)
  for (const rutX of [w * 0.28, w * 0.72]) {
    const rutGrad = hctx.createLinearGradient(rutX - 28, 0, rutX + 28, 0);
    rutGrad.addColorStop(0, 'rgba(30, 30, 30, 0)');
    rutGrad.addColorStop(0.5, 'rgba(22, 22, 22, 0.78)');
    rutGrad.addColorStop(1, 'rgba(30, 30, 30, 0)');
    hctx.fillStyle = rutGrad;
    hctx.fillRect(rutX - 28, 0, 56, h);

    // Subtle darker wear trace on color map along wheel ruts
    ctx.fillStyle = 'rgba(18, 22, 24, 0.16)';
    ctx.fillRect(rutX - 14, 0, 28, h);
  }

  // Worn footstep & rain-drip depressions (脚印与滴水凹洼)
  for (let i = 0; i < 18; i++) {
    const px = hash2(i, 12.4) * w;
    const py = hash2(i, 27.9) * h;
    const pr = 26 + hash2(i, 5.2) * 52;
    const hg = hctx.createRadialGradient(px, py, 2, px, py, pr);
    hg.addColorStop(0, 'rgba(14, 14, 14, 0.88)');
    hg.addColorStop(0.65, 'rgba(36, 36, 36, 0.55)');
    hg.addColorStop(1, 'rgba(90, 90, 90, 0)');
    hctx.fillStyle = hg;
    hctx.beginPath();
    hctx.arc(px, py, pr, 0, Math.PI * 2);
    hctx.fill();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  const normalMap = heightCanvasToNormalTexture(bumpCanvas, 2.3);
  const heightMap = new THREE.CanvasTexture(heightCanvas);
  for (const t of [map, roughnessMap, bumpMap, normalMap, heightMap]) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
  }
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, roughnessMap, bumpMap, normalMap, heightMap };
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

/**
 * 临水河埠头与石岸吃水线墨绿湿滑青苔贴花纹理
 */
export function createWaterlineMossTexture() {
  const w = 256;
  const h = 128;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, 'rgba(30, 58, 34, 0.0)');
  grad.addColorStop(0.35, 'rgba(32, 66, 38, 0.52)');
  grad.addColorStop(0.75, 'rgba(20, 48, 26, 0.86)');
  grad.addColorStop(1.0, 'rgba(14, 34, 18, 0.94)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 110; i++) {
    const mx = hash2(i, 2.3) * w;
    const my = h * 0.22 + hash2(i, 7.1) * h * 0.75;
    const mr = 4 + hash2(i, 4.9) * 14;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(46, 86, 48, 0.36)' : 'rgba(18, 42, 22, 0.42)';
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 江南天井/临水芭蕉宽叶透明贴图（雨打芭蕉物理微颤与立体声拍打声源）
 */
export function createPlantainLeafTexture() {
  const w = 256;
  const h = 512;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  // Broad lush emerald banana/plantain leaf blade
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(w * 0.5, h * 0.96);
  ctx.bezierCurveTo(w * 0.08, h * 0.78, w * 0.06, h * 0.24, w * 0.5, h * 0.03);
  ctx.bezierCurveTo(w * 0.94, h * 0.24, w * 0.92, h * 0.78, w * 0.5, h * 0.96);
  ctx.closePath();

  const leafGrad = ctx.createLinearGradient(0, 0, w, h);
  leafGrad.addColorStop(0, '#3d6e42');
  leafGrad.addColorStop(0.5, '#2e5934');
  leafGrad.addColorStop(1, '#224427');
  ctx.fillStyle = leafGrad;
  ctx.fill();

  // Natural wind/rain splits along leaf margin (芭蕉叶裂口)
  ctx.globalCompositeOperation = 'destination-out';
  for (const [sy, side] of [[0.28, -1], [0.46, 1], [0.64, -1], [0.55, -1], [0.35, 1]]) {
    ctx.beginPath();
    const edgeX = side < 0 ? 4 : w - 4;
    ctx.moveTo(edgeX, h * sy);
    ctx.lineTo(w * 0.5 + side * 14, h * (sy + 0.04));
    ctx.lineTo(edgeX, h * (sy + 0.028));
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';

  // Pale jade central midrib & parallel lateral veins
  ctx.strokeStyle = 'rgba(156, 194, 136, 0.75)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(w * 0.5, h * 0.98);
  ctx.lineTo(w * 0.5, h * 0.05);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(130, 170, 115, 0.22)';
  ctx.lineWidth = 1.5;
  for (let y = 45; y < h - 40; y += 18) {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(w * 0.5, y);
      ctx.lineTo(w * 0.5 + side * 95, y - 14);
      ctx.stroke();
    }
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 郊外芦苇渡口水墨芦苇丛透明贴图
 */
export function createReedFoliageTexture() {
  const w = 256;
  const h = 512;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  for (let i = 0; i < 18; i++) {
    const x0 = 20 + (i / 17) * (w - 40) + (hash2(i, 1.3) - 0.5) * 14;
    const lean = (hash2(i, 4.7) - 0.38) * 48;
    const topY = 44 + hash2(i, 8.1) * 115;

    // Slender olive-sage reed stalk
    ctx.strokeStyle = i % 2 === 0 ? '#556646' : '#435337';
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.moveTo(x0, h);
    ctx.quadraticCurveTo(x0 + lean * 0.42, (h + topY) * 0.52, x0 + lean, topY);
    ctx.stroke();

    // Long arching reed leaf blades branching off mid-stalk (修长芦叶)
    for (const leafFrac of [0.38, 0.62]) {
      const ly = THREE.MathUtils.lerp(h, topY, leafFrac);
      const lx = x0 + lean * leafFrac * 0.7;
      const dir = hash2(i, leafFrac * 19) > 0.5 ? 1 : -1;
      ctx.strokeStyle = 'rgba(78, 102, 62, 0.86)';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.quadraticCurveTo(lx + dir * 24, ly - 32, lx + dir * 44, ly - 10);
      ctx.stroke();
    }

    // Soft, feathery, misty-buff reed flower panicle (蓬松柔顺芦花穗)
    const px = x0 + lean;
    const py = topY;
    for (let f = 0; f < 16; f++) {
      const u = f / 15;
      const sy = py + u * 44;
      const sx = px - lean * u * 0.14;
      const side = (f % 2 === 0 ? 1 : -1) * (0.45 + Math.sin(u * Math.PI) * 0.75);
      const spread = side * (11 + hash2(i, f * 3.1) * 9) + lean * 0.16;
      const alpha = 0.42 + (1 - Math.abs(u - 0.4)) * 0.38;
      ctx.strokeStyle = f % 3 === 0
        ? `rgba(226, 214, 190, ${alpha.toFixed(2)})`
        : `rgba(198, 184, 156, ${(alpha * 0.9).toFixed(2)})`;
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(sx + spread * 0.55, sy - 11, sx + spread, sy - 19 - hash2(f, i) * 7);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 屋檐瓦缝杂草透明贴图
 */
export function createRoofWeedTexture() {
  const w = 128;
  const h = 128;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  for (let i = 0; i < 14; i++) {
    const x0 = 24 + hash2(i, 3.1) * 80;
    const dx = (hash2(i, 6.4) - 0.5) * 44;
    const topY = 18 + hash2(i, 9.2) * 48;
    ctx.strokeStyle = i % 2 === 0 ? '#4e7348' : '#3a5936';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x0, h);
    ctx.quadraticCurveTo(x0 + dx * 0.5, h * 0.55, x0 + dx, topY);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 夜雨初霁后残留的清晰泥水脚印贴花（用于雨后民俗探秘追踪线索）
 */
export function createMuddyFootprintTexture() {
  const size = 128;
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  function drawSole(cx, cy, rot) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    // Muddy damp rim + shimmering water sheen inside print
    ctx.fillStyle = 'rgba(28, 24, 20, 0.78)';
    ctx.beginPath();
    ctx.ellipse(0, -10, 11, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, 14, 8.5, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(130, 168, 182, 0.42)';
    ctx.beginPath();
    ctx.ellipse(0, -10, 7, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawSole(44, 54, -0.08);
  drawSole(84, 76, 0.08);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 徽派灰泥粉墙与勒脚青砖法线贴图（抹灰刀痕 + 剥落露砖凹陷 + 青砖砖缝立体起伏）
 */
export function createPlasterWallNormalTexture() {
  const w = 256;
  const h = 256;
  const hc = makeCanvas(w, h);
  const ctx = hc.getContext('2d');

  ctx.fillStyle = '#c6c6c6';
  ctx.fillRect(0, 0, w, h);

  const dadoTop = Math.floor(h * 0.85);
  // Subtle hand-troweled lime plaster undulations
  for (let y = 0; y < dadoTop; y += 4) {
    for (let x = 0; x < w; x += 4) {
      const n = Math.floor(175 + (fbm(x * 0.035, y * 0.035) - 0.5) * 60);
      ctx.fillStyle = `rgb(${n},${n},${n})`;
      ctx.fillRect(x, y, 4, 4);
    }
  }

  // Recessed exposed brick patches matching plaster patina
  for (let i = 0; i < 18; i += 2) {
    const px = hash2(i * 3.7, 9.1) * (w - 20);
    const py = dadoTop - 5 - hash2(i, 4.4) * 30;
    const pw = 10 + hash2(i, 2.3) * 20;
    const ph = 7 + hash2(i, 7.8) * 14;
    ctx.fillStyle = '#686868';
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = '#242424';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(px, py, pw, ph);
  }

  // Bottom brick dado mortar grooves
  ctx.fillStyle = '#9e9e9e';
  ctx.fillRect(0, dadoTop, w, h - dadoTop);
  ctx.strokeStyle = '#202020';
  ctx.lineWidth = 2;
  for (let y = dadoTop; y < h; y += 10) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
    const off = (((y - dadoTop) / 10) % 2) * 16;
    for (let x = off; x < w; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 10);
      ctx.stroke();
    }
  }

  return heightCanvasToNormalTexture(hc, 2.0);
}

/**
 * 老杉木深刻年轮与板缝切线法线贴图
 */
export function createWoodNormalTexture() {
  const w = 256;
  const h = 256;
  const hc = makeCanvas(w, h);
  const ctx = hc.getContext('2d');

  ctx.fillStyle = '#9a9a9a';
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 190; i++) {
    const y = (i / 190) * h;
    const v = Math.floor(120 + (hash2(i, 3.3) - 0.5) * 90);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, w, 1.5);
  }
  ctx.fillStyle = '#181818';
  for (let y = 64; y < h; y += 64) {
    ctx.fillRect(0, y, w, 2.5);
  }

  return heightCanvasToNormalTexture(hc, 2.1);
}

/**
 * 江南传统棉麻/绸缎衣料纹理与法线贴图（自然垂坠衣褶 + 经纬织纹 + 织锦云纹滚边）
 */
export function createFabricNormalTexture() {
  const size = 128;
  const hc = makeCanvas(size, size);
  const ctx = hc.getContext('2d');

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Soft vertical cloth drapery folds + fine linen weave crosshatch
      const fold = Math.sin((x / size) * Math.PI * 10) * 28 + Math.cos((x / size) * Math.PI * 22) * 12;
      const weave = ((x + y) % 2 === 0 ? 9 : -9);
      const val = Math.max(0, Math.min(255, Math.floor(140 + fold + weave)));
      ctx.fillStyle = `rgb(${val},${val},${val})`;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  const tex = heightCanvasToNormalTexture(hc, 1.45);
  tex.repeat.set(2, 2);
  return tex;
}

export function createHanfuFabricTexture(baseHex, trimHex = 0xc9b998) {
  const w = 128;
  const h = 256;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');

  const baseCol = new THREE.Color(baseHex);
  const trimCol = new THREE.Color(trimHex);
  const r = Math.floor(baseCol.r * 255);
  const g = Math.floor(baseCol.g * 255);
  const b = Math.floor(baseCol.b * 255);

  ctx.fillStyle = `rgb(${r},${g},${b})`;
  ctx.fillRect(0, 0, w, h);

  // Soft vertical drapery pleat shading
  for (let x = 0; x < w; x += 2) {
    const pleat = Math.sin((x / w) * Math.PI * 8) * 0.10 + Math.sin((x / w) * Math.PI * 18) * 0.04;
    ctx.fillStyle = pleat > 0 ? `rgba(255,250,240,${pleat})` : `rgba(8,12,16,${-pleat * 1.25})`;
    ctx.fillRect(x, 0, 2, h);
  }

  // Subtle Jiangnan woven cloud/fret brocade border near hem (bottom 14%)
  const hemY = Math.floor(h * 0.87);
  ctx.fillStyle = `rgba(${Math.floor(trimCol.r * 255)}, ${Math.floor(trimCol.g * 255)}, ${Math.floor(trimCol.b * 255)}, 0.42)`;
  ctx.fillRect(0, hemY, w, h - hemY);
  ctx.strokeStyle = `rgba(${Math.floor(trimCol.r * 255)}, ${Math.floor(trimCol.g * 255)}, ${Math.floor(trimCol.b * 255)}, 0.75)`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, hemY);
  ctx.lineTo(w, hemY);
  ctx.stroke();

  for (let x = 8; x < w; x += 16) {
    ctx.beginPath();
    ctx.arc(x, hemY + 14, 5, 0, Math.PI * 1.5);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 江南手编竹篾斗笠细纹与凹凸法线
 */
export function createBambooHatTextures() {
  const size = 256;
  const cc = makeCanvas(size, size);
  const hc = makeCanvas(size, size);
  const ctx = cc.getContext('2d');
  const hctx = hc.getContext('2d');
  const c = size * 0.5;

  const g = ctx.createRadialGradient(c, c, 6, c, c, c);
  g.addColorStop(0, '#5a4328');
  g.addColorStop(0.55, '#8c6f48');
  g.addColorStop(0.92, '#725938');
  g.addColorStop(1, '#3e2d1b');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  hctx.fillStyle = '#808080';
  hctx.fillRect(0, 0, size, size);

  // Concentric woven bamboo coils
  for (let rad = 10; rad < c; rad += 6) {
    ctx.strokeStyle = rad % 12 === 0 ? 'rgba(46, 32, 16, 0.52)' : 'rgba(214, 184, 132, 0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(c, c, rad, 0, Math.PI * 2);
    ctx.stroke();

    hctx.strokeStyle = rad % 12 === 0 ? '#dcdcdc' : '#464646';
    hctx.lineWidth = 2.5;
    hctx.beginPath();
    hctx.arc(c, c, rad, 0, Math.PI * 2);
    hctx.stroke();
  }

  // Radial bamboo ribs
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ctx.strokeStyle = 'rgba(52, 36, 18, 0.42)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(c, c);
    ctx.lineTo(c + Math.cos(a) * c, c + Math.sin(a) * c);
    ctx.stroke();

    hctx.strokeStyle = '#efefef';
    hctx.lineWidth = 2;
    hctx.beginPath();
    hctx.moveTo(c, c);
    hctx.lineTo(c + Math.cos(a) * c, c + Math.sin(a) * c);
    hctx.stroke();
  }

  const map = new THREE.CanvasTexture(cc);
  map.colorSpace = THREE.SRGBColorSpace;
  const normalMap = heightCanvasToNormalTexture(hc, 2.2);
  return { map, normalMap };
}

/**
 * 江南青花瓷器釉面纹理（用于茶肆青花茶叶罐、街角花缸与案头瓷瓶）
 */
export function createPorcelainTexture() {
  const w = 128;
  const h = 128;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#e7ecee';
  ctx.fillRect(0, 0, w, h);

  // Cobalt-blue scrolling lotus bands (青花缠枝纹)
  ctx.strokeStyle = '#2d4f7c';
  ctx.lineWidth = 3;
  for (const by of [18, h - 18]) {
    ctx.beginPath();
    ctx.moveTo(0, by);
    ctx.lineTo(w, by);
    ctx.stroke();
  }

  ctx.lineWidth = 2.2;
  for (let x = 16; x < w; x += 32) {
    ctx.beginPath();
    ctx.arc(x, h * 0.5, 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(45, 79, 124, 0.35)';
    ctx.beginPath();
    ctx.arc(x, h * 0.5, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 碧绿荷叶脉络与滚珠水滴贴图
 */
export function createLotusPadTexture() {
  const size = 256;
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const c = size * 0.5;

  const g = ctx.createRadialGradient(c, c, 4, c, c, c);
  g.addColorStop(0, '#4f8252');
  g.addColorStop(0.55, '#2d5c38');
  g.addColorStop(0.92, '#22472b');
  g.addColorStop(1, '#193620');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  // Radial pale-jade lotus leaf veins
  ctx.strokeStyle = 'rgba(154, 198, 138, 0.45)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(c, c);
    ctx.quadraticCurveTo(
      c + Math.cos(a + 0.08) * c * 0.55,
      c + Math.sin(a + 0.08) * c * 0.55,
      c + Math.cos(a) * c * 0.96,
      c + Math.sin(a) * c * 0.96
    );
    ctx.stroke();
  }

  // Rolling silvery rainwater pearl drop on lotus leaf ("珠落玉盘")
  ctx.fillStyle = 'rgba(225, 248, 252, 0.78)';
  ctx.beginPath();
  ctx.arc(c + 18, c - 12, 5.5, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 听雨茶肆室内绫裱水墨烟雨山水立轴堂画贴图
 */
export function createInkScrollTexture() {
  const w = 256;
  const h = 512;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');

  // Pale celadon-beige silk brocade mounting border (绫绢装裱边框)
  ctx.fillStyle = '#c8c3b2';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#8b836f';
  ctx.lineWidth = 3;
  ctx.strokeRect(10, 14, w - 20, h - 28);

  // Inner warm xuan-paper painting core
  const px = 24;
  const py = 58;
  const pw = w - 48;
  const ph = h - 124;
  const paperG = ctx.createLinearGradient(0, py, 0, py + ph);
  paperG.addColorStop(0, '#ebe3d0');
  paperG.addColorStop(0.6, '#e2d7c0');
  paperG.addColorStop(1, '#d7cbb2');
  ctx.fillStyle = paperG;
  ctx.fillRect(px, py, pw, ph);
  ctx.strokeStyle = '#5c5243';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(px, py, pw, ph);

  // Layered misty Jiangnan ink mountains ("远山如黛")
  const layers = [
    { base: py + 150, amp: 38, col: 'rgba(72, 86, 90, 0.32)', freq: 0.025, off: 0.4 },
    { base: py + 205, amp: 46, col: 'rgba(46, 58, 62, 0.52)', freq: 0.032, off: 1.9 },
    { base: py + 268, amp: 34, col: 'rgba(28, 36, 38, 0.76)', freq: 0.038, off: 3.5 }
  ];
  for (const l of layers) {
    ctx.fillStyle = l.col;
    ctx.beginPath();
    ctx.moveTo(px, py + ph);
    for (let x = px; x <= px + pw; x += 6) {
      const y = l.base - Math.abs(Math.sin(x * l.freq + l.off)) * l.amp - Math.sin(x * 0.06) * 10;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(px + pw, py + ph);
    ctx.closePath();
    ctx.fill();
  }

  // Soft white river mist band & solitary ink skiff
  const mistG = ctx.createLinearGradient(0, py + 235, 0, py + 315);
  mistG.addColorStop(0, 'rgba(232, 223, 204, 0)');
  mistG.addColorStop(0.5, 'rgba(232, 223, 204, 0.78)');
  mistG.addColorStop(1, 'rgba(232, 223, 204, 0)');
  ctx.fillStyle = mistG;
  ctx.fillRect(px + 2, py + 235, pw - 4, 80);

  // Tiny ink skiff on the misty river
  ctx.strokeStyle = '#1e2224';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(px + 72, py + 325);
  ctx.quadraticCurveTo(px + 96, py + 333, px + 122, py + 323);
  ctx.stroke();

  // Vertical calligraphy inscription & cinnabar artist seal
  ctx.fillStyle = '#26221e';
  ctx.font = 'bold 20px "Songti SC", "Noto Serif CJK SC", serif';
  const poem = ['烟', '雨', '听', '茶'];
  poem.forEach((ch, idx) => {
    ctx.fillText(ch, px + pw - 34, py + 42 + idx * 25);
  });
  ctx.fillStyle = '#a82c22';
  ctx.fillRect(px + pw - 34, py + 148, 16, 16);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}



