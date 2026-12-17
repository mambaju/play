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
  createMuddyFootprintTexture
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

  const mainRidgeLen = ridgeHalf * 2 + 0.3;
  const mainRidge = new THREE.Mesh(
    new THREE.BoxGeometry(mainRidgeLen, 0.23, 0.22),
    mats.ridgeDark
  );
  mainRidge.position.y = ridgeHeight + 0.08;
  group.add(mainRidge);

  for (const sx of [-1, 1]) {
    const chiwen = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.48, 4), mats.ridgeDark);
    chiwen.position.set(sx * (ridgeHalf + 0.1), ridgeHeight + 0.34, 0);
    chiwen.rotation.z = -sx * 0.32;
    chiwen.rotation.y = Math.PI * 0.25;
    group.add(chiwen);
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
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 7, 0.07, 5, false),
        mats.ridgeDark
      );
      group.add(hipTube);

      const tip = pts[pts.length - 1];
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.28, 4), mats.ridgeDark);
      horn.position.set(tip.x, tip.y + 0.14, tip.z);
      horn.rotation.z = -sx * 0.28;
      horn.rotation.x = sz * 0.28;
      group.add(horn);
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
      new THREE.BoxGeometry(wallThick + 0.16, 0.12, tierSpan + 0.28),
      mats.ridgeDark
    );
    cap.position.y = tierH + 0.06;
    group.add(cap);

    for (const sz of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.30, 4), mats.ridgeDark);
      horn.position.set(0, tierH + 0.21, sz * (tierSpan * 0.5 + 0.11));
      horn.rotation.x = sz * 0.44;
      horn.rotation.y = Math.PI * 0.25;
      group.add(horn);
    }
  }
  return group;
}

/**
 * 朱砂绢纱灯笼（克制暖红柔光 + Additive 雾气光晕）
 */
function createHangingLantern(mats, withPointLight = false) {
  const pivot = new THREE.Group();

  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.32, 6), mats.darkWood);
  cord.position.y = -0.16;
  pivot.add(cord);

  const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.21, 0.07, 10), mats.darkWood);
  topCap.position.y = -0.34;
  pivot.add(topCap);

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.23, 12, 10), mats.lantern);
  body.scale.set(0.92, 1.18, 0.92);
  body.position.y = -0.57;
  pivot.add(body);

  const botCap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.12, 0.07, 10), mats.darkWood);
  botCap.position.y = -0.81;
  pivot.add(botCap);

  const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.008, 0.28, 6), mats.cinnabar);
  tassel.position.y = -0.97;
  pivot.add(tassel);

  const halo = new THREE.Sprite(mats.lanternHalo);
  halo.position.set(0, -0.57, 0);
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

function createDetailedWindow(width, height, mats, withCasement = true) {
  const winGroup = new THREE.Group();
  const pane = new THREE.Mesh(new THREE.BoxGeometry(0.08, height, width), mats.windowLattice);
  winGroup.add(pane);

  const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.10, width + 0.18), mats.darkWood);
  topBar.position.y = height * 0.5 + 0.04;
  const botSill = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.11, width + 0.22), mats.darkWood);
  botSill.position.y = -height * 0.5 - 0.04;
  winGroup.add(topBar, botSill);

  for (const sz of [-1, 1]) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.18, height + 0.12, 0.10), mats.darkWood);
    jamb.position.z = sz * (width * 0.5 + 0.04);
    winGroup.add(jamb);
  }

  let shutter = null;
  if (withCasement) {
    shutter = new THREE.Mesh(new THREE.BoxGeometry(0.05, height * 0.54, width * 0.96), mats.wood);
    shutter.position.set(0.20, height * 0.26, 0);
    shutter.rotation.z = -0.54;
    winGroup.add(shutter);
  }
  winGroup.userData.shutter = shutter;
  return winGroup;
}

/**
 * 江南乌篷摇橹船模型（可供 NPC 航行或玩家亲自登船摇橹驾驶）
 */
