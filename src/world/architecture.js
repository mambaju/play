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
  createRafterSoffitTexture
} from './textures.js';

/**
 * 构建四面闭合的中式歇山/庑殿飞檐翘角屋顶（含正脊、四条戗脊、鸱吻、檐底封檐板与飞椽）
 */
function createHipGableRoof(width, depth, ridgeHeight, mats, opts = {}) {
  const {
    ridgeRatio = 0.46,
    cornerLift = 0.46,
    withRafters = true
  } = opts;

  const group = new THREE.Group();
  const segX = 16;
  const segZ = 16;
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
    let x = pos.getX(i);
    let z = pos.getZ(i);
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

  // Dark wooden soffit ceiling with flying-rafter texture (1 mesh instead of 30)
  const soffit = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.90, 0.09, depth * 0.90),
    withRafters ? mats.rafterSoffit : mats.darkWood
  );
  soffit.position.y = 0.06;
  group.add(soffit);

  // Main Ridge Beam (正脊) + Upturned Owl-Tail Finials (鸱吻)
  const mainRidgeLen = ridgeHalf * 2 + 0.3;
  const mainRidge = new THREE.Mesh(
    new THREE.BoxGeometry(mainRidgeLen, 0.24, 0.22),
    mats.ridgeDark
  );
  mainRidge.position.y = ridgeHeight + 0.08;
  mainRidge.castShadow = true;
  group.add(mainRidge);

  for (const sx of [-1, 1]) {
    const chiwen = new THREE.Mesh(
      new THREE.ConeGeometry(0.16, 0.52, 4),
      mats.ridgeDark
    );
    chiwen.position.set(sx * (ridgeHalf + 0.1), ridgeHeight + 0.36, 0);
    chiwen.rotation.z = -sx * 0.32;
    chiwen.rotation.y = Math.PI * 0.25;
    group.add(chiwen);
  }

  // 4 Curved Diagonal Hip Ridges (四条戗脊直达飞檐翘角)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const pts = [];
      for (let k = 0; k <= 8; k++) {
        const u = k / 8;
        const px = sx * THREE.MathUtils.lerp(ridgeHalf, halfW * 1.045, u);
        const pz = sz * THREE.MathUtils.lerp(0, halfD * 1.045, u);
        const py = evalRoofY(px / 1.03, pz / 1.03) + 0.05;
        pts.push(new THREE.Vector3(px, py, pz));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const hipTube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 10, 0.075, 5, false),
        mats.ridgeDark
      );
      group.add(hipTube);

      // Upturned corner beast finial (翘角脊兽)
      const tip = pts[pts.length - 1];
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.32, 4), mats.ridgeDark);
      horn.position.set(tip.x, tip.y + 0.16, tip.z);
      horn.rotation.z = -sx * 0.28;
      horn.rotation.x = sz * 0.28;
      group.add(horn);
    }
  }

  return group;
}

/**
 * 构建六角/四角攒尖飞檐水榭亭顶（含六条垂脊与攒尖宝顶）
 */
function createPavilionRoof(radius, height, sides, mats) {
  const group = new THREE.Group();
  const heightSegs = 12;
  const geom = new THREE.ConeGeometry(radius, height, sides, heightSegs, true);
  const pos = geom.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = (height * 0.5 - y) / height; // 0 = apex, 1 = eave
    const flare = Math.pow(t, 1.32);
    const scale = flare / Math.max(t, 0.001);
    const lift = Math.pow(t, 3.1) * 0.44;
    pos.setXYZ(i, x * scale, (1 - Math.pow(t, 0.8)) * height - height * 0.38 + lift, z * scale);
  }
  geom.computeVertexNormals();

  const mesh = new THREE.Mesh(geom, mats.roofDouble);
  mesh.rotation.y = Math.PI / sides;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

  // Curved corner ribs along the pavilion ridges
  for (let s = 0; s < sides; s++) {
    const ang = (s / sides) * Math.PI * 2 + Math.PI / sides;
    const pts = [];
    for (let k = 0; k <= 7; k++) {
      const t = k / 7;
      const r = radius * Math.pow(t, 1.32);
      const y = (1 - Math.pow(t, 0.8)) * height - height * 0.38 + Math.pow(t, 3.1) * 0.44 + 0.04;
      pts.push(new THREE.Vector3(Math.sin(ang) * r, y, Math.cos(ang) * r));
    }
    const rib = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, 0.055, 5, false),
      mats.ridgeDark
    );
    group.add(rib);
  }

  // Bronze lotus gourd finial (宝顶)
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 0.16, 10), mats.ridgeDark);
  base.position.y = height * 0.64;
  group.add(base);
  const gourd = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), mats.bronze);
  gourd.position.y = height * 0.78;
  group.add(gourd);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.42, 8), mats.bronze);
  spire.position.y = height * 1.05;
  group.add(spire);

  return group;
}

/**
 * 构建徽派阶梯马头墙（封火墙）
 */
function createHorseHeadWall(depth, baseHeight, tiers, mats) {
  const group = new THREE.Group();
  const wallThick = 0.30;

  for (let i = 0; i < tiers; i++) {
    const tierSpan = depth * (1 - i * 0.25);
    const tierH = baseHeight + i * 0.68;
    const wall = new THREE.Mesh(new THREE.BoxGeometry(wallThick, tierH, tierSpan), mats.plaster);
    wall.position.y = tierH * 0.5;
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);

    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(wallThick + 0.18, 0.13, tierSpan + 0.30),
      mats.ridgeDark
    );
    cap.position.y = tierH + 0.06;
    group.add(cap);

    for (const sz of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.32, 4), mats.ridgeDark);
      horn.position.set(0, tierH + 0.22, sz * (tierSpan * 0.5 + 0.12));
      horn.rotation.x = sz * 0.44;
      horn.rotation.y = Math.PI * 0.25;
      group.add(horn);
    }
  }
  return group;
}

/**
 * 构建朱砂宫灯/绢灯（含柔和暖金辉光光晕 Sprite）
 */
function createHangingLantern(mats, withPointLight = false) {
  const pivot = new THREE.Group();

  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.34, 6), mats.darkWood);
  cord.position.y = -0.17;
  pivot.add(cord);

  const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.08, 12), mats.darkWood);
  topCap.position.y = -0.35;
  pivot.add(topCap);

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), mats.lantern);
  body.scale.set(0.92, 1.18, 0.92);
  body.position.y = -0.59;
  pivot.add(body);

  const botCap = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.13, 0.08, 12), mats.darkWood);
  botCap.position.y = -0.83;
  pivot.add(botCap);

  const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.008, 0.30, 6), mats.cinnabar);
  tassel.position.y = -1.0;
  pivot.add(tassel);

  // Soft warm atmospheric misty-rain halo sprite
  const halo = new THREE.Sprite(mats.lanternHalo);
  halo.position.set(0, -0.59, 0);
  halo.scale.set(1.85, 1.85, 1);
  pivot.add(halo);

  let light = null;
  if (withPointLight) {
    light = new THREE.PointLight(0xff8e3c, 3.6, 16.0, 1.6);
    light.position.set(0, -0.6, 0);
    pivot.add(light);
  }

  return { pivot, light, body, halo };
}

/**
 * 构建带窗框、窗台与外撑支摘窗扇的江南雕花木窗
 */
function createDetailedWindow(width, height, mats, withCasement = true) {
  const winGroup = new THREE.Group();

  const pane = new THREE.Mesh(new THREE.BoxGeometry(0.08, height, width), mats.windowLattice);
  winGroup.add(pane);

  const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, width + 0.18), mats.darkWood);
  topBar.position.y = height * 0.5 + 0.04;
  const botSill = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, width + 0.24), mats.darkWood);
  botSill.position.y = -height * 0.5 - 0.04;
  winGroup.add(topBar, botSill);

  for (const sz of [-1, 1]) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.18, height + 0.14, 0.11), mats.darkWood);
    jamb.position.z = sz * (width * 0.5 + 0.04);
    winGroup.add(jamb);
  }

  if (withCasement) {
    const shutter = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, height * 0.52, width * 0.96),
      mats.wood
    );
    shutter.position.set(0.22, height * 0.28, 0);
    shutter.rotation.z = -0.52;
    shutter.castShadow = true;
    winGroup.add(shutter);
  }

  return winGroup;
}

