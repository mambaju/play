import * as THREE from 'three';
import {
  createWaterNormalTexture,
  createWillowFoliageTexture,
  createPeachBlossomTexture,
  createBambooFoliageTexture,
  createRoofTileTextures,
  createPlasterWallTexture,
  createBluestoneTextures,
  createAgedWoodTexture,
  createWovenMatTexture,
  createWindowLatticeTextures,
  createLanternTexture,
  createSignboardTexture,
  createBannerTexture,
  createBambooTexture,
  createGlowHaloTexture,
  createRafterSoffitTexture,
  createWaterlineMossTexture,
  createPlantainLeafTexture,
  createReedFoliageTexture,
  createRoofWeedTexture,
  createMuddyFootprintTexture,
  createPlasterWallNormalTexture,
  createWoodNormalTexture,
  createBambooHatTextures,
  createPorcelainTexture,
  createLotusPadTexture,
  createInkScrollTexture
} from './textures.js';
import {
  enhanceWithPorosityShader,
  enhanceWithRainFoliageWPO,
  createInkWashHLODMaterial
} from './shaders.js';

/**
 * 构建四面闭合中式歇山飞檐翘角屋顶（含正脊、四条弧形戗脊、翘角脊兽、檐底飞椽与瓦缝杂草）
 */
function createHipGableRoof(width, depth, ridgeHeight, mats, opts = {}) {
  const {
    ridgeRatio = 0.46,
    cornerLift = 0.44,
    withRafters = true,
    withWeeds = false
  } = opts;

  const group = new THREE.Group();
  const segX = 14;
  const segZ = 14;
  const geom = new THREE.PlaneGeometry(width, depth, segX, segZ);
  geom.rotateX(-Math.PI * 0.5);

  const pos = geom.attributes.position;
  const uv = geom.attributes.uv;
  const halfW = width * 0.5;
  const halfD = depth * 0.5;
  const ridgeHalf = width * ridgeRatio * 0.5;
  const hipSpanX = Math.max(0.01, halfW - ridgeHalf);

  function evalRoofY(x, z) {
    const dx = Math.max(0, Math.abs(x) - ridgeHalf) / hipSpanX;
    const dz = Math.abs(z) / halfD;
    const t = Math.min(1.15, Math.max(dx, dz));
    const baseCurve = ridgeHeight * Math.pow(Math.max(0, 1 - t), 1.45);
    const nx = Math.abs(x) / halfW;
    const nz = Math.abs(z) / halfD;
    const flare = Math.pow(nx * nz, 1.85) * cornerLift;
    return baseCurve + flare;
  }

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const nx = Math.abs(x) / halfW;
    const nz = Math.abs(z) / halfD;
    const y = evalRoofY(x, z);
    const sweep = 1 + Math.pow(nx * nz, 2.2) * 0.055;
    pos.setXYZ(i, x * sweep, y, z * sweep);
    uv.setXY(i, (x / width + 0.5) * (width * 0.42), (z / depth + 0.5) * (depth * 0.42));
  }
  geom.computeVertexNormals();

  const roofMesh = new THREE.Mesh(geom, mats.roofDouble);
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  group.add(roofMesh);

  const soffit = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.90, 0.09, depth * 0.90),
    withRafters ? mats.rafterSoffit : mats.darkWood
  );
  soffit.position.y = 0.06;
  group.add(soffit);

  const mainRidgeLen = ridgeHalf * 2 + 0.34;
  // Pierced Huizhou openwork ridge base + rounded barrel ridge cap (徽派透雕花脊与筒脊)
  const ridgeBase = new THREE.Mesh(
    new THREE.BoxGeometry(mainRidgeLen, 0.14, 0.24),
    mats.ridgeDark
  );
  ridgeBase.position.y = ridgeHeight + 0.04;
  const ridgeBarrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, mainRidgeLen + 0.08, 10),
    mats.ridgeDark
  );
  ridgeBarrel.rotation.z = Math.PI * 0.5;
  ridgeBarrel.position.y = ridgeHeight + 0.15;
  group.add(ridgeBase, ridgeBarrel);

  // Sculpted Dragon-Tail Chiwen Ridge Finials (曲尾鸱吻脊兽)
  for (const sx of [-1, 1]) {
    const cwGroup = new THREE.Group();
    cwGroup.position.set(sx * (ridgeHalf + 0.12), ridgeHeight + 0.22, 0);
    const cwBase = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.22), mats.ridgeDark);
    const cwTail = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.055, 6, 12, Math.PI * 0.85),
      mats.ridgeDark
    );
    cwTail.position.set(-sx * 0.06, 0.18, 0);
    cwTail.rotation.z = sx > 0 ? 0.35 : Math.PI - 0.35;
    cwGroup.add(cwBase, cwTail);
    group.add(cwGroup);
  }

  // Eave fascia drip-tile trim (檐口瓦当滴水压条)
  for (const sz of [-1, 1]) {
    const eaveY = evalRoofY(0, sz * halfD);
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(width * 0.94, 0.075, 0.08), mats.ridgeDark);
    fascia.position.set(0, eaveY - 0.02, sz * (halfD - 0.03));
    group.add(fascia);
  }

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const pts = [];
      for (let k = 0; k <= 6; k++) {
        const u = k / 6;
        const px = sx * THREE.MathUtils.lerp(ridgeHalf, halfW * 1.04, u);
        const pz = sz * THREE.MathUtils.lerp(0, halfD * 1.04, u);
        const py = evalRoofY(px / 1.03, pz / 1.03) + 0.05;
        pts.push(new THREE.Vector3(px, py, pz));
      }
      const hipTube = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, 0.072, 6, false),
        mats.ridgeDark
      );
      group.add(hipTube);

      const tip = pts[pts.length - 1];
      // Upturned flying-eave corner horn + projecting wooden corner beam (戗脊翘角与老角梁)
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.32, 6), mats.ridgeDark);
      horn.position.set(tip.x, tip.y + 0.15, tip.z);
      horn.rotation.z = -sx * 0.32;
      horn.rotation.x = sz * 0.32;
      group.add(horn);

      if (withRafters) {
        const cornerBeam = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.10, 0.55), mats.darkWood);
        cornerBeam.position.set(tip.x * 0.92, tip.y - 0.10, tip.z * 0.92);
        cornerBeam.rotation.y = Math.atan2(tip.x, tip.z);
        group.add(cornerBeam);
      }
    }
  }

  // Optional tile-crevice weeds shivering in the rain (瓦缝杂草受雨微颤)
  if (withWeeds) {
    for (const [wx, wz] of [
      [-width * 0.22, depth * 0.32],
      [width * 0.18, -depth * 0.28],
      [0.1, depth * 0.38]
    ]) {
      const wy = evalRoofY(wx, wz);
      const tuft = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.38), mats.roofWeed);
      tuft.position.set(wx, wy + 0.16, wz);
      tuft.rotation.y = wx * 2.1;
      group.add(tuft);
    }
  }

  return group;
}

/**
 * 构建六角/四角攒尖飞檐水榭亭顶
 */
function createPavilionRoof(radius, height, sides, mats) {
  const group = new THREE.Group();
  const geom = new THREE.ConeGeometry(radius, height, sides, 10, true);
  const pos = geom.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = (height * 0.5 - y) / height;
    const flare = Math.pow(t, 1.32);
    const scale = flare / Math.max(t, 0.001);
    const lift = Math.pow(t, 3.1) * 0.42;
    pos.setXYZ(i, x * scale, (1 - Math.pow(t, 0.8)) * height - height * 0.38 + lift, z * scale);
  }
  geom.computeVertexNormals();

  const mesh = new THREE.Mesh(geom, mats.roofDouble);
  mesh.rotation.y = Math.PI / sides;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

  for (let s = 0; s < sides; s++) {
    const ang = (s / sides) * Math.PI * 2 + Math.PI / sides;
    const pts = [];
    for (let k = 0; k <= 6; k++) {
      const t = k / 6;
      const r = radius * Math.pow(t, 1.32);
      const y = (1 - Math.pow(t, 0.8)) * height - height * 0.38 + Math.pow(t, 3.1) * 0.42 + 0.04;
      pts.push(new THREE.Vector3(Math.sin(ang) * r, y, Math.cos(ang) * r));
    }
    const rib = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 6, 0.05, 5, false),
      mats.ridgeDark
    );
    group.add(rib);
  }

  const gourd = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), mats.bronze);
  gourd.position.y = height * 0.75;
  group.add(gourd);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.38, 8), mats.bronze);
  spire.position.y = height * 1.02;
  group.add(spire);

  return group;
}

/**
 * 徽派阶梯马头墙
 */
function createHorseHeadWall(depth, baseHeight, tiers, mats) {
  const group = new THREE.Group();
  const wallThick = 0.28;
  for (let i = 0; i < tiers; i++) {
    const tierSpan = depth * (1 - i * 0.25);
    const tierH = baseHeight + i * 0.66;
    const wall = new THREE.Mesh(new THREE.BoxGeometry(wallThick, tierH, tierSpan), mats.plaster);
    wall.position.y = tierH * 0.5;
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);

    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(wallThick + 0.18, 0.13, tierSpan + 0.30),
      mats.ridgeDark
    );
    cap.position.y = tierH + 0.065;
    group.add(cap);

    // Decorative dark brick sub-cornice molding under horse-head cap
    const subMolding = new THREE.Mesh(
      new THREE.BoxGeometry(wallThick + 0.08, 0.07, tierSpan + 0.10),
      mats.ridgeDark
    );
    subMolding.position.y = tierH - 0.03;
    group.add(subMolding);

    for (const sz of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.32, 5), mats.ridgeDark);
      horn.position.set(0, tierH + 0.22, sz * (tierSpan * 0.5 + 0.12));
      horn.rotation.x = sz * 0.44;
      horn.rotation.y = Math.PI * 0.25;
      group.add(horn);
    }
  }
  return group;
}

/**
 * 六角木骨朱砂绢纱宫灯（带雕花上下木盖、六根细木立骨、铜吊环、垂坠朱穗与柔雾光晕）
 */
function createHangingLantern(mats, withPointLight = false) {
  const pivot = new THREE.Group();

  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.28, 6), mats.darkWood);
  cord.position.y = -0.14;
  pivot.add(cord);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.008, 6, 10), mats.bronze || mats.darkWood);
  ring.position.y = -0.29;
  pivot.add(ring);

  // Flared hexagonal upper palace-lantern eave cap
  const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.25, 0.09, 6), mats.darkWood);
  topCap.position.y = -0.35;
  pivot.add(topCap);

  // Glowing hexagonal silk core
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.17, 0.42, 6), mats.lantern);
  body.position.y = -0.58;
  pivot.add(body);

  // 6 delicate dark-wood vertical corner ribs framing the glowing silk panels
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.44, 4), mats.darkWood);
    rib.position.set(Math.cos(a) * 0.192, -0.58, Math.sin(a) * 0.192);
    rib.rotation.z = Math.cos(a) * 0.06;
    rib.rotation.x = -Math.sin(a) * 0.06;
    pivot.add(rib);
  }

  // Hexagonal lower wooden frame + golden bead + crimson silk tassel
  const botCap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.10, 0.07, 6), mats.darkWood);
  botCap.position.y = -0.81;
  pivot.add(botCap);

  const bead = new THREE.Mesh(new THREE.SphereGeometry(0.026, 6, 6), mats.bronze || mats.cinnabar);
  bead.position.y = -0.86;
  const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.008, 0.28, 6), mats.cinnabar);
  tassel.position.y = -1.01;
  pivot.add(bead, tassel);

  const halo = new THREE.Sprite(mats.lanternHalo);
  halo.position.set(0, -0.58, 0);
  halo.scale.set(1.75, 1.75, 1);
  pivot.add(halo);

  let light = null;
  if (withPointLight) {
    light = new THREE.PointLight(0xff8e3c, 3.2, 15.0, 1.65);
    light.position.set(0, -0.58, 0);
    pivot.add(light);
  }

  return { pivot, light, body, halo };
}

/**
 * 徽派雕花支摘木棂窗（含挑出披水窗楣、雕花窗托与支起半扇木窗）
 */
function createDetailedWindow(width, height, mats, withCasement = true) {
  const winGroup = new THREE.Group();
  const pane = new THREE.Mesh(new THREE.BoxGeometry(0.08, height, width), mats.windowLattice);
  winGroup.add(pane);

  // Sloped overhanging rain-hood above window (挑出青瓦窗楣披檐)
  const rainHood = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.07, width + 0.34),
    mats.ridgeDark
  );
  rainHood.position.set(0.11, height * 0.5 + 0.12, 0);
  rainHood.rotation.z = -0.18;
  rainHood.castShadow = true;
  winGroup.add(rainHood);

  const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.10, width + 0.18), mats.darkWood);
  topBar.position.y = height * 0.5 + 0.04;
  const botSill = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, width + 0.24), mats.darkWood);
  botSill.position.y = -height * 0.5 - 0.04;
  winGroup.add(topBar, botSill);

  for (const sz of [-1, 1]) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.18, height + 0.12, 0.10), mats.darkWood);
    jamb.position.z = sz * (width * 0.5 + 0.04);
    // Carved wooden sill corbel bracket beneath window corners
    const corbel = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.08), mats.darkWood);
    corbel.position.set(0.04, -height * 0.5 - 0.14, sz * (width * 0.38));
    winGroup.add(jamb, corbel);
  }

  let shutter = null;
  if (withCasement) {
    shutter = new THREE.Mesh(new THREE.BoxGeometry(0.05, height * 0.54, width * 0.96), mats.wood);
    shutter.position.set(0.21, height * 0.26, 0);
    shutter.rotation.z = -0.54;
    winGroup.add(shutter);
  }
  winGroup.userData.shutter = shutter;
  return winGroup;
}

