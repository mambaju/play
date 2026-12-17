import * as THREE from 'three';
import {
  createRoofTileTextures,
  createPlasterWallTexture,
  createBluestoneTextures,
  createAgedWoodTexture,
  createWindowLatticeTextures,
  createLanternTexture,
  createSignboardTexture,
  createBannerTexture,
  createBambooTexture
} from './textures.js';

/**
 * 构建带“举折”凹曲面与飞檐翘角的中式歇山/悬山屋顶
 */
function createCurvedGableRoof(width, depth, ridgeHeight, mats, hasUpturnedCorners = true) {
  const group = new THREE.Group();
  const segsX = 12;
  const segsZ = 10;

  // Build two curved slope meshes (+Z and -Z) with Chinese concave curve (举折) & corner flare (起翘)
  for (const side of [-1, 1]) {
    const geom = new THREE.PlaneGeometry(width, depth * 0.54, segsX, segsZ);
    const pos = geom.attributes.position;

    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i); // -width/2 .. +width/2
      const ly = pos.getY(i); // -depth*0.27 .. +depth*0.27
      // t = 0 at ridge, 1 at outer eave
      const t = (ly / (depth * 0.54)) + 0.5;
      // Concave Chinese roof curve: steeper near ridge, sweeping out near eave
      const curveY = ridgeHeight * Math.pow(1 - t, 1.38);
      // Corner flare (飞檐起翘) near outer eave corners
      const nx = Math.abs(lx) / (width * 0.5);
      const cornerLift = hasUpturnedCorners
        ? Math.pow(nx, 3.0) * Math.pow(t, 2.2) * (0.34 + ridgeHeight * 0.16)
        : 0;

      const worldZ = side * (t * depth * 0.52);
      const worldY = curveY + cornerLift;

      pos.setXYZ(i, lx, worldY, worldZ);
    }
    geom.computeVertexNormals();

    const slopeMesh = new THREE.Mesh(geom, mats.roofDouble);
    slopeMesh.castShadow = true;
    slopeMesh.receiveShadow = true;
    group.add(slopeMesh);
  }

  // Main ridge beam (正脊) with subtle end flare
  const ridgeSegs = 14;
  const ridgeGeom = new THREE.BoxGeometry(width * 0.98, 0.24, 0.26, ridgeSegs, 1, 1);
  const rPos = ridgeGeom.attributes.position;
  for (let i = 0; i < rPos.count; i++) {
    const rx = rPos.getX(i);
    const nx = Math.abs(rx) / (width * 0.49);
    rPos.setY(i, rPos.getY(i) + Math.pow(nx, 3.2) * 0.28);
  }
  ridgeGeom.computeVertexNormals();
  const ridge = new THREE.Mesh(ridgeGeom, mats.ridgeDark);
  ridge.position.y = ridgeHeight + 0.08;
  ridge.castShadow = true;
  group.add(ridge);

  // Ridge finials (鸱吻 / 脊兽)
  for (const sx of [-1, 1]) {
    const finial = new THREE.Mesh(
      new THREE.ConeGeometry(0.18, 0.52, 4),
      mats.ridgeDark
    );
    finial.position.set(sx * width * 0.48, ridgeHeight + 0.44, 0);
    finial.rotation.z = -sx * 0.28;
    finial.rotation.y = Math.PI * 0.25;
    group.add(finial);
  }

  // Gable infill triangles under roof ends
  for (const sx of [-1, 1]) {
    const shape = new THREE.Shape();
    shape.moveTo(-depth * 0.46, 0);
    shape.quadraticCurveTo(0, ridgeHeight * 0.35, 0, ridgeHeight);
    shape.quadraticCurveTo(0, ridgeHeight * 0.35, depth * 0.46, 0);
    shape.closePath();

    const gableGeom = new THREE.ShapeGeometry(shape);
    const gable = new THREE.Mesh(gableGeom, mats.plasterDouble);
    gable.rotation.y = Math.PI * 0.5;
    gable.position.x = sx * (width * 0.44);
    group.add(gable);
  }

  return group;
}

/**
 * 构建四角攒尖飞檐亭顶（用于水榭茶寮与古牌坊亭顶）
 */
function createPavilionRoof(radius, height, sides, mats) {
  const group = new THREE.Group();
  const radialSegs = sides;
  const heightSegs = 10;
  const geom = new THREE.ConeGeometry(radius, height, radialSegs, heightSegs, true);
  const pos = geom.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i); // -height/2 .. +height/2
    const z = pos.getZ(i);
    const t = (height * 0.5 - y) / height; // 0 at apex, 1 at eave
    const flare = Math.pow(t, 1.35);
    const scale = (flare / Math.max(t, 0.001));
    const lift = Math.pow(t, 3.0) * 0.36;
    pos.setXYZ(i, x * scale, (1 - Math.pow(t, 0.82)) * height - height * 0.4 + lift, z * scale);
  }
  geom.computeVertexNormals();

  const mesh = new THREE.Mesh(geom, mats.roofDouble);
  mesh.rotation.y = Math.PI / sides;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

  // Top lotus gourd finial (宝顶)
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), mats.bronze);
  finial.position.y = height * 0.66;
  group.add(finial);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.45, 8), mats.bronze);
  spire.position.y = height * 0.95;
  group.add(spire);

  return group;
}

/**
 * 构建徽派阶梯马头墙（封火墙）
 */
function createHorseHeadWall(depth, baseHeight, tiers, mats) {
  const group = new THREE.Group();
  const wallThick = 0.32;

  for (let i = 0; i < tiers; i++) {
    const tierSpan = depth * (1 - i * 0.24);
    const tierH = baseHeight + i * 0.72;
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(wallThick, tierH, tierSpan),
      mats.plaster
    );
    wall.position.y = tierH * 0.5;
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);

    // Dark tile coping cap + upturned马头角
    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(wallThick + 0.16, 0.14, tierSpan + 0.28),
      mats.ridgeDark
    );
    cap.position.y = tierH + 0.07;
    group.add(cap);

    for (const sz of [-1, 1]) {
      const horn = new THREE.Mesh(
        new THREE.ConeGeometry(0.13, 0.34, 4),
        mats.ridgeDark
      );
      horn.position.set(0, tierH + 0.24, sz * (tierSpan * 0.5 + 0.1));
      horn.rotation.x = sz * 0.42;
      horn.rotation.y = Math.PI * 0.25;
      group.add(horn);
    }
  }
  return group;
}

/**
 * 构建悬挂式朱砂灯笼（含随风摆动锚点）
 */
function createHangingLantern(mats, withPointLight = false) {
  const pivot = new THREE.Group();

  // Cord
  const cord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.015, 0.36, 6),
    mats.ridgeDark
  );
  cord.position.y = -0.18;
  pivot.add(cord);

  // Top & bottom dark wooden caps
  const topCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.21, 0.08, 12),
    mats.darkWood
  );
  topCap.position.y = -0.36;
  pivot.add(topCap);

  // Glowing silk body
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 14, 12),
    mats.lantern
  );
  body.scale.set(0.92, 1.18, 0.92);
  body.position.y = -0.6;
  pivot.add(body);

  const botCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.13, 0.08, 12),
    mats.darkWood
  );
  botCap.position.y = -0.85;
  pivot.add(botCap);

  // Red silk tassel
  const tassel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.01, 0.28, 6),
    mats.cinnabar
  );
  tassel.position.y = -1.01;
  pivot.add(tassel);

  let light = null;
  if (withPointLight) {
    light = new THREE.PointLight(0xff8e3c, 2.2, 11.5, 1.8);
    light.position.set(0, -0.62, 0);
    pivot.add(light);
  }

  return { pivot, light, body };
}

/**
 * 构建乌篷船
 */