/**
 * 构建精细江南乌篷船（弧形船身、竹篾编织乌篷、船头红灯与木橹）
 */
function createWupengBoat(mats) {
  const boat = new THREE.Group();

  const hullShape = new THREE.Shape();
  hullShape.moveTo(0, -2.7);
  hullShape.quadraticCurveTo(0.84, -1.25, 0.84, 0);
  hullShape.quadraticCurveTo(0.84, 1.25, 0, 2.7);
  hullShape.quadraticCurveTo(-0.84, 1.25, -0.84, 0);
  hullShape.quadraticCurveTo(-0.84, -1.25, 0, -2.7);

  const extrude = new THREE.ExtrudeGeometry(hullShape, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.09,
    bevelSize: 0.09,
    bevelSegments: 2
  });
  extrude.rotateX(Math.PI * 0.5);
  const hull = new THREE.Mesh(extrude, mats.darkWood);
  hull.position.y = 0.30;
  hull.castShadow = true;
  hull.receiveShadow = true;
  boat.add(hull);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.06, 3.8), mats.wood);
  deck.position.y = 0.24;
  boat.add(deck);

  const canopyGeom = new THREE.CylinderGeometry(0.72, 0.72, 2.25, 14, 1, false, 0, Math.PI);
  canopyGeom.rotateZ(Math.PI * 0.5);
  canopyGeom.rotateY(Math.PI * 0.5);
  const canopy = new THREE.Mesh(canopyGeom, mats.wovenCanopy);
  canopy.position.set(0, 0.32, -0.1);
  canopy.scale.set(1, 0.92, 1);
  canopy.castShadow = true;
  boat.add(canopy);

  for (const rz of [-0.95, 0, 0.75]) {
    const rib = new THREE.Mesh(
      new THREE.TorusGeometry(0.73, 0.025, 6, 14, Math.PI),
      mats.darkWood
    );
    rib.position.set(0, 0.32, rz);
    boat.add(rib);
  }

  const oar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.04, 2.7, 6), mats.wood);
  oar.position.set(0.55, 0.40, -1.75);
  oar.rotation.x = 0.28;
  oar.rotation.z = -0.22;
  boat.add(oar);

  const polePts = [
    new THREE.Vector3(0, 0.3, 1.9),
    new THREE.Vector3(0, 0.95, 2.12),
    new THREE.Vector3(0, 1.32, 2.32)
  ];
  const pole = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(polePts), 6, 0.026, 5, false),
    mats.darkWood
  );
  boat.add(pole);

  const lanternData = createHangingLantern(mats, false);
  lanternData.pivot.scale.setScalar(0.62);
  lanternData.pivot.position.set(0, 1.32, 2.32);
  boat.add(lanternData.pivot);

  return { boat, lanternData };
}