// Shared parametric hollow-trough rockered Wupeng hull geometry (翘首翘尾内凹梭形木船壳)
let sharedWupengHullGeom = null;
function getWupengHullGeometry() {
  if (sharedWupengHullGeom) return sharedWupengHullGeom;

  const zSteps = 22;
  const uSteps = 10; // Cross-section U-profile from port gunwale (-1) -> flat bilge -> starboard gunwale (+1)
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iz = 0; iz <= zSteps; iz++) {
    const tz = iz / zSteps; // 0 = stern (-2.75), 1 = bow (+2.85)
    const z = THREE.MathUtils.lerp(-2.72, 2.82, tz);
    //梭形半宽包络：船腹饱满、船首尖削、船尾方收
    const s = tz;
    const widthEnv = Math.sin(Math.pow(s, 0.82) * Math.PI) * 0.90 + (1 - s) * 0.16 * Math.sin(s * Math.PI * 0.5);
    const halfW = Math.max(0.06, widthEnv);
    // 船底龙骨翘曲曲线 (Rocker curve: bow & stern curve gracefully upward out of water!)
    const rockerY = Math.pow(Math.abs(tz - 0.46) * 1.92, 2.35) * 0.24;
    const sheerHeight = 0.36 + Math.pow(Math.abs(tz - 0.48) * 1.8, 2.0) * 0.10;

    for (let iu = 0; iu <= uSteps; iu++) {
      const u = (iu / uSteps) * 2 - 1; // -1 .. +1
      const absU = Math.abs(u);
      // Flat bottom bilge for |u| < 0.55, flaring smoothly up to gunwales for |u| >= 0.55
      const x = Math.sign(u) * Math.pow(absU, 0.78) * halfW;
      const sideRise = absU < 0.48 ? 0 : Math.pow((absU - 0.48) / 0.52, 1.55) * sheerHeight;
      const y = 0.04 + rockerY + sideRise;

      positions.push(x, y, z);
      uvs.push((u + 1) * 0.75, tz * 3.0);
    }
  }

  const stride = uSteps + 1;
  for (let iz = 0; iz < zSteps; iz++) {
    for (let iu = 0; iu < uSteps; iu++) {
      const a = iz * stride + iu;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  sharedWupengHullGeom = geom;
  return geom;
}

/**
 * 栩栩如生的江南乌篷摇橹船模型
 * 包含：翘首翘尾内凹梭形木船壳、船舷护木、前甲板将军柱与盘绳、舱内格栅地板与青瓷酒坛、双节叠合竹篾乌篷、曲柄宽叶摇橹
 */
export function createWupengBoat(mats, opts = {}) {
  const { hasCanopy = true, scale = 1 } = opts;
  const boat = new THREE.Group();
  boat.scale.setScalar(scale);

  const hullMat = mats.darkWoodDouble || new THREE.MeshStandardMaterial({
    map: mats.darkWood.map,
    normalMap: mats.darkWood.normalMap || null,
    roughness: 0.46,
    side: THREE.DoubleSide
  });

  // 1. Hollow rockered planked wooden hull
  const hull = new THREE.Mesh(getWupengHullGeometry(), hullMat);
  hull.castShadow = true;
  hull.receiveShadow = true;
  boat.add(hull);

  // Port & Starboard curved wooden gunwale rails (左右船舷压条)
  for (const sx of [-1, 1]) {
    const railPts = [
      new THREE.Vector3(sx * 0.24, 0.58, -2.65),
      new THREE.Vector3(sx * 0.78, 0.43, -1.25),
      new THREE.Vector3(sx * 0.92, 0.40, 0.05),
      new THREE.Vector3(sx * 0.72, 0.45, 1.45),
      new THREE.Vector3(sx * 0.08, 0.66, 2.78)
    ];
    const gunwale = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPts), 16, 0.036, 6, false),
      mats.wood
    );
    gunwale.castShadow = true;
    boat.add(gunwale);
  }

  // 2. Interior bilge floorboards, bow deck, stern sculling platform & cross-thwarts
  const bilgeFloor = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.04, 3.1), mats.wood);
  bilgeFloor.position.set(0, 0.14, 0.0);
  bilgeFloor.receiveShadow = true;
  boat.add(bilgeFloor);

  // Foredeck (船头甲板 + 系缆木桩 + 麻绳盘卷)
  const foreDeck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.58, 1.05, 4), mats.wood);
  foreDeck.rotation.x = Math.PI * 0.5;
  foreDeck.rotation.z = Math.PI * 0.25;
  foreDeck.scale.set(1.0, 1.0, 0.12);
  foreDeck.position.set(0, 0.42, 2.05);
  boat.add(foreDeck);

  const mooringPost = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.20, 8), mats.darkWood);
  mooringPost.position.set(0, 0.51, 2.15);
  const ropeCoil = new THREE.Mesh(
    new THREE.TorusGeometry(0.11, 0.028, 6, 14),
    new THREE.MeshStandardMaterial({ color: 0x9e8762, roughness: 0.88 })
  );
  ropeCoil.rotation.x = Math.PI * 0.5;
  ropeCoil.position.set(-0.14, 0.46, 1.85);
  boat.add(mooringPost, ropeCoil);

  // Stern sculling deck (船尾艄台) & two interior cabin thwarts (舱内横凳)
  const sternDeck = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.05, 1.05), mats.wood);
  sternDeck.position.set(0, 0.36, -1.95);
  sternDeck.rotation.x = -0.10;
  boat.add(sternDeck);

  for (const tz of [-0.95, 0.95]) {
    const thwart = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.045, 0.26), mats.wood);
    thwart.position.set(0, 0.29, tz);
    boat.add(thwart);
  }

  // Interior cabin life details: glazed stoneware wine/tea jar
  const cabinJar = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0x4b3425, roughness: 0.28 })
  );
  cabinJar.scale.set(1, 1.18, 1);
  cabinJar.position.set(-0.28, 0.26, 0.55);
  boat.add(cabinJar);

  // 3. Dual Overlapping Arched Woven-Bamboo Wupeng Canopy (绍兴/江南双节叠合乌篷席棚)
  if (hasCanopy) {
    const mainCanopyGeom = new THREE.CylinderGeometry(0.74, 0.74, 1.38, 18, 1, true, 0, Math.PI);
    mainCanopyGeom.rotateZ(Math.PI * 0.5);
    mainCanopyGeom.rotateY(Math.PI * 0.5);
    const mainCanopy = new THREE.Mesh(mainCanopyGeom, mats.wovenCanopy);
    mainCanopy.position.set(0, 0.36, -0.32);
    mainCanopy.scale.set(1.0, 0.94, 1.0);
    mainCanopy.castShadow = true;
    boat.add(mainCanopy);

    // Slightly smaller forward sliding canopy leaf
    const foreCanopyGeom = new THREE.CylinderGeometry(0.70, 0.70, 1.02, 18, 1, true, 0, Math.PI);
    foreCanopyGeom.rotateZ(Math.PI * 0.5);
    foreCanopyGeom.rotateY(Math.PI * 0.5);
    const foreCanopy = new THREE.Mesh(foreCanopyGeom, mats.wovenCanopy);
    foreCanopy.position.set(0, 0.35, 0.58);
    foreCanopy.scale.set(1.0, 0.92, 1.0);
    foreCanopy.castShadow = true;
    boat.add(foreCanopy);

    for (const [rz, rad] of [[-0.98, 0.75], [-0.32, 0.75], [0.34, 0.75], [1.06, 0.71]]) {
      const rib = new THREE.Mesh(
        new THREE.TorusGeometry(rad, 0.022, 6, 18, Math.PI),
        mats.darkWood
      );
      rib.position.set(0, 0.35, rz);
      rib.scale.set(1, 0.93, 1);
      boat.add(rib);
    }
  } else {
    // Open fishing boat props: woven bamboo fish baskets & folded net!
    for (const [bx, bz] of [[-0.22, -0.2], [0.24, 0.35]]) {
      const fishBasket = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.16, 0.24, 10), mats.wovenCanopy);
      fishBasket.position.set(bx, 0.27, bz);
      boat.add(fishBasket);
    }
  }

  // 4. Sculpted Curved Jiangnan Sculling Oar (曲柄宽叶摇橹 + 橹枢)
  const oarPivot = new THREE.Group();
  oarPivot.position.set(0.34, 0.44, -1.92);

  const oarShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.032, 1.75, 8), mats.wood);
  oarShaft.position.set(0.08, -0.02, -0.42);
  oarShaft.rotation.x = 1.32;
  oarShaft.rotation.z = -0.15;
  oarPivot.add(oarShaft);

  // Widened flat hydrodynamic sculling blade dipping into the canal behind stern
  const oarBlade = new THREE.Mesh(new THREE.BoxGeometry(0.13, 1.35, 0.026), mats.wood);
  oarBlade.position.set(0.22, -0.28, -1.68);
  oarBlade.rotation.x = 1.36;
  oarBlade.rotation.z = -0.15;
  oarPivot.add(oarBlade);
  boat.add(oarPivot);

  // 5. Slender Bow Bamboo Lantern Pole & Warm Silk Lantern
  const polePts = [
    new THREE.Vector3(0, 0.42, 2.22),
    new THREE.Vector3(0, 1.02, 2.42),
    new THREE.Vector3(0, 1.38, 2.60)
  ];
  const pole = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(polePts), 8, 0.022, 6, false),
    mats.bamboo || mats.darkWood
  );
  boat.add(pole);

  const lanternData = createHangingLantern(mats, false);
  lanternData.pivot.scale.setScalar(0.58);
  lanternData.pivot.position.set(0, 1.38, 2.60);
  boat.add(lanternData.pivot);

  return { boat, oarPivot, lanternData };
}

/**
 * 构建完整四层立体烟雨古镇
 */