function createWupengBoat(mats, withLight = false) {
  const boat = new THREE.Group();

  // Hull bottom & tapered bow/stern
  const hullShape = new THREE.Shape();
  hullShape.moveTo(0, -2.5);
  hullShape.quadraticCurveTo(0.78, -1.1, 0.78, 0);
  hullShape.quadraticCurveTo(0.78, 1.1, 0, 2.5);
  hullShape.quadraticCurveTo(-0.78, 1.1, -0.78, 0);
  hullShape.quadraticCurveTo(-0.78, -1.1, 0, -2.5);

  const extrude = new THREE.ExtrudeGeometry(hullShape, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.08,
    bevelSegments: 2
  });
  extrude.rotateX(Math.PI * 0.5);
  const hull = new THREE.Mesh(extrude, mats.darkWood);
  hull.position.y = 0.28;
  hull.castShadow = true;
  hull.receiveShadow = true;
  boat.add(hull);

  // Woven arched black mat awning (乌篷)
  const canopyGeom = new THREE.CylinderGeometry(0.68, 0.68, 2.1, 14, 1, false, 0, Math.PI);
  canopyGeom.rotateZ(Math.PI * 0.5);
  canopyGeom.rotateY(Math.PI * 0.5);
  const canopy = new THREE.Mesh(canopyGeom, mats.wovenCanopy);
  canopy.position.set(0, 0.32, -0.05);
  canopy.scale.set(1, 0.92, 1);
  canopy.castShadow = true;
  boat.add(canopy);

  // Wooden oar
  const oar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.04, 2.4, 6),
    mats.wood
  );
  oar.position.set(0.55, 0.36, -1.5);
  oar.rotation.x = 0.32;
  oar.rotation.z = -0.25;
  boat.add(oar);

  // Bow lantern pole + small lantern
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.03, 1.05, 6),
    mats.darkWood
  );
  pole.position.set(0, 0.72, 1.95);
  pole.rotation.x = 0.22;
  boat.add(pole);

  const lanternData = createHangingLantern(mats, withLight);
  lanternData.pivot.scale.setScalar(0.62);
  lanternData.pivot.position.set(0, 1.22, 2.08);
  boat.add(lanternData.pivot);

  return { boat, lanternData };
}

/**
 * 构建烟雨江南古镇全部 3D 场景、碰撞障碍物、地面高度场与可交互地标
 */