/**
 * 构建完整升级版烟雨江南古镇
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
  const waterNormals = createWaterNormalTexture();

  const streetStoneMap = stoneTex.map.clone();
  streetStoneMap.needsUpdate = true;
  streetStoneMap.repeat.set(6, 26);
  const streetRoughMap = stoneTex.roughnessMap.clone();
  streetRoughMap.needsUpdate = true;
  streetRoughMap.repeat.set(6, 26);
  const streetBumpMap = stoneTex.bumpMap.clone();
  streetBumpMap.needsUpdate = true;
  streetBumpMap.repeat.set(6, 26);

  const mats = {
    roofDouble: new THREE.MeshStandardMaterial({
      map: roofTex.map,
      bumpMap: roofTex.bumpMap,
      bumpScale: 0.065,
      roughness: 0.30,
      metalness: 0.10,
      side: THREE.DoubleSide
    }),
    ridgeDark: new THREE.MeshStandardMaterial({
      color: 0x1a2026,
      roughness: 0.38,
      metalness: 0.14
    }),
    plaster: new THREE.MeshStandardMaterial({
      map: plasterTex,
      roughness: 0.78,
      metalness: 0.02
    }),
    streetStone: new THREE.MeshStandardMaterial({
      map: streetStoneMap,
      roughnessMap: streetRoughMap,
      bumpMap: streetBumpMap,
      bumpScale: 0.028,
      roughness: 0.36,
      metalness: 0.12
    }),
    bridgeStone: new THREE.MeshStandardMaterial({
      map: stoneTex.map,
      roughnessMap: stoneTex.roughnessMap,
      bumpMap: stoneTex.bumpMap,
      bumpScale: 0.03,
      roughness: 0.42,
      metalness: 0.08
    }),
    mossBank: new THREE.MeshStandardMaterial({
      color: 0x28362e,
      roughness: 0.90
    }),
    wood: new THREE.MeshStandardMaterial({
      map: woodTex,
      roughness: 0.56,
      metalness: 0.04
    }),
    darkWood: new THREE.MeshStandardMaterial({
      map: darkWoodTex,
      roughness: 0.48,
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
      opacity: 0.58,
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
      emissiveIntensity: 0.22,
      roughness: 0.6,
      side: THREE.DoubleSide
    }),
    bambooFoliage: new THREE.MeshStandardMaterial({
      map: bambooLeafTex,
      alphaTest: 0.24,
      roughness: 0.62,
      side: THREE.DoubleSide
    }),
    forgeEmber: new THREE.MeshStandardMaterial({
      color: 0x3a1208,
      emissive: new THREE.Color(0xff5416),
      emissiveIntensity: 2.8,
      roughness: 0.5
    }),
    steelBlade: new THREE.MeshStandardMaterial({
      color: 0xdce6ec,
      roughness: 0.16,
      metalness: 0.90
    })
  };

  const animatedLanterns = [];
  const lanternLights = [];
  const animatedBanners = [];
  const animatedWillows = [];
  const animatedBamboos = [];
  const boats = [];
  const obstacles = [];
  const landmarks = [];

  function addObstacle(cx, cz, halfW, halfD) {
    obstacles.push({
      minX: cx - halfW,
      maxX: cx + halfW,
      minZ: cz - halfD,
      maxZ: cz + halfD
    });
  }

  // Strictly cap dynamic PointLights to 4 (+1 forgeLight = 5 total) so WebGL uniform budget never overflows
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
  // 1. 预渲染平面镜像倒影烟波河 (Non-Recursive Pre-Pass Planar Mirror Canal!)
  // =========================================================================
  const WATER_Y = -0.35;
  const reflectionRT = new THREE.WebGLRenderTarget(512, 512, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: true
  });
  const mirrorCamera = new THREE.PerspectiveCamera();
  const mirrorVP = new THREE.Matrix4();
  const waterClipPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.34);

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
      uniform float uTime;

      varying vec3 vWorldPos;
      varying vec4 vReflClip;

      void main() {
        vec2 uv1 = vWorldPos.xz * 0.13 + vec2(uTime * 0.022, uTime * 0.036);
        vec2 uv2 = vWorldPos.xz * 0.21 - vec2(uTime * 0.028, -uTime * 0.018);
        vec3 n1 = texture2D(uNormalMap, uv1).rgb * 2.0 - 1.0;
        vec3 n2 = texture2D(uNormalMap, uv2).rgb * 2.0 - 1.0;
        vec3 N = normalize(vec3((n1.x + n2.x) * 0.35, 1.0, (n1.y + n2.y) * 0.35));

        vec2 reflUV = (vReflClip.xy / max(vReflClip.w, 0.001)) * 0.5 + 0.5;
        reflUV += N.xz * 0.024;
        reflUV = clamp(reflUV, 0.002, 0.998);
        vec3 reflCol = texture2D(uReflectionMap, reflUV).rgb;

        vec3 V = normalize(uCamPos - vWorldPos);
        float fresnel = pow(1.0 - clamp(dot(V, vec3(0.0, 1.0, 0.0)), 0.0, 1.0), 2.2);
        fresnel = mix(0.32, 0.88, fresnel);

        vec3 H = normalize(normalize(uSunDir) + V);
        float spec = pow(max(dot(N, H), 0.0), 88.0) * 0.5;

        vec3 col = mix(uWaterColor, reflCol, fresnel) + uSunColor * spec;

        float dist = length(uCamPos - vWorldPos);
        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * dist * dist);
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

        gl_FragColor = vec4(col, 0.96);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });

  const water = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 150), waterMat);
  water.rotation.x = -Math.PI * 0.5;
  water.position.set(0, WATER_Y, 0);
  root.add(water);

  // Streets & Carved Canal Stone Embankments (两岸青石长街与驳岸石栏)
  for (const side of [-1, 1]) {
    const street = new THREE.Mesh(new THREE.BoxGeometry(18.5, 1.2, 96), mats.streetStone);
    street.position.set(side * 14.4, -0.6, 0);
    street.receiveShadow = true;
    root.add(street);

    // Tiered stone embankment wall + overhanging stone coping cap
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.3, 96), mats.bridgeStone);
    wall.position.set(side * 5.25, -0.62, 0);
    wall.castShadow = true;
    wall.receiveShadow = true;
    root.add(wall);

    const coping = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.14, 96), mats.bridgeStone);
    coping.position.set(side * 5.22, 0.05, 0);
    coping.receiveShadow = true;
    root.add(coping);

    const outerGround = new THREE.Mesh(new THREE.PlaneGeometry(110, 180), mats.mossBank);
    outerGround.rotation.x = -Math.PI * 0.5;
    outerGround.position.set(side * 72, -0.04, 0);
    outerGround.receiveShadow = true;
    root.add(outerGround);
  }

  // Stone Water Docks (东西两处古埠头青石水阶)
  for (const d of [
    { x: -4.85, z: 15.8, dir: 1 },
    { x: 4.85, z: -3.6, dir: -1 }
  ]) {
    for (let s = 0; s < 4; s++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 3.2), mats.bridgeStone);
      step.position.set(d.x + d.dir * s * 0.34, -0.06 - s * 0.11, d.z);
      step.receiveShadow = true;
      root.add(step);
    }
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.3, 8), mats.darkWood);
    post.position.set(d.x - d.dir * 0.75, 1.65, d.z + 1.85);
    post.castShadow = true;
    root.add(post);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.09, 0.09), mats.darkWood);
    arm.position.set(d.x - d.dir * 0.4, 3.22, d.z + 1.85);
    root.add(arm);
    registerLantern(d.x - d.dir * 0.05, 3.18, d.z + 1.85, root, true, 0.92);
  }

  // =========================================================================
  // 2. 乌镇式临河烟雨长廊 (Covered Waterside Lantern Corridor on West Bank!)
  // =========================================================================
  const corridor = new THREE.Group();
  corridor.position.set(-6.75, 0, 14.5);
  root.add(corridor);

  const corrLen = 19.5;
  const corrRoof = createHipGableRoof(corrLen, 3.15, 0.92, mats, {
    ridgeRatio: 0.82,
    cornerLift: 0.28,
    withRafters: true
  });
  corrRoof.rotation.y = Math.PI * 0.5;
  corrRoof.position.y = 2.85;
  corridor.add(corrRoof);

  // Twin rows of dark timber posts + riverside 美人靠 bench & hanging red lanterns!
  const bayCount = 5;
  for (let i = 0; i <= bayCount; i++) {
    const pz = -corrLen * 0.44 + (i / bayCount) * (corrLen * 0.88);
    for (const px of [-1.1, 1.15]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.9, 10), mats.darkWood);
      col.position.set(px, 1.45, pz);
      col.castShadow = true;
      corridor.add(col);

      // Stone column drum base (柱础石)
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.18, 10), mats.bridgeStone);
      plinth.position.set(px, 0.09, pz);
      corridor.add(plinth);
    }

    // Eave tie beam
    const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.14, 0.14), mats.darkWood);
    crossBeam.position.set(0.02, 2.72, pz);
    corridor.add(crossBeam);

    if (i < bayCount) {
      const midZ = pz + (corrLen * 0.88) / bayCount * 0.5;
      const segSpan = (corrLen * 0.88) / bayCount;

      // Leave dock opening at i === 3 so people can walk down to the boat!
      if (i !== 3) {
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, segSpan), mats.wood);
        seat.position.set(1.08, 0.48, midZ);
        corridor.add(seat);
        const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.52, segSpan), mats.darkWood);
        backrest.position.set(1.26, 0.76, midZ);
        backrest.rotation.z = -0.16;
        corridor.add(backrest);
      }

      // Warm silk lantern hanging over the water along every bay!
      registerLantern(1.38, 2.82, midZ, corridor, i % 2 === 1, 0.82);
    }
  }

  // =========================================================================
  // 3. 圆弧精雕单孔烟波石拱桥 (Smooth Extruded Semicircular Stone Arch Bridge)
  // =========================================================================
  const bridgeGroup = new THREE.Group();
  root.add(bridgeGroup);

  const bridgeHalfSpan = 7.4;
  const bridgeCrownY = 2.05;
  const bridgeWidth = 4.1;
  const archRadius = 4.35;

  function bridgeDeckY(x) {
    const u = THREE.MathUtils.clamp(Math.abs(x) / bridgeHalfSpan, 0, 1);
    return bridgeCrownY * Math.pow(Math.cos(u * Math.PI * 0.5), 1.25);
  }

  // Smooth continuous 2D profile extruded across bridgeWidth — zero jagged blocks!
  const bridgeShape = new THREE.Shape();
  bridgeShape.moveTo(-bridgeHalfSpan, -0.35);
  const topSamples = 36;
  for (let i = 0; i <= topSamples; i++) {
    const x = -bridgeHalfSpan + (i / topSamples) * (bridgeHalfSpan * 2);
    bridgeShape.lineTo(x, bridgeDeckY(x));
  }
  bridgeShape.lineTo(bridgeHalfSpan, -0.35);
  bridgeShape.lineTo(archRadius, -0.35);
  const archSamples = 28;
  for (let i = 0; i <= archSamples; i++) {
    const ang = (i / archSamples) * Math.PI; // 0 (+X) -> PI (-X)
    const ax = Math.cos(ang) * archRadius;
    const ay = -0.35 + Math.sin(ang) * (bridgeCrownY - 0.02);
    bridgeShape.lineTo(ax, ay);
  }
  bridgeShape.lineTo(-bridgeHalfSpan, -0.35);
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

  // Carved stone arch ring molding (石拱券边线) & dragon keystone (桥心锁石) on both faces
  for (const sz of [-1, 1]) {
    const archRing = new THREE.Mesh(
      new THREE.TorusGeometry(archRadius + 0.06, 0.14, 8, 32, Math.PI),
      mats.bridgeStone
    );
    archRing.scale.set(1, (bridgeCrownY + 0.05) / (archRadius + 0.06), 1);
    archRing.position.set(0, -0.35, sz * (bridgeWidth * 0.5 + 0.02));
    bridgeGroup.add(archRing);

    const keystone = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.45, 0.28), mats.bridgeStone);
    keystone.position.set(0, bridgeCrownY - 0.18, sz * (bridgeWidth * 0.5 + 0.08));
    bridgeGroup.add(keystone);
  }

  // Shallow carved stone steps inlaid along both bridge slopes
  for (const side of [-1, 1]) {
    for (let s = 1; s <= 11; s++) {
      const sx = side * (1.2 + (s / 11) * (bridgeHalfSpan - 1.35));
      const sy = bridgeDeckY(sx);
      const tread = new THREE.Mesh(
        new THREE.BoxGeometry(0.48, 0.09, bridgeWidth - 0.5),
        mats.bridgeStone
      );
      tread.position.set(sx, sy + 0.02, 0);
      tread.receiveShadow = true;
      bridgeGroup.add(tread);
    }
  }

  // Curved Continuous Stone Parapet Handrails & Openwork Balustrades (石栏板与望柱)
  for (const sz of [-1, 1]) {
    const zPos = sz * (bridgeWidth * 0.5 - 0.15);
    const railPts = [];
    for (let i = 0; i <= 20; i++) {
      const rx = -bridgeHalfSpan + (i / 20) * (bridgeHalfSpan * 2);
      railPts.push(new THREE.Vector3(rx, bridgeDeckY(rx) + 0.68, zPos));
    }
    const topRail = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPts), 24, 0.09, 6, false),
      mats.bridgeStone
    );
    topRail.castShadow = true;
    bridgeGroup.add(topRail);

    // Balustrade panels between posts
    const postXs = [-7.1, -4.7, -2.3, 0, 2.3, 4.7, 7.1];
    for (let p = 0; p < postXs.length; p++) {
      const px = postXs[p];
      const py = bridgeDeckY(px);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.92, 0.28), mats.bridgeStone);
      post.position.set(px, py + 0.46, zPos);
      post.castShadow = true;
      bridgeGroup.add(post);

      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), mats.bridgeStone);
      finial.scale.set(1, 1.25, 1);
      finial.position.set(px, py + 0.98, zPos);
      bridgeGroup.add(finial);

      if (p < postXs.length - 1) {
        const nx = postXs[p + 1];
        const mx = (px + nx) * 0.5;
        const my = bridgeDeckY(mx);
        const slope = Math.atan2(bridgeDeckY(nx) - py, nx - px);
        const panel = new THREE.Mesh(
          new THREE.BoxGeometry(Math.abs(nx - px) - 0.24, 0.44, 0.10),
          mats.bridgeStone
        );
        panel.position.set(mx, my + 0.34, zPos);
        panel.rotation.z = slope;
        panel.castShadow = true;
        bridgeGroup.add(panel);
      }
    }

    // Ornate wooden bridge-crown lantern frame
    const lPole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 2.55, 8), mats.darkWood);
    lPole.position.set(0, bridgeCrownY + 1.25, zPos);
    bridgeGroup.add(lPole);
    const lArm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.65), mats.darkWood);
    lArm.position.set(0, bridgeCrownY + 2.46, zPos - sz * 0.28);
    bridgeGroup.add(lArm);
    registerLantern(0, bridgeCrownY + 2.42, zPos - sz * 0.56, bridgeGroup, sz === 1, 0.88);
  }

  landmarks.push({
    id: 'bridge',
    name: '烟波石桥',
    subtitle: '古镇中枢 · 桥洞映月卧寒波',
    lore: '青石单孔圆弧拱桥横跨烟波河，拱洞与水中倒影相合成璧。凭栏远眺，临河廊棚红灯与酒肆飞檐尽收眼底。',
    position: new THREE.Vector3(0, bridgeCrownY + 0.8, 0),
    cameraPos: new THREE.Vector3(10.2, 4.8, 11.8),
    cameraTarget: new THREE.Vector3(-1.2, 2.0, -2.0)
  });

  // =========================================================================
  // 4. 听雨酒楼 (Grand 2-Story Timber-Framed Cantilevered Waterside Tavern)
  // =========================================================================
  const tavern = new THREE.Group();
  tavern.position.set(-12.2, 0, -10.5);
  root.add(tavern);
  addObstacle(-12.2, -10.5, 4.5, 5.2);

  // Carved stone foundation plinth + front entrance stone steps
  const tBase = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.46, 9.8), mats.bridgeStone);
  tBase.position.y = 0.23;
  tBase.receiveShadow = true;
  tavern.add(tBase);

  const tSteps = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.3, 2.6), mats.bridgeStone);
  tSteps.position.set(4.35, 0.15, 0);
  tavern.add(tSteps);

  // 1st Floor Huizhou plaster core + exposed timber bay pillars & tie-beams
  const tF1 = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.25, 9.0), mats.plaster);
  tF1.position.y = 2.08;
  tF1.castShadow = true;
  tF1.receiveShadow = true;
  tavern.add(tF1);

  // Exposed dark timber columns along veranda (+X) & corners
  for (const cz of [-4.4, -2.2, 0, 2.2, 4.4]) {
    if (cz === 0) continue; // wide central entrance bay
    const verandaCol = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.35, 10), mats.darkWood);
    verandaCol.position.set(4.75, 2.1, cz);
    verandaCol.castShadow = true;
    tavern.add(verandaCol);

    const wallPilaster = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.3, 0.18), mats.darkWood);
    wallPilaster.position.set(3.62, 2.08, cz);
    tavern.add(wallPilaster);
  }
  const f1Beam = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 9.0), mats.darkWood);
  f1Beam.position.set(4.75, 3.55, 0);
  tavern.add(f1Beam);

  // Detailed 1st-floor casement windows & double carved tavern doorway
  for (const wz of [-3.1, 3.1]) {
    const win = createDetailedWindow(1.55, 1.55, mats, true);
    win.position.set(3.62, 2.18, wz);
    tavern.add(win);
  }
  const mainDoor = createDetailedWindow(2.1, 2.35, mats, false);
  mainDoor.position.set(3.62, 1.65, 0);
  tavern.add(mainDoor);

  // 1st-floor overhanging hip-and-gable skirt roof (重檐腰檐)
  const skirtRoof = createHipGableRoof(10.8, 10.6, 1.25, mats, {
    ridgeRatio: 0.45,
    cornerLift: 0.38,
    withRafters: true
  });
  skirtRoof.rotation.y = Math.PI * 0.5;
  skirtRoof.position.set(0.65, 3.58, 0);
  tavern.add(skirtRoof);

  // 2nd Floor Pavilion + Cantilevered Over-Street / Over-Water Balcony (二楼挑台美人靠)
  const tF2 = new THREE.Mesh(new THREE.BoxGeometry(6.2, 2.85, 7.8), mats.plaster);
  tF2.position.set(0.0, 5.15, 0);
  tF2.castShadow = true;
  tavern.add(tF2);

  const balconyDeck = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.18, 8.2), mats.wood);
  balconyDeck.position.set(3.9, 3.92, 0);
  balconyDeck.castShadow = true;
  tavern.add(balconyDeck);

  // Openwork carved wooden balcony railing (二楼雕花栏杆)
  const railTop = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 8.2), mats.darkWood);
  railTop.position.set(4.98, 4.78, 0);
  tavern.add(railTop);
  const railMid = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.38, 8.1), mats.wood);
  railMid.position.set(4.98, 4.32, 0);
  tavern.add(railMid);

  for (const cz of [-3.9, -1.95, 0, 1.95, 3.9]) {
    const col2 = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 2.75, 10), mats.darkWood);
    col2.position.set(4.95, 5.28, cz);
    col2.castShadow = true;
    tavern.add(col2);
  }

  for (const wz of [-2.4, 0, 2.4]) {
    const win2 = createDetailedWindow(1.5, 1.65, mats, wz !== 0);
    win2.position.set(3.12, 5.2, wz);
    tavern.add(win2);
  }

  // Grand Upper Hip-and-Gable Flying-Eave Roof (重檐歇山主顶)
  const tavernMainRoof = createHipGableRoof(11.4, 10.2, 2.45, mats, {
    ridgeRatio: 0.46,
    cornerLift: 0.56,
    withRafters: true
  });
  tavernMainRoof.rotation.y = Math.PI * 0.5;
  tavernMainRoof.position.set(0.8, 6.48, 0);
  tavern.add(tavernMainRoof);

  // Gold-inscribed Plaque 「听雨酒楼」
  const tavernSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.85, 2.85),
    new THREE.MeshStandardMaterial({
      map: createSignboardTexture('听雨酒楼', { seal: '佳酿' }),
      roughness: 0.32
    })
  );
  tavernSign.position.set(4.86, 3.45, 0);
  tavernSign.rotation.z = 0.08; // traditional slight downward tilt for readability
  tavern.add(tavernSign);

  registerLantern(5.2, 3.5, -3.3, tavern, true, 1.0);
  registerLantern(5.2, 3.5, 3.3, tavern, true, 1.0);
  registerLantern(5.45, 6.42, -2.8, tavern, false, 0.9);
  registerLantern(5.45, 6.42, 2.8, tavern, false, 0.9);

  // Riverside outdoor wine tables, stools & Shaoxing wine jars
  for (const tz of [-3.4, 3.5]) {
    const tbl = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.72, 1.2), mats.wood);
    tbl.position.set(5.9, 0.36, tz);
    tbl.castShadow = true;
    tavern.add(tbl);
    for (const bz of [-0.8, 0.8]) {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.42, 0.28), mats.darkWood);
      bench.position.set(5.9, 0.21, tz + bz);
      tavern.add(bench);
    }
  }
  for (const [jx, jy, jz] of [
    [4.3, 0.68, -4.3],
    [4.85, 0.68, -4.1],
    [4.55, 0.68, -3.65],
    [4.58, 1.22, -4.0]
  ]) {
    const jar = new THREE.Mesh(new THREE.SphereGeometry(0.30, 12, 10), mats.darkWood);
    jar.scale.set(1, 1.18, 1);
    jar.position.set(jx, jy, jz);
    tavern.add(jar);
    const cloth = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.09, 10), mats.cinnabar);
    cloth.position.set(jx, jy + 0.35, jz);
    tavern.add(cloth);
  }

  // Tall Bamboo Flagpole + Waving 「酒」 Banner
  const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 6.5, 8), mats.bamboo);
  flagPole.position.set(6.2, 3.25, 4.8);
  flagPole.castShadow = true;
  tavern.add(flagPole);
  const flagArm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.5, 6), mats.bamboo);
  flagArm.rotation.z = Math.PI * 0.5;
  flagArm.position.set(6.85, 6.25, 4.8);
  tavern.add(flagArm);

  const wineBannerGeom = new THREE.BoxGeometry(1.18, 2.35, 0.025, 8, 14, 1);
  const wineBanner = new THREE.Mesh(
    wineBannerGeom,
    new THREE.MeshStandardMaterial({
      map: createBannerTexture('酒', '#e5d7bc', '#1c1714'),
      roughness: 0.76
    })
  );
  wineBanner.position.set(6.92, 4.98, 4.8);
  tavern.add(wineBanner);
  animatedBanners.push({
    mesh: wineBanner,
    basePos: wineBannerGeom.attributes.position.array.slice(),
    phase: 0.3
  });

  landmarks.push({
    id: 'tavern',
    name: '听雨酒楼',
    subtitle: '重檐挑台 · 江湖侠客歇脚处',
    lore: '“一壶女儿红，半夜听雨声。”酒楼二层雕花挑台临水而设，檐角红灯倒映烟波河中，南北剑侠皆喜在此凭栏饮酒。',
    position: new THREE.Vector3(-7.4, 3.6, -10.5),
    cameraPos: new THREE.Vector3(2.4, 5.2, -2.5),
    cameraTarget: new THREE.Vector3(-10.2, 3.4, -10.5)
  });

  // =========================================================================
  // 5. 徽派建筑群通用建造器（含木构柱枋、支摘窗、马头墙、青石台基与吊脚水阁）
  // =========================================================================
  function createRichHuizhouBuilding({
    x, z, w, d, h, rotY = 0, signText = '', seal = '江南', bannerChar = '', overWaterBay = false
  }) {
    const house = new THREE.Group();
    house.position.set(x, 0, z);
    house.rotation.y = rotY;
    root.add(house);
    addObstacle(x, z, w * 0.52, d * 0.52);

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.4, d + 0.4), mats.bridgeStone);
    plinth.position.y = 0.2;
    plinth.receiveShadow = true;
    house.add(plinth);

    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats.plaster);
    body.position.y = h * 0.5 + 0.35;
    body.castShadow = true;
    body.receiveShadow = true;
    house.add(body);

    // Corner & bay timber pilasters + eave beam so facade has genuine 3D timber relief
    for (const pz of [-d * 0.48, -d * 0.18, d * 0.18, d * 0.48]) {
      const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.18, h, 0.18), mats.darkWood);
      pilaster.position.set(w * 0.5 + 0.02, h * 0.5 + 0.35, pz);
      house.add(pilaster);
    }
    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, d + 0.1), mats.darkWood);
    topBeam.position.set(w * 0.5 + 0.04, h + 0.25, 0);
    house.add(topBeam);

    const roof = createHipGableRoof(d + 1.5, w + 1.8, 1.75, mats, {
      ridgeRatio: 0.54,
      cornerLift: 0.38,
      withRafters: true
    });
    roof.rotation.y = Math.PI * 0.5;
    roof.position.y = h + 0.28;
    house.add(roof);

    // Stepped Huizhou horse-head fire walls (马头墙)
    for (const sz of [-1, 1]) {
      const hhw = createHorseHeadWall(w * 0.96, h + 0.65, 3, mats);
      hhw.rotation.y = Math.PI * 0.5;
      hhw.position.set(0, 0, sz * (d * 0.5 + 0.1));
      house.add(hhw);
    }

    // Detailed casement windows & carved wooden doorway
    for (const wz of [-d * 0.31, d * 0.31]) {
      const win = createDetailedWindow(1.35, 1.38, mats, true);
      win.position.set(w * 0.5 + 0.04, h * 0.56 + 0.35, wz);
      house.add(win);
    }
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.2, 1.5), mats.darkWood);
    door.position.set(w * 0.5 + 0.03, 1.45, 0);
    house.add(door);

    // Optional cantilevered wooden water-pavilion bay (枕河水阁)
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
      for (const sz of [-d * 0.24, d * 0.24]) {
        const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 2.1, 8), mats.darkWood);
        pile.position.set(w * 0.5 + 1.55, 0.3, sz);
        house.add(pile);
      }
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

    registerLantern(w * 0.5 + 0.68, h + 0.15, -1.75, house, false, 0.85);
    registerLantern(w * 0.5 + 0.68, h + 0.15, 1.75, house, true, 0.85);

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

  // 欧阳铁剑铺 (Swordsmith Forge on West Bank)
  const smithy = createRichHuizhouBuilding({
    x: -14.2,
    z: 10.5,
    w: 6.4,
    d: 7.4,
    h: 3.55,
    rotY: 0,
    signText: '欧阳铁剑铺',
    seal: '神兵',
    bannerChar: '剑'
  });

  // Open timber smithy porch + glowing brick forge + anvil + sword rack
  const porchRoof = createHipGableRoof(5.8, 3.2, 0.68, mats, { cornerLift: 0.2, withRafters: true });
  porchRoof.rotation.y = Math.PI * 0.5;
  porchRoof.position.set(4.45, 2.85, 0);
  smithy.add(porchRoof);
  for (const pz of [-2.35, 2.35]) {
    const pCol = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 2.85, 8), mats.darkWood);
    pCol.position.set(5.45, 1.42, pz);
    pCol.castShadow = true;
    smithy.add(pCol);
  }
  const furnace = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.15, 1.45), mats.bridgeStone);
  furnace.position.set(4.2, 0.58, -1.4);
  furnace.castShadow = true;
  smithy.add(furnace);
  const embers = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 0.22, 12), mats.forgeEmber);
  embers.position.set(4.2, 1.2, -1.4);
  smithy.add(embers);
  const forgeLight = new THREE.PointLight(0xff5218, 4.2, 11.0, 1.7);
  forgeLight.position.set(4.4, 1.75, -1.4);
  smithy.add(forgeLight);

  const anvil = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.62, 0.88), mats.ridgeDark);
  anvil.position.set(4.95, 0.31, 0.15);
  smithy.add(anvil);

  const rack = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.35, 1.6), mats.darkWood);
  rack.position.set(4.6, 0.68, 1.75);
  smithy.add(rack);
  for (let s = -0.48; s <= 0.48; s += 0.32) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.28, 0.10), mats.steelBlade);
    blade.position.set(4.75, 0.96, 1.75 + s);
    blade.rotation.z = -0.15;
    smithy.add(blade);
    const hilt = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.26, 0.24), mats.bronze);
    hilt.position.set(4.84, 1.56, 1.75 + s);
    hilt.rotation.z = -0.15;
    smithy.add(hilt);
  }

  landmarks.push({
    id: 'smithy',
    name: '欧阳铁剑铺',
    subtitle: '炉火映雨 · 铸尽天下寒铁刃',
    lore: '炉中炭火昼夜不熄，红光透过烟雨廊棚映在湿滑的青石板上。铺前剑架陈列着数柄寒光凛冽的青锋长剑。',
    position: new THREE.Vector3(-9.5, 1.8, 10.5),
    cameraPos: new THREE.Vector3(-2.5, 3.6, 15.6),
    cameraTarget: new THREE.Vector3(-11.2, 1.8, 10.5)
  });

  // East & West Bank Courtyard Houses + Over-Water Stilted Bay (枕河水阁)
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

  createRichHuizhouBuilding({
    x: 10.6,
    z: -22.5,
    w: 6.4,
    d: 8.0,
    h: 3.8,
    rotY: Math.PI,
    signText: '临江书院',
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
    signText: '云水客栈',
    seal: '迎客',
    bannerChar: '客',
    overWaterBay: true
  });

  createRichHuizhouBuilding({
    x: -14.2,
    z: 22.8,
    w: 6.0,
    d: 6.8,
    h: 3.5,
    rotY: 0
  });

  // Second-row background Huizhou rooftops framing the misty west alley skyline
  createRichHuizhouBuilding({
    x: -22.6,
    z: -1.2,
    w: 6.4,
    d: 7.8,
    h: 4.3,
    rotY: 0
  });

  createRichHuizhouBuilding({
    x: -22.8,
    z: -15.0,
    w: 6.2,
    d: 7.2,
    h: 4.1,
    rotY: 0
  });

  // =========================================================================
  // 6. 东岸临水：烟波茶寮 (Hexagonal Stilted Waterside Tea Pavilion & Lotus)
  // =========================================================================
  const teaPavilion = new THREE.Group();
  teaPavilion.position.set(7.1, 0, -11.5);
  root.add(teaPavilion);
  addObstacle(7.1, -11.5, 2.6, 2.6);

  const teaDeck = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 0.32, 6), mats.wood);
  teaDeck.position.y = 0.24;
  teaDeck.receiveShadow = true;
  teaDeck.castShadow = true;
  teaPavilion.add(teaDeck);

  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const px = Math.cos(ang) * 2.88;
    const pz = Math.sin(ang) * 2.88;

    const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.5, 8), mats.darkWood);
    piling.position.set(px, -0.65, pz);
    teaPavilion.add(piling);

    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 3.05, 10), mats.darkWood);
    pillar.position.set(px, 1.88, pz);
    pillar.castShadow = true;
    teaPavilion.add(pillar);

    if (i !== 0 && i !== 5) {
      const nextAng = ((i + 1) / 6) * Math.PI * 2 + Math.PI / 6;
      const mx = (px + Math.cos(nextAng) * 2.88) * 0.5;
      const mz = (pz + Math.sin(nextAng) * 2.88) * 0.5;
      const rail = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.58, 0.14), mats.darkWood);
      rail.position.set(mx, 0.68, mz);
      rail.lookAt(0, 0.68, 0);
      teaPavilion.add(rail);

      // Upper carved hanging frieze (挂落花罩) under pavilion eaves!
      const frieze = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.34, 0.08), mats.darkWood);
      frieze.position.set(mx, 3.18, mz);
      frieze.lookAt(0, 3.18, 0);
      teaPavilion.add(frieze);
    }
  }

  const pavRoof = createPavilionRoof(4.45, 2.4, 6, mats);
  pavRoof.position.y = 4.22;
  teaPavilion.add(pavRoof);

  const teaSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.58, 2.1),
    new THREE.MeshStandardMaterial({
      map: createSignboardTexture('烟波茶寮', { seal: '清茗' }),
      roughness: 0.36
    })
  );
  teaSign.position.set(-2.52, 3.1, 0);
  teaPavilion.add(teaSign);

  registerLantern(-2.9, 3.18, -1.5, teaPavilion, true, 0.85);
  registerLantern(-2.9, 3.18, 1.5, teaPavilion, false, 0.85);

  const stoneTable = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.72, 0.72, 12), mats.bridgeStone);
  stoneTable.position.y = 0.76;
  teaPavilion.add(stoneTable);

  const guqin = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.07, 1.24), mats.darkWood);
  guqin.position.set(-0.18, 1.15, 0);
  teaPavilion.add(guqin);
  const teapot = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0x94bba8, roughness: 0.22 })
  );
  teapot.position.set(0.34, 1.2, 0.2);
  teaPavilion.add(teapot);

  // Floating Lotus Pads & Blooming Pink Water Lilies
  const lotusMat = new THREE.MeshStandardMaterial({ color: 0x2c5738, roughness: 0.6, side: THREE.DoubleSide });
  const petalMat = new THREE.MeshStandardMaterial({
    color: 0xf2a7ba,
    emissive: new THREE.Color(0x5c1d2e),
    emissiveIntensity: 0.35,
    roughness: 0.45
  });
  for (let i = 0; i < 22; i++) {
    const lx = 2.2 + (Math.sin(i * 7.3) * 0.5 + 0.5) * 2.6;
    const lz = -17.0 + i * 0.56 + Math.cos(i * 3.1) * 0.35;
    const r = 0.24 + (i % 4) * 0.08;
    const leaf = new THREE.Mesh(new THREE.CircleGeometry(r, 12, 0, Math.PI * 1.88), lotusMat);
    leaf.rotation.x = -Math.PI * 0.5;
    leaf.rotation.z = i * 1.1;
    leaf.position.set(lx, -0.32, lz);
    root.add(leaf);

    if (i % 3 === 1) {
      const flower = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.22, 7), petalMat);
      flower.rotation.x = Math.PI;
      flower.position.set(lx + 0.04, -0.21, lz);
      root.add(flower);
    }
  }

  landmarks.push({
    id: 'teahouse',
    name: '烟波茶寮',
    subtitle: '六角水榭 · 荷风琴韵煮新茶',
    lore: '六角攒尖水榭半悬河面，檐下雕花挂落玲珑剔透，脚下碧荷映着红灯水影。雨天常有青衫琴客在此抚琴烹茶。',
    position: new THREE.Vector3(7.1, 2.0, -11.5),
    cameraPos: new THREE.Vector3(-0.4, 3.6, -5.0),
    cameraTarget: new THREE.Vector3(7.1, 1.9, -11.5)
  });

  // =========================================================================
  // 7. 翠竹剑坪 & 青云古牌坊
  // =========================================================================
  const swordCourt = new THREE.Group();
  swordCourt.position.set(13.8, 0, 20.5);
  root.add(swordCourt);

  const courtDisc = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 5.0, 0.22, 32), mats.bridgeStone);
  courtDisc.position.y = 0.11;
  courtDisc.receiveShadow = true;
  swordCourt.add(courtDisc);

  const innerRing = new THREE.Mesh(new THREE.RingGeometry(3.15, 3.38, 32), mats.ridgeDark);
  innerRing.rotation.x = -Math.PI * 0.5;
  innerRing.position.y = 0.23;
  swordCourt.add(innerRing);

  for (const ang of [0.5, 2.6, 3.8, 5.6]) {
    const sx = Math.cos(ang) * 4.4;
    const sz = Math.sin(ang) * 4.4;
    const ped = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.25, 0.4), mats.bridgeStone);
    ped.position.set(sx, 0.62, sz);
    ped.castShadow = true;
    swordCourt.add(ped);
    const lanternBox = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.46, 0.44), mats.windowLattice);
    lanternBox.position.set(sx, 1.48, sz);
    swordCourt.add(lanternBox);
    const cap = createPavilionRoof(0.56, 0.42, 4, mats);
    cap.position.set(sx, 1.9, sz);
    swordCourt.add(cap);
  }

  landmarks.push({
    id: 'bamboo_court',
    name: '翠竹剑坪',
    subtitle: '竹影婆娑 · 听风辨位试剑处',
    lore: '幽篁深处的青石剑坪，石灯幽微，雨打修竹沙沙作响。江湖剑客常于此处闭目听雨练剑，借落叶与水滴磨砺剑意。',
    position: new THREE.Vector3(13.8, 1.4, 20.5),
    cameraPos: new THREE.Vector3(6.8, 4.2, 14.8),
    cameraTarget: new THREE.Vector3(13.8, 1.5, 20.5)
  });

  // Grand Stone Memorial Archway (青云古牌坊)
  const paifang = new THREE.Group();
  paifang.position.set(-9.5, 0, 29.0);
  root.add(paifang);

  for (const px of [-3.3, -1.35, 1.35, 3.3]) {
    const isInner = Math.abs(px) < 2;
    const ph = isInner ? 5.6 : 4.5;
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.36, ph, 0.36), mats.bridgeStone);
    pillar.position.set(px, ph * 0.5, 0);
    pillar.castShadow = true;
    paifang.add(pillar);
    const drum = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.65, 0.88), mats.bridgeStone);
    drum.position.set(px, 0.32, 0);
    paifang.add(drum);
    addObstacle(-9.5 + px, 29.0, 0.4, 0.5);
  }
  const beam1 = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.34, 0.42), mats.bridgeStone);
  beam1.position.y = 3.85;
  paifang.add(beam1);
  const beam2 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.36, 0.44), mats.bridgeStone);
  beam2.position.y = 5.1;
  paifang.add(beam2);
  const paifangSign = new THREE.Mesh(
    new THREE.BoxGeometry(2.35, 0.8, 0.48),
    new THREE.MeshStandardMaterial({
      map: createSignboardTexture('烟雨古镇', { bg: '#252b2e', border: '#9ba8ad', ink: '#eff2ec', seal: '江南' }),
      roughness: 0.48
    })
  );
  paifangSign.position.y = 4.48;
  paifang.add(paifangSign);

  const pfMainRoof = createHipGableRoof(4.2, 1.95, 0.95, mats, { cornerLift: 0.34, withRafters: false });
  pfMainRoof.position.y = 5.38;
  paifang.add(pfMainRoof);
  for (const sx of [-2.4, 2.4]) {
    const pfSideRoof = createHipGableRoof(2.55, 1.65, 0.72, mats, { cornerLift: 0.26, withRafters: false });
    pfSideRoof.position.set(sx, 4.32, 0);
    paifang.add(pfSideRoof);
  }

  // =========================================================================
  // 8. 乌篷船队 (Gliding Canal Boat + Moored Dock Boats)
  // =========================================================================
  const glidingBoat = createWupengBoat(mats, true);
  glidingBoat.boat.position.set(-1.05, -0.35, -24);
  root.add(glidingBoat.boat);
  if (glidingBoat.lanternData.light) lanternLights.push(glidingBoat.lanternData.light);
  boats.push({ group: glidingBoat.boat, mode: 'glide', x: -1.05, z: -24, speed: 1.55, phase: 0 });

  const moored1 = createWupengBoat(mats, false);
  moored1.boat.position.set(-3.35, -0.35, 15.8);
  moored1.boat.rotation.y = 0.12;
  root.add(moored1.boat);
  boats.push({ group: moored1.boat, mode: 'moored', x: -3.35, z: 15.8, phase: 1.4 });

  const moored2 = createWupengBoat(mats, false);
  moored2.boat.position.set(3.25, -0.35, -3.5);
  moored2.boat.rotation.y = Math.PI - 0.16;
  root.add(moored2.boat);
  boats.push({ group: moored2.boat, mode: 'moored', x: 3.25, z: -3.5, phase: 2.9 });

  landmarks.push({
    id: 'dock',
    name: '古渡乌篷',
    subtitle: '廊棚灯影 · 烟波一棹入江湖',
    lore: '乌篷小舟沿烟雨长廊缓缓穿桥而过，船头红灯与岸上宫灯在波心交相辉映。欲往太湖或姑苏的江湖客，多在此渡口夜航。',
    position: new THREE.Vector3(-3.35, 0.6, 15.8),
    cameraPos: new THREE.Vector3(3.6, 2.8, 22.2),
    cameraTarget: new THREE.Vector3(-3.2, 1.1, 13.0)
  });

  // =========================================================================
  // 9. 自然弯曲枝干植物系统：依依垂柳、烟雨桃花树、潇湘修竹（彻底告别绿球蘑菇树！）
  // =========================================================================
  function createNaturalWillow(x, z, scale = 1) {
    const tree = new THREE.Group();
    tree.position.set(x, 0, z);
    tree.scale.setScalar(scale);
    root.add(tree);
    addObstacle(x, z, 0.42, 0.42);

    const leanDir = x < 0 ? 1 : -1;

    // Curved gnarled main trunk (CatmullRomCurve3 TubeGeometry)
    const trunkPts = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(leanDir * 0.25, 1.2, 0.08),
      new THREE.Vector3(leanDir * 0.68, 2.4, -0.05),
      new THREE.Vector3(leanDir * 1.05, 3.25, 0)
    ];
    const trunkGeom = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(trunkPts), 10, 0.20, 7, false);
    // Taper trunk radius upward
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

    // 5 graceful arching boughs + alpha-cutout hanging willow leaf curtains!
    const boughAngles = [0, 1.25, 2.5, 3.75, 5.0];
    for (const ang of boughAngles) {
      const bx = Math.cos(ang) * 1.15 + leanDir * 0.25;
      const bz = Math.sin(ang) * 1.15;
      const boughCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(bx * 0.55, 0.55, bz * 0.55),
        new THREE.Vector3(bx, 0.35, bz)
      ]);
      const bough = new THREE.Mesh(new THREE.TubeGeometry(boughCurve, 6, 0.055, 5, false), mats.darkWood);
      canopyPivot.add(bough);

      // Crossed vertical curtains of hand-painted willow strands hanging from each bough
      for (const rotOffset of [0, Math.PI * 0.42]) {
        const curtain = new THREE.Mesh(new THREE.PlaneGeometry(1.85, 2.65), mats.willowFoliage);
        curtain.position.set(bx * 0.88, -0.78, bz * 0.88);
        curtain.rotation.y = ang + rotOffset;
        canopyPivot.add(curtain);
      }
    }

    // Upper crown willow leaf drapes
    for (let k = 0; k < 3; k++) {
      const topCurtain = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.9), mats.willowFoliage);
      topCurtain.position.set(0, -0.15, 0);
      topCurtain.rotation.y = (k / 3) * Math.PI;
      topCurtain.rotation.x = 0.18;
      canopyPivot.add(topCurtain);
    }

    animatedWillows.push({ pivot: canopyPivot, phase: x + z * 0.6 });
  }

  for (const [wx, wz, ws] of [
    [-5.8, -4.6, 0.96],
    [-5.9, 25.2, 1.02],
    [-5.8, -17.5, 0.94],
    [6.1, 14.2, 0.96],
    [5.9, 21.5, 0.95],
    [5.8, -18.2, 1.02]
  ]) {
    createNaturalWillow(wx, wz, ws);
  }

  // Blooming Jiangnan Peach Blossom Trees (烟雨桃花映粉墙石桥！)
  function createPeachBlossomTree(x, z, scale = 1, leanX = 0.35) {
    const tree = new THREE.Group();
    tree.position.set(x, 0, z);
    tree.scale.setScalar(scale);
    root.add(tree);
    addObstacle(x, z, 0.36, 0.36);

    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(leanX * 0.4, 0.95, 0.1),
      new THREE.Vector3(leanX * 0.9, 1.95, -0.08),
      new THREE.Vector3(leanX * 1.25, 2.55, 0.05)
    ]);
    const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 9, 0.13, 6, false), mats.darkWood);
    trunk.castShadow = true;
    tree.add(trunk);

    const crown = new THREE.Group();
    crown.position.set(leanX * 1.2, 2.5, 0);
    tree.add(crown);

    const sprays = [
      [0, 0.35, 0, 2.3, 0.1],
      [-0.75, 0.15, 0.55, 1.9, 0.7],
      [0.8, 0.2, -0.45, 2.0, 1.6],
      [0.35, 0.55, 0.65, 1.85, 2.4]
    ];
    for (const [sx, sy, sz, size, ry] of sprays) {
      for (const cross of [0, Math.PI * 0.48]) {
        const card = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mats.peachBlossom);
        card.position.set(sx, sy, sz);
        card.rotation.y = ry + cross;
        card.rotation.z = (cross === 0 ? 1 : -1) * 0.08;
        crown.add(card);
      }
    }
    animatedWillows.push({ pivot: crown, phase: x * 1.1 + z });
  }

  // Peach blossom trees accentuating bridge entrances, tavern courtyard & tea pavilion!
  createPeachBlossomTree(6.1, 2.8, 1.0, -0.45);
  createPeachBlossomTree(-6.2, -3.2, 0.95, 0.45);
  createPeachBlossomTree(10.2, -8.2, 0.92, -0.3);
  createPeachBlossomTree(-9.6, 25.8, 1.05, 0.35);

  // Swaying Bamboo Groves with Painted Ink-Leaf Sprays (翠竹林)
  function createBambooCluster(cx, cz, count) {
    for (let i = 0; i < count; i++) {
      const ang = i * 2.39996;
      const r = 0.65 + Math.sqrt(i) * 1.12;
      const bx = cx + Math.cos(ang) * r;
      const bz = cz + Math.sin(ang) * r;
      const bh = 5.4 + (i % 5) * 0.95;

      const stalkPivot = new THREE.Group();
      stalkPivot.position.set(bx, 0, bz);
      root.add(stalkPivot);

      const culm = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, bh, 6), mats.bamboo);
      culm.position.y = bh * 0.5;
      stalkPivot.add(culm);

      for (let k = 0; k < 3; k++) {
        const spray = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.75), mats.bambooFoliage);
        spray.position.set(0, bh * (0.68 + k * 0.12), 0);
        spray.rotation.y = i * 0.9 + k * 1.1;
        spray.rotation.x = 0.22;
        stalkPivot.add(spray);
      }

      animatedBamboos.push({ pivot: stalkPivot, phase: bx * 0.5 + bz * 0.4 });
    }
  }

  createBambooCluster(19.8, 21.5, 18);
  createBambooCluster(17.8, 14.2, 10);
  createBambooCluster(-19.5, -14.8, 12);
  createBambooCluster(19.2, -13.2, 10);

  // =========================================================================
  // 10. 千里水墨连绵层峦远山 (Continuous 360° Layered Ink-Wash Mountain Curtains)
  // =========================================================================
  const mountainColors = [0x35494d, 0x465c61, 0x5b7277];
  const mountainMeshes = [];

  for (let layer = 0; layer < 3; layer++) {
    const radius = 64 + layer * 24;
    const baseH = 22 + layer * 8;
    const radialSegs = 96;
    const cylGeom = new THREE.CylinderGeometry(radius, radius, baseH, radialSegs, 1, true);
    const cPos = cylGeom.attributes.position;

    for (let i = 0; i < cPos.count; i++) {
      const py = cPos.getY(i);
      if (py > 0) {
        const px = cPos.getX(i);
        const pz = cPos.getZ(i);
        const ang = Math.atan2(pz, px);
        // Continuous multi-harmonic Jiangnan mountain ridge silhouette
        const ridge =
          Math.sin(ang * 5 + layer * 1.7) * 0.34 +
          Math.cos(ang * 9 - layer * 2.3) * 0.22 +
          Math.sin(ang * 15 + layer * 0.8) * 0.11 +
          0.42;
        // Dip gently along North/South canal axis (ang ~ +-PI/2) so river recedes into mist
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
  // 11. 地形高度与碰撞检测 + 每帧更新
  // =========================================================================
  function getGroundHeight(x, z) {
    if (Math.abs(z) <= 1.95 && Math.abs(x) <= bridgeHalfSpan) {
      return bridgeDeckY(x) + 0.04;
    }
    const dxTea = x - 7.1;
    const dzTea = z + 11.5;
    if (dxTea * dxTea + dzTea * dzTea < 3.15 * 3.15) {
      return 0.40;
    }
    const dxCourt = x - 13.8;
    const dzCourt = z - 20.5;
    if (dxCourt * dxCourt + dzCourt * dzCourt < 4.8 * 4.8) {
      return 0.22;
    }
    return 0.0;
  }

  function isWalkable(x, z) {
    if (Math.abs(x) > 22 || Math.abs(z) > 34) return false;
    const onBridge = Math.abs(z) <= 1.8 && Math.abs(x) <= bridgeHalfSpan + 0.3;
    const dxTea = x - 7.1;
    const dzTea = z + 11.5;
    const onTeaDeck = dxTea * dxTea + dzTea * dzTea < 2.5 * 2.5;

    if (!onBridge && !onTeaDeck && Math.abs(x) < 5.55) {
      return false;
    }
    for (const ob of obstacles) {
      if (x > ob.minX && x < ob.maxX && z > ob.minZ && z < ob.maxZ) {
        return false;
      }
    }
    return true;
  }

  const lookDir = new THREE.Vector3();
  const reflTarget = new THREE.Vector3();

  function renderWaterReflection(renderer, activeScene, camera) {
    water.visible = false;
    mirrorCamera.projectionMatrix.copy(camera.projectionMatrix);
    mirrorCamera.position.set(
      camera.position.x,
      2 * WATER_Y - camera.position.y,
      camera.position.z
    );
    camera.getWorldDirection(lookDir);
    reflTarget.set(
      camera.position.x + lookDir.x * 24,
      2 * WATER_Y - (camera.position.y + lookDir.y * 24),
      camera.position.z + lookDir.z * 24
    );
    mirrorCamera.up.set(0, 1, 0);
    mirrorCamera.lookAt(reflTarget);
    mirrorCamera.updateMatrixWorld();

    mirrorVP.multiplyMatrices(mirrorCamera.projectionMatrix, mirrorCamera.matrixWorldInverse);
    waterMat.uniforms.uMirrorVP.value.copy(mirrorVP);
    waterMat.uniforms.uCamPos.value.copy(camera.position);
    if (activeScene.fog) {
      waterMat.uniforms.uFogColor.value.copy(activeScene.fog.color);
      waterMat.uniforms.uFogDensity.value = activeScene.fog.density;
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

  function update(elapsed, dt, windStrength = 1.0) {
    waterMat.uniforms.uTime.value = elapsed;

    for (const b of boats) {
      if (b.mode === 'glide') {
        b.z += b.speed * dt;
        if (b.z > 38) b.z = -38;
        b.group.position.z = b.z;
        b.group.position.x = b.x + Math.sin(elapsed * 0.45) * 0.22;
      }
      b.group.position.y = -0.35 + Math.sin(elapsed * 1.8 + b.phase) * 0.032;
      b.group.rotation.z = Math.sin(elapsed * 1.4 + b.phase) * 0.026;
      b.group.rotation.x = Math.cos(elapsed * 1.1 + b.phase) * 0.015;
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

    for (const w of animatedWillows) {
      w.pivot.rotation.z = Math.sin(elapsed * 1.15 + w.phase) * 0.045 * windStrength;
      w.pivot.rotation.x = Math.cos(elapsed * 0.9 + w.phase) * 0.03 * windStrength;
    }
    for (const bm of animatedBamboos) {
      bm.pivot.rotation.z = Math.sin(elapsed * 1.45 + bm.phase) * 0.035 * windStrength;
      bm.pivot.rotation.x = Math.cos(elapsed * 1.15 + bm.phase) * 0.025 * windStrength;
    }

    forgeLight.intensity = 3.6 + Math.sin(elapsed * 9.3) * 0.55 + Math.cos(elapsed * 15.1) * 0.3;
  }

  function applyAtmosphere({ lanternGlow, windowGlow, wetness, mountainTint, waterColor, sunColor, sunDir }) {
    mats.lantern.emissiveIntensity = lanternGlow;
    mats.lanternHalo.opacity = THREE.MathUtils.clamp(lanternGlow * 0.28, 0.10, 0.78);
    mats.windowLattice.emissiveIntensity = windowGlow;
    for (const light of lanternLights) {
      light.intensity = lanternGlow * 2.0;
    }
    mats.streetStone.roughness = THREE.MathUtils.lerp(0.62, 0.20, wetness);
    mats.roofDouble.roughness = THREE.MathUtils.lerp(0.52, 0.22, wetness);
    mats.bridgeStone.roughness = THREE.MathUtils.lerp(0.60, 0.24, wetness);

    if (waterColor !== undefined) {
      waterMat.uniforms.uWaterColor.value.setHex(waterColor);
    }
    if (sunColor !== undefined) {
      waterMat.uniforms.uSunColor.value.setHex(sunColor);
    }
    if (sunDir) {
      waterMat.uniforms.uSunDir.value.copy(sunDir).normalize();
    }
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
    getGroundHeight,
    isWalkable,
    renderWaterReflection,
    update,
    applyAtmosphere
  };
}