export function buildJianghuTown(scene) {
  const root = new THREE.Group();
  scene.add(root);

  const roofTex = createRoofTileTextures();
  const plasterTex = createPlasterWallTexture();
  const plasterNormalTex = createPlasterWallNormalTexture();
  const stoneTex = createBluestoneTextures();
  const woodTex = createAgedWoodTexture('#4a3122');
  const darkWoodTex = createAgedWoodTexture('#24160e');
  const woodNormalTex = createWoodNormalTexture();
  const rafterSoffitTex = createRafterSoffitTexture();
  const wovenMatTex = createWovenMatTexture();
  const bambooBasketTex = createBambooHatTextures();
  const porcelainTex = createPorcelainTexture();
  const lotusPadTex = createLotusPadTexture();
  const winTex = createWindowLatticeTextures();
  const lanternTex = createLanternTexture('烟雨');
  const haloTex = createGlowHaloTexture();
  const bambooTex = createBambooTexture();
  const willowLeafTex = createWillowFoliageTexture();
  const peachBlossomTex = createPeachBlossomTexture();
  const bambooLeafTex = createBambooFoliageTexture();
  const mossTex = createWaterlineMossTexture();
  const plantainTex = createPlantainLeafTexture();
  const reedTex = createReedFoliageTexture();
  const roofWeedTex = createRoofWeedTexture();
  const footprintTex = createMuddyFootprintTexture();
  const waterNormals = createWaterNormalTexture();

  const streetStoneMap = stoneTex.map.clone();
  streetStoneMap.needsUpdate = true;
  streetStoneMap.repeat.set(6, 30);
  const streetRoughMap = stoneTex.roughnessMap.clone();
  streetRoughMap.needsUpdate = true;
  streetRoughMap.repeat.set(6, 30);
  const streetNormalMap = stoneTex.normalMap.clone();
  streetNormalMap.needsUpdate = true;
  streetNormalMap.repeat.set(6, 30);
  const streetHeightMap = stoneTex.heightMap.clone();
  streetHeightMap.needsUpdate = true;
  streetHeightMap.repeat.set(6, 30);

  const mats = {
    roofDouble: new THREE.MeshStandardMaterial({
      map: roofTex.map,
      normalMap: roofTex.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: roofTex.roughnessMap,
      roughness: 0.42,
      metalness: 0.08,
      side: THREE.DoubleSide
    }),
    ridgeDark: new THREE.MeshStandardMaterial({
      color: 0x1b2228,
      normalMap: plasterNormalTex,
      normalScale: new THREE.Vector2(0.35, 0.35),
      roughness: 0.40,
      metalness: 0.12
    }),
    plaster: new THREE.MeshStandardMaterial({
      map: plasterTex,
      normalMap: plasterNormalTex,
      normalScale: new THREE.Vector2(0.72, 0.72),
      roughness: 0.80,
      metalness: 0.02
    }),
    streetStone: new THREE.MeshStandardMaterial({
      map: streetStoneMap,
      roughnessMap: streetRoughMap,
      normalMap: streetNormalMap,
      normalScale: new THREE.Vector2(0.82, 0.82),
      roughness: 0.56,
      metalness: 0.10
    }),
    bridgeStone: new THREE.MeshStandardMaterial({
      map: stoneTex.map,
      roughnessMap: stoneTex.roughnessMap,
      normalMap: stoneTex.normalMap,
      normalScale: new THREE.Vector2(0.78, 0.78),
      roughness: 0.52,
      metalness: 0.08
    }),
    mossDecal: new THREE.MeshStandardMaterial({
      map: mossTex,
      transparent: true,
      roughness: 0.34,
      depthWrite: false
    }),
    mossBank: new THREE.MeshStandardMaterial({
      color: 0x26342c,
      normalMap: plasterNormalTex,
      roughness: 0.88
    }),
    wood: new THREE.MeshStandardMaterial({
      map: woodTex,
      normalMap: woodNormalTex,
      normalScale: new THREE.Vector2(0.65, 0.65),
      roughness: 0.54,
      metalness: 0.04
    }),
    darkWood: new THREE.MeshStandardMaterial({
      map: darkWoodTex,
      normalMap: woodNormalTex,
      normalScale: new THREE.Vector2(0.65, 0.65),
      roughness: 0.46,
      metalness: 0.06
    }),
    darkWoodDouble: new THREE.MeshStandardMaterial({
      map: darkWoodTex,
      normalMap: woodNormalTex,
      normalScale: new THREE.Vector2(0.65, 0.65),
      roughness: 0.46,
      metalness: 0.06,
      side: THREE.DoubleSide
    }),
    bambooBasket: new THREE.MeshStandardMaterial({
      map: bambooBasketTex.map,
      normalMap: bambooBasketTex.normalMap,
      roughness: 0.75,
      side: THREE.DoubleSide
    }),
    porcelain: new THREE.MeshStandardMaterial({
      map: porcelainTex,
      roughness: 0.14,
      metalness: 0.06
    }),
    lotusPad: new THREE.MeshStandardMaterial({
      map: lotusPadTex,
      roughness: 0.34,
      side: THREE.DoubleSide
    }),
    inkScroll: new THREE.MeshStandardMaterial({
      map: createInkScrollTexture(),
      roughness: 0.68
    }),
    rafterSoffit: new THREE.MeshStandardMaterial({
      map: rafterSoffitTex,
      roughness: 0.54
    }),
    wovenCanopy: new THREE.MeshStandardMaterial({
      map: wovenMatTex,
      roughness: 0.82,
      side: THREE.DoubleSide
    }),
    windowLattice: new THREE.MeshStandardMaterial({
      map: winTex.map,
      emissiveMap: winTex.emissiveMap,
      emissive: new THREE.Color(0xffa648),
      emissiveIntensity: 0.95,
      roughness: 0.45
    }),
    lantern: new THREE.MeshStandardMaterial({
      map: lanternTex,
      emissive: new THREE.Color(0xff7728),
      emissiveIntensity: 1.8,
      roughness: 0.32
    }),
    lanternHalo: new THREE.SpriteMaterial({
      map: haloTex,
      color: 0xff9442,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }),
    cinnabar: new THREE.MeshStandardMaterial({
      color: 0xa8261e,
      roughness: 0.55
    }),
    bronze: new THREE.MeshStandardMaterial({
      color: 0xb08b4f,
      roughness: 0.32,
      metalness: 0.72
    }),
    bamboo: new THREE.MeshStandardMaterial({
      map: bambooTex,
      roughness: 0.42
    }),
    willowFoliage: new THREE.MeshStandardMaterial({
      map: willowLeafTex,
      alphaTest: 0.24,
      roughness: 0.65,
      side: THREE.DoubleSide
    }),
    peachBlossom: new THREE.MeshStandardMaterial({
      map: peachBlossomTex,
      alphaTest: 0.24,
      emissive: new THREE.Color(0x421824),
      emissiveIntensity: 0.20,
      roughness: 0.6,
      side: THREE.DoubleSide
    }),
    bambooFoliage: new THREE.MeshStandardMaterial({
      map: bambooLeafTex,
      alphaTest: 0.24,
      roughness: 0.62,
      side: THREE.DoubleSide
    }),
    plantainLeaf: new THREE.MeshStandardMaterial({
      map: plantainTex,
      alphaTest: 0.22,
      roughness: 0.38,
      side: THREE.DoubleSide
    }),
    reedFoliage: new THREE.MeshStandardMaterial({
      map: reedTex,
      alphaTest: 0.22,
      roughness: 0.75,
      side: THREE.DoubleSide
    }),
    roofWeed: new THREE.MeshStandardMaterial({
      map: roofWeedTex,
      alphaTest: 0.25,
      roughness: 0.7,
      side: THREE.DoubleSide
    }),
    footprintDecal: new THREE.MeshStandardMaterial({
      map: footprintTex,
      transparent: true,
      opacity: 0.0,
      roughness: 0.15,
      depthWrite: false
    }),
    forgeEmber: new THREE.MeshStandardMaterial({
      color: 0x3a1208,
      emissive: new THREE.Color(0xff5416),
      emissiveIntensity: 2.6,
      roughness: 0.5
    }),
    steelBlade: new THREE.MeshStandardMaterial({
      color: 0xdce6ec,
      roughness: 0.16,
      metalness: 0.90
    }),
    hlodInk: createInkWashHLODMaterial()
  };

  // Attach Dynamic Porosity & Puddle Shaders (青石板车辙积水、粉墙黛瓦老木不同吸水率)
  const porosityUniforms = [
    enhanceWithPorosityShader(mats.streetStone, {
      porosity: 0.42,
      hasPuddleMap: true,
      heightMap: streetHeightMap
    }),
    enhanceWithPorosityShader(mats.bridgeStone, {
      porosity: 0.38,
      hasPuddleMap: true,
      heightMap: stoneTex.heightMap
    }),
    enhanceWithPorosityShader(mats.roofDouble, { porosity: 0.36 }),
    enhanceWithPorosityShader(mats.plaster, { porosity: 0.26 }),
    enhanceWithPorosityShader(mats.wood, { porosity: 0.45 })
  ];

  // Attach Raindrop Impact Micro-Tremor & Wind WPO to all botanical materials
  const wpoUniforms = [
    enhanceWithRainFoliageWPO(mats.willowFoliage, { swayAmp: 0.18, tremorAmp: 0.030 }),
    enhanceWithRainFoliageWPO(mats.plantainLeaf, { swayAmp: 0.09, tremorAmp: 0.045 }),
    enhanceWithRainFoliageWPO(mats.bambooFoliage, { swayAmp: 0.14, tremorAmp: 0.025 }),
    enhanceWithRainFoliageWPO(mats.reedFoliage, { swayAmp: 0.22, tremorAmp: 0.022 }),
    enhanceWithRainFoliageWPO(mats.roofWeed, { swayAmp: 0.08, tremorAmp: 0.032 })
  ];

  const animatedLanterns = [];
  const lanternLights = [];
  const animatedBanners = [];
  const boats = [];
  const obstacles = []; // { minX, maxX, minZ, maxZ, maxY? }
  const shelterZones = []; // { minX, maxX, minZ, maxZ, indoor?: boolean }
  const plantainLocations = []; // Vec3 positions for spatial stereo rain-on-banana-leaf audio!
  const eaveLines = []; // { x0, z0, x1, z1, y, groundY } for eave droplet & water-curtain emitters!
  const waterVats = []; // { x, y, z } stone water jars under eaves
  const gazingSpots = []; // Contemplative zero-UI rain-gazing benches ("听雨发呆点")
  const landmarks = [];

  function addObstacle(cx, cz, halfW, halfD, maxY = 2.5) {
    obstacles.push({
      minX: cx - halfW,
      maxX: cx + halfW,
      minZ: cz - halfD,
      maxZ: cz + halfD,
      maxY
    });
  }

  function addShelter(minX, maxX, minZ, maxZ, indoor = false) {
    shelterZones.push({ minX, maxX, minZ, maxZ, indoor });
  }

  function addEaveLine(x0, z0, x1, z1, y, groundY = 0) {
    eaveLines.push({ x0, z0, x1, z1, y, groundY });
  }

  function registerLantern(x, y, z, parent = root, withLight = false, scale = 1) {
    const allowLight = withLight && lanternLights.length < 4;
    const l = createHangingLantern(mats, allowLight);
    l.pivot.position.set(x, y, z);
    l.pivot.scale.setScalar(scale);
    parent.add(l.pivot);
    animatedLanterns.push({ pivot: l.pivot, phase: x * 0.7 + z * 0.5 });
    if (l.light) lanternLights.push(l.light);
    return l;
  }

  // =========================================================================
  // 1. 实时镜像倒影与船尾 V 字波河道 (Dynamic Rising Water + Boat Kelvin Wake!)
  // =========================================================================
  let currentWaterY = -0.38;
  let targetWaterY = -0.38;

  const reflectionRT = new THREE.WebGLRenderTarget(256, 256, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: true
  });
  const mirrorCamera = new THREE.PerspectiveCamera();
  const mirrorVP = new THREE.Matrix4();
  const waterClipPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.37);

  const waterMat = new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uReflectionMap: { value: reflectionRT.texture },
      uNormalMap: { value: waterNormals },
      uMirrorVP: { value: mirrorVP },
      uWaterColor: { value: new THREE.Color(0x13222b) },
      uSunColor: { value: new THREE.Color(0xffae6b) },
      uSunDir: { value: new THREE.Vector3(-0.6, 0.35, -0.65).normalize() },
      uCamPos: { value: new THREE.Vector3() },
      uFogColor: { value: new THREE.Color(0x4c5863) },
      uFogDensity: { value: 0.0155 },
      uRippleStrength: { value: 0.026 },
      uBoatPos: { value: new THREE.Vector2(-3.4, 5.5) },
      uBoatDir: { value: new THREE.Vector2(0, 1) },
      uBoatSpeed: { value: 0.0 },
      uTime: { value: 0 }
    },
    vertexShader: `
      uniform mat4 uMirrorVP;
      varying vec3 vWorldPos;
      varying vec4 vReflClip;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vReflClip = uMirrorVP * wp;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform sampler2D uReflectionMap;
      uniform sampler2D uNormalMap;
      uniform vec3 uWaterColor;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      uniform vec3 uCamPos;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform float uRippleStrength;
      uniform vec2 uBoatPos;
      uniform vec2 uBoatDir;
      uniform float uBoatSpeed;
      uniform float uTime;

      varying vec3 vWorldPos;
      varying vec4 vReflClip;

      void main() {
        vec2 uv1 = vWorldPos.xz * 0.13 + vec2(uTime * 0.022, uTime * 0.036);
        vec2 uv2 = vWorldPos.xz * 0.22 - vec2(uTime * 0.028, -uTime * 0.018);
        vec3 n1 = texture2D(uNormalMap, uv1).rgb * 2.0 - 1.0;
        vec3 n2 = texture2D(uNormalMap, uv2).rgb * 2.0 - 1.0;

        // V-Shaped Boat Kelvin Wake (乌篷船船尾拖出的 V 字水波纹)
        vec2 rel = vWorldPos.xz - uBoatPos;
        float behind = -dot(rel, uBoatDir);
        float sideDist = abs(dot(rel, vec2(-uBoatDir.y, uBoatDir.x)));
        float wakeEnv = smoothstep(0.0, 1.2, behind) * (1.0 - smoothstep(4.0, 16.0, behind));
        float vArm = abs(sideDist - behind * 0.36);
        float wakeWave = sin(vArm * 9.5 - uTime * 7.5) * exp(-vArm * 1.45) * wakeEnv * clamp(uBoatSpeed * 0.42, 0.0, 1.0);

        vec3 N = normalize(vec3(
          (n1.x + n2.x) * 0.35 + wakeWave * 0.55,
          1.0,
          (n1.y + n2.y) * 0.35 + wakeWave * 0.55
        ));

        // Shatter & elongate lantern reflections across ripples ("被涟漪揉碎拉长的绯红与金色灯影")
        vec2 reflUV = (vReflClip.xy / max(vReflClip.w, 0.001)) * 0.5 + 0.5;
        reflUV.x += N.x * uRippleStrength * 0.85;
        reflUV.y += N.z * uRippleStrength * 1.65;
        reflUV = clamp(reflUV, 0.002, 0.998);
        vec3 reflCol = texture2D(uReflectionMap, reflUV).rgb;

        vec3 V = normalize(uCamPos - vWorldPos);
        float fresnel = pow(1.0 - clamp(dot(V, vec3(0.0, 1.0, 0.0)), 0.0, 1.0), 2.2);
        fresnel = mix(0.32, 0.88, fresnel);

        vec3 H = normalize(normalize(uSunDir) + V);
        float spec = pow(max(dot(N, H), 0.0), 88.0) * 0.5;

        vec3 col = mix(uWaterColor, reflCol, fresnel) + uSunColor * spec;
        // Subtle white foam crest along the V-wake arms
        col += vec3(0.75, 0.84, 0.86) * max(0.0, wakeWave) * 0.24;

        float dist = length(uCamPos - vWorldPos);
        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * dist * dist);
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

        gl_FragColor = vec4(col, 0.96);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });

  const water = new THREE.Mesh(new THREE.PlaneGeometry(12.2, 170), waterMat);
  water.rotation.x = -Math.PI * 0.5;
  water.position.set(0, currentWaterY, 0);
  root.add(water);

  // =========================================================================
  // 2. 两岸青石街巷、吃水线青苔驳岸、河埠头与桥下亲水暗道（第 2 层：受涨水淹没！）
  // =========================================================================
  for (const side of [-1, 1]) {
    const street = new THREE.Mesh(new THREE.BoxGeometry(21.0, 1.2, 112), mats.streetStone);
    street.position.set(side * 15.65, -0.6, 0);
    street.receiveShadow = true;
    root.add(street);

    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.3, 112), mats.bridgeStone);
    wall.position.set(side * 5.25, -0.62, 0);
    wall.castShadow = true;
    wall.receiveShadow = true;
    root.add(wall);

    const coping = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.14, 112), mats.bridgeStone);
    coping.position.set(side * 5.22, 0.05, 0);
    coping.receiveShadow = true;
    root.add(coping);

    // Waterline moss patina strip right along canal water level (吃水线墨绿湿滑青苔)
    const mossStrip = new THREE.Mesh(new THREE.PlaneGeometry(112, 0.62), mats.mossDecal);
    mossStrip.position.set(side * 4.96, -0.22, 0);
    mossStrip.rotation.y = -side * Math.PI * 0.5;
    root.add(mossStrip);

    const outerGround = new THREE.Mesh(new THREE.PlaneGeometry(110, 190), mats.mossBank);
    outerGround.rotation.x = -Math.PI * 0.5;
    outerGround.position.set(side * 75, -0.04, 0);
    outerGround.receiveShadow = true;
    root.add(outerGround);
  }

  // Low Waterside Stone Docks (河埠头石阶 — 低层台阶在黄昏骤雨涨水时会被淹没！)
  const dockDefs = [
    { id: 'west_teahouse_dock', x: -4.85, z: 5.6, dir: 1 },
    { id: 'west_south_dock', x: -4.85, z: 16.2, dir: 1 },
    { id: 'east_market_dock', x: 4.85, z: -3.4, dir: -1 }
  ];
  for (const d of dockDefs) {
    for (let s = 0; s < 4; s++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.22, 3.2), mats.bridgeStone);
      step.position.set(d.x + d.dir * s * 0.36, -0.04 - s * 0.11, d.z);
      step.receiveShadow = true;
      root.add(step);

      if (s >= 2) {
        const moss = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 3.1), mats.mossDecal);
        moss.rotation.x = -Math.PI * 0.5;
        moss.position.set(d.x + d.dir * s * 0.36, 0.08 - s * 0.11, d.z);
        root.add(moss);
      }
    }
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.3, 8), mats.darkWood);
    post.position.set(d.x - d.dir * 0.75, 1.65, d.z + 1.85);
    root.add(post);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.09, 0.09), mats.darkWood);
    arm.position.set(d.x - d.dir * 0.4, 3.22, d.z + 1.85);
    root.add(arm);
    registerLantern(d.x - d.dir * 0.05, 3.18, d.z + 1.85, root, d.id === 'east_market_dock', 0.9);
  }

  // Under-Bridge Waterside Towpath Ledge (东岸桥下亲水步道：晴/微雨可穿行桥底，黄昏骤雨涨水淹没禁行！)
  const underBridgeLedge = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.35, 8.8),
    mats.bridgeStone
  );
  underBridgeLedge.position.set(4.52, -0.34, 0);
  underBridgeLedge.receiveShadow = true;
  root.add(underBridgeLedge);
  const ledgeMoss = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 8.6), mats.mossDecal);
  ledgeMoss.rotation.x = -Math.PI * 0.5;
  ledgeMoss.position.set(4.52, -0.155, 0);
  root.add(ledgeMoss);

  // =========================================================================
  // 3. 烟波单孔圆弧石拱桥 & 桥洞隐秘石龛 (Stone Arch Bridge + Hidden Under-Arch Niche!)
  // =========================================================================
  const bridgeGroup = new THREE.Group();
  root.add(bridgeGroup);

  const bridgeHalfSpan = 7.4;
  const bridgeCrownY = 2.08;
  const bridgeWidth = 4.1;
  const archRadius = 4.25;

  function bridgeDeckY(x) {
    const u = THREE.MathUtils.clamp(Math.abs(x) / bridgeHalfSpan, 0, 1);
    return bridgeCrownY * Math.pow(Math.cos(u * Math.PI * 0.5), 1.25);
  }

  const bridgeShape = new THREE.Shape();
  bridgeShape.moveTo(-bridgeHalfSpan, -0.45);
  for (let i = 0; i <= 36; i++) {
    const x = -bridgeHalfSpan + (i / 36) * (bridgeHalfSpan * 2);
    bridgeShape.lineTo(x, bridgeDeckY(x));
  }
  bridgeShape.lineTo(bridgeHalfSpan, -0.45);
  bridgeShape.lineTo(archRadius, -0.45);
  for (let i = 0; i <= 28; i++) {
    const ang = (i / 28) * Math.PI;
    bridgeShape.lineTo(Math.cos(ang) * archRadius, -0.40 + Math.sin(ang) * (bridgeCrownY - 0.02));
  }
  bridgeShape.lineTo(-bridgeHalfSpan, -0.45);
  bridgeShape.closePath();

  const bridgeBodyGeom = new THREE.ExtrudeGeometry(bridgeShape, {
    depth: bridgeWidth,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 2
  });
  bridgeBodyGeom.translate(0, 0, -bridgeWidth * 0.5);
  const bridgeBody = new THREE.Mesh(bridgeBodyGeom, mats.bridgeStone);
  bridgeBody.castShadow = true;
  bridgeBody.receiveShadow = true;
  bridgeGroup.add(bridgeBody);

  for (const sz of [-1, 1]) {
    const archRing = new THREE.Mesh(
      new THREE.TorusGeometry(archRadius + 0.06, 0.14, 8, 30, Math.PI),
      mats.bridgeStone
    );
    archRing.scale.set(1, (bridgeCrownY + 0.05) / (archRadius + 0.06), 1);
    archRing.position.set(0, -0.40, sz * (bridgeWidth * 0.5 + 0.02));
    bridgeGroup.add(archRing);

    const keystone = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.48, 0.30), mats.bridgeStone);
    keystone.position.set(0, bridgeCrownY - 0.18, sz * (bridgeWidth * 0.5 + 0.08));
    bridgeGroup.add(keystone);

    // Carved stone spandrel medallions flanking the arch crown (桥腹双环古石雕圆盘)
    for (const mx of [-4.4, 4.4]) {
      const medallion = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.32, 0.12, 16),
        mats.bridgeStone
      );
      medallion.rotation.x = Math.PI * 0.5;
      medallion.position.set(mx, 0.85, sz * (bridgeWidth * 0.5 + 0.03));
      const innerRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.20, 0.035, 6, 16),
        mats.ridgeDark
      );
      innerRing.position.set(mx, 0.85, sz * (bridgeWidth * 0.5 + 0.08));
      bridgeGroup.add(medallion, innerRing);
    }

    // Weeping emerald bridge-wall vines draping over the damp stone arch
    for (const vx of [-3.4, 3.2]) {
      const vine = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.35), mats.willowFoliage);
      vine.position.set(vx, 0.88, sz * (bridgeWidth * 0.5 + 0.07));
      bridgeGroup.add(vine);
    }
  }

  for (const side of [-1, 1]) {
    for (let s = 1; s <= 11; s++) {
      const sx = side * (1.2 + (s / 11) * (bridgeHalfSpan - 1.35));
      const tread = new THREE.Mesh(
        new THREE.BoxGeometry(0.48, 0.09, bridgeWidth - 0.5),
        mats.bridgeStone
      );
      tread.position.set(sx, bridgeDeckY(sx) + 0.02, 0);
      tread.receiveShadow = true;
      bridgeGroup.add(tread);
    }
  }

  for (const sz of [-1, 1]) {
    const zPos = sz * (bridgeWidth * 0.5 - 0.15);
    const railPts = [];
    for (let i = 0; i <= 20; i++) {
      const rx = -bridgeHalfSpan + (i / 20) * (bridgeHalfSpan * 2);
      railPts.push(new THREE.Vector3(rx, bridgeDeckY(rx) + 0.68, zPos));
    }
    const topRail = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPts), 22, 0.085, 6, false),
      mats.bridgeStone
    );
    bridgeGroup.add(topRail);

    // Carved stone entrance drum-stones at both ends of bridge balustrade (桥头抱鼓石)
    for (const ex of [-1, 1]) {
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.24, 16), mats.bridgeStone);
      drum.position.set(ex * (bridgeHalfSpan + 0.22), 0.36, zPos);
      bridgeGroup.add(drum);
    }

    const postXs = [-7.1, -4.7, -2.3, 0, 2.3, 4.7, 7.1];
    for (let p = 0; p < postXs.length; p++) {
      const px = postXs[p];
      const py = bridgeDeckY(px);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.92, 0.28), mats.bridgeStone);
      post.position.set(px, py + 0.46, zPos);
      bridgeGroup.add(post);

      // Sculpted lotus-bud bridge post finial (仰莲望柱头)
      const lotusBase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.12, 0.09, 10), mats.bridgeStone);
      lotusBase.position.set(px, py + 0.94, zPos);
      const finial = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.24, 10), mats.bridgeStone);
      finial.position.set(px, py + 1.09, zPos);
      bridgeGroup.add(lotusBase, finial);

      if (p < postXs.length - 1) {
        const nx = postXs[p + 1];
        const mx = (px + nx) * 0.5;
        const panel = new THREE.Mesh(
          new THREE.BoxGeometry(Math.abs(nx - px) - 0.24, 0.44, 0.10),
          mats.bridgeStone
        );
        panel.position.set(mx, bridgeDeckY(mx) + 0.34, zPos);
        panel.rotation.z = Math.atan2(bridgeDeckY(nx) - py, nx - px);
        bridgeGroup.add(panel);
      }
    }

    const lPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 2.5, 8), mats.darkWood);
    lPole.position.set(0, bridgeCrownY + 1.25, zPos);
    bridgeGroup.add(lPole);
    const lArm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.62), mats.darkWood);
    lArm.position.set(0, bridgeCrownY + 2.44, zPos - sz * 0.28);
    bridgeGroup.add(lArm);
    registerLantern(0, bridgeCrownY + 2.40, zPos - sz * 0.54, bridgeGroup, sz === 1, 0.86);
  }

  // Hidden Under-Bridge Stone Niche (桥洞隐秘石龛 — 仅摇乌篷船穿桥洞时可探查！)
  const secretNiche = new THREE.Group();
  secretNiche.position.set(-3.95, 0.32, 0.0);
  const nicheFrame = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.55, 0.65), mats.ridgeDark);
  const oiledParcel = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.14, 0.32),
    new THREE.MeshStandardMaterial({
      color: 0xc9a35e,
      emissive: new THREE.Color(0x6e4e1e),
      emissiveIntensity: 0.45,
      roughness: 0.5
    })
  );
  oiledParcel.position.set(0.12, -0.08, 0);
  secretNiche.add(nicheFrame, oiledParcel);
  bridgeGroup.add(secretNiche);

  landmarks.push({
    id: 'bridge',
    name: '烟波石桥',
    subtitle: '水陆枢纽 · 桥洞藏龛映圆月',
    lore: '百年青石单孔拱桥。桥上行客撑伞匆匆，桥下东侧贴水石阶在大雨涨水时会被淹没，而西侧桥腹石缝中似乎藏着一只油布包裹。',
    position: new THREE.Vector3(0, bridgeCrownY + 0.8, 0),
    cameraPos: new THREE.Vector3(10.2, 4.8, 11.8),
    cameraTarget: new THREE.Vector3(-1.2, 2.0, -2.0)
  });

  // =========================================================================
  // 4. 自家临水双层茶肆 ·「听雨茶肆」（全开放可步入室内 + 炭火泥炉 + 可开关木窗 + 二楼木梯雅间！）
  // =========================================================================
  const teahouse = new THREE.Group();
  // World bounds: center (-11.6, 0, -9.5), width 7.6 (x: -15.4..-7.8), depth 8.6 (z: -13.8..-5.2)
  // Front veranda shelter extends to x: -5.3!
  teahouse.position.set(-11.6, 0, -9.5);
  root.add(teahouse);

  // Indoor & wide front-eave veranda shelter zones!
  addShelter(-15.3, -7.75, -13.7, -5.3, true);   // Indoor teahouse (triggers low-pass audio!)
  addShelter(-7.75, -5.25, -14.3, -4.7, false);  // Wide front veranda eave (NPCs shelter here!)

  // Eave drip-lines for teahouse veranda & side roofs
  addEaveLine(-5.35, -14.4, -5.35, -4.6, 3.45, 0.0);
  addEaveLine(-16.2, -14.4, -5.35, -14.4, 3.45, 0.0);

  // Stone foundation & warm wooden 1F interior floorboards (y = 0.24)
  const thPlinth = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.24, 9.0), mats.bridgeStone);
  thPlinth.position.y = 0.12;
  thPlinth.receiveShadow = true;
  teahouse.add(thPlinth);

  const thFloor1 = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.06, 8.6), mats.wood);
  thFloor1.position.y = 0.25;
  thFloor1.receiveShadow = true;
  teahouse.add(thFloor1);

  // Back wall (-X: world x = -15.3) & South wall (+Z: world z = -5.3) & North wall (-Z: world z = -13.7)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.35, 8.6), mats.plaster);
  backWall.position.set(-3.7, 1.92, 0);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  teahouse.add(backWall);
  addObstacle(-15.3, -9.5, 0.35, 4.4, 7.0);

  const northWall = new THREE.Mesh(new THREE.BoxGeometry(7.5, 3.35, 0.28), mats.plaster);
  northWall.position.set(0, 1.92, -4.2);
  northWall.castShadow = true;
  teahouse.add(northWall);
  addObstacle(-11.6, -13.7, 3.9, 0.35, 7.0);

  // South wall leaves a 2F doorway opening on 2nd floor for the sky-bridge!
  const southWall1F = new THREE.Mesh(new THREE.BoxGeometry(7.5, 3.35, 0.28), mats.plaster);
  southWall1F.position.set(0, 1.92, 4.2);
  southWall1F.castShadow = true;
  teahouse.add(southWall1F);
  addObstacle(-11.6, -5.3, 3.9, 0.35, 3.55);

  // Front river-facing wall (+X: world x = -7.8) split around a wide open central doorway (z ∈ [-1.6, +1.6])!
  for (const sz of [-1, 1]) {
    const frontSeg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.05, 2.7), mats.plaster);
    frontSeg.position.set(3.75, 0.78, sz * 2.95);
    teahouse.add(frontSeg);
    addObstacle(-7.85, -9.5 + sz * 2.95, 0.32, 1.38, 3.5);
  }

  // Operable Wooden Lattice Windows on front river wall (可推开/合上的木格窗，联动室内高频雨声低通隔音！)
  const operableWindows = [];
  for (const sz of [-1, 1]) {
    const framePivot = new THREE.Group();
    framePivot.position.set(3.78, 2.02, sz * 2.95);
    const leafL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.48, 1.15), mats.windowLattice);
    leafL.position.z = -0.58;
    const leafR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.48, 1.15), mats.windowLattice);
    leafR.position.z = 0.58;
    // Pivots at outer jambs so windows swing outward when open, flush when closed!
    const hingeL = new THREE.Group();
    hingeL.position.set(0, 0, -1.16);
    leafL.position.set(0, 0, 0.58);
    hingeL.add(leafL);
    hingeL.rotation.y = -0.95; // Initially propped open to watch the misty canal!

    const hingeR = new THREE.Group();
    hingeR.position.set(0, 0, 1.16);
    leafR.position.set(0, 0, -0.58);
    hingeR.add(leafR);
    hingeR.rotation.y = 0.95;

    framePivot.add(hingeL, hingeR);
    teahouse.add(framePivot);
    operableWindows.push({ hingeL, hingeR });
  }

  let teahouseWindowsClosed = false;
  let windowAnimAngle = 0.95; // 0.95 = open, 0.0 = closed

  function toggleTeahouseWindows(forceState = null) {
    teahouseWindowsClosed = forceState !== null ? forceState : !teahouseWindowsClosed;
    return teahouseWindowsClosed;
  }

  // Veranda timber colonnade (+X = +5.9, world x = -5.7) with carved Queti spandrel brackets (雕花雀替与柱础)
  for (const cz of [-4.1, -1.8, 1.8, 4.1]) {
    const vCol = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 3.35, 12), mats.darkWood);
    vCol.position.set(5.8, 1.85, cz);
    vCol.castShadow = true;
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.23, 0.22, 10), mats.bridgeStone);
    plinth.position.set(5.8, 0.20, cz);
    // Carved wooden Queti brackets flanking column top
    for (const sz of [-1, 1]) {
      const queti = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.24, 0.42), mats.wood);
      queti.position.set(5.8, 3.22, cz + sz * 0.28);
      teahouse.add(queti);
    }
    teahouse.add(vCol, plinth);
  }
  const verandaArchitrave = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.20, 8.8), mats.darkWood);
  verandaArchitrave.position.set(5.8, 3.38, 0);
  teahouse.add(verandaArchitrave);

  // 1F Interior Props: Charcoal Clay Tea Stove + Sculpted Yixing Zisha Teapot (紫砂提梁壶) + Tea Counter!
  const teaStoveWorldPos = new THREE.Vector3(-11.2, 0.95, -11.4);
  const stoveGroup = new THREE.Group();
  stoveGroup.position.set(0.4, 0.28, -1.9); // local to teahouse -> world (-11.2, 0.28, -11.4)

  const stovePedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 0.10, 14), mats.bridgeStone);
  stovePedestal.position.y = 0.05;
  stoveGroup.add(stovePedestal);

  const clayStove = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.42, 0.56, 16),
    new THREE.MeshStandardMaterial({ color: 0x734937, roughness: 0.78 })
  );
  clayStove.position.y = 0.34;
  clayStove.castShadow = true;
  stoveGroup.add(clayStove);

  // Glowing front air-draft door at base of clay stove (泥炉火门红炭微光)
  const draftDoor = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.12), mats.forgeEmber);
  draftDoor.position.set(0.36, 0.22, 0);
  stoveGroup.add(draftDoor);

  const stoveEmbers = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, 0.25, 0.08, 12),
    mats.forgeEmber
  );
  stoveEmbers.position.y = 0.61;
  stoveGroup.add(stoveEmbers);

  // Sculpted Yixing Zisha Loop-Handle Kettle (宜兴紫砂提梁壶：壶身、弯流壶嘴、壶钮与弧形提梁)
  const kettleMesh = new THREE.Group();
  kettleMesh.position.y = 0.76;
  const zishaMat = new THREE.MeshStandardMaterial({ color: 0x543225, roughness: 0.32, metalness: 0.14 });
  const potBelly = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), zishaMat);
  potBelly.scale.set(1.04, 0.82, 1.04);
  const potLid = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.12, 0.035, 12), zishaMat);
  potLid.position.y = 0.135;
  const potKnob = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), zishaMat);
  potKnob.position.y = 0.165;
  const potSpout = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.14, 0.01, 0),
        new THREE.Vector3(0.23, 0.08, 0),
        new THREE.Vector3(0.27, 0.15, 0)
      ]),
      6,
      0.024,
      6,
      false
    ),
    zishaMat
  );
  const loopHandle = new THREE.Mesh(
    new THREE.TorusGeometry(0.165, 0.015, 6, 16, Math.PI * 1.08),
    mats.darkWood
  );
  loopHandle.position.y = 0.12;
  loopHandle.rotation.z = -0.04;
  kettleMesh.add(potBelly, potLid, potKnob, potSpout, loopHandle);
  stoveGroup.add(kettleMesh);

  const stoveLight = new THREE.PointLight(0xff7b2e, 2.4, 9.0, 1.7);
  stoveLight.position.set(0, 1.1, 0);
  stoveGroup.add(stoveLight);
  teahouse.add(stoveGroup);
  addObstacle(-11.2, -11.4, 0.52, 0.52, 1.5);

  // Teahouse Back-Wall Shopkeeper Counter & Blue-and-White Porcelain Tea Canisters (掌柜木柜与青花茶罐)
  const counterGroup = new THREE.Group();
  counterGroup.position.set(-2.95, 0.28, 0.2);
  const counterBody = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.92, 3.2), mats.darkWood);
  counterBody.position.y = 0.46;
  counterBody.castShadow = true;
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.07, 3.35), mats.wood);
  counterTop.position.y = 0.94;
  counterGroup.add(counterBody, counterTop);

  // Wall tea shelf with blue-and-white porcelain tea jars (青花缠枝莲茶叶罐)
  const backShelf = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 2.8), mats.darkWood);
  backShelf.position.set(-0.45, 1.85, 0);
  counterGroup.add(backShelf);
  for (const jz of [-0.95, -0.32, 0.32, 0.95]) {
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.26, 12), mats.porcelain);
    jar.position.set(-0.42, 2.02, jz);
    const jarLid = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.095, 0.05, 10), mats.cinnabar);
    jarLid.position.set(-0.42, 2.17, jz);
    counterGroup.add(jar, jarLid);
  }
  // Stacked bamboo steamer baskets on counter
  for (let b = 0; b < 3; b++) {
    const steamer = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.09, 12), mats.bambooBasket);
    steamer.position.set(0.02, 1.02 + b * 0.092, -0.95);
    counterGroup.add(steamer);
  }
  teahouse.add(counterGroup);

  // Indoor & Veranda wooden tea tables where townsfolk gather during rain
  for (const [tx, tz] of [
    [-1.4, 1.6],  // Indoor table
    [4.95, -2.7], // Eave shelter veranda table N
    [4.95, 2.7]   // Eave shelter veranda table S
  ]) {
    const tblTop = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 1.18), mats.wood);
    tblTop.position.set(tx, 0.88, tz);
    tblTop.castShadow = true;
    teahouse.add(tblTop);
    for (const [lx, lz] of [[-0.48, -0.48], [0.48, -0.48], [-0.48, 0.48], [0.48, 0.48]]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.62, 0.08), mats.darkWood);
      leg.position.set(tx + lx, 0.56, tz + lz);
      teahouse.add(leg);
    }
    for (const bz of [-0.76, 0.76]) {
      const stool = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.36, 0.28), mats.darkWood);
      stool.position.set(tx, 0.42, tz + bz);
      teahouse.add(stool);
    }
    // Glazed celadon teapot & teacups on table
    const tPot = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), mats.porcelain);
    tPot.position.set(tx, 0.99, tz + 0.12);
    teahouse.add(tPot);
    for (const cx of [-0.24, 0.24]) {
      const cup = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.040, 0.075, 10),
        new THREE.MeshStandardMaterial({ color: 0x9ec2b0, roughness: 0.18 })
      );
      cup.position.set(tx + cx, 0.96, tz - 0.12);
      teahouse.add(cup);
    }
  }

  // Stone rainwater vat under teahouse front eave corner (青石接水大缸 — 承接瓦当水线溅花！)
  const vatPos = new THREE.Vector3(-5.55, 0, -14.1);
  const vat = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.36, 0.72, 16), mats.bridgeStone);
  vat.position.copy(vatPos).setY(0.36);
  vat.castShadow = true;
  const vatRim = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.045, 8, 16), mats.bridgeStone);
  vatRim.rotation.x = Math.PI * 0.5;
  vatRim.position.copy(vatPos).setY(0.71);
  root.add(vat, vatRim);
  const vatWater = new THREE.Mesh(
    new THREE.CircleGeometry(0.40, 14),
    new THREE.MeshStandardMaterial({ color: 0x243b3d, roughness: 0.06, metalness: 0.45 })
  );
  vatWater.rotation.x = -Math.PI * 0.5;
  vatWater.position.copy(vatPos).setY(0.70);
  root.add(vatWater);
  waterVats.push(new THREE.Vector3(vatPos.x, 0.71, vatPos.z));

  // 1F Interior Wooden Dado Wainscoting, Corner Timber Posts & Hanging Ink Landscape Scroll (护墙木裙板与堂画挂轴)
  const dadoBack = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.92, 8.35), mats.wood);
  dadoBack.position.set(-3.53, 0.72, 0);
  const railBack = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 8.35), mats.darkWood);
  railBack.position.set(-3.51, 1.19, 0);
  const dadoNorth = new THREE.Mesh(new THREE.BoxGeometry(7.25, 0.92, 0.06), mats.wood);
  dadoNorth.position.set(0.08, 0.72, -4.03);
  const railNorth = new THREE.Mesh(new THREE.BoxGeometry(7.25, 0.06, 0.09), mats.darkWood);
  railNorth.position.set(0.08, 1.19, -4.01);
  const dadoSouth = new THREE.Mesh(new THREE.BoxGeometry(7.25, 0.92, 0.06), mats.wood);
  dadoSouth.position.set(0.08, 0.72, 4.03);
  const railSouth = new THREE.Mesh(new THREE.BoxGeometry(7.25, 0.06, 0.09), mats.darkWood);
  railSouth.position.set(0.08, 1.19, 4.01);
  teahouse.add(dadoBack, railBack, dadoNorth, railNorth, dadoSouth, railSouth);

  for (const [cx, cz] of [[-3.48, -3.98], [-3.48, 0.0], [-3.48, 3.98], [3.58, -3.98], [3.58, 3.98]]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.32, 0.16), mats.darkWood);
    post.position.set(cx, 1.90, cz);
    teahouse.add(post);
  }

  // Hanging Silk-Mounted Jiangnan Ink Landscape Scroll Painting ("烟雨听茶" 水墨山水立轴)
  const scrollGroup = new THREE.Group();
  scrollGroup.position.set(-3.52, 2.28, 2.45);
  const scrollCanvasMesh = new THREE.Mesh(new THREE.BoxGeometry(0.025, 1.62, 0.82), mats.inkScroll);
  const scrollTopBar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.90, 8), mats.darkWood);
  scrollTopBar.rotation.x = Math.PI * 0.5;
  scrollTopBar.position.y = 0.82;
  const scrollRoller = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.96, 10), mats.darkWood);
  scrollRoller.rotation.x = Math.PI * 0.5;
  scrollRoller.position.y = -0.82;
  scrollGroup.add(scrollCanvasMesh, scrollTopBar, scrollRoller);
  teahouse.add(scrollGroup);

  // Also mount a second ink landscape scroll on the North interior wall beside the tea stove!
  const northScroll = scrollGroup.clone();
  northScroll.position.set(-1.15, 2.38, -4.02);
  northScroll.rotation.y = -Math.PI * 0.5;
  teahouse.add(northScroll);

  // Walkable Interior Wooden Staircase ascending from 1F (x=-8.8, y=0.28) to 2F (x=-13.8, y=3.65) along North wall (z ∈ [-13.4, -12.1])!
  const stairSteps = 12;
  for (let s = 0; s < stairSteps; s++) {
    const t = (s + 0.5) / stairSteps;
    const sx = THREE.MathUtils.lerp(2.6, -2.2, t); // local X -> world -9.0 .. -13.8
    const sy = THREE.MathUtils.lerp(0.28, 3.65, t);
    const tread = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.09, 1.22), mats.wood);
    tread.position.set(sx, sy, -3.35);
    tread.castShadow = true;
    teahouse.add(tread);

    // Carved wooden baluster spindles along inner stair edge every 2 steps
    if (s % 2 === 0) {
      const baluster = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.030, 0.84, 6), mats.darkWood);
      baluster.position.set(sx, sy + 0.44, -2.76);
      teahouse.add(baluster);
    }
  }

  // Structural Diagonal Stair Stringer Beams (木梯承重斜梁) & Handrail Balustrade (木扶手与望柱)
  for (const sz of [-3.90, -2.80]) {
    const stringer = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(2.72, 0.24, sz),
          new THREE.Vector3(-2.32, 3.60, sz)
        ]),
        4,
        0.075,
        6,
        false
      ),
      mats.darkWood
    );
    teahouse.add(stringer);
  }
  const stairHandrail = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(2.58, 1.12, -2.76),
        new THREE.Vector3(-2.22, 4.46, -2.76)
      ]),
      6,
      0.036,
      8,
      false
    ),
    mats.darkWood
  );
  const botNewel = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.02, 0.11), mats.darkWood);
  botNewel.position.set(2.58, 0.75, -2.76);
  const topNewel = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.02, 0.11), mats.darkWood);
  topNewel.position.set(-2.22, 4.08, -2.76);
  teahouse.add(stairHandrail, botNewel, topNewel);

  // 2F Wooden Floor Deck (leaving stairwell opening at z < -2.7, x ∈ [-2.2, 2.7])
  const floor2Main = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.16, 6.8), mats.wood);
  floor2Main.position.set(1.0, 3.62, 0.85);
  floor2Main.receiveShadow = true;
  teahouse.add(floor2Main);

  const floor2Landing = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.16, 2.0), mats.wood);
  floor2Landing.position.set(-2.5, 3.62, -3.3);
  teahouse.add(floor2Landing);

  // 1st-floor overhanging skirt roof
  const skirtRoof = createHipGableRoof(10.6, 11.2, 1.15, mats, {
    ridgeRatio: 0.46,
    cornerLift: 0.36,
    withRafters: true,
    withWeeds: true
  });
  skirtRoof.rotation.y = Math.PI * 0.5;
  skirtRoof.position.set(1.0, 3.52, 0);
  teahouse.add(skirtRoof);

  // 2F Walls (open onto riverside balcony +X and South sky-bridge doorway!)
  const f2BackWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.75, 8.4), mats.plaster);
  f2BackWall.position.set(-3.65, 5.05, 0);
  teahouse.add(f2BackWall);
  const f2NorthWall = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.75, 0.24), mats.plaster);
  f2NorthWall.position.set(-0.1, 5.05, -4.15);
  teahouse.add(f2NorthWall);

  // 2F Riverside Balcony Railing (二楼临水凭栏美人靠 — 绝佳听雨发呆位！)
  const rail2F = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.82, 8.2), mats.darkWood);
  rail2F.position.set(5.65, 4.12, 0.1);
  teahouse.add(rail2F);
  const bench2F = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 3.4), mats.wood);
  bench2F.position.set(5.38, 4.02, 0.2);
  teahouse.add(bench2F);

  for (const cz of [-3.9, -1.3, 1.3, 3.9]) {
    const col2 = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.13, 2.75, 10), mats.darkWood);
    col2.position.set(5.6, 5.05, cz);
    teahouse.add(col2);
  }

  // Grand Upper Hip-and-Gable Roof
  const thMainRoof = createHipGableRoof(11.0, 11.4, 2.35, mats, {
    ridgeRatio: 0.46,
    cornerLift: 0.54,
    withRafters: true
  });
  thMainRoof.rotation.y = Math.PI * 0.5;
  thMainRoof.position.set(0.95, 6.40, 0);
  teahouse.add(thMainRoof);

  // Plaque 「听雨茶肆」 & Fluttering 「茶」 Banner
  const thSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.15, 0.82, 2.85),
    new THREE.MeshStandardMaterial({
      map: createSignboardTexture('听雨茶肆', { seal: '蟹眼' }),
      roughness: 0.34
    })
  );
  thSign.position.set(5.88, 3.38, 0);
  thSign.rotation.z = 0.07;
  teahouse.add(thSign);

  registerLantern(6.05, 3.42, -3.1, teahouse, true, 0.98);
  registerLantern(6.05, 3.42, 3.1, teahouse, false, 0.98);
  registerLantern(5.95, 6.32, -2.6, teahouse, false, 0.88);
  registerLantern(5.95, 6.32, 2.6, teahouse, false, 0.88);

  const teaFlagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 6.4, 8), mats.bamboo);
  teaFlagPole.position.set(6.35, 3.2, 4.75);
  teahouse.add(teaFlagPole);
  const teaFlagArm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.45, 6), mats.bamboo);
  teaFlagArm.rotation.z = Math.PI * 0.5;
  teaFlagArm.position.set(6.98, 6.15, 4.75);
  teahouse.add(teaFlagArm);

  const teaBannerGeom = new THREE.BoxGeometry(1.12, 2.25, 0.025, 8, 14, 1);
  const teaBanner = new THREE.Mesh(
    teaBannerGeom,
    new THREE.MeshStandardMaterial({
      map: createBannerTexture('茶', '#e3d8be', '#1d261e'),
      roughness: 0.76
    })
  );
  teaBanner.position.set(7.05, 4.92, 4.75);
  teahouse.add(teaBanner);
  animatedBanners.push({
    mesh: teaBanner,
    basePos: teaBannerGeom.attributes.position.array.slice(),
    phase: 0.4
  });

  // Register 2F Balcony Rain-Gazing Spot (无任务打扰的二楼凭栏听雨发呆点)
  gazingSpots.push({
    id: 'teahouse_2f_railing',
    name: '茶肆二楼 · 凭栏听雨座',
    prompt: '凭栏静坐听雨',
    seatPos: new THREE.Vector3(-6.35, 3.68, -9.3),
    lookTarget: new THREE.Vector3(1.5, 1.8, -1.5),
    cameraPos: new THREE.Vector3(-7.35, 4.88, -9.8)
  });

  landmarks.push({
    id: 'tavern',
    name: '听雨茶肆',
    subtitle: '自家茶馆 · 泥炉蟹眼待归人',
    lore: '你经营的临水双层老茶肆。一层泥炉炭火正温，合上木格窗便可隔绝风雨喧嚣；沿室内木梯登临二楼雅间，既可凭栏看船过拱桥，亦可经二楼连廊踏瓦探访深巷老宅。',
    position: new THREE.Vector3(-7.4, 3.6, -9.5),
    cameraPos: new THREE.Vector3(2.4, 5.2, -2.5),
    cameraTarget: new THREE.Vector3(-10.2, 3.2, -9.5)
  });

  // =========================================================================
  // 5. 第 4 层立体动线：二楼过街木连廊 + 低矮披檐瓦面跨越 + 邻宅老阁楼露台！
  // =========================================================================
  const skyBridge = new THREE.Group();
  root.add(skyBridge);

  const sbDeck = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.18, 7.4), mats.wood);
  sbDeck.position.set(-12.5, 3.60, -1.6);
  sbDeck.castShadow = true;
  skyBridge.add(sbDeck);
  addShelter(-13.6, -11.4, -5.3, 2.1, false);

  for (const sx of [-1.0, 1.0]) {
    const sbRail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.78, 7.4), mats.darkWood);
    sbRail.position.set(-12.5 + sx, 4.05, -1.6);
    skyBridge.add(sbRail);
    for (const sz of [-4.8, -1.6, 1.6]) {
      const sbPost = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 2.4, 8), mats.darkWood);
      sbPost.position.set(-12.5 + sx, 4.8, sz);
      skyBridge.add(sbPost);
    }
  }
  const sbRoof = createHipGableRoof(7.8, 2.8, 0.82, mats, { cornerLift: 0.24, withRafters: false });
  sbRoof.rotation.y = Math.PI * 0.5;
  sbRoof.position.set(-12.5, 5.95, -1.6);
  skyBridge.add(sbRoof);

  // Low Pitched Tiled Side-Eave Ramp (低矮披檐瓦面轻度攀爬跨越：z = 2.0..6.8, x ∈ [-13.8, -11.2])
  const sideEaveBase = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.3, 4.8), mats.plaster);
  sideEaveBase.position.set(-13.0, 1.65, 4.4);
  sideEaveBase.castShadow = true;
  root.add(sideEaveBase);
  addObstacle(-13.0, 4.4, 1.7, 2.4, 3.2);

  const walkableEaveRoof = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.16, 5.0), mats.roofDouble);
  walkableEaveRoof.position.set(-12.5, 3.42, 4.4);
  walkableEaveRoof.rotation.z = 0.08;
  walkableEaveRoof.receiveShadow = true;
  root.add(walkableEaveRoof);

  // =========================================================================
  // 6. 沿河烟雨长廊（西岸主廊棚 + 东岸水市骑楼廊棚 — 天然避雨干爽动线）
  // =========================================================================
  const corridor = new THREE.Group();
  corridor.position.set(-6.75, 0, 14.8);
  root.add(corridor);

  const corrLen = 21.5;
  addShelter(-8.2, -5.3, 4.0, 25.6, false);
  addEaveLine(-5.35, 4.2, -5.35, 25.4, 2.82, 0.0);

  const corrRoof = createHipGableRoof(corrLen, 3.15, 0.92, mats, {
    ridgeRatio: 0.84,
    cornerLift: 0.28,
    withRafters: true,
    withWeeds: true
  });
  corrRoof.rotation.y = Math.PI * 0.5;
  corrRoof.position.y = 2.85;
  corridor.add(corrRoof);

  // Wooden corridor floorboards slightly raised (+0.04m) for distinct dry wooden footstep audio!
  const corrFloor = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.06, corrLen * 0.92), mats.wood);
  corrFloor.position.y = 0.03;
  corrFloor.receiveShadow = true;
  corridor.add(corrFloor);

  const bayCount = 6;
  for (let i = 0; i <= bayCount; i++) {
    const pz = -corrLen * 0.45 + (i / bayCount) * (corrLen * 0.90);
    for (const px of [-1.1, 1.15]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.9, 10), mats.darkWood);
      col.position.set(px, 1.45, pz);
      col.castShadow = true;
      corridor.add(col);

      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.18, 10), mats.bridgeStone);
      plinth.position.set(px, 0.09, pz);
      corridor.add(plinth);
    }
    const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.14, 0.14), mats.darkWood);
    crossBeam.position.set(0.02, 2.72, pz);
    corridor.add(crossBeam);

    if (i < bayCount) {
      const midZ = pz + ((corrLen * 0.90) / bayCount) * 0.5;
      const segSpan = (corrLen * 0.90) / bayCount;
      // Leave openings at west docks (i === 0 and i === 3)
      if (i !== 0 && i !== 3) {
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, segSpan), mats.wood);
        seat.position.set(1.08, 0.48, midZ);
        corridor.add(seat);
        const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.52, segSpan), mats.darkWood);
        backrest.position.set(1.26, 0.76, midZ);
        backrest.rotation.z = -0.16;
        corridor.add(backrest);
      }
      registerLantern(1.38, 2.82, midZ, corridor, i === 2, 0.80);
    }
  }

  // Detailed Stone Weiqi Chess Table + Carved Stools + Go Board & Bowls + Bamboo-Weaver Props!
  const chessTbl = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.36, 0.58, 14), mats.bridgeStone);
  chessTbl.position.set(-7.1, 0.32, 11.8);
  root.add(chessTbl);
  const weiqiBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.44, 0.035, 0.44),
    new THREE.MeshStandardMaterial({ color: 0xc49c64, roughness: 0.42 })
  );
  weiqiBoard.position.set(-7.1, 0.63, 11.8);
  root.add(weiqiBoard);
  for (const sz of [-0.62, 0.62]) {
    const drumStool = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.16, 0.38, 12), mats.bridgeStone);
    drumStool.position.set(-7.1, 0.21, 11.8 + sz);
    root.add(drumStool);
  }

  // Zhao Miejiang's Bamboo-Weaving Stool & Half-Woven Baskets (赵篾匠竹编摊)
  const weaverStool = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.32, 0.28), mats.wood);
  weaverStool.position.set(-7.1, 0.18, 8.2);
  const halfBasket1 = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.20, 0.24, 12, 1, true), mats.bambooBasket);
  halfBasket1.position.set(-6.7, 0.16, 8.55);
  const halfBasket2 = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.30, 12), mats.bambooBasket);
  halfBasket2.position.set(-7.45, 0.18, 7.85);
  root.add(weaverStool, halfBasket1, halfBasket2);

  // Ayun's Waterside Wooden Laundry Tub (河埠浣衣木盆)
  const laundryTub = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.24, 0.18, 12), mats.wood);
  laundryTub.position.set(-4.35, -0.04, 16.45);
  root.add(laundryTub);

  // Stone Mooring Bollards along canal docks (青石系船桩)
  for (const [mx, mz] of [[-5.1, 6.2], [-5.1, 16.9], [5.1, -2.8], [-5.0, 31.8]]) {
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.48, 10), mats.bridgeStone);
    bollard.position.set(mx, 0.24, mz);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.125, 8, 8), mats.bridgeStone);
    cap.position.set(mx, 0.50, mz);
    root.add(bollard, cap);
  }

  // Corridor Rain-Gazing Bench Spot (廊棚美人靠听雨发呆点)
  gazingSpots.push({
    id: 'corridor_bench',
    name: '沿河廊棚 · 美人靠听雨座',
    prompt: '坐看廊外烟雨',
    seatPos: new THREE.Vector3(-5.85, 0.06, 9.8),
    lookTarget: new THREE.Vector3(2.2, 1.2, 4.5),
    cameraPos: new THREE.Vector3(-6.45, 1.55, 10.2)
  });

  // =========================================================================
  // 7. 徽派街巷建筑群（含四角青砖包柱、雕花额枋、门罩抱鼓石、铺首铜环与各铺专属器物！）
  // =========================================================================
  function createRichHuizhouBuilding({
    x, z, w, d, h, rotY = 0, signText = '', seal = '江南', bannerChar = '', overWaterBay = false, has2FTerrace = false
  }) {
    const house = new THREE.Group();
    house.position.set(x, 0, z);
    house.rotation.y = rotY;
    root.add(house);
    addObstacle(x, z, w * 0.52, d * 0.52, has2FTerrace ? 3.35 : 8.0);

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.44, 0.42, d + 0.44), mats.bridgeStone);
    plinth.position.y = 0.21;
    plinth.receiveShadow = true;
    house.add(plinth);

    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats.plaster);
    body.position.y = h * 0.5 + 0.35;
    body.castShadow = true;
    body.receiveShadow = true;
    house.add(body);

    // 4 Dark-stone/timber corner quoins & perimeter eaves frieze so EVERY wall angle looks framed & crafted!
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const cornerQuoin = new THREE.Mesh(new THREE.BoxGeometry(0.24, h + 0.06, 0.24), mats.ridgeDark);
        cornerQuoin.position.set(sx * (w * 0.5 + 0.01), h * 0.5 + 0.35, sz * (d * 0.5 + 0.01));
        house.add(cornerQuoin);
      }
      const sideFrieze = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, d + 0.18), mats.darkWood);
      sideFrieze.position.set(sx * (w * 0.5 + 0.03), h + 0.25, 0);
      house.add(sideFrieze);
    }

    for (const pz of [-d * 0.48, -d * 0.18, d * 0.18, d * 0.48]) {
      const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.18, h, 0.18), mats.darkWood);
      pilaster.position.set(w * 0.5 + 0.03, h * 0.5 + 0.35, pz);
      house.add(pilaster);
    }

    if (has2FTerrace) {
      const terraceDeck = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.18, d * 0.55), mats.wood);
      terraceDeck.position.set(0.2, 3.45, -d * 0.22);
      house.add(terraceDeck);
      const backAtticRoof = createHipGableRoof(d * 0.56, w + 1.4, 1.45, mats, { withWeeds: true });
      backAtticRoof.rotation.y = Math.PI * 0.5;
      backAtticRoof.position.set(0, 3.55, d * 0.25);
      house.add(backAtticRoof);

      // Mysterious weathered cedar chest with brass clasp on 2F terrace
      const chest = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.48, 0.52), mats.darkWood);
      chest.position.set(0.8, 3.75, -d * 0.22);
      const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.12), mats.bronze);
      clasp.position.set(1.16, 3.78, -d * 0.22);
      house.add(chest, clasp);
    } else {
      const roof = createHipGableRoof(d + 1.5, w + 1.8, 1.75, mats, {
        ridgeRatio: 0.54,
        cornerLift: 0.38,
        withRafters: true,
        withWeeds: true
      });
      roof.rotation.y = Math.PI * 0.5;
      roof.position.y = h + 0.28;
      house.add(roof);
    }

    for (const sz of [-1, 1]) {
      const hhw = createHorseHeadWall(w * 0.96, h + 0.65, 3, mats);
      hhw.rotation.y = Math.PI * 0.5;
      hhw.position.set(0, 0, sz * (d * 0.5 + 0.1));
      house.add(hhw);
    }

    for (const wz of [-d * 0.31, d * 0.31]) {
      const win = createDetailedWindow(1.35, 1.38, mats, true);
      win.position.set(w * 0.5 + 0.04, h * 0.56 + 0.35, wz);
      house.add(win);
    }

    // Crafted Huizhou Entrance Doorway: Double leaf doors + Brass Knockers + Overhanging Tile Hood + Baogushi Drum Stones!
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.2, 1.5), mats.darkWood);
    door.position.set(w * 0.5 + 0.03, 1.45, 0);
    const doorSeam = new THREE.Mesh(new THREE.BoxGeometry(0.20, 2.18, 0.03), mats.ridgeDark);
    doorSeam.position.set(w * 0.5 + 0.04, 1.45, 0);
    const doorHood = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 2.05), mats.ridgeDark);
    doorHood.position.set(w * 0.5 + 0.20, 2.64, 0);
    doorHood.rotation.z = -0.15;
    house.add(door, doorSeam, doorHood);

    for (const dz of [-1, 1]) {
      // Brass Pushou door-knocker rings (铺首铜环)
      const knocker = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 6, 12), mats.bronze);
      knocker.rotation.y = Math.PI * 0.5;
      knocker.position.set(w * 0.5 + 0.14, 1.42, dz * 0.18);
      // Carved stone entrance drum-stones (门前抱鼓石)
      const drumBase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.22), mats.bridgeStone);
      drumBase.position.set(w * 0.5 + 0.34, 0.28, dz * 0.88);
      const drumWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.18, 14), mats.bridgeStone);
      drumWheel.position.set(w * 0.5 + 0.38, 0.52, dz * 0.88);
      house.add(knocker, drumBase, drumWheel);
    }

    if (overWaterBay) {
      const bay = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.2, d * 0.58), mats.wood);
      bay.position.set(w * 0.5 + 0.85, 2.35, 0);
      bay.castShadow = true;
      house.add(bay);
      // Angled timber struts supporting cantilevered water-bay window (撑拱木托)
      for (const bz of [-d * 0.24, d * 0.24]) {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.35, 0.14), mats.darkWood);
        strut.position.set(w * 0.5 + 0.68, 0.95, bz);
        strut.rotation.z = -0.58;
        house.add(strut);
      }
      const bayWin = createDetailedWindow(1.8, 1.25, mats, true);
      bayWin.position.set(w * 0.5 + 1.76, 2.4, 0);
      house.add(bayWin);
      const bayRoof = createHipGableRoof(d * 0.66, 2.3, 0.72, mats, { withRafters: false });
      bayRoof.rotation.y = Math.PI * 0.5;
      bayRoof.position.set(w * 0.5 + 0.9, 3.42, 0);
      house.add(bayRoof);
    }

    if (signText) {
      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(0.15, 0.68, 2.45),
        new THREE.MeshStandardMaterial({
          map: createSignboardTexture(signText, { seal }),
          roughness: 0.36
        })
      );
      sign.position.set(w * 0.5 + 0.16, h - 0.15, 0);
      sign.rotation.z = 0.06;
      house.add(sign);
    }

    registerLantern(w * 0.5 + 0.68, h + 0.15, -1.75, house, false, 0.84);
    registerLantern(w * 0.5 + 0.68, h + 0.15, 1.75, house, false, 0.84);

    if (bannerChar) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.065, 5.0, 6), mats.bamboo);
      pole.position.set(w * 0.5 + 1.35, 2.5, d * 0.42);
      house.add(pole);
      const bGeom = new THREE.BoxGeometry(0.96, 1.92, 0.025, 6, 12, 1);
      const bMesh = new THREE.Mesh(
        bGeom,
        new THREE.MeshStandardMaterial({
          map: createBannerTexture(bannerChar, '#dfd6c0', '#1d2722'),
          roughness: 0.78
        })
      );
      bMesh.position.set(w * 0.5 + 1.88, 3.75, d * 0.42);
      house.add(bMesh);
      animatedBanners.push({
        mesh: bMesh,
        basePos: bGeom.attributes.position.array.slice(),
        phase: x + z
      });
    }

    return house;
  }

  // West Bank Old Ancestral Courtyard + Swordsmith Forge (with 3D Iron Anvil, Glowing Billet & Quenching Barrel!)
  const smithy = createRichHuizhouBuilding({
    x: -14.2,
    z: 10.6,
    w: 6.4,
    d: 7.6,
    h: 3.15,
    rotY: 0,
    signText: '欧阳铁匠铺',
    seal: '百炼',
    bannerChar: '铁',
    has2FTerrace: true
  });

  const porchRoof = createHipGableRoof(5.6, 3.0, 0.65, mats, { cornerLift: 0.2, withRafters: true });
  porchRoof.rotation.y = Math.PI * 0.5;
  porchRoof.position.set(4.35, 2.82, 0);
  smithy.add(porchRoof);
  const furnace = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.1, 1.4), mats.bridgeStone);
  furnace.position.set(4.1, 0.55, -1.35);
  smithy.add(furnace);
  const embers = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.2, 10), mats.forgeEmber);
  embers.position.set(4.1, 1.15, -1.35);
  smithy.add(embers);

  // Iron Anvil + Glowing Red-Hot Sword Billet + Wooden Quench Barrel right in front of Ouyang Tie!
  const anvilStump = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.30, 0.48, 10), mats.darkWood);
  anvilStump.position.set(5.25, 0.24, 0.42);
  const anvilIron = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.24, 0.62),
    new THREE.MeshStandardMaterial({ color: 0x262a2e, roughness: 0.35, metalness: 0.85 })
  );
  anvilIron.position.set(5.25, 0.58, 0.42);
  const hotBillet = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.03, 0.48), mats.forgeEmber);
  hotBillet.position.set(5.25, 0.71, 0.42);
  const quenchBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.56, 12), mats.wood);
  quenchBarrel.position.set(4.85, 0.28, 1.35);
  smithy.add(anvilStump, anvilIron, hotBillet, quenchBarrel);

  const forgeLight = new THREE.PointLight(0xff5418, 3.6, 10.5, 1.7);
  forgeLight.position.set(4.3, 1.7, -1.35);
  smithy.add(forgeLight);

  // East Bank Market Corridor & Apothecary + Deep-Alley Academy
  const apothecary = createRichHuizhouBuilding({
    x: 13.6,
    z: 6.5,
    w: 6.2,
    d: 7.4,
    h: 3.6,
    rotY: Math.PI,
    signText: '济世药庐',
    seal: '杏林',
    bannerChar: '药'
  });
  // Bamboo herb-drying rack outside Apothecary (晒药竹匾架)
  const herbRack = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.42, 0.06, 14), mats.bambooBasket);
  herbRack.position.set(3.85, 0.72, -1.85);
  herbRack.rotation.z = -0.18;
  const rackStand = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.70, 6), mats.bamboo);
  rackStand.position.set(3.85, 0.35, -1.85);
  apothecary.add(herbRack, rackStand);

  addShelter(7.6, 10.6, 2.8, 10.2, false);
  addEaveLine(9.8, 2.8, 9.8, 10.2, 3.4, 0.0);

  createRichHuizhouBuilding({
    x: 11.4,
    z: -21.5,
    w: 6.4,
    d: 8.0,
    h: 3.8,
    rotY: Math.PI,
    signText: '深巷书院',
    seal: '翰墨',
    overWaterBay: true
  });

  const wineTavern = createRichHuizhouBuilding({
    x: -13.2,
    z: -23.5,
    w: 6.2,
    d: 7.4,
    h: 3.75,
    rotY: 0,
    signText: '听风酒肆',
    seal: '佳酿',
    bannerChar: '酒',
    overWaterBay: true
  });
  // Stacked Shaoxing Wine Jars sealed with crimson cloth outside Wine Tavern (红泥封口绍兴酒坛堆)
  const jarClayMat = new THREE.MeshStandardMaterial({ color: 0x4e3324, roughness: 0.42 });
  for (const [jx, jy, jz] of [
    [3.65, 0.28, -2.1],
    [3.65, 0.28, -1.52],
    [4.12, 0.28, -1.82],
    [3.82, 0.76, -1.82]
  ]) {
    const wJar = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), jarClayMat);
    wJar.scale.set(0.95, 1.15, 0.95);
    wJar.position.set(jx, jy, jz);
    const redCloth = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.09, 10), mats.cinnabar);
    redCloth.position.set(jx, jy + 0.25, jz);
    wineTavern.add(wJar, redCloth);
  }

  createRichHuizhouBuilding({ x: -14.2, z: 22.8, w: 6.0, d: 6.8, h: 3.5, rotY: 0 });
  createRichHuizhouBuilding({ x: -22.6, z: -1.2, w: 6.4, d: 7.8, h: 4.3, rotY: 0 });
  createRichHuizhouBuilding({ x: -22.8, z: -15.0, w: 6.2, d: 7.2, h: 4.1, rotY: 0 });

  // Water-Only Secluded Backyard Water-Pavilion (枕水私家后院水阁 — 院墙封锁陆路，唯有摇船水路可抵！)
  const secretCourtyard = new THREE.Group();
  secretCourtyard.position.set(7.4, 0, -32.0);
  root.add(secretCourtyard);
  // High whitewashed enclosing walls blocking land entry on East/North/South
  const wallS = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.1, 0.28), mats.plaster);
  wallS.position.set(0.4, 1.55, 3.6);
  const wallN = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.1, 0.28), mats.plaster);
  wallN.position.set(0.4, 1.55, -3.6);
  const wallE = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.1, 7.2), mats.plaster);
  wallE.position.set(3.2, 1.55, 0);
  secretCourtyard.add(wallS, wallN, wallE);
  addObstacle(7.8, -32.0, 2.9, 3.7, 4.0);

  const waterDeck = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.22, 5.2), mats.wood);
  waterDeck.position.set(-1.4, 0.18, 0);
  secretCourtyard.add(waterDeck);
  const secretPavRoof = createPavilionRoof(3.4, 1.95, 4, mats);
  secretPavRoof.position.set(-1.2, 3.45, 0);
  secretCourtyard.add(secretPavRoof);
  for (const [px, pz] of [[-2.9, -2.0], [-2.9, 2.0], [0.4, -2.0], [0.4, 2.0]]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 3.1, 8), mats.darkWood);
    p.position.set(px, 1.55, pz);
    secretCourtyard.add(p);
  }
  registerLantern(-3.0, 2.85, 0, secretCourtyard, false, 0.82);

  // =========================================================================
  // 8. 烟波水榭茶亭 + 斑驳临水旧戏台 (Weathered Waterside Opera Stage!) + 郊外芦苇古渡口
  // =========================================================================
  const teaPavilion = new THREE.Group();
  teaPavilion.position.set(7.1, 0, -11.5);
  root.add(teaPavilion);
  addObstacle(7.1, -11.5, 2.6, 2.6);
  addShelter(4.5, 9.7, -14.1, -8.9, false);

  const teaDeck = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 0.32, 6), mats.wood);
  teaDeck.position.y = 0.24;
  teaPavilion.add(teaDeck);
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const px = Math.cos(ang) * 2.88;
    const pz = Math.sin(ang) * 2.88;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 3.6, 8), mats.darkWood);
    pillar.position.set(px, 1.45, pz);
    teaPavilion.add(pillar);
  }
  const pavRoof = createPavilionRoof(4.45, 2.4, 6, mats);
  pavRoof.position.y = 4.22;
  teaPavilion.add(pavRoof);
  const teaSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.58, 2.1),
    new THREE.MeshStandardMaterial({ map: createSignboardTexture('烟波水榭', { seal: '听琴' }), roughness: 0.36 })
  );
  teaSign.position.set(-2.52, 3.1, 0);
  teaPavilion.add(teaSign);
  registerLantern(-2.9, 3.18, -1.5, teaPavilion, true, 0.85);
  const stoneTable = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.7, 0.72, 12), mats.bridgeStone);
  stoneTable.position.y = 0.76;
  teaPavilion.add(stoneTable);

  landmarks.push({
    id: 'teahouse',
    name: '烟波水榭',
    subtitle: '六角飞檐 · 荷风残雨听清音',
    lore: '半悬河面的六角水榭，四周睡莲浮萍随波轻晃，雨滴敲打荷叶如珠落玉盘。',
    position: new THREE.Vector3(7.1, 2.0, -11.5),
    cameraPos: new THREE.Vector3(-0.4, 3.6, -5.0),
    cameraTarget: new THREE.Vector3(7.1, 1.9, -11.5)
  });

  // Weathered Waterside Opera Stage (斑驳临水旧戏台 — East Bank South x = 9.0, z = 25.5!)
  const operaStage = new THREE.Group();
  operaStage.position.set(9.0, 0, 25.5);
  root.add(operaStage);
  addObstacle(9.0, 25.5, 3.6, 3.6, 1.1);
  addShelter(5.6, 12.4, 22.1, 28.9, false);
  addEaveLine(5.6, 22.0, 5.6, 29.0, 4.35, 0.0);

  const stageBase = new THREE.Mesh(new THREE.BoxGeometry(6.6, 1.05, 6.6), mats.bridgeStone);
  stageBase.position.y = 0.52;
  stageBase.receiveShadow = true;
  operaStage.add(stageBase);

  const stageDeck = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.14, 6.8), mats.wood);
  stageDeck.position.y = 1.10;
  operaStage.add(stageDeck);

  // Weathered faded-cinnabar corner pillars & painted wooden acoustic screen
  const fadedRedMat = new THREE.MeshStandardMaterial({ color: 0x6b2823, roughness: 0.72 });
  for (const [px, pz] of [[-2.9, -2.9], [-2.9, 2.9], [2.9, -2.9], [2.9, 2.9]]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.35, 10), fadedRedMat);
    col.position.set(px, 2.82, pz);
    col.castShadow = true;
    operaStage.add(col);
  }
  const backdrop = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.85, 5.2), mats.plaster);
  backdrop.position.set(2.4, 2.6, 0);
  operaStage.add(backdrop);

  const operaSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.15, 0.72, 2.5),
    new THREE.MeshStandardMaterial({
      map: createSignboardTexture('烟波古戏台', { seal: '梨园' }),
      roughness: 0.42
    })
  );
  operaSign.position.set(-2.95, 4.15, 0);
  operaStage.add(operaSign);

  const stageRoof = createHipGableRoof(7.9, 8.0, 2.05, mats, {
    ridgeRatio: 0.42,
    cornerLift: 0.58,
    withRafters: true,
    withWeeds: true
  });
  stageRoof.rotation.y = Math.PI * 0.5;
  stageRoof.position.y = 4.42;
  operaStage.add(stageRoof);
  registerLantern(-3.2, 4.35, -2.6, operaStage, false, 0.9);
  registerLantern(-3.2, 4.35, 2.6, operaStage, false, 0.9);

  landmarks.push({
    id: 'opera_stage',
    name: '斑驳旧戏台',
    subtitle: '水畔梨园 · 雨歇琵琶半曲残',
    lore: '临水而筑的百年古戏台，朱漆立柱已斑驳脱色。镇上老人常说，每逢夜雨初霁、薄雾升腾之时，戏台方向便会传来若有若无的评弹琵琶声。',
    position: new THREE.Vector3(9.0, 2.4, 25.5),
    cameraPos: new THREE.Vector3(0.5, 4.0, 20.2),
    cameraTarget: new THREE.Vector3(9.0, 2.4, 25.5)
  });

  // Night Lantern Market Stall (夜市花灯摊 — 在「夜雨初霁」时亮起十余盏莲花花灯！)
  const nightMarketStall = new THREE.Group();
  nightMarketStall.position.set(6.8, 0, 14.5);
  root.add(nightMarketStall);
  const stallTable = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.78, 2.8), mats.wood);
  stallTable.position.y = 0.39;
  nightMarketStall.add(stallTable);
  const stallFrame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.2, 2.8), mats.bamboo);
  stallFrame.position.set(-0.6, 1.1, 0);
  nightMarketStall.add(stallFrame);
  for (let lz = -1.0; lz <= 1.0; lz += 0.66) {
    registerLantern(-0.45, 2.15, lz, nightMarketStall, false, 0.58);
  }
  nightMarketStall.visible = false;

  // Post-Rain Muddy Footprint Trail (夜雨初霁泥地清晰脚印追踪线索：从古渡口一路引向旧戏台！)
  const footprintTrailGroup = new THREE.Group();
  root.add(footprintTrailGroup);
  const footprintSteps = [
    [5.6, 16.5, 0.2],
    [6.1, 18.0, 0.25],
    [6.6, 19.6, 0.18],
    [7.1, 21.2, 0.22],
    [7.6, 22.6, 0.30]
  ];
  for (const [fx, fz, frot] of footprintSteps) {
    const fp = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.68), mats.footprintDecal);
    fp.rotation.x = -Math.PI * 0.5;
    fp.rotation.z = frot;
    fp.position.set(fx, 0.025, fz);
    footprintTrailGroup.add(fp);
  }

  // =========================================================================
  // 9. 郊外芦苇古渡口（错落芦苇滩石）+ 3D 荷叶盛放荷花交互层 + 乌篷船队
  // =========================================================================
  function createReedBed(cx, cz, count) {
    const bankSign = cx < 0 ? 1 : -1;
    for (let i = 0; i < count; i++) {
      // Natural irregular marsh clumping instead of a rigid grid!
      const rx = cx + Math.sin(i * 4.73 + cz) * 1.35 + Math.cos(i * 11.1) * 0.45;
      const rz = cz + i * 0.92 + Math.sin(i * 3.1) * 0.42;
      const hScale = 0.72 + ((i * 37) % 13) / 18; // 0.72x .. 1.38x organic height variation
      const clump = new THREE.Group();
      clump.position.set(rx, -0.10, rz);
      clump.scale.set(0.85 + (i % 3) * 0.12, hScale, 0.85 + (i % 3) * 0.12);
      // Slight riverward breeze lean
      clump.rotation.z = -bankSign * (0.04 + (i % 4) * 0.025);

      for (const rotY of [0.15, 1.18, 2.22]) {
        const card = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 2.35), mats.reedFoliage);
        card.position.y = 0.78;
        card.rotation.y = rotY + i * 0.53;
        clump.add(card);
      }
      root.add(clump);

      // Scatter mossy shoreline boulders along the reed marsh edge (江南驳岸顽石)
      if (i % 4 === 1) {
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32 + (i % 3) * 0.12, 1), mats.bridgeStone);
        rock.scale.set(1.25, 0.62, 1.05);
        rock.position.set(rx + bankSign * 0.35, -0.22, rz + 0.25);
        rock.rotation.set(i * 0.4, i * 1.1, 0.15);
        root.add(rock);
      }
    }
  }
  createReedBed(-4.5, 31.0, 14);
  createReedBed(4.5, 32.0, 14);
  createReedBed(-4.5, -39.0, 10);

  // Wooden Reed Ferry Jetty with mooring posts
  const reedJetty = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 3.6), mats.wood);
  reedJetty.position.set(-4.3, 0.06, 31.5);
  reedJetty.receiveShadow = true;
  root.add(reedJetty);
  for (const jz of [29.9, 33.1]) {
    const jPost = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.10, 1.15, 8), mats.darkWood);
    jPost.position.set(-3.12, -0.05, jz);
    root.add(jPost);
  }

  landmarks.push({
    id: 'dock',
    name: '芦苇古渡',
    subtitle: '野渡无人 · 芦花浅水系孤舟',
    lore: '古镇南端接连太湖水网的芦苇渡口。清晨雾锁河面时有早市渔船在此靠岸售卖河鲜莲心；雨歇入夜后蛙声一片。',
    position: new THREE.Vector3(-4.2, 0.6, 31.5),
    cameraPos: new THREE.Vector3(3.2, 3.0, 37.5),
    cameraTarget: new THREE.Vector3(-3.5, 0.9, 29.0)
  });

  // Floating Veined 3D Lotus Pads, Sculpted Blooming Water Lotuses & Fallen Petals (船头划过实时推开！)
  const FLOATER_COUNT = 54;
  const floaters = [];
  const petalFloatMat = new THREE.MeshStandardMaterial({
    color: 0xf4aec0,
    emissive: new THREE.Color(0x4a1624),
    emissiveIntensity: 0.22,
    roughness: 0.42,
    side: THREE.DoubleSide
  });
  const lotusBloomMat = new THREE.MeshStandardMaterial({
    color: 0xf7cdd8,
    emissive: new THREE.Color(0x521a2a),
    emissiveIntensity: 0.18,
    roughness: 0.36,
    side: THREE.DoubleSide
  });
  const stamenPodMat = new THREE.MeshStandardMaterial({ color: 0xd9ad43, roughness: 0.5 });

  function createBloomingWaterLotus() {
    const bloom = new THREE.Group();
    // Outer & inner rings of sculpted lotus petals
    for (let ring = 0; ring < 2; ring++) {
      const n = ring === 0 ? 7 : 5;
      const tilt = ring === 0 ? 0.85 : 0.46;
      const pLen = ring === 0 ? 0.13 : 0.10;
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + ring * 0.45;
        const pPivot = new THREE.Group();
        pPivot.rotation.y = a;
        const petal = new THREE.Mesh(new THREE.ConeGeometry(0.042, pLen, 5), lotusBloomMat);
        petal.scale.set(1.0, 1.0, 0.32);
        petal.position.set(0, pLen * 0.42, 0.042);
        petal.rotation.x = tilt;
        pPivot.add(petal);
        bloom.add(pPivot);
      }
    }
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.018, 0.045, 8), stamenPodMat);
    pod.position.y = 0.035;
    bloom.add(pod);
    return bloom;
  }

  for (let i = 0; i < FLOATER_COUNT; i++) {
    const isLotus = i % 3 !== 0;
    const r = isLotus ? 0.20 + (i % 4) * 0.08 : 0.085;
    const holder = new THREE.Group();

    if (isLotus) {
      // Slightly cupped veined 3D lotus leaf pad
      const padGeom = new THREE.ConeGeometry(r, 0.032, 14, 1, true, 0, Math.PI * 1.90);
      padGeom.rotateX(Math.PI); // Inverted shallow saucer cup!
      const padMesh = new THREE.Mesh(padGeom, mats.lotusPad);
      padMesh.position.y = 0.014;
      padMesh.rotation.y = i * 1.3;
      holder.add(padMesh);

      // Every 4th lotus pad carries a 3D multi-petal blooming water lotus!
      if (i % 4 === 0) {
        const flower = createBloomingWaterLotus();
        flower.position.set(r * 0.32, 0.015, 0);
        holder.add(flower);
      }
    } else {
      const petal = new THREE.Mesh(new THREE.CircleGeometry(r, 6), petalFloatMat);
      petal.rotation.x = -Math.PI * 0.5;
      petal.rotation.z = i * 1.3;
      holder.add(petal);
    }

    const homeX = (Math.sin(i * 7.13) * 0.5) * 7.6;
    const homeZ = -29 + (i / FLOATER_COUNT) * 63;
    holder.position.set(homeX, currentWaterY + 0.022, homeZ);
    root.add(holder);
    floaters.push({
      mesh: holder,
      homeX,
      homeZ,
      x: homeX,
      z: homeZ,
      vx: 0,
      vz: 0
    });
  }

  // NPC Background Boats + Early-Morning Market Fishing Boat
  const ambientBoat = createWupengBoat(mats);
  ambientBoat.boat.position.set(1.35, currentWaterY, -26);
  root.add(ambientBoat.boat);
  boats.push({ group: ambientBoat.boat, oarPivot: ambientBoat.oarPivot, mode: 'glide', x: 1.35, z: -26, speed: 1.35, phase: 0 });

  const morningFishBoat = createWupengBoat(mats, { hasCanopy: false, scale: 0.92 });
  morningFishBoat.boat.position.set(3.45, currentWaterY, -3.4);
  morningFishBoat.boat.rotation.y = Math.PI - 0.12;
  root.add(morningFishBoat.boat);
  boats.push({ group: morningFishBoat.boat, oarPivot: morningFishBoat.oarPivot, mode: 'morning_market', x: 3.45, z: -3.4, phase: 2.1 });

  // =========================================================================
  // 10. 植物景观：苍劲双层垂柳、桃花、翠竹与立体弧面宽叶芭蕉！
  // =========================================================================
  function createNaturalWillow(x, z, scale = 1) {
    const tree = new THREE.Group();
    tree.position.set(x, 0, z);
    tree.scale.setScalar(scale);
    root.add(tree);
    addObstacle(x, z, 0.42, 0.42);

    const leanDir = x < 0 ? 1 : -1;
    // Gnarled root flare buttresses anchoring trunk to stone embankment
    for (let r = 0; r < 3; r++) {
      const ra = (r / 3) * Math.PI * 2 + x;
      const rootSpur = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.45, 6), mats.darkWood);
      rootSpur.position.set(Math.cos(ra) * 0.16, 0.16, Math.sin(ra) * 0.16);
      rootSpur.rotation.z = -Math.cos(ra) * 0.42;
      rootSpur.rotation.x = Math.sin(ra) * 0.42;
      tree.add(rootSpur);
    }

    const trunkPts = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(leanDir * 0.26, 1.2, 0.08),
      new THREE.Vector3(leanDir * 0.70, 2.4, -0.05),
      new THREE.Vector3(leanDir * 1.08, 3.28, 0)
    ];
    const trunkGeom = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(trunkPts), 10, 0.20, 8, false);
    const tPos = trunkGeom.attributes.position;
    for (let i = 0; i < tPos.count; i++) {
      const py = tPos.getY(i);
      const shrink = THREE.MathUtils.lerp(1.22, 0.44, THREE.MathUtils.clamp(py / 3.3, 0, 1));
      const cx = leanDir * (py / 3.28) * 1.08;
      tPos.setX(i, cx + (tPos.getX(i) - cx) * shrink);
      tPos.setZ(i, tPos.getZ(i) * shrink);
    }
    trunkGeom.computeVertexNormals();
    const trunk = new THREE.Mesh(trunkGeom, mats.darkWood);
    trunk.castShadow = true;
    tree.add(trunk);

    const canopyPivot = new THREE.Group();
    canopyPivot.position.set(leanDir * 1.08, 3.28, 0);
    tree.add(canopyPivot);

    // Lush upper willow crown dome so curved boughs peek organically through soft foliage!
    for (const crownAng of [0.2, 1.25, 2.3]) {
      const crownPad = new THREE.Mesh(new THREE.PlaneGeometry(2.55, 1.85, 2, 3), mats.willowFoliage);
      crownPad.position.set(leanDir * 0.24, -0.05, 0);
      crownPad.rotation.y = crownAng;
      crownPad.rotation.x = 0.22;
      canopyPivot.add(crownPad);
    }

    for (const ang of [0, 1.05, 2.1, 3.15, 4.2, 5.25]) {
      const bx = Math.cos(ang) * 1.18 + leanDir * 0.26;
      const bz = Math.sin(ang) * 1.18;
      const bough = new THREE.Mesh(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, 0, 0),
            new THREE.Vector3(bx * 0.55, 0.30, bz * 0.55),
            new THREE.Vector3(bx, 0.08, bz)
          ]),
          6,
          0.032,
          5,
          false
        ),
        mats.darkWood
      );
      canopyPivot.add(bough);

      // Upper shoulder foliage spray draping smoothly over bough arch
      const upperSpray = new THREE.Mesh(new THREE.PlaneGeometry(1.65, 1.55, 2, 3), mats.willowFoliage);
      upperSpray.position.set(bx * 0.58, -0.10, bz * 0.58);
      upperSpray.rotation.y = ang + 0.35;
      upperSpray.rotation.x = 0.32;
      canopyPivot.add(upperSpray);

      for (const rotOffset of [0, Math.PI * 0.44]) {
        const curtain = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 2.85, 2, 4), mats.willowFoliage);
        curtain.position.set(bx * 0.90, -0.96, bz * 0.90);
        curtain.rotation.y = ang + rotOffset;
        canopyPivot.add(curtain);
      }
    }
  }

  for (const [wx, wz, ws] of [
    [-5.8, -3.4, 0.94],
    [-5.9, 26.8, 1.02],
    [-5.8, -18.2, 0.94],
    [6.1, 12.2, 0.96],
    [5.9, 20.2, 0.95],
    [5.8, -17.8, 1.0]
  ]) {
    createNaturalWillow(wx, wz, ws);
  }

  // Sculpted 3D Parabolic Arched Banana / Plantain Frond Geometry (弧形下垂 V 槽宽叶芭蕉，告别呆板平板！)
  const archedPlantainGeom = new THREE.PlaneGeometry(0.94, 2.08, 4, 9);
  {
    const pPos = archedPlantainGeom.attributes.position;
    for (let i = 0; i < pPos.count; i++) {
      const lx = pPos.getX(i);
      const ly = pPos.getY(i); // -1.04 (base) to +1.04 (tip)
      const t = (ly + 1.04) / 2.08; // 0 = petiole base, 1 = leaf tip
      // Parabolic arch: rises vigorously from stem, reaches crown around t=0.58, then droops gracefully downward!
      const archY = Math.sin(t * Math.PI * 0.78) * 0.92 - Math.pow(t, 2.6) * 0.42;
      const archOutZ = Math.pow(t, 0.88) * 1.48;
      // Natural V-gutter fold along central midrib
      const vGutter = Math.abs(lx) * 0.14 * (1 - t * 0.35);
      pPos.setXYZ(i, lx, archY + vGutter, archOutZ);
    }
    archedPlantainGeom.computeVertexNormals();
  }

  function createPlantainCluster(x, z, scale = 1) {
    const cluster = new THREE.Group();
    cluster.position.set(x, 0, z);
    cluster.scale.setScalar(scale);
    root.add(cluster);
    addObstacle(x, z, 0.45, 0.45);
    plantainLocations.push(new THREE.Vector3(x, 1.4, z));

    // Layered pseudo-stem + central unfurling tender green leaf shoot (芭蕉假茎与新抽卷心叶)
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.16, 1.18, 10), mats.bamboo);
    stem.position.y = 0.59;
    stem.castShadow = true;
    const heartShoot = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.85, 7), mats.bamboo);
    heartShoot.position.set(0.03, 1.48, 0.02);
    heartShoot.rotation.z = -0.12;
    cluster.add(stem, heartShoot);

    const leafCount = 8;
    for (let i = 0; i < leafCount; i++) {
      const ang = (i / leafCount) * Math.PI * 2 + x;
      const tierScale = i < 3 ? 0.82 : 1.04;
      const leafPivot = new THREE.Group();
      leafPivot.position.y = (i < 3 ? 1.16 : 0.96) + (i % 2) * 0.08;
      leafPivot.rotation.y = ang;
      leafPivot.scale.setScalar(tierScale);

      const blade = new THREE.Mesh(archedPlantainGeom, mats.plantainLeaf);
      blade.rotation.x = i < 3 ? -0.18 : 0.06;
      blade.castShadow = true;
      leafPivot.add(blade);
      cluster.add(leafPivot);
    }
  }

  createPlantainCluster(-8.5, -4.4, 1.05);  // Right beside Teahouse entrance & sky-bridge!
  createPlantainCluster(5.9, -7.8, 1.0);    // Beside Tea Pavilion approach
  createPlantainCluster(-8.6, 17.8, 0.98);  // Beside Corridor south courtyard
  createPlantainCluster(8.4, -17.2, 1.08);  // Academy courtyard corner

  // Peach Blossom Trees
  function createPeachBlossomTree(x, z, scale = 1, leanX = 0.35) {
    const tree = new THREE.Group();
    tree.position.set(x, 0, z);
    tree.scale.setScalar(scale);
    root.add(tree);
    addObstacle(x, z, 0.36, 0.36);

    const trunkGeom = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(leanX * 0.4, 0.95, 0.1),
        new THREE.Vector3(leanX * 0.9, 1.95, -0.08),
        new THREE.Vector3(leanX * 1.22, 2.48, 0.05)
      ]),
      8,
      0.13,
      6,
      false
    );
    const ptPos = trunkGeom.attributes.position;
    for (let i = 0; i < ptPos.count; i++) {
      const py = ptPos.getY(i);
      const shrink = THREE.MathUtils.lerp(1.18, 0.48, THREE.MathUtils.clamp(py / 2.5, 0, 1));
      const cx = leanX * (py / 2.48) * 1.22;
      ptPos.setX(i, cx + (ptPos.getX(i) - cx) * shrink);
      ptPos.setZ(i, ptPos.getZ(i) * shrink);
    }
    trunkGeom.computeVertexNormals();
    const trunk = new THREE.Mesh(trunkGeom, mats.darkWood);
    trunk.castShadow = true;
    tree.add(trunk);

    const crown = new THREE.Group();
    crown.position.set(leanX * 1.2, 2.45, 0);
    tree.add(crown);

    // Forked gnarled dark-wood secondary limbs spreading into the blossom clouds!
    for (const [bx, by, bz] of [
      [-0.78, 0.24, 0.52],
      [0.82, 0.28, -0.44],
      [0.32, 0.58, 0.62]
    ]) {
      const limb = new THREE.Mesh(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, -0.18, 0),
            new THREE.Vector3(bx * 0.5, by * 0.55, bz * 0.5),
            new THREE.Vector3(bx, by, bz)
          ]),
          5,
          0.042,
          5,
          false
        ),
        mats.darkWood
      );
      crown.add(limb);
    }

    for (const [sx, sy, sz, size, ry] of [
      [0, 0.35, 0, 2.3, 0.1],
      [-0.75, 0.15, 0.55, 1.9, 0.7],
      [0.8, 0.2, -0.45, 2.0, 1.6],
      [0.35, 0.55, 0.65, 1.85, 2.4]
    ]) {
      for (const cross of [0, Math.PI * 0.48]) {
        const card = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mats.peachBlossom);
        card.position.set(sx, sy, sz);
        card.rotation.y = ry + cross;
        crown.add(card);
      }
    }
  }

  createPeachBlossomTree(6.1, 2.8, 1.0, -0.45);
  createPeachBlossomTree(-6.1, -2.4, 0.92, 0.45);
  createPeachBlossomTree(10.2, -8.2, 0.92, -0.3);

  // Bamboo Clusters
  function createBambooCluster(cx, cz, count) {
    for (let i = 0; i < count; i++) {
      const ang = i * 2.39996;
      const r = 0.65 + Math.sqrt(i) * 1.12;
      const bx = cx + Math.cos(ang) * r;
      const bz = cz + Math.sin(ang) * r;
      const bh = 5.4 + (i % 5) * 0.95;

      const culm = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, bh, 6), mats.bamboo);
      culm.position.set(bx, bh * 0.5, bz);
      root.add(culm);

      for (let k = 0; k < 2; k++) {
        const spray = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.75, 2, 2), mats.bambooFoliage);
        spray.position.set(bx, bh * (0.74 + k * 0.14), bz);
        spray.rotation.y = i * 0.9 + k * 1.1;
        spray.rotation.x = 0.22;
        root.add(spray);
      }
    }
  }
  createBambooCluster(18.5, 18.5, 14);
  createBambooCluster(-19.5, -14.8, 10);
  createBambooCluster(18.8, -13.2, 10);

  // =========================================================================
  // 11. 水墨远景降级古镇剪影群 (HLOD Ink-Wash Distant Town & Mountain Ridges)
  // =========================================================================
  function createHLODBuildingCluster(zStart, zDir) {
    for (let i = 0; i < 8; i++) {
      for (const side of [-1, 1]) {
        const hx = side * (8.5 + (i % 3) * 4.8);
        const hz = zStart + zDir * (i * 5.2 + (side > 0 ? 1.8 : 0));
        const hw = 5.6 + (i % 2) * 1.6;
        const hd = 6.2 + (i % 3) * 1.2;
        const hh = 3.4 + (i % 3) * 1.3;

        const block = new THREE.Mesh(new THREE.BoxGeometry(hw, hh, hd), mats.hlodInk);
        block.position.set(hx, hh * 0.5, hz);
        root.add(block);

        const roof = new THREE.Mesh(new THREE.ConeGeometry(hw * 0.82, 1.75, 4), mats.hlodInk);
        roof.position.set(hx, hh + 0.85, hz);
        roof.rotation.y = Math.PI * 0.25;
        roof.scale.set(1, 1, hd / hw);
        root.add(roof);
      }
    }
    // Distant misty stone arch bridge silhouette in background
    const farBridge = new THREE.Mesh(new THREE.TorusGeometry(5.6, 1.2, 6, 16, Math.PI), mats.hlodInk);
    farBridge.position.set(0, -0.4, zStart + zDir * 16);
    root.add(farBridge);
  }
  createHLODBuildingCluster(-38, -1);
  createHLODBuildingCluster(39, 1);

  const mountainColors = [0x35494d, 0x465c61, 0x5b7277];
  const mountainMeshes = [];
  for (let layer = 0; layer < 3; layer++) {
    const radius = 68 + layer * 24;
    const baseH = 22 + layer * 8;
    const cylGeom = new THREE.CylinderGeometry(radius, radius, baseH, 84, 1, true);
    const cPos = cylGeom.attributes.position;
    for (let i = 0; i < cPos.count; i++) {
      if (cPos.getY(i) > 0) {
        const ang = Math.atan2(cPos.getZ(i), cPos.getX(i));
        const ridge =
          Math.sin(ang * 5 + layer * 1.7) * 0.34 +
          Math.cos(ang * 9 - layer * 2.3) * 0.22 +
          Math.sin(ang * 15 + layer * 0.8) * 0.11 +
          0.42;
        const valleyDip = 1 - Math.pow(Math.abs(Math.sin(ang)), 6.0) * (layer === 0 ? 0.78 : 0.42);
        cPos.setY(i, -2.0 + baseH * (0.35 + ridge * 0.65) * valleyDip);
      } else {
        cPos.setY(i, -3.5);
      }
    }
    cylGeom.computeVertexNormals();
    const mMat = new THREE.MeshBasicMaterial({
      color: mountainColors[layer],
      side: THREE.BackSide,
      fog: true
    });
    const ridgeMesh = new THREE.Mesh(cylGeom, mMat);
    root.add(ridgeMesh);
    mountainMeshes.push({ mesh: ridgeMesh, layer });
  }

  // =========================================================================
  // 12. 四层立体水陆高度场、通行碰撞与空间遮蔽查询 API
  // =========================================================================
  /**
   * 根据角色当前高度 currentY 解析四层立体地形高度（支持登楼、二楼连廊、披檐瓦面与桥下暗道！）
   */
  function getGroundHeight(x, z, currentY = 0) {
    // Layer 4A: Teahouse Interior Wooden Staircase (z ∈ [-13.6, -12.1], x ∈ [-14.0, -8.8])
    if (z >= -13.6 && z <= -12.1 && x >= -14.2 && x <= -8.7) {
      const t = THREE.MathUtils.clamp((-8.9 - x) / (-13.8 - -8.9), 0, 1);
      const stairY = THREE.MathUtils.lerp(0.28, 3.68, t);
      if (currentY >= stairY - 1.25) return stairY;
    }

    // Layer 4B: Teahouse 2F Room & Riverside Balcony (x ∈ [-15.1, -5.9], z ∈ [-13.6, -5.2])
    if (currentY > 2.2 && x >= -15.1 && x <= -5.9 && z >= -13.6 && z <= -5.1) {
      return 3.70;
    }

    // Layer 4C: 2F Covered Timber Sky-Bridge over West Alley (x ∈ [-13.6, -11.4], z ∈ [-5.2, +2.1])
    if (currentY > 2.2 && x >= -13.65 && x <= -11.35 && z >= -5.2 && z <= 2.1) {
      return 3.69;
    }

    // Layer 4D: Low Pitched Tiled Side-Eave Rooftop Crossing (x ∈ [-13.9, -11.1], z ∈ [2.0, 6.9])
    if (currentY > 2.1 && x >= -13.95 && x <= -11.05 && z >= 2.0 && z <= 6.9) {
      return 3.50;
    }

    // Layer 4E: Neighboring Old Courtyard 2F Attic Terrace (x ∈ [-15.4, -10.8], z ∈ [6.8, 9.6])
    if (currentY > 2.1 && x >= -15.4 && x <= -10.8 && z >= 6.8 && z <= 9.6) {
      return 3.54;
    }

    // Central Stone Arch Bridge Deck (if above under-bridge towpath level)
    if (Math.abs(z) <= 1.95 && Math.abs(x) <= bridgeHalfSpan && currentY > -0.08) {
      return bridgeDeckY(x) + 0.04;
    }

    // Layer 2: Under-Bridge Waterside Towpath (x ∈ [4.0, 5.05], z ∈ [-4.2, 4.2])
    if (x >= 3.95 && x <= 5.08 && Math.abs(z) <= 4.3 && currentY < 0.35) {
      return -0.16;
    }

    // Waterside Dock Steps (河埠头石阶)
    for (const d of dockDefs) {
      if (Math.abs(z - d.z) <= 1.65) {
        const rel = (x - d.x) * d.dir;
        if (rel >= -0.25 && rel <= 1.35) {
          return -0.02 - (rel / 1.35) * 0.34;
        }
      }
    }

    // Teahouse 1F Interior Wooden Floor
    if (x >= -15.2 && x <= -7.7 && z >= -13.7 && z <= -5.3) {
      return 0.28;
    }

    // Waterside Tea Pavilion Deck
    if (Math.hypot(x - 7.1, z + 11.5) < 3.15) return 0.40;

    // Waterside Opera Stage Deck
    if (Math.abs(x - 9.0) < 3.25 && Math.abs(z - 25.5) < 3.25) return 1.18;

    // Secluded Water-Only Backyard Courtyard Deck
    if (x >= 4.0 && x <= 8.2 && Math.abs(z + 32.0) <= 2.5) return 0.29;

    // Covered Corridor Wooden Planks
    if (x >= -8.05 && x <= -5.45 && z >= 4.0 && z <= 25.5) return 0.06;

    return 0.0;
  }

  function isWalkable(x, z, currentY = 0) {
    if (Math.abs(x) > 23 || Math.abs(z) > 37) return false;

    const nextY = getGroundHeight(x, z, currentY);
    // Cannot step off a 2nd-floor balcony into midair (> 1.3m drop)!
    if (Math.abs(nextY - currentY) > 1.25) return false;

    // Flooded check: when storm surge raises currentWaterY, low steps & under-bridge path flood!
    if (nextY < currentWaterY + 0.04) return false;

    // Upper floor traversal bypasses ground-floor canal & wall bounds
    if (nextY > 2.4) return true;

    const onBridge = Math.abs(z) <= 1.82 && Math.abs(x) <= bridgeHalfSpan + 0.3 && currentY > -0.08;
    const onUnderBridge = x >= 4.0 && x <= 5.05 && Math.abs(z) <= 4.3;
    const onTeaDeck = Math.hypot(x - 7.1, z + 11.5) < 2.5;
    const onSecretDeck = x >= 4.1 && x <= 7.9 && Math.abs(z + 32.0) <= 2.3;
    let onDock = false;
    for (const d of dockDefs) {
      const rel = (x - d.x) * d.dir;
      if (Math.abs(z - d.z) <= 1.5 && rel >= -0.25 && rel <= 1.25) onDock = true;
    }

    if (!onBridge && !onUnderBridge && !onTeaDeck && !onSecretDeck && !onDock && Math.abs(x) < 5.48) {
      return false;
    }

    for (const ob of obstacles) {
      if (currentY < (ob.maxY ?? 2.5) && x > ob.minX && x < ob.maxX && z > ob.minZ && z < ob.maxZ) {
        return false;
      }
    }
    return true;
  }

  /**
   * 空间环境感知：返回玩家当前所处区域的避雨状态、室内隔音、脚下材质与最近芭蕉树立体声方位
   */
  function getZoneInfo(x, y, z) {
    let sheltered = false;
    let indoor = false;

    for (const sz of shelterZones) {
      if (x >= sz.minX && x <= sz.maxX && z >= sz.minZ && z <= sz.maxZ) {
        sheltered = true;
        if (sz.indoor && y < 2.5) indoor = true;
      }
    }
    if (y > 2.4 && x >= -15.1 && x <= -5.9 && z >= -13.6 && z <= 2.1) {
      sheltered = true;
    }

    let surfaceType = 'stone';
    if (y > 3.2 && z >= 2.0 && z <= 6.9) surfaceType = 'roof_tile';
    else if (indoor || y > 2.4) surfaceType = 'indoor_wood';
    else if (
      (x >= -8.05 && x <= -5.45 && z >= 4.0 && z <= 25.5) ||
      Math.hypot(x - 7.1, z + 11.5) < 3.1 ||
      (Math.abs(x - 9.0) < 3.2 && Math.abs(z - 25.5) < 3.2)
    ) {
      surfaceType = 'corridor_wood';
    }

    return {
      sheltered,
      indoor,
      windowsClosed: teahouseWindowsClosed,
      surfaceType
    };
  }

  const lookDir = new THREE.Vector3();
  const reflTarget = new THREE.Vector3();

  function renderWaterReflection(renderer, activeScene, camera) {
    water.visible = false;
    waterClipPlane.constant = -currentWaterY + 0.02;
    mirrorCamera.projectionMatrix.copy(camera.projectionMatrix);
    mirrorCamera.position.set(
      camera.position.x,
      2 * currentWaterY - camera.position.y,
      camera.position.z
    );
    camera.getWorldDirection(lookDir);
    reflTarget.set(
      camera.position.x + lookDir.x * 24,
      2 * currentWaterY - (camera.position.y + lookDir.y * 24),
      camera.position.z + lookDir.z * 24
    );
    mirrorCamera.up.set(0, 1, 0);
    mirrorCamera.lookAt(reflTarget);
    mirrorCamera.updateMatrixWorld();

    mirrorVP.multiplyMatrices(mirrorCamera.projectionMatrix, mirrorCamera.matrixWorldInverse);
    waterMat.uniforms.uMirrorVP.value.copy(mirrorVP);
    waterMat.uniforms.uCamPos.value.copy(camera.position);
    mats.hlodInk.uniforms.uCamPos.value.copy(camera.position);
    if (activeScene.fog) {
      waterMat.uniforms.uFogColor.value.copy(activeScene.fog.color);
      waterMat.uniforms.uFogDensity.value = activeScene.fog.density;
      mats.hlodInk.uniforms.uFogColor.value.copy(activeScene.fog.color);
      mats.hlodInk.uniforms.uFogDensity.value = activeScene.fog.density;
    }

    const prevShadowAuto = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false;
    renderer.clippingPlanes = [waterClipPlane];
    renderer.setRenderTarget(reflectionRT);
    renderer.clear();
    renderer.render(activeScene, mirrorCamera);
    renderer.setRenderTarget(null);
    renderer.clippingPlanes = [];
    renderer.shadowMap.autoUpdate = prevShadowAuto;
    water.visible = true;
  }

  /**
   * 推进水体涨落、乌篷船推开浮萍落花、船尾 V 字水波、开合木窗动画与植物雨滴微颤 WPO
   */
  function update(elapsed, dt, windStrength = 1.0, rainIntensity = 0.6, activeBoatState = null) {
    // Smooth rising/falling canal water level ("黄昏骤雨河水上涨淹没低处石阶")
    currentWaterY = THREE.MathUtils.lerp(currentWaterY, targetWaterY, Math.min(1, dt * 1.6));
    water.position.y = currentWaterY;
    waterMat.uniforms.uTime.value = elapsed;

    // Update foliage rain micro-tremor & wind WPO shaders
    for (const u of wpoUniforms) {
      u.uTime.value = elapsed;
      u.uWindStrength.value = windStrength;
      u.uRainImpact.value = rainIntensity;
    }

    // Animate operable teahouse lattice windows swinging open or shut
    const targetWinAngle = teahouseWindowsClosed ? 0.0 : 0.95;
    windowAnimAngle = THREE.MathUtils.lerp(windowAnimAngle, targetWinAngle, Math.min(1, dt * 7.5));
    for (const ow of operableWindows) {
      ow.hingeL.rotation.y = -windowAnimAngle;
      ow.hingeR.rotation.y = windowAnimAngle;
    }

    // Update boat wake uniforms from player boat (if sailing) or ambient boat
    let wakeX = ambientBoat.boat.position.x;
    let wakeZ = ambientBoat.boat.position.z;
    let wakeDirX = 0;
    let wakeDirZ = 1;
    let wakeSpeed = 1.35;

    if (activeBoatState && activeBoatState.speedAbs > 0.12) {
      wakeX = activeBoatState.x;
      wakeZ = activeBoatState.z;
      wakeDirX = Math.sin(activeBoatState.rotY) * activeBoatState.moveSign;
      wakeDirZ = Math.cos(activeBoatState.rotY) * activeBoatState.moveSign;
      wakeSpeed = activeBoatState.speedAbs;
    }
    waterMat.uniforms.uBoatPos.value.set(wakeX, wakeZ);
    waterMat.uniforms.uBoatDir.value.set(wakeDirX, wakeDirZ).normalize();
    waterMat.uniforms.uBoatSpeed.value = wakeSpeed;

    // Background boats
    for (const b of boats) {
      if (b.mode === 'glide') {
        b.z += b.speed * dt;
        if (b.z > 40) b.z = -40;
        b.group.position.z = b.z;
        b.group.position.x = b.x + Math.sin(elapsed * 0.45) * 0.22;
        if (b.oarPivot) b.oarPivot.rotation.y = Math.sin(elapsed * 2.4) * 0.24;
      }
      b.group.position.y = currentWaterY + Math.sin(elapsed * 1.8 + b.phase) * 0.028;
      b.group.rotation.z = Math.sin(elapsed * 1.4 + b.phase) * 0.022;
    }

    // Floating duckweed & fallen petals pushed aside by boats! ("船头推开水面浮萍与落花")
    const boatPushers = [
      { x: ambientBoat.boat.position.x, z: ambientBoat.boat.position.z, r: 2.1 }
    ];
    if (activeBoatState) {
      boatPushers.push({ x: activeBoatState.x, z: activeBoatState.z, r: 2.35 });
    }
    for (const fl of floaters) {
      for (const bp of boatPushers) {
        const dx = fl.x - bp.x;
        const dz = fl.z - bp.z;
        const dist = Math.hypot(dx, dz);
        if (dist < bp.r && dist > 0.01) {
          const push = ((bp.r - dist) / bp.r) * 3.8 * dt;
          fl.vx += (dx / dist) * push;
          fl.vz += (dz / dist) * push;
        }
      }
      // Gently drift back toward resting current lane
      fl.vx += (fl.homeX - fl.x) * 0.25 * dt;
      fl.vz += (fl.homeZ - fl.z) * 0.08 * dt;
      fl.vx *= 0.94;
      fl.vz *= 0.94;
      fl.x = THREE.MathUtils.clamp(fl.x + fl.vx, -4.4, 4.4);
      fl.z += fl.vz + dt * 0.12;
      if (fl.z > 36) {
        fl.z = -30;
        fl.homeZ = -30;
      }
      fl.mesh.position.set(fl.x, currentWaterY + 0.022, fl.z);
    }

    for (const l of animatedLanterns) {
      l.pivot.rotation.z = Math.sin(elapsed * 1.9 + l.phase) * 0.07 * windStrength;
      l.pivot.rotation.x = Math.cos(elapsed * 1.5 + l.phase) * 0.04 * windStrength;
    }

    for (const b of animatedBanners) {
      const pos = b.mesh.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const bx = b.basePos[i * 3];
        const by = b.basePos[i * 3 + 1];
        const bz = b.basePos[i * 3 + 2];
        const factor = (0.5 - by / 2.4) * 0.5 + (bx + 0.6) * 0.35;
        pos.setZ(i, bz + Math.sin(elapsed * 4.0 - by * 2.6 + b.phase) * 0.13 * factor * windStrength);
      }
      pos.needsUpdate = true;
    }

    forgeLight.intensity = 3.4 + Math.sin(elapsed * 9.3) * 0.5 + Math.cos(elapsed * 15.1) * 0.25;
    stoveLight.intensity = 2.2 + Math.sin(elapsed * 7.7) * 0.35;
  }

  function applyAtmosphere({
    presetId,
    lanternGlow,
    windowGlow,
    wetness,
    puddleLevel = 0.45,
    targetWaterLevel = -0.38,
    rippleStrength = 0.024,
    mountainTint,
    hlodWallColor,
    hlodInkColor,
    waterColor,
    sunColor,
    sunDir
  }) {
    targetWaterY = targetWaterLevel;
    waterMat.uniforms.uRippleStrength.value = rippleStrength;

    for (const pu of porosityUniforms) {
      pu.uWetness.value = wetness;
      pu.uPuddleLevel.value = puddleLevel;
    }

    mats.lantern.emissiveIntensity = lanternGlow;
    mats.lanternHalo.opacity = THREE.MathUtils.clamp(lanternGlow * 0.27, 0.06, 0.76);
    mats.windowLattice.emissiveIntensity = windowGlow;
    for (const light of lanternLights) {
      light.intensity = lanternGlow * 1.95;
    }

    // Ecological props visibility tied to the 4D Time/Weather matrix!
    morningFishBoat.boat.visible = presetId === 'morning_mist';
    nightMarketStall.visible = presetId === 'night_clearing';
    mats.footprintDecal.opacity = presetId === 'night_clearing' ? 0.88 : 0.0;

    if (hlodWallColor !== undefined) mats.hlodInk.uniforms.uWallColor.value.setHex(hlodWallColor);
    if (hlodInkColor !== undefined) mats.hlodInk.uniforms.uInkColor.value.setHex(hlodInkColor);
    if (waterColor !== undefined) waterMat.uniforms.uWaterColor.value.setHex(waterColor);
    if (sunColor !== undefined) waterMat.uniforms.uSunColor.value.setHex(sunColor);
    if (sunDir) waterMat.uniforms.uSunDir.value.copy(sunDir).normalize();
    if (mountainTint) {
      for (const m of mountainMeshes) {
        m.mesh.material.color.setHex(mountainTint[m.layer]);
      }
    }
  }

  return {
    root,
    water,
    mats,
    landmarks,
    eaveLines,
    waterVats,
    plantainLocations,
    gazingSpots,
    teaStoveWorldPos,
    kettleMesh,
    secretNichePos: new THREE.Vector3(-3.95, 0.32, 0.0),
    secretCourtyardPos: new THREE.Vector3(5.6, 0.3, -32.0),
    atticChestPos: new THREE.Vector3(-13.4, 3.6, 8.9),
    operaStagePos: new THREE.Vector3(7.5, 1.2, 25.5),
    morningBoatPos: new THREE.Vector3(3.8, 0.0, -3.4),
    nightMarketPos: new THREE.Vector3(6.8, 0.5, 14.5),
    getWaterLevel: () => currentWaterY,
    getGroundHeight,
    isWalkable,
    getZoneInfo,
    toggleTeahouseWindows,
    areWindowsClosed: () => teahouseWindowsClosed,
    renderWaterReflection,
    update,
    applyAtmosphere
  };
}