export function buildJianghuTown(scene) {
  const root = new THREE.Group();
  scene.add(root);

  // Textures
  const roofTex = createRoofTileTextures();
  const plasterTex = createPlasterWallTexture();
  const stoneTex = createBluestoneTextures();
  const woodTex = createAgedWoodTexture('#462f21');
  const darkWoodTex = createAgedWoodTexture('#291a12');
  const winTex = createWindowLatticeTextures();
  const lanternTex = createLanternTexture('江湖');
  const bambooTex = createBambooTexture();

  // Street bluestone tiling
  const streetStoneMap = stoneTex.map.clone();
  streetStoneMap.needsUpdate = true;
  streetStoneMap.repeat.set(8, 28);
  const streetRoughMap = stoneTex.roughnessMap.clone();
  streetRoughMap.needsUpdate = true;
  streetRoughMap.repeat.set(8, 28);

  const mats = {
    roof: new THREE.MeshStandardMaterial({
      map: roofTex.map,
      bumpMap: roofTex.bumpMap,
      bumpScale: 0.06,
      roughness: 0.34,
      metalness: 0.08
    }),
    roofDouble: new THREE.MeshStandardMaterial({
      map: roofTex.map,
      bumpMap: roofTex.bumpMap,
      bumpScale: 0.06,
      roughness: 0.34,
      metalness: 0.08,
      side: THREE.DoubleSide
    }),
    ridgeDark: new THREE.MeshStandardMaterial({
      color: 0x1e252b,
      roughness: 0.42,
      metalness: 0.12
    }),
    plaster: new THREE.MeshStandardMaterial({
      map: plasterTex,
      roughness: 0.76,
      metalness: 0.02
    }),
    plasterDouble: new THREE.MeshStandardMaterial({
      map: plasterTex,
      roughness: 0.76,
      metalness: 0.02,
      side: THREE.DoubleSide
    }),
    streetStone: new THREE.MeshStandardMaterial({
      map: streetStoneMap,
      roughnessMap: streetRoughMap,
      roughness: 0.42,
      metalness: 0.1
    }),
    bridgeStone: new THREE.MeshStandardMaterial({
      map: stoneTex.map,
      roughnessMap: stoneTex.roughnessMap,
      roughness: 0.48,
      metalness: 0.08
    }),
    mossBank: new THREE.MeshStandardMaterial({
      color: 0x35433b,
      roughness: 0.85
    }),
    wood: new THREE.MeshStandardMaterial({
      map: woodTex,
      roughness: 0.58,
      metalness: 0.04
    }),
    darkWood: new THREE.MeshStandardMaterial({
      map: darkWoodTex,
      roughness: 0.52,
      metalness: 0.06
    }),
    wovenCanopy: new THREE.MeshStandardMaterial({
      color: 0x1d1c1a,
      roughness: 0.88,
      side: THREE.DoubleSide
    }),
    windowLattice: new THREE.MeshStandardMaterial({
      map: winTex.map,
      emissiveMap: winTex.emissiveMap,
      emissive: new THREE.Color(0xff9e3d),
      emissiveIntensity: 0.45,
      roughness: 0.5
    }),
    lantern: new THREE.MeshStandardMaterial({
      map: lanternTex,
      emissive: new THREE.Color(0xff6f24),
      emissiveIntensity: 1.35,
      roughness: 0.35
    }),
    cinnabar: new THREE.MeshStandardMaterial({
      color: 0xa6261e,
      roughness: 0.55
    }),
    bronze: new THREE.MeshStandardMaterial({
      color: 0x997943,
      roughness: 0.35,
      metalness: 0.65
    }),
    bamboo: new THREE.MeshStandardMaterial({
      map: bambooTex,
      roughness: 0.44
    }),
    foliageWillow: new THREE.MeshStandardMaterial({
      color: 0x3f6148,
      roughness: 0.72,
      side: THREE.DoubleSide
    }),
    foliageBamboo: new THREE.MeshStandardMaterial({
      color: 0x36593f,
      roughness: 0.65,
      side: THREE.DoubleSide
    }),
    water: new THREE.MeshStandardMaterial({
      color: 0x243c3f,
      roughness: 0.13,
      metalness: 0.38,
      transparent: true,
      opacity: 0.91
    }),
    forgeEmber: new THREE.MeshStandardMaterial({
      color: 0x3a1208,
      emissive: new THREE.Color(0xff4d12),
      emissiveIntensity: 2.2,
      roughness: 0.6
    }),
    steelBlade: new THREE.MeshStandardMaterial({
      color: 0xd6e0e6,
      roughness: 0.18,
      metalness: 0.88
    })
  };

  const animatedLanterns = [];
  const lanternLights = [];
  const animatedBanners = [];
  const animatedWillows = [];
  const animatedBamboos = [];
  const boats = [];
  const obstacles = []; // { minX, maxX, minZ, maxZ }
  const landmarks = []; // interactive clickable spots

  function addObstacle(cx, cz, halfW, halfD) {
    obstacles.push({
      minX: cx - halfW,
      maxX: cx + halfW,
      minZ: cz - halfD,
      maxZ: cz + halfD
    });
  }

  function registerLantern(x, y, z, parent = root, withLight = false, scale = 1) {
    const l = createHangingLantern(mats, withLight);
    l.pivot.position.set(x, y, z);
    l.pivot.scale.setScalar(scale);
    parent.add(l.pivot);
    animatedLanterns.push({
      pivot: l.pivot,
      phase: x * 0.7 + z * 0.5
    });
    if (l.light) lanternLights.push(l.light);
    return l;
  }

  // =========================================================================
  // 1. 烟波河道、青石长街与两岸驳岸
  // =========================================================================
  const waterGeom = new THREE.PlaneGeometry(11.4, 140, 28, 90);
  waterGeom.rotateX(-Math.PI * 0.5);
  const waterMesh = new THREE.Mesh(waterGeom, mats.water);
  waterMesh.position.set(0, -0.36, 0);
  waterMesh.receiveShadow = true;
  root.add(waterMesh);

  // Riverbed underneath
  const bed = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 140),
    new THREE.MeshStandardMaterial({ color: 0x132022, roughness: 1 })
  );
  bed.rotation.x = -Math.PI * 0.5;
  bed.position.y = -1.35;
  root.add(bed);

  // West & East bluestone streets + outer moss ground
  for (const side of [-1, 1]) {
    // Bluestone promenade along canal
    const street = new THREE.Mesh(
      new THREE.BoxGeometry(17.5, 1.2, 92),
      mats.streetStone
    );
    street.position.set(side * 14.0, -0.6, 0);
    street.receiveShadow = true;
    root.add(street);

    // Canal stone embankment wall (青石驳岸压顶)
    const curb = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 1.32, 92),
      mats.bridgeStone
    );
    curb.position.set(side * 5.25, -0.58, 0);
    curb.receiveShadow = true;
    curb.castShadow = true;
    root.add(curb);

    // Outer grassy/mossy foothills floor
    const outerGround = new THREE.Mesh(
      new THREE.PlaneGeometry(90, 160),
      mats.mossBank
    );
    outerGround.rotation.x = -Math.PI * 0.5;
    outerGround.position.set(side * 66, -0.04, 0);
    outerGround.receiveShadow = true;
    root.add(outerGround);

    // Wooden riverside bollards & stone lantern posts along promenade
    for (let z = -28; z <= 28; z += 8) {
      if (Math.abs(z) < 4) continue; // clear bridge approaches
      const post = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.65, 0.28),
        mats.bridgeStone
      );
      post.position.set(side * 5.32, 0.32, z);
      post.castShadow = true;
      root.add(post);
    }
  }

  // Stone water-dock steps (东西两处埠头水阶)
  const dockConfigs = [
    { x: -4.8, z: 15.5, dir: 1 },
    { x: 4.8, z: -3.5, dir: -1 }
  ];
  for (const d of dockConfigs) {
    for (let s = 0; s < 4; s++) {
      const step = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.22, 3.2),
        mats.bridgeStone
      );
      step.position.set(d.x + d.dir * s * 0.35, -0.08 - s * 0.12, d.z);
      step.receiveShadow = true;
      root.add(step);
    }
    // Tall dock wooden lantern post
    const lPost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.11, 3.3, 8),
      mats.darkWood
    );
    lPost.position.set(d.x - d.dir * 0.85, 1.65, d.z + 1.9);
    lPost.castShadow = true;
    root.add(lPost);
    const arm = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 0.1, 0.1),
      mats.darkWood
    );
    arm.position.set(d.x - d.dir * 0.48, 3.2, d.z + 1.9);
    root.add(arm);
    registerLantern(d.x - d.dir * 0.12, 3.15, d.z + 1.9, root, true, 0.95);
  }

  // =========================================================================
  // 2. 烟波石拱桥 (Central Jiangnan Single-Arch Stone Bridge)
  // =========================================================================
  const bridgeGroup = new THREE.Group();
  root.add(bridgeGroup);

  const bridgeHalfSpan = 7.1;
  const bridgeCrownY = 1.92;
  const bridgeWidth = 4.2;

  function bridgeDeckY(x) {
    const u = THREE.MathUtils.clamp(Math.abs(x) / bridgeHalfSpan, 0, 1);
    return bridgeCrownY * Math.pow(Math.cos(u * Math.PI * 0.5), 1.15);
  }

  // Stepped stone segments across the arch
  const segCount = 26;
  for (let i = 0; i < segCount; i++) {
    const x0 = -bridgeHalfSpan + (i / segCount) * (bridgeHalfSpan * 2);
    const x1 = -bridgeHalfSpan + ((i + 1) / segCount) * (bridgeHalfSpan * 2);
    const xm = (x0 + x1) * 0.5;
    const ym = bridgeDeckY(xm);
    // Arch vault bottom thickness
    const archInnerR = 4.55;
    const underY = Math.abs(xm) < archInnerR
      ? -0.35 + Math.sqrt(Math.max(0, archInnerR * archInnerR - xm * xm)) * 0.44
      : -0.5;
    const segH = Math.max(0.36, ym - underY + 0.18);

    const slab = new THREE.Mesh(
      new THREE.BoxGeometry((bridgeHalfSpan * 2) / segCount + 0.06, segH, bridgeWidth),
      mats.bridgeStone
    );
    slab.position.set(xm, ym - segH * 0.5 + 0.04, 0);
    slab.castShadow = true;
    slab.receiveShadow = true;
    bridgeGroup.add(slab);

    // Parapet balustrades on both Z sides
    for (const sz of [-1, 1]) {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry((bridgeHalfSpan * 2) / segCount + 0.05, 0.58, 0.24),
        mats.bridgeStone
      );
      rail.position.set(xm, ym + 0.31, sz * (bridgeWidth * 0.5 - 0.14));
      rail.castShadow = true;
      bridgeGroup.add(rail);
    }
  }

  // Carved stone bridge posts (望柱) + bridge lanterns at crown
  for (const px of [-6.8, -3.6, 0, 3.6, 6.8]) {
    const py = bridgeDeckY(px);
    for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(
        new THREE.BoxGeometry(0.34, 0.92, 0.34),
        mats.bridgeStone
      );
      post.position.set(px, py + 0.46, sz * (bridgeWidth * 0.5 - 0.14));
      post.castShadow = true;
      bridgeGroup.add(post);

      const lotusCap = new THREE.Mesh(
        new THREE.SphereGeometry(0.2, 10, 8),
        mats.bridgeStone
      );
      lotusCap.position.set(px, py + 0.98, sz * (bridgeWidth * 0.5 - 0.14));
      bridgeGroup.add(lotusCap);
    }
  }

  // Crown wooden lantern poles on bridge
  for (const sz of [-1, 1]) {
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.08, 2.5, 8),
      mats.darkWood
    );
    pole.position.set(0, bridgeCrownY + 1.25, sz * (bridgeWidth * 0.5 - 0.14));
    bridgeGroup.add(pole);
    const arm = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.1, 0.7),
      mats.darkWood
    );
    arm.position.set(0, bridgeCrownY + 2.45, sz * (bridgeWidth * 0.5 - 0.42));
    bridgeGroup.add(arm);
    registerLantern(0, bridgeCrownY + 2.4, sz * (bridgeWidth * 0.5 - 0.68), bridgeGroup, sz === 1, 0.85);
  }

  landmarks.push({
    id: 'bridge',
    name: '烟波石桥',
    subtitle: '古镇中枢 · 一桥飞架烟水间',
    lore: '青石单孔拱桥横跨烟波河，历经百年风雨，石阶已被江湖过客的木屐与铁靴磨得温润如玉。凭栏远眺，两岸酒旗茶烟尽收眼底。',
    position: new THREE.Vector3(0, bridgeCrownY + 0.8, 0),
    cameraPos: new THREE.Vector3(9.5, 5.2, 10.5),
    cameraTarget: new THREE.Vector3(0, 1.8, 0)
  });

  // =========================================================================
  // 3. 西岸主建筑：听雨酒楼 (Two-Story Cantilevered Waterside Tavern)
  // =========================================================================
  const tavern = new THREE.Group();
  tavern.position.set(-13.6, 0, -10.5);
  root.add(tavern);
  addObstacle(-13.6, -10.5, 4.6, 5.2);

  // Stone plinth foundation
  const tavernBase = new THREE.Mesh(
    new THREE.BoxGeometry(8.6, 0.42, 9.8),
    mats.bridgeStone
  );
  tavernBase.position.y = 0.21;
  tavernBase.receiveShadow = true;
  tavern.add(tavernBase);

  // 1st floor body
  const tavernF1 = new THREE.Mesh(
    new THREE.BoxGeometry(7.6, 3.3, 8.8),
    mats.plaster
  );
  tavernF1.position.y = 2.05;
  tavernF1.castShadow = true;
  tavernF1.receiveShadow = true;
  tavern.add(tavernF1);

  // Front open wooden colonnade facing canal (+X)
  for (let z = -3.8; z <= 3.8; z += 1.9) {
    const col = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.17, 3.4, 10),
      mats.darkWood
    );
    col.position.set(4.5, 2.05, z);
    col.castShadow = true;
    tavern.add(col);
  }

  // 1st floor glowing lattice windows & open tavern doorway
  for (const wz of [-2.7, 2.7]) {
    const win = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 1.65, 1.65),
      mats.windowLattice
    );
    win.position.set(3.82, 2.15, wz);
    tavern.add(win);
  }
  const doorway = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 2.35, 2.0),
    mats.windowLattice
  );
  doorway.position.set(3.82, 1.6, 0);
  tavern.add(doorway);

  // Lower skirt eave roof (腰檐)
  const skirtRoof = createCurvedGableRoof(10.2, 10.6, 1.15, mats, true);
  skirtRoof.rotation.y = Math.PI * 0.5;
  skirtRoof.position.set(0.55, 3.55, 0);
  tavern.add(skirtRoof);

  // 2nd floor recessed pavilion + cantilevered riverside balcony (临河美人靠)
  const tavernF2 = new THREE.Mesh(
    new THREE.BoxGeometry(6.4, 2.85, 7.6),
    mats.plaster
  );
  tavernF2.position.set(-0.1, 5.1, 0);
  tavernF2.castShadow = true;
  tavern.add(tavernF2);

  // Balcony deck jutting toward river (+X)
  const balconyDeck = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 0.2, 7.8),
    mats.wood
  );
  balconyDeck.position.set(3.8, 3.85, 0);
  balconyDeck.castShadow = true;
  tavern.add(balconyDeck);

  // Balcony wooden railing (美人靠栏杆) & 2nd floor columns
  const frontRail = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.86, 7.8),
    mats.darkWood
  );
  frontRail.position.set(4.92, 4.35, 0);
  tavern.add(frontRail);

  for (let z = -3.6; z <= 3.6; z += 2.4) {
    const col2 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.14, 2.75, 10),
      mats.darkWood
    );
    col2.position.set(4.85, 5.2, z);
    col2.castShadow = true;
    tavern.add(col2);
  }

  for (const wz of [-2.2, 0, 2.2]) {
    const win2 = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, 1.65, 1.55),
      mats.windowLattice
    );
    win2.position.set(3.12, 5.15, wz);
    tavern.add(win2);
  }

  // Grand upper flying-eave roof (重檐主顶)
  const tavernMainRoof = createCurvedGableRoof(10.8, 9.8, 2.25, mats, true);
  tavernMainRoof.rotation.y = Math.PI * 0.5;
  tavernMainRoof.position.set(0.65, 6.45, 0);
  tavern.add(tavernMainRoof);

  // Plaque 「听雨酒楼」
  const tavernSignMat = new THREE.MeshStandardMaterial({
    map: createSignboardTexture('听雨酒楼', { seal: '佳酿' }),
    roughness: 0.35
  });
  const tavernSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.85, 2.75),
    tavernSignMat
  );
  tavernSign.position.set(4.62, 3.45, 0);
  tavern.add(tavernSign);

  // Hanging red lanterns along tavern eaves
  registerLantern(4.95, 3.45, -3.2, tavern, true, 1.0);
  registerLantern(4.95, 3.45, 3.2, tavern, true, 1.0);
  registerLantern(5.2, 6.38, -2.5, tavern, false, 0.92);
  registerLantern(5.2, 6.38, 2.5, tavern, false, 0.92);

  // Outdoor tavern tables, benches, and stacked Shaoxing wine jars (女儿红酒坛)
  for (const tz of [-3.2, 3.4]) {
    const tbl = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.72, 1.25), mats.wood);
    tbl.position.set(6.2, 0.36, tz);
    tbl.castShadow = true;
    tavern.add(tbl);
    for (const bz of [-0.82, 0.82]) {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.42, 0.3), mats.darkWood);
      bench.position.set(6.2, 0.21, tz + bz);
      tavern.add(bench);
    }
  }
  for (const [jx, jy, jz] of [
    [4.4, 0.68, -4.3],
    [4.95, 0.68, -4.1],
    [4.65, 0.68, -3.65],
    [4.68, 1.22, -4.0]
  ]) {
    const jar = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), mats.darkWood);
    jar.scale.set(1, 1.18, 1);
    jar.position.set(jx, jy, jz);
    tavern.add(jar);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.09, 10), mats.cinnabar);
    lid.position.set(jx, jy + 0.36, jz);
    tavern.add(lid);
  }

  // Tall bamboo pole + fluttering 「酒」 banner flag!
  const flagPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.08, 6.2, 8),
    mats.bamboo
  );
  flagPole.position.set(6.6, 3.1, 4.9);
  flagPole.castShadow = true;
  tavern.add(flagPole);

  const flagArm = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 1.5, 6),
    mats.bamboo
  );
  flagArm.rotation.z = Math.PI * 0.5;
  flagArm.position.set(7.25, 5.95, 4.9);
  tavern.add(flagArm);

  const wineBannerGeom = new THREE.PlaneGeometry(1.18, 2.35, 8, 14);
  const wineBannerMat = new THREE.MeshStandardMaterial({
    map: createBannerTexture('酒', '#e4d6bb', '#1d1815'),
    roughness: 0.78,
    side: THREE.DoubleSide
  });
  const wineBanner = new THREE.Mesh(wineBannerGeom, wineBannerMat);
  wineBanner.position.set(7.32, 4.7, 4.9);
  wineBanner.castShadow = true;
  tavern.add(wineBanner);
  animatedBanners.push({
    mesh: wineBanner,
    basePos: wineBannerGeom.attributes.position.array.slice(),
    phase: 0.3
  });

  landmarks.push({
    id: 'tavern',
    name: '听雨酒楼',
    subtitle: '临江重檐 · 江湖侠客歇脚处',
    lore: '“一壶女儿红，半夜听雨声。”酒楼二层挑出河面，南北往来的刀客剑侠皆爱在此凭栏饮酒，探听武林秘闻。',
    position: new THREE.Vector3(-8.5, 3.6, -10.5),
    cameraPos: new THREE.Vector3(-1.5, 5.8, -3.5),
    cameraTarget: new THREE.Vector3(-11.5, 3.5, -10.5)
  });

  // =========================================================================
  // 4. 西岸南段：欧阳铁剑铺 (Swordsmith Forge with Huizhou Horse-Head Walls)
  // =========================================================================
  const smithy = new THREE.Group();
  smithy.position.set(-14.6, 0, 10.5);
  root.add(smithy);
  addObstacle(-14.6, 10.5, 4.2, 4.2);

  const smithyBody = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 3.6, 7.2),
    mats.plaster
  );
  smithyBody.position.y = 1.8;
  smithyBody.castShadow = true;
  smithyBody.receiveShadow = true;
  smithy.add(smithyBody);

  const smithyRoof = createCurvedGableRoof(8.4, 7.8, 1.75, mats, true);
  smithyRoof.rotation.y = Math.PI * 0.5;
  smithyRoof.position.y = 3.55;
  smithy.add(smithyRoof);

  // Huizhou stepped horse-head fire walls (马头墙) on North & South ends
  for (const sz of [-1, 1]) {
    const hhw = createHorseHeadWall(7.0, 3.9, 3, mats);
    hhw.rotation.y = Math.PI * 0.5;
    hhw.position.set(0, 0, sz * 3.68);
    smithy.add(hhw);
  }

  // Open forge porch facing street (+X)
  const porchRoof = createCurvedGableRoof(5.8, 3.2, 0.65, mats, false);
  porchRoof.rotation.y = Math.PI * 0.5;
  porchRoof.position.set(4.5, 2.75, 0);
  smithy.add(porchRoof);
  for (const pz of [-2.4, 2.4]) {
    const pCol = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, 2.8, 8), mats.darkWood);
    pCol.position.set(5.6, 1.4, pz);
    pCol.castShadow = true;
    smithy.add(pCol);
  }

  // Plaque 「欧阳铁剑铺」
  const smithySign = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.72, 2.6),
    new THREE.MeshStandardMaterial({
      map: createSignboardTexture('欧阳铁剑铺', { seal: '神兵' }),
      roughness: 0.4
    })
  );
  smithySign.position.set(3.48, 3.1, 0);
  smithy.add(smithySign);

  // Glowing Sword Forge Furnace (铸剑炉) + Iron Anvil + Weapon Rack
  const furnace = new THREE.Mesh(
    new THREE.BoxGeometry(1.35, 1.15, 1.5),
    mats.bridgeStone
  );
  furnace.position.set(4.3, 0.58, -1.35);
  furnace.castShadow = true;
  smithy.add(furnace);

  const embers = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.5, 0.22, 12),
    mats.forgeEmber
  );
  embers.position.set(4.3, 1.2, -1.35);
  smithy.add(embers);

  const forgeLight = new THREE.PointLight(0xff5218, 3.2, 9.5, 1.8);
  forgeLight.position.set(4.5, 1.65, -1.35);
  smithy.add(forgeLight);

  // Anvil
  const anvil = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.62, 0.9), mats.ridgeDark);
  anvil.position.set(5.1, 0.31, 0.2);
  smithy.add(anvil);

  // Wuxia Sword Rack (剑架与寒光宝剑)
  const rack = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.35, 1.65), mats.darkWood);
  rack.position.set(4.7, 0.68, 1.75);
  smithy.add(rack);
  for (let s = -0.5; s <= 0.5; s += 0.33) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.28, 0.11), mats.steelBlade);
    blade.position.set(4.85, 0.95, 1.75 + s);
    blade.rotation.z = -0.15;
    smithy.add(blade);
    const hilt = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.28, 0.26), mats.bronze);
    hilt.position.set(4.95, 1.56, 1.75 + s);
    hilt.rotation.z = -0.15;
    smithy.add(hilt);
  }

  landmarks.push({
    id: 'smithy',
    name: '欧阳铁剑铺',
    subtitle: '炉火纯青 · 铸尽天下寒铁刃',
    lore: '炉中炭火昼夜不熄，雨滴落在炙热铁砧上腾起白雾。铺中陈列着数柄青锋长剑，据说掌炉欧阳铁曾为名剑山庄铸剑。',
    position: new THREE.Vector3(-9.5, 1.8, 10.5),
    cameraPos: new THREE.Vector3(-4.2, 3.6, 14.5),
    cameraTarget: new THREE.Vector3(-12.0, 1.8, 10.5)
  });

  // =========================================================================
  // 5. 东岸临水：烟波茶寮 (Hexagonal Waterside Tea Pavilion & Lotus Pond)
  // =========================================================================
  const teaPavilion = new THREE.Group();
  teaPavilion.position.set(7.4, 0, -11.5);
  root.add(teaPavilion);
  addObstacle(7.4, -11.5, 2.7, 2.7);

  // Wooden stilted platform extending over canal edge (临水吊脚木台)
  const teaDeck = new THREE.Mesh(
    new THREE.CylinderGeometry(3.35, 3.35, 0.34, 6),
    mats.wood
  );
  teaDeck.position.y = 0.22;
  teaDeck.receiveShadow = true;
  teaDeck.castShadow = true;
  teaPavilion.add(teaDeck);

  // Supporting wooden pilings into the water
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const px = Math.cos(ang) * 2.85;
    const pz = Math.sin(ang) * 2.85;

    const piling = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.16, 1.5, 8),
      mats.darkWood
    );
    piling.position.set(px, -0.65, pz);
    teaPavilion.add(piling);

    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.15, 3.0, 10),
      mats.darkWood
    );
    pillar.position.set(px, 1.85, pz);
    pillar.castShadow = true;
    teaPavilion.add(pillar);

    // Low wooden balustrade benches (美人靠) on 4 sides, leaving east entrance open
    if (i !== 0 && i !== 5) {
      const nextAng = ((i + 1) / 6) * Math.PI * 2 + Math.PI / 6;
      const mx = (px + Math.cos(nextAng) * 2.85) * 0.5;
      const mz = (pz + Math.sin(nextAng) * 2.85) * 0.5;
      const rail = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.65, 0.16), mats.darkWood);
      rail.position.set(mx, 0.72, mz);
      rail.lookAt(0, 0.72, 0);
      teaPavilion.add(rail);
    }
  }

  // Hexagonal upturned pavilion roof (六角攒尖飞檐顶)
  const pavRoof = createPavilionRoof(4.35, 2.35, 6, mats);
  pavRoof.position.y = 4.15;
  teaPavilion.add(pavRoof);

  // Plaque 「烟波茶寮」
  const teaSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.58, 2.1),
    new THREE.MeshStandardMaterial({
      map: createSignboardTexture('烟波茶寮', { seal: '清茗' }),
      roughness: 0.4
    })
  );
  teaSign.position.set(-2.55, 3.05, 0);
  teaPavilion.add(teaSign);

  registerLantern(-2.85, 3.15, -1.5, teaPavilion, true, 0.85);
  registerLantern(-2.85, 3.15, 1.5, teaPavilion, false, 0.85);

  // Stone Guqin & Celadon Tea Table inside pavilion
  const stoneTable = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 0.72, 0.72, 12),
    mats.bridgeStone
  );
  stoneTable.position.y = 0.75;
  teaPavilion.add(stoneTable);

  // Guqin zither (古琴) + teapot on table
  const guqin = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.07, 1.22), mats.darkWood);
  guqin.position.set(-0.18, 1.15, 0);
  teaPavilion.add(guqin);
  const teapot = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshStandardMaterial({
    color: 0x8fb5a3,
    roughness: 0.25
  }));
  teapot.position.set(0.34, 1.2, 0.2);
  teaPavilion.add(teapot);

  // Floating Lotus Leaves & Pink Lotus Blossoms on the river around the Tea Pavilion
  const lotusMat = new THREE.MeshStandardMaterial({ color: 0x2f573b, roughness: 0.65, side: THREE.DoubleSide });
  const petalMat = new THREE.MeshStandardMaterial({
    color: 0xe89eb0,
    emissive: new THREE.Color(0x4a1826),
    emissiveIntensity: 0.25,
    roughness: 0.5
  });
  for (let i = 0; i < 18; i++) {
    const lx = 2.4 + (Math.sin(i * 7.3) * 0.5 + 0.5) * 2.5;
    const lz = -16.5 + i * 0.62 + Math.cos(i * 3.1) * 0.4;
    const r = 0.26 + (i % 4) * 0.08;
    const leaf = new THREE.Mesh(new THREE.CircleGeometry(r, 12, 0, Math.PI * 1.88), lotusMat);
    leaf.rotation.x = -Math.PI * 0.5;
    leaf.rotation.z = i * 1.1;
    leaf.position.set(lx, -0.33, lz);
    root.add(leaf);

    if (i % 4 === 1) {
      const flower = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.22, 7), petalMat);
      flower.rotation.x = Math.PI;
      flower.position.set(lx + 0.05, -0.22, lz);
      root.add(flower);
    }
  }

  landmarks.push({
    id: 'teahouse',
    name: '烟波茶寮',
    subtitle: '六角水榭 · 荷风琴韵煮新茶',
    lore: '水榭半悬河面，脚下碧荷田田。雨天常有青衫书生在此抚琴烹茶，琴音伴着淅沥雨声回荡在烟波桥畔。',
    position: new THREE.Vector3(7.4, 2.0, -11.5),
    cameraPos: new THREE.Vector3(0.8, 3.8, -5.2),
    cameraTarget: new THREE.Vector3(7.4, 1.8, -11.5)
  });

  // =========================================================================
  // 6. 东岸药庐、书院与南北徽派民居群 + 青云古牌坊
  // =========================================================================
  function createHuizhouHouse({ x, z, w, d, h, rotY = 0, signText = '', bannerChar = '' }) {
    const house = new THREE.Group();
    house.position.set(x, 0, z);
    house.rotation.y = rotY;
    root.add(house);
    addObstacle(x, z, w * 0.52, d * 0.52);

    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats.plaster);
    body.position.y = h * 0.5;
    body.castShadow = true;
    body.receiveShadow = true;
    house.add(body);

    const roof = createCurvedGableRoof(w + 1.5, d + 1.1, 1.65, mats, true);
    roof.rotation.y = Math.PI * 0.5;
    roof.position.y = h - 0.05;
    house.add(roof);

    for (const sz of [-1, 1]) {
      const hhw = createHorseHeadWall(d * 0.96, h + 0.35, 2, mats);
      hhw.rotation.y = Math.PI * 0.5;
      hhw.position.set(0, 0, sz * (d * 0.5 + 0.08));
      house.add(hhw);
    }

    // Glowing lattice windows on front (+X local)
    for (const wz of [-d * 0.25, d * 0.25]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.45, 1.4), mats.windowLattice);
      win.position.set(w * 0.5 + 0.02, h * 0.54, wz);
      house.add(win);
    }

    const door = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.15, 1.45), mats.darkWood);
    door.position.set(w * 0.5 + 0.02, 1.08, 0);
    house.add(door);

    if (signText) {
      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.65, 2.3),
        new THREE.MeshStandardMaterial({
          map: createSignboardTexture(signText, { seal: '仁心' }),
          roughness: 0.4
        })
      );
      sign.position.set(w * 0.5 + 0.12, h - 0.55, 0);
      house.add(sign);
    }

    registerLantern(w * 0.5 + 0.55, h - 0.35, -1.6, house, false, 0.85);
    registerLantern(w * 0.5 + 0.55, h - 0.35, 1.6, house, true, 0.85);

    if (bannerChar) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 4.8, 6), mats.bamboo);
      pole.position.set(w * 0.5 + 1.3, 2.4, d * 0.42);
      house.add(pole);
      const bGeom = new THREE.PlaneGeometry(0.95, 1.9, 6, 12);
      const bMesh = new THREE.Mesh(
        bGeom,
        new THREE.MeshStandardMaterial({
          map: createBannerTexture(bannerChar, '#dce2d5', '#1d2b22'),
          roughness: 0.8,
          side: THREE.DoubleSide
        })
      );
      bMesh.position.set(w * 0.5 + 1.82, 3.6, d * 0.42);
      house.add(bMesh);
      animatedBanners.push({
        mesh: bMesh,
        basePos: bGeom.attributes.position.array.slice(),
        phase: x + z
      });
    }

    return house;
  }

  // East Bank: 济世药庐 (Apothecary)
  createHuizhouHouse({
    x: 15.2,
    z: 6.8,
    w: 6.4,
    d: 7.4,
    h: 3.7,
    rotY: Math.PI,
    signText: '济世药庐',
    bannerChar: '药'
  });

  // East Bank North: 临江书院
  createHuizhouHouse({
    x: 15.6,
    z: -22.5,
    w: 6.8,
    d: 8.2,
    h: 3.9,
    rotY: Math.PI,
    signText: '临江书院'
  });

  // West Bank North & South Courtyard residences
  createHuizhouHouse({
    x: -15.0,
    z: -23.5,
    w: 6.4,
    d: 7.2,
    h: 3.8,
    rotY: 0,
    signText: '云水客栈',
    bannerChar: '客'
  });

  createHuizhouHouse({
    x: -15.2,
    z: 22.0,
    w: 6.2,
    d: 6.6,
    h: 3.5,
    rotY: 0
  });

  // =========================================================================
  // 7. 翠竹练剑坪 (Bamboo Sword-Practice Court on South-East Bank)
  // =========================================================================
  const swordCourt = new THREE.Group();
  swordCourt.position.set(14.5, 0, 20.5);
  root.add(swordCourt);

  const courtDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(4.8, 5.0, 0.22, 28),
    mats.bridgeStone
  );
  courtDisc.position.y = 0.11;
  courtDisc.receiveShadow = true;
  swordCourt.add(courtDisc);

  const innerRing = new THREE.Mesh(
    new THREE.RingGeometry(3.2, 3.45, 32),
    mats.ridgeDark
  );
  innerRing.rotation.x = -Math.PI * 0.5;
  innerRing.position.y = 0.23;
  swordCourt.add(innerRing);

  // Stone lantern pedestals around sword court
  for (const ang of [0.5, 2.6, 3.8, 5.6]) {
    const sx = Math.cos(ang) * 4.4;
    const sz = Math.sin(ang) * 4.4;
    const ped = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.25, 0.42), mats.bridgeStone);
    ped.position.set(sx, 0.62, sz);
    ped.castShadow = true;
    swordCourt.add(ped);
    const lanternBox = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.48, 0.46), mats.windowLattice);
    lanternBox.position.set(sx, 1.48, sz);
    swordCourt.add(lanternBox);
    const cap = createPavilionRoof(0.55, 0.42, 4, mats);
    cap.position.set(sx, 1.9, sz);
    swordCourt.add(cap);
  }

  landmarks.push({
    id: 'bamboo_court',
    name: '翠竹剑坪',
    subtitle: '竹影婆娑 · 听风辨位试剑处',
    lore: '幽篁深处的青石剑坪，雨打竹叶沙沙作响。江湖剑客常于此处闭目听雨练剑，借落叶与水滴磨砺剑意。',
    position: new THREE.Vector3(14.5, 1.4, 20.5),
    cameraPos: new THREE.Vector3(7.5, 4.4, 15.2),
    cameraTarget: new THREE.Vector3(14.5, 1.5, 20.5)
  });

  // =========================================================================
  // 8. 青云古牌坊 (Grand Stone Memorial Archway at South Promenade Entrance)
  // =========================================================================
  const paifang = new THREE.Group();
  paifang.position.set(-8.8, 0, 29.0);
  root.add(paifang);

  for (const px of [-3.3, -1.35, 1.35, 3.3]) {
    const isInner = Math.abs(px) < 2;
    const ph = isInner ? 5.6 : 4.5;
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.38, ph, 0.38), mats.bridgeStone);
    pillar.position.set(px, ph * 0.5, 0);
    pillar.castShadow = true;
    paifang.add(pillar);

    // Drum stone base (抱鼓石)
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.65, 0.85), mats.bridgeStone);
    base.position.set(px, 0.32, 0);
    paifang.add(base);
    addObstacle(-8.8 + px, 29.0, 0.42, 0.5);
  }

  // Crossbeams + inscribed tablet 「烟雨古镇」
  const beam1 = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.36, 0.42), mats.bridgeStone);
  beam1.position.y = 3.85;
  paifang.add(beam1);

  const beam2 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.38, 0.44), mats.bridgeStone);
  beam2.position.y = 5.1;
  paifang.add(beam2);

  const paifangSign = new THREE.Mesh(
    new THREE.BoxGeometry(2.35, 0.82, 0.48),
    new THREE.MeshStandardMaterial({
      map: createSignboardTexture('烟雨古镇', {
        bg: '#272d30',
        border: '#9ca8ad',
        ink: '#eef2ec',
        seal: '江南'
      }),
      roughness: 0.5
    })
  );
  paifangSign.position.y = 4.48;
  paifang.add(paifangSign);

  // Center high roof & two flanking lower roofs
  const pfMainRoof = createCurvedGableRoof(4.1, 1.85, 0.95, mats, true);
  pfMainRoof.position.y = 5.45;
  paifang.add(pfMainRoof);

  for (const sx of [-2.4, 2.4]) {
    const pfSideRoof = createCurvedGableRoof(2.5, 1.55, 0.72, mats, true);
    pfSideRoof.position.set(sx, 4.35, 0);
    paifang.add(pfSideRoof);
  }

  // =========================================================================
  // 9. 乌篷船队 (Gliding Canal Boat + Moored Dock Boats)
  // =========================================================================
  const glidingBoat = createWupengBoat(mats, true);
  glidingBoat.boat.position.set(-1.1, -0.35, -24);
  root.add(glidingBoat.boat);
  if (glidingBoat.lanternData.light) lanternLights.push(glidingBoat.lanternData.light);
  boats.push({
    group: glidingBoat.boat,
    mode: 'glide',
    x: -1.0,
    z: -24,
    speed: 1.55,
    phase: 0
  });

  const moored1 = createWupengBoat(mats, false);
  moored1.boat.position.set(-3.4, -0.35, 15.8);
  moored1.boat.rotation.y = 0.14;
  root.add(moored1.boat);
  boats.push({
    group: moored1.boat,
    mode: 'moored',
    x: -3.4,
    z: 15.8,
    phase: 1.4
  });

  const moored2 = createWupengBoat(mats, false);
  moored2.boat.position.set(3.2, -0.35, -3.2);
  moored2.boat.rotation.y = Math.PI - 0.18;
  root.add(moored2.boat);
  boats.push({
    group: moored2.boat,
    mode: 'moored',
    x: 3.2,
    z: -3.2,
    phase: 2.9
  });

  landmarks.push({
    id: 'dock',
    name: '古渡乌篷',
    subtitle: '野渡舟横 · 烟波一棹入江湖',
    lore: '乌篷小舟穿行于石拱桥洞之下，船头红灯映着粼粼水光。欲往太湖或姑苏的江湖客，多在此渡口雇船夜行。',
    position: new THREE.Vector3(-3.4, 0.6, 15.8),
    cameraPos: new THREE.Vector3(2.8, 2.8, 22.0),
    cameraTarget: new THREE.Vector3(-2.0, 0.8, 12.0)
  });

  // =========================================================================
  // 10. 沿岸垂柳与翠竹林、水墨层峦远山
  // =========================================================================
  function createWeepingWillow(x, z, scale = 1) {
    const tree = new THREE.Group();
    tree.position.set(x, 0, z);
    tree.scale.setScalar(scale);
    root.add(tree);
    addObstacle(x, z, 0.45, 0.45);

    // Slightly leaning gnarled trunk + main branches leaning toward canal
    const lean = x < 0 ? 0.18 : -0.18;
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.26, 2.85, 8),
      mats.darkWood
    );
    trunk.position.set(lean * 1.1, 1.4, 0);
    trunk.rotation.z = -lean;
    trunk.castShadow = true;
    tree.add(trunk);

    for (const bAng of [-0.6, 0.5, 2.2, 3.8]) {
      const bough = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.11, 1.35, 6),
        mats.darkWood
      );
      bough.position.set(lean * 1.9 + Math.cos(bAng) * 0.42, 2.85, Math.sin(bAng) * 0.42);
      bough.rotation.z = -Math.cos(bAng) * 0.55;
      bough.rotation.x = Math.sin(bAng) * 0.55;
      tree.add(bough);
    }

    // Airy multi-cluster willow crown & slender drooping leaf curtains (垂柳丝绦)
    const canopyPivot = new THREE.Group();
    canopyPivot.position.set(lean * 2.1, 3.3, 0);
    tree.add(canopyPivot);

    const clusterOffsets = [
      [0, 0.2, 0, 0.92],
      [-0.62, 0.02, 0.32, 0.68],
      [0.62, 0.04, -0.3, 0.7]
    ];
    for (const [cx, cy, cz, cr] of clusterOffsets) {
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(cr, 1), mats.foliageWillow);
      puff.scale.set(1.15, 0.68, 1.15);
      puff.position.set(cx, cy, cz);
      canopyPivot.add(puff);
    }

    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const rad = 0.58 + (i % 3) * 0.3;
      const len = 1.85 + (i % 4) * 0.28;
      const strand = new THREE.Mesh(
        new THREE.PlaneGeometry(0.24, len),
        mats.foliageWillow
      );
      strand.position.set(Math.cos(ang) * rad, -len * 0.42, Math.sin(ang) * rad);
      strand.rotation.y = ang;
      canopyPivot.add(strand);
    }

    animatedWillows.push({ pivot: canopyPivot, phase: x + z * 0.6 });
  }

  const willowSpots = [
    [-6.2, -5.4, 0.92],
    [-6.1, 6.4, 1.0],
    [-6.1, 19.5, 0.98],
    [-6.0, -18.5, 0.9],
    [6.2, 7.6, 0.96],
    [6.0, 16.5, 0.94],
    [6.1, -18.0, 1.0],
    [6.0, -28.0, 0.88]
  ];
  for (const [wx, wz, ws] of willowSpots) {
    createWeepingWillow(wx, wz, ws);
  }

  // Swaying Emerald Bamboo Groves (翠竹林)
  function createBambooCluster(cx, cz, count) {
    for (let i = 0; i < count; i++) {
      const ang = i * 2.39996;
      const r = 0.6 + Math.sqrt(i) * 1.15;
      const bx = cx + Math.cos(ang) * r;
      const bz = cz + Math.sin(ang) * r;
      const bh = 5.2 + (i % 5) * 0.95;

      const stalkPivot = new THREE.Group();
      stalkPivot.position.set(bx, 0, bz);
      root.add(stalkPivot);

      const culm = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.09, bh, 6),
        mats.bamboo
      );
      culm.position.y = bh * 0.5;
      stalkPivot.add(culm);

      // Leaf sprays near top
      for (let k = 0; k < 3; k++) {
        const leaf = new THREE.Mesh(
          new THREE.ConeGeometry(0.65, 1.1, 5),
          mats.foliageBamboo
        );
        leaf.position.set(
          Math.cos(k * 2.1) * 0.24,
          bh * (0.72 + k * 0.09),
          Math.sin(k * 2.1) * 0.24
        );
        leaf.scale.set(1.2, 0.45, 1.2);
        stalkPivot.add(leaf);
      }

      animatedBamboos.push({
        pivot: stalkPivot,
        phase: bx * 0.5 + bz * 0.4
      });
    }
  }

  createBambooCluster(20.5, 21.5, 18);
  createBambooCluster(18.5, 14.0, 10);
  createBambooCluster(-20.5, -15.0, 12);
  createBambooCluster(20.0, -13.0, 10);

  // Layered Ink-Wash Distant Rolling Jiangnan Mountains (水墨层峦远山 — 360° Horizon)
  const mountainColors = [0x3d4f52, 0x4b5f63, 0x5c7175];
  const mountainMeshes = [];
  const hillGeom = new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.52);
  for (let layer = 0; layer < 3; layer++) {
    const dist = 58 + layer * 24;
    const peakCount = 14;
    const mMat = new THREE.MeshStandardMaterial({
      color: mountainColors[layer],
      roughness: 0.96,
      metalness: 0.0
    });
    for (let i = 0; i < peakCount; i++) {
      const ang = (i / peakCount) * Math.PI * 2 + layer * 0.25;
      const mx = Math.cos(ang) * dist;
      const mz = Math.sin(ang) * dist;
      if (Math.abs(mx) < 12 && layer === 0) continue;

      const mh = 12 + ((i * 7 + layer * 5) % 9) * 1.9 + layer * 4.5;
      const mr = 16 + ((i * 3) % 7) * 2.8 + layer * 5;
      const peak = new THREE.Mesh(hillGeom, mMat);
      peak.position.set(mx, -1.2, mz);
      peak.scale.set(mr * 1.25, mh, mr * 0.9);
      peak.rotation.y = ang;
      root.add(peak);
      mountainMeshes.push({ mesh: peak, layer });
    }
  }

  // =========================================================================
  // 11. 地形高度查询与碰撞检测 API（供侠客漫步模式使用）
  // =========================================================================
  function getGroundHeight(x, z) {
    // On central stone arch bridge
    if (Math.abs(z) <= 2.05 && Math.abs(x) <= bridgeHalfSpan) {
      return bridgeDeckY(x) + 0.04;
    }
    // Tea pavilion deck
    const dxTea = x - 7.4;
    const dzTea = z + 11.5;
    if (dxTea * dxTea + dzTea * dzTea < 3.1 * 3.1) {
      return 0.39;
    }
    // Sword court raised disc
    const dxCourt = x - 14.5;
    const dzCourt = z - 20.5;
    if (dxCourt * dxCourt + dzCourt * dzCourt < 4.8 * 4.8) {
      return 0.22;
    }
    return 0.0;
  }

  function isWalkable(x, z) {
    // Town bounds
    if (Math.abs(x) > 22 || Math.abs(z) > 34) return false;

    // Canal water check (unless on the stone arch bridge or tea pavilion)
    const onBridge = Math.abs(z) <= 1.85 && Math.abs(x) <= bridgeHalfSpan + 0.3;
    const dxTea = x - 7.4;
    const dzTea = z + 11.5;
    const onTeaDeck = dxTea * dxTea + dzTea * dzTea < 2.5 * 2.5;

    if (!onBridge && !onTeaDeck && Math.abs(x) < 5.55) {
      return false;
    }

    // Building obstacles
    for (const ob of obstacles) {
      if (x > ob.minX && x < ob.maxX && z > ob.minZ && z < ob.maxZ) {
        return false;
      }
    }
    return true;
  }

  // Water vertex wave base positions
  const waterPosAttr = waterGeom.attributes.position;
  const waterBaseY = new Float32Array(waterPosAttr.count);
  for (let i = 0; i < waterPosAttr.count; i++) {
    waterBaseY[i] = waterPosAttr.getY(i);
  }

  /**
   * 每帧动态更新：河水微波、乌篷船穿桥、酒旗猎猎、红灯摇曳、杨柳翠竹拂风、炉火呼吸
   */
  function update(elapsed, dt, windStrength = 1.0) {
    // 1. Canal water ripples
    for (let i = 0; i < waterPosAttr.count; i++) {
      const wx = waterPosAttr.getX(i);
      const wz = waterPosAttr.getZ(i);
      const wave =
        Math.sin(wz * 0.45 + elapsed * 1.9) * 0.032 +
        Math.cos(wx * 0.9 - elapsed * 1.4) * 0.022;
      waterPosAttr.setY(i, waterBaseY[i] + wave);
    }
    waterPosAttr.needsUpdate = true;

    // 2. Wupeng boats
    for (const b of boats) {
      if (b.mode === 'glide') {
        b.z += b.speed * dt;
        if (b.z > 38) b.z = -38;
        b.group.position.z = b.z;
        b.group.position.x = b.x + Math.sin(elapsed * 0.45) * 0.25;
      }
      b.group.position.y = -0.35 + Math.sin(elapsed * 1.8 + b.phase) * 0.035;
      b.group.rotation.z = Math.sin(elapsed * 1.4 + b.phase) * 0.03;
      b.group.rotation.x = Math.cos(elapsed * 1.1 + b.phase) * 0.018;
    }

    // 3. Swaying lanterns
    for (const l of animatedLanterns) {
      l.pivot.rotation.z = Math.sin(elapsed * 1.9 + l.phase) * 0.075 * windStrength;
      l.pivot.rotation.x = Math.cos(elapsed * 1.5 + l.phase) * 0.045 * windStrength;
    }

    // 4. Fluttering cloth banners (酒旗/茶旗)
    for (const b of animatedBanners) {
      const pos = b.mesh.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const bx = b.basePos[i * 3];
        const by = b.basePos[i * 3 + 1];
        // More flutter toward the bottom and outer free edge
        const factor = (0.5 - by / 2.4) * 0.5 + (bx + 0.6) * 0.35;
        const zWave =
          Math.sin(elapsed * 4.2 - by * 2.6 + b.phase) * 0.14 * factor * windStrength;
        pos.setZ(i, zWave);
      }
      pos.needsUpdate = true;
    }

    // 5. Weeping willows & bamboo groves swaying in misty breeze
    for (const w of animatedWillows) {
      w.pivot.rotation.z = Math.sin(elapsed * 1.15 + w.phase) * 0.055 * windStrength;
      w.pivot.rotation.x = Math.cos(elapsed * 0.9 + w.phase) * 0.035 * windStrength;
    }
    for (const bm of animatedBamboos) {
      bm.pivot.rotation.z = Math.sin(elapsed * 1.5 + bm.phase) * 0.04 * windStrength;
      bm.pivot.rotation.x = Math.cos(elapsed * 1.2 + bm.phase) * 0.03 * windStrength;
    }

    // 6. Swordsmith forge flicker
    forgeLight.intensity = 2.8 + Math.sin(elapsed * 9.3) * 0.45 + Math.cos(elapsed * 15.1) * 0.25;
  }

  /**
   * 根据时辰与雨势调整建筑自发光、湿滑路面反光与远山墨色
   */
  function applyAtmosphere({ lanternGlow, windowGlow, wetness, mountainTint }) {
    mats.lantern.emissiveIntensity = lanternGlow;
    mats.windowLattice.emissiveIntensity = windowGlow;
    for (const light of lanternLights) {
      light.intensity = lanternGlow * 1.55;
    }
    // Wet roofs & bluestone become glossier in heavier rain
    mats.streetStone.roughness = THREE.MathUtils.lerp(0.68, 0.22, wetness);
    mats.roof.roughness = THREE.MathUtils.lerp(0.58, 0.24, wetness);
    mats.roofDouble.roughness = mats.roof.roughness;
    mats.bridgeStone.roughness = THREE.MathUtils.lerp(0.66, 0.28, wetness);

    if (mountainTint) {
      for (const m of mountainMeshes) {
        m.mesh.material.color.setHex(mountainTint[m.layer]);
      }
    }
  }

  return {
    root,
    mats,
    landmarks,
    getGroundHeight,
    isWalkable,
    update,
    applyAtmosphere
  };
}