export function createWupengBoat(mats, opts = {}) {
  const { hasCanopy = true, scale = 1 } = opts;
  const boat = new THREE.Group();
  boat.scale.setScalar(scale);

  const hullShape = new THREE.Shape();
  hullShape.moveTo(0, -2.75);
  hullShape.quadraticCurveTo(0.86, -1.25, 0.86, 0);
  hullShape.quadraticCurveTo(0.86, 1.25, 0, 2.75);
  hullShape.quadraticCurveTo(-0.86, 1.25, -0.86, 0);
  hullShape.quadraticCurveTo(-0.86, -1.25, 0, -2.75);

  const extrude = new THREE.ExtrudeGeometry(hullShape, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.08,
    bevelSegments: 2
  });
  extrude.rotateX(Math.PI * 0.5);
  const hull = new THREE.Mesh(extrude, mats.darkWood);
  hull.position.y = 0.30;
  hull.castShadow = true;
  hull.receiveShadow = true;
  boat.add(hull);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.06, 3.9), mats.wood);
  deck.position.y = 0.24;
  boat.add(deck);

  if (hasCanopy) {
    const canopyGeom = new THREE.CylinderGeometry(0.72, 0.72, 2.15, 14, 1, false, 0, Math.PI);
    canopyGeom.rotateZ(Math.PI * 0.5);
    canopyGeom.rotateY(Math.PI * 0.5);
    const canopy = new THREE.Mesh(canopyGeom, mats.wovenCanopy);
    canopy.position.set(0, 0.32, -0.05);
    canopy.scale.set(1, 0.92, 1);
    canopy.castShadow = true;
    boat.add(canopy);

    for (const rz of [-0.9, 0, 0.75]) {
      const rib = new THREE.Mesh(
        new THREE.TorusGeometry(0.73, 0.024, 6, 14, Math.PI),
        mats.darkWood
      );
      rib.position.set(0, 0.32, rz);
      boat.add(rib);
    }
  }

  // Animated stern sculling oar pivot (船尾摇橹支点)
  const oarPivot = new THREE.Group();
  oarPivot.position.set(0.38, 0.44, -1.75);
  const oar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.045, 2.85, 6), mats.wood);
  oar.position.set(0.15, -0.06, -0.95);
  oar.rotation.x = 1.28;
  oar.rotation.z = -0.18;
  oarPivot.add(oar);
  boat.add(oarPivot);

  const polePts = [
    new THREE.Vector3(0, 0.3, 1.95),
    new THREE.Vector3(0, 0.95, 2.15),
    new THREE.Vector3(0, 1.32, 2.35)
  ];
  const pole = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(polePts), 6, 0.025, 5, false),
    mats.darkWood
  );
  boat.add(pole);

  const lanternData = createHangingLantern(mats, false);
  lanternData.pivot.scale.setScalar(0.60);
  lanternData.pivot.position.set(0, 1.32, 2.35);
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
  const stoneTex = createBluestoneTextures();
  const woodTex = createAgedWoodTexture('#4a3122');
  const darkWoodTex = createAgedWoodTexture('#24160e');
  const rafterSoffitTex = createRafterSoffitTexture();
  const wovenMatTex = createWovenMatTexture();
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
  const streetBumpMap = stoneTex.bumpMap.clone();
  streetBumpMap.needsUpdate = true;
  streetBumpMap.repeat.set(6, 30);
  const streetHeightMap = stoneTex.heightMap.clone();
  streetHeightMap.needsUpdate = true;
  streetHeightMap.repeat.set(6, 30);

  const mats = {
    roofDouble: new THREE.MeshStandardMaterial({
      map: roofTex.map,
      bumpMap: roofTex.bumpMap,
      bumpScale: 0.065,
      roughness: 0.44,
      metalness: 0.08,
      side: THREE.DoubleSide
    }),
    ridgeDark: new THREE.MeshStandardMaterial({
      color: 0x1a2026,
      roughness: 0.42,
      metalness: 0.12
    }),
    plaster: new THREE.MeshStandardMaterial({
      map: plasterTex,
      roughness: 0.82,
      metalness: 0.02
    }),
    streetStone: new THREE.MeshStandardMaterial({
      map: streetStoneMap,
      roughnessMap: streetRoughMap,
      bumpMap: streetBumpMap,
      bumpScale: 0.03,
      roughness: 0.56,
      metalness: 0.10
    }),
    bridgeStone: new THREE.MeshStandardMaterial({
      map: stoneTex.map,
      roughnessMap: stoneTex.roughnessMap,
      bumpMap: stoneTex.bumpMap,
      bumpScale: 0.03,
      roughness: 0.54,
      metalness: 0.08
    }),
    mossDecal: new THREE.MeshStandardMaterial({
      map: mossTex,
      transparent: true,
      roughness: 0.35,
      depthWrite: false
    }),
    mossBank: new THREE.MeshStandardMaterial({
      color: 0x26342c,
      roughness: 0.90
    }),
    wood: new THREE.MeshStandardMaterial({
      map: woodTex,
      roughness: 0.58,
      metalness: 0.04
    }),
    darkWood: new THREE.MeshStandardMaterial({
      map: darkWoodTex,
      roughness: 0.50,
      metalness: 0.06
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

    const keystone = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.45, 0.28), mats.bridgeStone);
    keystone.position.set(0, bridgeCrownY - 0.18, sz * (bridgeWidth * 0.5 + 0.08));
    bridgeGroup.add(keystone);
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

    const postXs = [-7.1, -4.7, -2.3, 0, 2.3, 4.7, 7.1];
    for (let p = 0; p < postXs.length; p++) {
      const px = postXs[p];
      const py = bridgeDeckY(px);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.92, 0.28), mats.bridgeStone);
      post.position.set(px, py + 0.46, zPos);
      bridgeGroup.add(post);

      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), mats.bridgeStone);
      finial.scale.set(1, 1.25, 1);
      finial.position.set(px, py + 0.98, zPos);
      bridgeGroup.add(finial);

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

  // Veranda timber colonnade (+X = +5.9, world x = -5.7)
  for (const cz of [-4.1, -1.8, 1.8, 4.1]) {
    const vCol = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 3.35, 10), mats.darkWood);
    vCol.position.set(5.8, 1.85, cz);
    vCol.castShadow = true;
    teahouse.add(vCol);
  }

  // 1F Interior Props: Charcoal Clay Tea Stove (炭火泥炉与紫砂壶) + Counter + Tables
  const teaStoveWorldPos = new THREE.Vector3(-11.2, 0.95, -11.4);
  const stoveGroup = new THREE.Group();
  stoveGroup.position.set(0.4, 0.28, -1.9); // local to teahouse -> world (-11.2, 0.28, -11.4)
  const clayStove = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.42, 0.62, 14),
    new THREE.MeshStandardMaterial({ color: 0x6e4736, roughness: 0.82 })
  );
  clayStove.position.y = 0.31;
  stoveGroup.add(clayStove);

  const stoveEmbers = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 0.08, 12),
    mats.forgeEmber
  );
  stoveEmbers.position.y = 0.60;
  stoveGroup.add(stoveEmbers);

  // Clay kettle on stove (提壶冲泡时可微微提起倾斜)
  const kettleMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0x4b2e23, roughness: 0.36, metalness: 0.15 })
  );
  kettleMesh.scale.set(1, 0.85, 1);
  kettleMesh.position.y = 0.76;
  stoveGroup.add(kettleMesh);

  const stoveLight = new THREE.PointLight(0xff7b2e, 2.4, 9.0, 1.7);
  stoveLight.position.set(0, 1.1, 0);
  stoveGroup.add(stoveLight);
  teahouse.add(stoveGroup);
  addObstacle(-11.2, -11.4, 0.52, 0.52, 1.5);

  // Indoor & Veranda wooden tea tables where townsfolk gather during rain
  for (const [tx, tz] of [
    [-1.4, 1.6],  // Indoor table
    [4.95, -2.7], // Eave shelter veranda table N
    [4.95, 2.7]   // Eave shelter veranda table S
  ]) {
    const tbl = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.68, 1.15), mats.wood);
    tbl.position.set(tx, 0.58, tz);
    tbl.castShadow = true;
    teahouse.add(tbl);
    for (const bz of [-0.75, 0.75]) {
      const stool = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.38, 0.26), mats.darkWood);
      stool.position.set(tx, 0.42, tz + bz);
      teahouse.add(stool);
    }
    // Steaming celadon teacups on table
    for (const cx of [-0.24, 0.24]) {
      const cup = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.045, 0.08, 8),
        new THREE.MeshStandardMaterial({ color: 0x9ec2b0, roughness: 0.22 })
      );
      cup.position.set(tx + cx, 0.96, tz);
      teahouse.add(cup);
    }
  }

  // Stone rainwater vat under teahouse front eave corner (青石接水大缸 — 承接瓦当水线溅花！)
  const vatPos = new THREE.Vector3(-5.55, 0, -14.1);
  const vat = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.36, 0.72, 14), mats.bridgeStone);
  vat.position.copy(vatPos).setY(0.36);
  vat.castShadow = true;
  root.add(vat);
  const vatWater = new THREE.Mesh(
    new THREE.CircleGeometry(0.40, 12),
    new THREE.MeshStandardMaterial({ color: 0x243b3d, roughness: 0.08, metalness: 0.4 })
  );
  vatWater.rotation.x = -Math.PI * 0.5;
  vatWater.position.copy(vatPos).setY(0.70);
  root.add(vatWater);
  waterVats.push(new THREE.Vector3(vatPos.x, 0.71, vatPos.z));

  // Walkable Interior Wooden Staircase ascending from 1F (x=-8.8, y=0.28) to 2F (x=-13.8, y=3.65) along North wall (z ∈ [-13.4, -12.1])!
  const stairSteps = 12;
  for (let s = 0; s < stairSteps; s++) {
    const t = (s + 0.5) / stairSteps;
    const sx = THREE.MathUtils.lerp(2.6, -2.2, t); // local X -> world -9.0 .. -13.8
    const sy = THREE.MathUtils.lerp(0.28, 3.65, t);
    const tread = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.10, 1.22), mats.wood);
    tread.position.set(sx, sy, -3.35);
    tread.castShadow = true;
    teahouse.add(tread);
  }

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
  // Connects Teahouse 2F South exit (x ∈ [-13.6, -11.4], z = -5.2, y = 3.65)
  // across the alley (z = -5.2 .. +2.0) -> onto Low Pitched Side-Eave (z = +2.0 .. +6.8, y = 3.35)
  // -> onto Neighboring Old Courtyard 2F Attic Terrace (x ∈ [-15.2, -10.8], z = +6.8 .. +9.8, y = 3.45)!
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

  // Stone Weiqi Chess Table & Bamboo-Weaving Props under the dry Corridor (午后梅雨廊下下棋、做竹编)
  const chessTbl = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.36, 0.58, 12), mats.bridgeStone);
  chessTbl.position.set(-7.1, 0.32, 11.8);
  root.add(chessTbl);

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
  // 7. 徽派街巷建筑群 + 二楼古宅露台 + 仅水路可达的「枕水私家后院水阁」！
  // =========================================================================
  function createRichHuizhouBuilding({
    x, z, w, d, h, rotY = 0, signText = '', seal = '江南', bannerChar = '', overWaterBay = false, has2FTerrace = false
  }) {
    const house = new THREE.Group();
    house.position.set(x, 0, z);
    house.rotation.y = rotY;
    root.add(house);
    addObstacle(x, z, w * 0.52, d * 0.52, has2FTerrace ? 3.35 : 8.0);

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.4, d + 0.4), mats.bridgeStone);
    plinth.position.y = 0.2;
    plinth.receiveShadow = true;
    house.add(plinth);

    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats.plaster);
    body.position.y = h * 0.5 + 0.35;
    body.castShadow = true;
    body.receiveShadow = true;
    house.add(body);

    for (const pz of [-d * 0.48, -d * 0.18, d * 0.18, d * 0.48]) {
      const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.18, h, 0.18), mats.darkWood);
      pilaster.position.set(w * 0.5 + 0.02, h * 0.5 + 0.35, pz);
      house.add(pilaster);
    }
    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, d + 0.1), mats.darkWood);
    topBeam.position.set(w * 0.5 + 0.04, h + 0.25, 0);
    house.add(topBeam);

    if (has2FTerrace) {
      // Walkable 2nd-floor attic terrace accessible via the sky-bridge & pitched eave!
      const terraceDeck = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.18, d * 0.55), mats.wood);
      terraceDeck.position.set(0.2, 3.45, -d * 0.22);
      house.add(terraceDeck);
      const backAtticRoof = createHipGableRoof(d * 0.56, w + 1.4, 1.45, mats, { withWeeds: true });
      backAtticRoof.rotation.y = Math.PI * 0.5;
      backAtticRoof.position.set(0, 3.55, d * 0.25);
      house.add(backAtticRoof);

      // Mysterious weathered cedar chest on 2F terrace (二楼老宅阁楼秘匣)
      const chest = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.48, 0.52), mats.darkWood);
      chest.position.set(0.8, 3.75, -d * 0.22);
      house.add(chest);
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
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.2, 1.5), mats.darkWood);
    door.position.set(w * 0.5 + 0.03, 1.45, 0);
    house.add(door);

    if (overWaterBay) {
      const bay = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.2, d * 0.58), mats.wood);
      bay.position.set(w * 0.5 + 0.85, 2.35, 0);
      bay.castShadow = true;
      house.add(bay);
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

  // West Bank Old Ancestral Courtyard + Swordsmith Forge (with 2F terrace reachable via sky-bridge!)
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
  const forgeLight = new THREE.PointLight(0xff5418, 3.6, 10.5, 1.7);
  forgeLight.position.set(4.3, 1.7, -1.35);
  smithy.add(forgeLight);

  // East Bank Market Corridor & Apothecary + Deep-Alley Academy
  createRichHuizhouBuilding({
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

  createRichHuizhouBuilding({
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
  // 9. 郊外芦苇古渡口 + 浮萍落花交互层 + 乌篷船队
  // =========================================================================
  // Reed beds swaying along the outer southern canal banks (芦苇渡口 z = 31..46)
  function createReedBed(cx, cz, count) {
    for (let i = 0; i < count; i++) {
      const rx = cx + (Math.sin(i * 4.7) * 0.5) * 2.4;
      const rz = cz + i * 0.95;
      for (const rotY of [0.2, 1.25]) {
        const card = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 2.35), mats.reedFoliage);
        card.position.set(rx, 0.65, rz);
        card.rotation.y = rotY + i * 0.4;
        root.add(card);
      }
    }
  }
  createReedBed(-4.5, 31.0, 14);
  createReedBed(4.5, 32.0, 14);
  createReedBed(-4.5, -39.0, 10);

  // Wooden Reed Ferry Jetty
  const reedJetty = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 3.6), mats.wood);
  reedJetty.position.set(-4.3, 0.06, 31.5);
  root.add(reedJetty);

  landmarks.push({
    id: 'dock',
    name: '芦苇古渡',
    subtitle: '野渡无人 · 芦花浅水系孤舟',
    lore: '古镇南端接连太湖水网的芦苇渡口。清晨雾锁河面时有早市渔船在此靠岸售卖河鲜莲心；雨歇入夜后蛙声一片。',
    position: new THREE.Vector3(-4.2, 0.6, 31.5),
    cameraPos: new THREE.Vector3(3.2, 3.0, 37.5),
    cameraTarget: new THREE.Vector3(-3.5, 0.9, 29.0)
  });

  // Floating Duckweed & Fallen Petals on the Canal (船头划过时实时物理推开！)
  const FLOATER_COUNT = 52;
  const floaters = [];
  const lotusMat = new THREE.MeshStandardMaterial({ color: 0x2c5738, roughness: 0.58, side: THREE.DoubleSide });
  const petalFloatMat = new THREE.MeshStandardMaterial({
    color: 0xf2a7ba,
    emissive: new THREE.Color(0x4a1624),
    emissiveIntensity: 0.25,
    roughness: 0.45,
    side: THREE.DoubleSide
  });

  for (let i = 0; i < FLOATER_COUNT; i++) {
    const isLotus = i % 3 !== 0;
    const r = isLotus ? 0.16 + (i % 4) * 0.07 : 0.08;
    const mesh = new THREE.Mesh(
      new THREE.CircleGeometry(r, isLotus ? 10 : 6, 0, isLotus ? Math.PI * 1.86 : Math.PI * 2),
      isLotus ? lotusMat : petalFloatMat
    );
    mesh.rotation.x = -Math.PI * 0.5;
    mesh.rotation.z = i * 1.3;
    const homeX = (Math.sin(i * 7.13) * 0.5) * 7.8;
    const homeZ = -28 + (i / FLOATER_COUNT) * 62;
    mesh.position.set(homeX, currentWaterY + 0.025, homeZ);
    root.add(mesh);
    floaters.push({
      mesh,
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
  // 10. 植物景观：垂柳、桃花、翠竹与天井/河畔宽叶芭蕉（雨打芭蕉立体声源！）
  // =========================================================================
  function createNaturalWillow(x, z, scale = 1) {
    const tree = new THREE.Group();
    tree.position.set(x, 0, z);
    tree.scale.setScalar(scale);
    root.add(tree);
    addObstacle(x, z, 0.42, 0.42);

    const leanDir = x < 0 ? 1 : -1;
    const trunkPts = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(leanDir * 0.25, 1.2, 0.08),
      new THREE.Vector3(leanDir * 0.68, 2.4, -0.05),
      new THREE.Vector3(leanDir * 1.05, 3.25, 0)
    ];
    const trunkGeom = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(trunkPts), 9, 0.19, 7, false);
    const tPos = trunkGeom.attributes.position;
    for (let i = 0; i < tPos.count; i++) {
      const py = tPos.getY(i);
      const shrink = THREE.MathUtils.lerp(1.15, 0.45, THREE.MathUtils.clamp(py / 3.3, 0, 1));
      const cx = leanDir * (py / 3.25) * 1.05;
      tPos.setX(i, cx + (tPos.getX(i) - cx) * shrink);
      tPos.setZ(i, tPos.getZ(i) * shrink);
    }
    trunkGeom.computeVertexNormals();
    const trunk = new THREE.Mesh(trunkGeom, mats.darkWood);
    trunk.castShadow = true;
    tree.add(trunk);

    const canopyPivot = new THREE.Group();
    canopyPivot.position.set(leanDir * 1.05, 3.25, 0);
    tree.add(canopyPivot);

    for (const ang of [0, 1.25, 2.5, 3.75, 5.0]) {
      const bx = Math.cos(ang) * 1.15 + leanDir * 0.25;
      const bz = Math.sin(ang) * 1.15;
      const bough = new THREE.Mesh(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, 0, 0),
            new THREE.Vector3(bx * 0.55, 0.55, bz * 0.55),
            new THREE.Vector3(bx, 0.35, bz)
          ]),
          5,
          0.05,
          5,
          false
        ),
        mats.darkWood
      );
      canopyPivot.add(bough);

      for (const rotOffset of [0, Math.PI * 0.42]) {
        const curtain = new THREE.Mesh(new THREE.PlaneGeometry(1.85, 2.65, 2, 4), mats.willowFoliage);
        curtain.position.set(bx * 0.88, -0.78, bz * 0.88);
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

  // Broad-Leaf Plantain / Banana Clusters (雨打芭蕉：触发高频雨滴微颤 WPO + 左右耳立体声宽叶拍打音效！)
  function createPlantainCluster(x, z, scale = 1) {
    const cluster = new THREE.Group();
    cluster.position.set(x, 0, z);
    cluster.scale.setScalar(scale);
    root.add(cluster);
    addObstacle(x, z, 0.45, 0.45);
    plantainLocations.push(new THREE.Vector3(x, 1.4, z));

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.14, 1.15, 7), mats.bamboo);
    stem.position.y = 0.58;
    cluster.add(stem);

    const leafCount = 7;
    for (let i = 0; i < leafCount; i++) {
      const ang = (i / leafCount) * Math.PI * 2 + x;
      const tilt = 0.58 + (i % 3) * 0.18;
      const leafPivot = new THREE.Group();
      leafPivot.position.y = 0.98 + (i % 2) * 0.16;
      leafPivot.rotation.y = ang;

      const blade = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 1.95, 2, 5), mats.plantainLeaf);
      blade.position.set(0, 0.55, 0.72);
      blade.rotation.x = tilt;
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

    const trunk = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(leanX * 0.4, 0.95, 0.1),
          new THREE.Vector3(leanX * 0.9, 1.95, -0.08),
          new THREE.Vector3(leanX * 1.25, 2.55, 0.05)
        ]),
        8,
        0.13,
        6,
        false
      ),
      mats.darkWood
    );
    tree.add(trunk);

    const crown = new THREE.Group();
    crown.position.set(leanX * 1.2, 2.5, 0);
    tree.add(crown);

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
