import * as THREE from 'three';
import {
  createUmbrellaTexture,
  createHanfuFabricTexture,
  createFabricNormalTexture,
  createBambooHatTextures
} from './textures.js';
import { createWupengBoat } from './architecture.js';

/**
 * 预构建高精细度共享几何体（Lathe 曲面头颅、交领汉服衣摆、弧形广袖、贴肩披风、布靴、竹编斗笠、抛物线伞面）
 * 所有 19 位角色共享几何拓扑，零额外内存负担，彻底告别直筒积木感。
 */
let cachedCharAssets = null;
function getSharedCharacterAssets() {
  if (cachedCharAssets) return cachedCharAssets;

  const fabricNormal = createFabricNormalTexture();
  const bambooHatTex = createBambooHatTextures();

  // 1. Sculpted Human Head Cranium & Tapered Jawline (Lathe profile)
  const headPts = [
    new THREE.Vector2(0.001, -0.155),
    new THREE.Vector2(0.058, -0.145), // Chin
    new THREE.Vector2(0.112, -0.095), // Jaw
    new THREE.Vector2(0.138, -0.025), // Cheek
    new THREE.Vector2(0.146, 0.055),  // Temple
    new THREE.Vector2(0.126, 0.125),  // Forehead
    new THREE.Vector2(0.068, 0.162),
    new THREE.Vector2(0.001, 0.172)   // Crown
  ];
  const headGeom = new THREE.LatheGeometry(headPts, 18);
  headGeom.scale(0.94, 1.0, 1.02);

  // 2. Tailored Hanfu Upper Torso (subtle waist taper, rounded chest & shoulders)
  const torsoPts = [
    new THREE.Vector2(0.165, 0.0),   // Waist
    new THREE.Vector2(0.172, 0.14),
    new THREE.Vector2(0.205, 0.34),  // Chest
    new THREE.Vector2(0.218, 0.48),  // Shoulder breadth
    new THREE.Vector2(0.135, 0.56),  // Collar base
    new THREE.Vector2(0.085, 0.58)
  ];
  const torsoGeom = new THREE.LatheGeometry(torsoPts, 18);
  torsoGeom.scale(1.04, 1.0, 0.80);

  // 3. Flowing Pleated A-Line Hanfu Lower Robe / Skirt (微摆褶裙)
  const skirtPts = [
    new THREE.Vector2(0.315, 0.0),   // Flared ankle hem
    new THREE.Vector2(0.285, 0.18),
    new THREE.Vector2(0.245, 0.42),
    new THREE.Vector2(0.205, 0.64),
    new THREE.Vector2(0.172, 0.78)   // Waist join
  ];
  const underSkirtGeom = new THREE.LatheGeometry(skirtPts, 20);
  underSkirtGeom.scale(1.0, 1.0, 0.88);

  // Split outer coat robe (罩衫前开裾)
  const outerRobePts = [
    new THREE.Vector2(0.335, 0.0),
    new THREE.Vector2(0.298, 0.22),
    new THREE.Vector2(0.254, 0.48),
    new THREE.Vector2(0.212, 0.68),
    new THREE.Vector2(0.182, 0.80)
  ];
  const outerSkirtGeom = new THREE.LatheGeometry(outerRobePts, 18, 0.38, Math.PI * 2 - 0.76);
  outerSkirtGeom.rotateY(Math.PI); // Opening faces +Z front!
  outerSkirtGeom.scale(1.02, 1.0, 0.90);

  // 4. Curved Shoulder-Hugging 3D Cloak / Cape (弧形贴肩披风，彻底取代僵硬平板！)
  const capeSegX = 12;
  const capeSegY = 8;
  const cloakGeom = new THREE.PlaneGeometry(0.62, 0.96, capeSegX, capeSegY);
  const cPos = cloakGeom.attributes.position;
  for (let i = 0; i < cPos.count; i++) {
    const x = cPos.getX(i);
    const y = cPos.getY(i); // +0.48 (neck) down to -0.48 (calf)
    const t = (0.48 - y) / 0.96; // 0 at shoulders -> 1 at hem
    const widthFlare = 0.72 + t * 0.52;
    const wx = x * widthFlare;
    // Wrap around back of shoulders in a natural U-arc + soft vertical drapery folds
    const wrapZ = Math.pow(Math.abs(x) / 0.31, 1.85) * 0.14 * (1 - t * 0.35);
    const foldWave = Math.sin((x / 0.31) * Math.PI * 3.0) * 0.022 * t;
    const drapeBack = -t * 0.09;
    cPos.setXYZ(i, wx, y - 0.46, wrapZ + drapeBack + foldWave);
  }
  cloakGeom.computeVertexNormals();

  // 5. Draped Jiangnan Wide Sleeve (琵琶袖/广袖曲面)
  const sleeveGeom = new THREE.CylinderGeometry(0.064, 0.118, 0.48, 12, 4, false);
  const sPos = sleeveGeom.attributes.position;
  for (let i = 0; i < sPos.count; i++) {
    const sy = sPos.getY(i); // +0.24 shoulder to -0.24 wrist
    const t = (0.24 - sy) / 0.48;
    // Natural gravity sag on underside of wide sleeve (-Z/downward hang)
    const sag = Math.sin(t * Math.PI) * 0.038;
    sPos.setZ(i, sPos.getZ(i) - sag);
  }
  sleeveGeom.computeVertexNormals();

  // 6. Traditional Cloth Shoe with White Layered Sole (千层底皂靴/绣鞋)
  const shoeUpperGeom = new THREE.SphereGeometry(0.068, 10, 8);
  shoeUpperGeom.scale(0.82, 0.58, 1.55);
  const shoeSoleGeom = new THREE.CylinderGeometry(0.056, 0.054, 0.022, 12);
  shoeSoleGeom.scale(0.95, 1.0, 1.78);

  // 7. Curved Bell-Conical Woven Bamboo Hat (江南弧面竹编斗笠)
  const hatPts = [
    new THREE.Vector2(0.001, 0.14),
    new THREE.Vector2(0.07, 0.115),
    new THREE.Vector2(0.19, 0.055),
    new THREE.Vector2(0.35, -0.02),
    new THREE.Vector2(0.50, -0.095),
    new THREE.Vector2(0.53, -0.105)
  ];
  const bambooHatGeom = new THREE.LatheGeometry(hatPts, 24);

  // 8. Domed Parabolic 28-Rib Oil-Paper Umbrella Canopy (微拱圆弧油纸伞面)
  const umbPts = [];
  for (let k = 0; k <= 7; k++) {
    const u = k / 7;
    const r = u * 0.78;
    const y = (1 - Math.pow(u, 1.65)) * 0.23 - 0.10;
    umbPts.push(new THREE.Vector2(Math.max(0.002, r), y));
  }
  const umbrellaCanopyGeom = new THREE.LatheGeometry(umbPts, 28);
  // Remap UVs radially from top view so createUmbrellaTexture maps concentric ribs & blossoms!
  const uPos = umbrellaCanopyGeom.attributes.position;
  const uUv = umbrellaCanopyGeom.attributes.uv;
  for (let i = 0; i < uPos.count; i++) {
    const px = uPos.getX(i);
    const pz = uPos.getZ(i);
    uUv.setXY(i, 0.5 + (px / 0.78) * 0.49, 0.5 + (pz / 0.78) * 0.49);
  }

  cachedCharAssets = {
    fabricNormal,
    bambooHatTex,
    headGeom,
    torsoGeom,
    underSkirtGeom,
    outerSkirtGeom,
    cloakGeom,
    sleeveGeom,
    shoeUpperGeom,
    shoeSoleGeom,
    bambooHatGeom,
    umbrellaCanopyGeom
  };
  return cachedCharAssets;
}

/**
 * 构建栩栩如生的国风江南人物模型
 * 包含：立体五官与神态、年龄/性别发髻发簪胡须、交领右衽织锦衣褶、膝肘双关节与手掌布鞋、
 *       24 根内竹骨油纸伞，以及挑担货箩、曲颈琵琶、铁匠锤、渔竿鱼篓、竹编筐、折扇等市井专属器物。
 */
function buildTownsfolkFigure({
  robeColor = 0x2a4250,
  innerColor = 0xdad4c6,
  trimColor = 0xc9b998,
  cloakColor = null,
  hairStyle = 'scholar', // 'scholar' | 'maiden' | 'elder' | 'child'
  hairColor = 0x17181c,
  hasBeard = false,
  hasBambooHat = false,
  umbrellaPalette = null,
  umbrellaStartOpen = true,
  hasPipa = false,
  propType = null,
  scale = 1.0,
  bodyScaleX = 1.0
}) {
  const shared = getSharedCharacterAssets();
  const group = new THREE.Group();
  group.scale.set(scale * bodyScaleX, scale, scale);

  const robeTex = createHanfuFabricTexture(robeColor, trimColor);
  const robeMat = new THREE.MeshStandardMaterial({
    map: robeTex,
    normalMap: shared.fabricNormal,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.72
  });
  const innerMat = new THREE.MeshStandardMaterial({
    color: innerColor,
    normalMap: shared.fabricNormal,
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughness: 0.70
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.56 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xeed3b8, roughness: 0.56 });
  const lipMat = new THREE.MeshStandardMaterial({
    color: hairStyle === 'maiden' ? 0xc45c58 : 0xc78e7a,
    roughness: 0.48
  });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.62 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e1916, roughness: 0.62 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0xe4dfd4, roughness: 0.85 });
  const bambooWoodMat = new THREE.MeshStandardMaterial({ color: 0x7c5c38, roughness: 0.55 });
  const jadeMat = new THREE.MeshStandardMaterial({ color: 0x7eb59e, roughness: 0.22, metalness: 0.1 });

  // =========================================================================
  // 1. Articulated Legs (Hip -> Thigh -> Knee -> Calf -> Cloth Shoe with White Sole)
  // =========================================================================
  function createArticulatedLeg(xOffset) {
    const hipPivot = new THREE.Group();
    hipPivot.position.set(xOffset, 0.76, 0);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.062, 0.36, 10), darkMat);
    thigh.position.y = -0.18;
    hipPivot.add(thigh);

    const kneePivot = new THREE.Group();
    kneePivot.position.y = -0.36;
    hipPivot.add(kneePivot);

    const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.060, 0.048, 0.34, 10), innerMat);
    calf.position.y = -0.17;
    kneePivot.add(calf);

    // Cloth shoe + white layered sole (千层底布鞋)
    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(0, -0.355, 0.032);
    const upper = new THREE.Mesh(shared.shoeUpperGeom, darkMat);
    upper.position.y = 0.022;
    const sole = new THREE.Mesh(shared.shoeSoleGeom, soleMat);
    sole.position.y = 0.008;
    shoeGroup.add(upper, sole);
    kneePivot.add(shoeGroup);

    return { hipPivot, kneePivot };
  }

  const leftLegObj = createArticulatedLeg(-0.105);
  const rightLegObj = createArticulatedLeg(0.105);
  group.add(leftLegObj.hipPivot, rightLegObj.hipPivot);

  const leftLegPivot = leftLegObj.hipPivot;
  const rightLegPivot = rightLegObj.hipPivot;
  const leftKneePivot = leftLegObj.kneePivot;
  const rightKneePivot = rightLegObj.kneePivot;

  // =========================================================================
  // 2. Layered Hanfu Robe, Cross-Collar (交领右衽), Waist Sash & Jade Pendant
  // =========================================================================
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  const underSkirt = new THREE.Mesh(shared.underSkirtGeom, innerMat);
  underSkirt.position.y = 0.16;
  underSkirt.castShadow = true;
  underSkirt.receiveShadow = true;
  bodyPivot.add(underSkirt);

  const outerSkirtMat = robeMat.clone();
  outerSkirtMat.side = THREE.DoubleSide;
  const outerSkirt = new THREE.Mesh(shared.outerSkirtGeom, outerSkirtMat);
  outerSkirt.position.y = 0.15;
  outerSkirt.castShadow = true;
  outerSkirt.receiveShadow = true;
  bodyPivot.add(outerSkirt);

  const torso = new THREE.Mesh(shared.torsoGeom, robeMat);
  torso.position.y = 0.92;
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyPivot.add(torso);

  // Authentic Y-shaped "交领右衽" overlapping Hanfu collar lapels across the chest
  for (const [rotZ, zOff, len] of [
    [0.50, 0.146, 0.34],  // Left lapel folding over right ("右衽")
    [-0.50, 0.140, 0.25]  // Right inner lapel
  ]) {
    const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.052, len, 0.032), innerMat);
    lapel.position.set(rotZ > 0 ? -0.03 : 0.05, 1.32, zOff);
    lapel.rotation.z = rotZ;
    lapel.rotation.x = -0.18;
    bodyPivot.add(lapel);
  }
  const neckCollarRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.105, 0.026, 8, 16, Math.PI * 1.25),
    innerMat
  );
  neckCollarRing.rotation.x = Math.PI * 0.52;
  neckCollarRing.rotation.z = Math.PI * 0.88;
  neckCollarRing.position.set(0, 1.48, -0.01);
  bodyPivot.add(neckCollarRing);

  // Woven waist sash + central buckle knot + hanging sash ribbons & celadon jade pendant (玉佩组绶)
  const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.184, 0.190, 0.105, 18), trimMat);
  sash.scale.set(1.04, 1, 0.83);
  sash.position.y = 0.95;
  bodyPivot.add(sash);

  const sashKnot = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.075, 0.04), trimMat);
  sashKnot.position.set(0, 0.95, 0.158);
  bodyPivot.add(sashKnot);

  const jadePendant = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.011, 6, 14), jadeMat);
  jadePendant.position.set(0.11, 0.80, 0.155);
  const pendantTassel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.004, 0.14, 6),
    new THREE.MeshStandardMaterial({ color: 0xa63026, roughness: 0.6 })
  );
  pendantTassel.position.set(0.11, 0.70, 0.155);
  bodyPivot.add(jadePendant, pendantTassel);

  // Optional Blacksmith Leather Apron
  if (propType === 'blacksmith_hammer') {
    const apron = new THREE.Mesh(
      new THREE.CylinderGeometry(0.195, 0.27, 0.68, 12, 1, true, -0.85, 1.7),
      new THREE.MeshStandardMaterial({ color: 0x3a2416, roughness: 0.85, side: THREE.DoubleSide })
    );
    apron.position.y = 0.78;
    bodyPivot.add(apron);
  }

  // =========================================================================
  // 3. Articulated Arms with Draped Sleeves & Sculpted Hands
  // =========================================================================
  function createArticulatedArm(sideSign) {
    const pivot = new THREE.Group();
    pivot.position.set(sideSign * 0.23, 1.40, 0.0);
    pivot.rotation.z = -sideSign * 0.11;

    const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), robeMat);
    pivot.add(shoulderCap);

    const sleeve = new THREE.Mesh(shared.sleeveGeom, robeMat);
    sleeve.position.y = -0.22;
    sleeve.castShadow = true;
    pivot.add(sleeve);

    // Contrasting wrist cuff trim
    const wristCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.048, 0.06, 10), innerMat);
    wristCuff.position.y = -0.45;
    pivot.add(wristCuff);

    // Sculpted palm & thumb (真实立体手掌，不再是空心断袖！)
    const hand = new THREE.Group();
    hand.position.set(0, -0.505, 0.015);
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.040, 10, 8), skinMat);
    palm.scale.set(0.75, 1.18, 0.92);
    const thumb = new THREE.Mesh(new THREE.SphereGeometry(0.017, 6, 6), skinMat);
    thumb.scale.set(0.8, 1.3, 0.8);
    thumb.position.set(-sideSign * 0.024, 0.012, 0.026);
    thumb.rotation.x = 0.5;
    hand.add(palm, thumb);
    pivot.add(hand);

    return { pivot, hand };
  }

  const leftArmObj = createArticulatedArm(-1);
  const rightArmObj = createArticulatedArm(1);
  bodyPivot.add(leftArmObj.pivot, rightArmObj.pivot);
  const leftArmPivot = leftArmObj.pivot;
  const rightArmPivot = rightArmObj.pivot;

  // =========================================================================
  // 4. Sculpted Head, Expressive Facial Features, Hairstyles & Woven Hat
  // =========================================================================
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.51, 0);
  bodyPivot.add(headPivot);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.064, 0.13, 10), skinMat);
  neck.position.y = 0.03;
  headPivot.add(neck);

  const head = new THREE.Mesh(shared.headGeom, skinMat);
  head.position.y = 0.185;
  head.castShadow = true;
  headPivot.add(head);

  // Subtle 3D Nose Bridge, Ears, Eyes, Eyebrows & Warm Lips (facing +Z)
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.052, 6), skinMat);
  nose.position.set(0, 0.178, 0.144);
  nose.rotation.x = 1.22;
  headPivot.add(nose);

  const lips = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), lipMat);
  lips.scale.set(1.35, 0.42, 0.55);
  lips.position.set(0, 0.132, 0.133);
  headPivot.add(lips);

  const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xf6f3ec });
  const eyePupilMat = new THREE.MeshStandardMaterial({ color: 0x151210, roughness: 0.15 });
  for (const sx of [-1, 1]) {
    // Ears
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), skinMat);
    ear.scale.set(0.45, 1.15, 0.72);
    ear.position.set(sx * 0.136, 0.182, -0.005);
    headPivot.add(ear);

    // Sclera + dark iris
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.017, 8, 6), eyeWhiteMat);
    sclera.scale.set(1.25, 0.72, 0.55);
    sclera.position.set(sx * 0.052, 0.204, 0.130);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), eyePupilMat);
    pupil.scale.set(1.0, 0.95, 0.55);
    pupil.position.set(sx * 0.051, 0.204, 0.137);
    headPivot.add(sclera, pupil);

    // Expressive ink eyebrow
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.040, 0.007, 0.012), hairMat);
    brow.position.set(sx * 0.054, 0.228, 0.134);
    brow.rotation.z = -sx * (hairStyle === 'maiden' ? 0.08 : 0.13);
    brow.rotation.y = sx * 0.22;
    headPivot.add(brow);
  }

  // Hair Crown & Full Occipital Nape Coverage (包覆头顶与后脑发际，第三人称背视无露肤断层)
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.158, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.68),
    hairMat
  );
  hairCap.scale.set(0.99, 1.11, 1.09);
  hairCap.position.set(0, 0.202, -0.018);
  hairCap.rotation.x = -0.34;
  headPivot.add(hairCap);

  // Side temple locks framing the face
  for (const sx of [-1, 1]) {
    const lock = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.007, hairStyle === 'maiden' ? 0.17 : 0.11, 6),
      hairMat
    );
    lock.position.set(sx * 0.122, 0.175, 0.068);
    lock.rotation.x = 0.18;
    headPivot.add(lock);
  }

  if (hairStyle === 'maiden') {
    // Graceful Jiangnan coiled low chignon + floral pearl hairpin (江南垂云髻与珠花簪)
    const lowBun = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), hairMat);
    lowBun.scale.set(1.15, 0.85, 0.95);
    lowBun.position.set(0, 0.165, -0.155);
    const upperLoop = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.022, 8, 14), hairMat);
    upperLoop.position.set(0, 0.28, -0.08);
    upperLoop.rotation.x = 0.6;
    const pearlPin = new THREE.Mesh(
      new THREE.SphereGeometry(0.018, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xf08c99, roughness: 0.25 })
    );
    pearlPin.position.set(0.065, 0.29, -0.06);
    headPivot.add(lowBun, upperLoop, pearlPin);
  } else if (hairStyle === 'child') {
    // Youthful twin side buns (双丫髻)
    for (const sx of [-1, 1]) {
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), hairMat);
      bun.position.set(sx * 0.115, 0.33, -0.02);
      headPivot.add(bun);
    }
  } else {
    // Classic topknot bun + cloth crown wrap + horizontal jade/wood hairpin (束发冠髻与横簪)
    const bunBase = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.056, 0.045, 12), trimMat);
    bunBase.position.set(0, 0.355, -0.02);
    const topBun = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), hairMat);
    topBun.scale.set(0.95, 1.18, 0.95);
    topBun.position.set(0, 0.395, -0.02);
    const hairpin = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.005, 0.19, 6), jadeMat);
    hairpin.rotation.z = Math.PI * 0.5;
    hairpin.position.set(0, 0.39, -0.02);
    headPivot.add(bunBase, topBun, hairpin);
  }

  // Sculpted Beard & Mustache for Elders (老者长髯与八字须)
  if (hasBeard) {
    const beard = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.17, 8), hairMat);
    beard.rotation.x = Math.PI + 0.18;
    beard.scale.set(0.95, 1.0, 0.45);
    beard.position.set(0, 0.045, 0.125);
    headPivot.add(beard);
    for (const sx of [-1, 1]) {
      const stache = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.009, 0.014), hairMat);
      stache.position.set(sx * 0.022, 0.146, 0.138);
      stache.rotation.z = -sx * 0.28;
      headPivot.add(stache);
    }
  }

  // Curved Woven Split-Bamboo Conical Hat (竹编斗笠 + 颌下系绳)
  if (hasBambooHat) {
    const hatGroup = new THREE.Group();
    hatGroup.position.set(0, 0.335, -0.01);
    const hatMesh = new THREE.Mesh(
      shared.bambooHatGeom,
      new THREE.MeshStandardMaterial({
        map: shared.bambooHatTex.map,
        normalMap: shared.bambooHatTex.normalMap,
        roughness: 0.72,
        side: THREE.DoubleSide
      })
    );
    hatMesh.castShadow = true;
    hatGroup.add(hatMesh);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.525, 0.012, 6, 24), darkMat);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = -0.104;
    hatGroup.add(rim);
    headPivot.add(hatGroup);
  }

  // =========================================================================
  // 5. Curved Shoulder-Hugging Cloak with Brocade Fold Texture & Collar Clasp
  // =========================================================================
  let cloak = null;
  if (cloakColor !== null) {
    const cloakTex = createHanfuFabricTexture(cloakColor, trimColor);
    cloak = new THREE.Mesh(
      shared.cloakGeom,
      new THREE.MeshStandardMaterial({
        map: cloakTex,
        normalMap: shared.fabricNormal,
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughness: 0.72,
        side: THREE.DoubleSide
      })
    );
    cloak.position.set(0, 1.44, -0.14);
    cloak.castShadow = true;
    bodyPivot.add(cloak);

    // Tailored cape shoulder collar trim & front bronze tie clasp
    const capeCollar = new THREE.Mesh(
      new THREE.TorusGeometry(0.155, 0.022, 8, 16, Math.PI * 1.15),
      trimMat
    );
    capeCollar.rotation.x = Math.PI * 0.52;
    capeCollar.rotation.z = Math.PI * 0.92;
    capeCollar.position.set(0, 1.45, -0.04);
    bodyPivot.add(capeCollar);
  }

  // =========================================================================
  // 6. Handcrafted Role-Specific Jiangnan Props (琵琶、挑担货箩、铁锤、渔具、折扇、捣衣杵)
  // =========================================================================
  if (hasPipa) {
    // Detailed Pear-Shaped Suzhou Pingtan Pipa (曲颈四轴苏州琵琶)
    const pipa = new THREE.Group();
    const soundBox = new THREE.Mesh(
      new THREE.SphereGeometry(0.175, 14, 12),
      new THREE.MeshStandardMaterial({ color: 0x7a4222, roughness: 0.34 })
    );
    soundBox.scale.set(0.84, 1.38, 0.34);
    const soundBoard = new THREE.Mesh(
      new THREE.SphereGeometry(0.172, 14, 12),
      new THREE.MeshStandardMaterial({ color: 0xd4ad7a, roughness: 0.46 })
    );
    soundBoard.scale.set(0.80, 1.34, 0.14);
    soundBoard.position.z = 0.042;
    const bridgeBar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.022, 0.03), darkMat);
    bridgeBar.position.set(0, -0.09, 0.068);
    const neckBar = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.030, 0.46, 8), darkMat);
    neckBar.position.y = 0.38;
    // Curved scroll pegbox & 4 tuning pegs
    const scrollHead = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.11, 0.06), darkMat);
    scrollHead.position.set(0, 0.62, -0.025);
    scrollHead.rotation.x = -0.55;
    for (const [py, sx] of [[0.56, -1], [0.60, 1], [0.58, 1], [0.62, -1]]) {
      const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.004, 0.09, 6), bambooWoodMat);
      peg.rotation.z = Math.PI * 0.5;
      peg.position.set(sx * 0.045, py, -0.01);
      pipa.add(peg);
    }
    pipa.add(soundBox, soundBoard, bridgeBar, neckBar, scrollHead);
    pipa.position.set(0.04, 1.16, 0.21);
    pipa.rotation.z = -0.42;
    pipa.rotation.x = -0.14;
    bodyPivot.add(pipa);
  }

  let propAnimGroup = null;
  if (propType === 'peddler_pole') {
    // 走街挑担货郎：肩挑弧形竹扁担与双侧满载布匹胭脂的竹箩筐！
    const poleGroup = new THREE.Group();
    poleGroup.position.set(0, 1.45, 0.02);
    const polePts = [
      new THREE.Vector3(-0.88, -0.05, 0),
      new THREE.Vector3(0, 0.03, 0),
      new THREE.Vector3(0.88, -0.05, 0)
    ];
    const poleMesh = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(polePts), 10, 0.024, 6, false),
      bambooWoodMat
    );
    poleGroup.add(poleMesh);

    const basketMat = new THREE.MeshStandardMaterial({
      map: shared.bambooHatTex.map,
      normalMap: shared.bambooHatTex.normalMap,
      roughness: 0.78
    });
    for (const sx of [-0.82, 0.82]) {
      const hanger = new THREE.Group();
      hanger.position.set(sx, -0.04, 0);
      for (const [rx, rz] of [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]]) {
        const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.62, 4), trimMat);
        rope.position.set(rx * 0.6, -0.30, rz * 0.6);
        rope.rotation.z = rx * 0.35;
        rope.rotation.x = -rz * 0.35;
        hanger.add(rope);
      }
      const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.24, 12), basketMat);
      basket.position.y = -0.62;
      basket.castShadow = true;
      hanger.add(basket);
      // Silk cloth bolts & cinnabar rouge boxes inside peddler's baskets
      const silkBolt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.055, 0.28, 8),
        new THREE.MeshStandardMaterial({ color: sx < 0 ? 0xb53c38 : 0x3b6e75, roughness: 0.5 })
      );
      silkBolt.rotation.z = 1.3;
      silkBolt.position.set(0, -0.49, 0.04);
      hanger.add(silkBolt);
      poleGroup.add(hanger);
    }
    bodyPivot.add(poleGroup);
    propAnimGroup = poleGroup;
  } else if (propType === 'scroll_case') {
    // 丹青画师背负竹画筒与宣纸卷轴
    const scrollTube = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.68, 10), bambooWoodMat);
    scrollTube.position.set(-0.08, 1.24, -0.18);
    scrollTube.rotation.z = -0.42;
    const paperRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.22, 8), soleMat);
    paperRoll.position.set(0.06, 1.54, -0.18);
    paperRoll.rotation.z = -0.42;
    bodyPivot.add(scrollTube, paperRoll);
  } else if (propType === 'fishing_gear') {
    // 太湖渔家/渔童：腰挎竹鱼篓 + 手执细长青竹钓竿
    const creel = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 10, 8),
      new THREE.MeshStandardMaterial({ map: shared.bambooHatTex.map, roughness: 0.8 })
    );
    creel.scale.set(0.9, 1.2, 0.9);
    creel.position.set(-0.20, 0.86, -0.10);
    bodyPivot.add(creel);

    const rodPts = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0.75, 0.35),
      new THREE.Vector3(0, 1.45, 0.92)
    ];
    const rod = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rodPts), 10, 0.012, 5, false),
      bambooWoodMat
    );
    rod.position.set(0, -0.48, 0.02);
    rightArmPivot.add(rod);
  } else if (propType === 'blacksmith_hammer') {
    const hammer = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.38, 6), bambooWoodMat);
    const headIron = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.08, 0.16),
      new THREE.MeshStandardMaterial({ color: 0x2c3034, roughness: 0.42, metalness: 0.78 })
    );
    headIron.position.y = 0.18;
    hammer.add(shaft, headIron);
    hammer.position.set(0, -0.50, 0.12);
    hammer.rotation.x = Math.PI * 0.5;
    rightArmPivot.add(hammer);
  } else if (propType === 'laundry') {
    const mallet = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.022, 0.34, 8), bambooWoodMat);
    mallet.position.set(0, -0.49, 0.12);
    mallet.rotation.x = Math.PI * 0.48;
    rightArmPivot.add(mallet);
  } else if (propType === 'sword_sheath') {
    const scabbard = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.020, 0.92, 8), darkMat);
    scabbard.position.set(-0.21, 0.82, -0.04);
    scabbard.rotation.x = 0.65;
    const hilt = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.025, 0.04), jadeMat);
    hilt.position.set(-0.21, 1.12, 0.20);
    bodyPivot.add(scabbard, hilt);
  } else if (propType === 'folding_fan') {
    const fan = new THREE.Mesh(
      new THREE.CircleGeometry(0.16, 12, 0, Math.PI * 0.72),
      new THREE.MeshStandardMaterial({ color: 0xf0eadc, roughness: 0.6, side: THREE.DoubleSide })
    );
    fan.position.set(0, -0.50, 0.06);
    fan.rotation.y = 0.4;
    rightArmPivot.add(fan);
  } else if (propType === 'walking_staff') {
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.016, 1.32, 7), bambooWoodMat);
    staff.position.set(0.02, -0.18, 0.18);
    rightArmPivot.add(staff);
  } else if (propType === 'herb_gourd' || propType === 'wine_gourd') {
    const gourdCol = propType === 'wine_gourd' ? 0xb5482a : 0xc49a4e;
    const gMat = new THREE.MeshStandardMaterial({ color: gourdCol, roughness: 0.35 });
    const gBot = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), gMat);
    const gTop = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), gMat);
    gTop.position.y = 0.085;
    const gourd = new THREE.Group();
    gourd.add(gBot, gTop);
    gourd.position.set(-0.19, 0.84, 0.08);
    gourd.rotation.z = 0.22;
    bodyPivot.add(gourd);
  } else if (propType === 'lantern_maker') {
    const miniLamp = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 10, 8),
      new THREE.MeshStandardMaterial({
        color: 0xffaa52,
        emissive: new THREE.Color(0xff6b1a),
        emissiveIntensity: 1.8,
        roughness: 0.3
      })
    );
    miniLamp.position.set(0, -0.64, 0.18);
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.32, 5), bambooWoodMat);
    stick.position.set(0, -0.50, 0.12);
    stick.rotation.x = 1.2;
    rightArmPivot.add(stick, miniLamp);
  }

  // =========================================================================
  // 7. Domed 28-Rib Bamboo Oil-Paper Umbrella (含伞底放射竹骨与撑杆细节！)
  // =========================================================================
  let umbrella = null;
  if (umbrellaPalette) {
    const umbGroup = new THREE.Group();
    umbGroup.position.set(0.04, 0.22, 0.22);
    umbGroup.rotation.x = 0.48;

    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.017, 1.22, 8),
      bambooWoodMat
    );
    umbGroup.add(shaft);

    // Bamboo runner hub & silk wrist tassel at handle bottom
    const handleTassel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.004, 0.14, 6),
      new THREE.MeshStandardMaterial({ color: 0x9e3228, roughness: 0.6 })
    );
    handleTassel.position.set(0, -0.66, 0);
    umbGroup.add(handleTassel);

    const canopyHub = new THREE.Group();
    canopyHub.position.y = 0.56;
    umbGroup.add(canopyHub);

    const umbTex = createUmbrellaTexture(umbrellaPalette[0], umbrellaPalette[1]);
    const canopyMesh = new THREE.Mesh(
      shared.umbrellaCanopyGeom,
      new THREE.MeshStandardMaterial({
        map: umbTex,
        roughness: 0.38,
        transparent: true,
        opacity: 0.96,
        side: THREE.DoubleSide
      })
    );
    canopyMesh.castShadow = true;
    canopyHub.add(canopyMesh);

    // Internal radial bamboo stretcher struts visible beneath the oiled-paper canopy!
    const runnerRing = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.04, 10), darkMat);
    runnerRing.position.y = -0.18;
    canopyHub.add(runnerRing);

    for (let r = 0; r < 12; r++) {
      const ang = (r / 12) * Math.PI * 2;
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.40, 4), bambooWoodMat);
      strut.position.set(Math.cos(ang) * 0.19, -0.10, Math.sin(ang) * 0.19);
      strut.rotation.y = -ang;
      strut.rotation.z = -1.16;
      canopyHub.add(strut);
    }

    const topFinial = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.095, 8), darkMat);
    topFinial.position.y = 0.73;
    umbGroup.add(topFinial);

    rightArmPivot.add(umbGroup);
    if (umbrellaStartOpen) {
      rightArmPivot.rotation.x = -0.64;
    } else {
      canopyHub.scale.set(0.14, 1.55, 0.14);
      canopyHub.position.y = 0.36;
      umbGroup.position.set(0.04, -0.25, 0.12);
      umbGroup.rotation.x = 1.35;
    }
    umbrella = { group: umbGroup, canopy: canopyHub };
  }

  // =========================================================================
  // 8. Carved Bamboo Tea-Serving Tray with Glazed Celadon Teacups & Saucer
  // =========================================================================
  const teaTray = new THREE.Group();
  const trayBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.026, 0.24),
    new THREE.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 0.48 })
  );
  const trayRim = new THREE.Mesh(
    new THREE.BoxGeometry(0.355, 0.042, 0.255),
    new THREE.MeshStandardMaterial({ color: 0x3b2516, roughness: 0.52 })
  );
  trayRim.position.y = -0.004;
  teaTray.add(trayRim, trayBoard);

  const celadonMat = new THREE.MeshStandardMaterial({ color: 0x9ec4b2, roughness: 0.16, metalness: 0.05 });
  const teaLiquidMat = new THREE.MeshStandardMaterial({ color: 0xb58d3d, roughness: 0.08 });
  for (const cx of [-0.075, 0.075]) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.032, 0.072, 12), celadonMat);
    cup.position.set(cx, 0.048, 0);
    const liquid = new THREE.Mesh(new THREE.CircleGeometry(0.041, 10), teaLiquidMat);
    liquid.rotation.x = -Math.PI * 0.5;
    liquid.position.set(cx, 0.078, 0);
    teaTray.add(cup, liquid);
  }
  teaTray.position.set(-0.03, -0.44, 0.24);
  teaTray.visible = false;
  leftArmPivot.add(teaTray);

  return {
    group,
    bodyPivot,
    headPivot,
    robeMat,
    leftLegPivot,
    rightLegPivot,
    leftKneePivot,
    rightKneePivot,
    leftArmPivot,
    rightArmPivot,
    cloak,
    umbrella,
    teaTray,
    propAnimGroup
  };
}

/**
 * 构建玩家角色与 18 位晴雨双作息镇民生态（含市井生计器物、转头注视交互与自然双关节步态）
 */
export function createCharacters(scene, town) {
  const root = new THREE.Group();
  scene.add(root);

  // =========================================================================
  // 1. 玩家角色：听雨茶肆少东家（配水墨折枝油纸伞、弧形贴肩披风与青玉腰佩）
  // =========================================================================
  const playerFig = buildTownsfolkFigure({
    robeColor: 0x27404c,
    innerColor: 0xe3ded3,
    trimColor: 0xc2ab84,
    cloakColor: 0x2b4654,
    hairStyle: 'scholar',
    umbrellaPalette: ['#f3e8d6', '#c95b72'],
    umbrellaStartOpen: true
  });
  playerFig.group.position.set(-6.6, 0.06, -7.2);
  playerFig.group.rotation.y = 1.1;
  root.add(playerFig.group);

  const destMarkerMat = new THREE.MeshBasicMaterial({
    color: 0xd9cbb0,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide
  });
  const destMarker = new THREE.Mesh(new THREE.RingGeometry(0.20, 0.30, 22), destMarkerMat);
  destMarker.rotation.x = -Math.PI * 0.5;
  root.add(destMarker);

  // =========================================================================
  // 2. 玩家可驾驶乌篷摇橹船
  // =========================================================================
  const playerBoatObj = createWupengBoat(town.mats);
  const boatState = {
    active: false,
    x: -3.45,
    z: 5.6,
    rotY: Math.PI - 0.05,
    vel: 0,
    angVel: 0,
    oarPhase: 0,
    speedAbs: 0,
    moveSign: 1,
    pushCooldown: 0,
    inBridgeArch: false
  };
  playerBoatObj.boat.position.set(boatState.x, town.getWaterLevel(), boatState.z);
  playerBoatObj.boat.rotation.y = boatState.rotY;
  root.add(playerBoatObj.boat);

  const playerState = {
    x: -6.6,
    y: 0.06,
    z: -7.2,
    rotY: 1.1,
    baseSpeed: 4.9,
    walkCycle: 0,
    lastStepPhase: 0,
    isMoving: false,
    targetPoint: null,
    umbrellaOpen: true,
    umbrellaOpenFactor: 1.0,
    shakeTimer: 0,
    windDragFactor: 1.0,
    bodyWetness: 0.0,
    isSheltered: true,
    isIndoor: false,
    surfaceType: 'stone',
    sittingSpot: null,
    hasTeaTray: false
  };

  let onFootstepCallback = null;
  let onUmbrellaShakeCallback = null;
  let onBoatOarCallback = null;

  function toggleUmbrella(forceOpen = null) {
    if (boatState.active || playerState.sittingSpot) return playerState.umbrellaOpen;
    const next = forceOpen !== null ? forceOpen : !playerState.umbrellaOpen;
    if (playerState.umbrellaOpen && !next) {
      playerState.shakeTimer = 0.52;
      if (onUmbrellaShakeCallback) {
        onUmbrellaShakeCallback(new THREE.Vector3(playerState.x, playerState.y, playerState.z));
      }
    }
    playerState.umbrellaOpen = next;
    return next;
  }

  function canBoardBoat() {
    if (boatState.active) return false;
    const dist = Math.hypot(playerState.x - boatState.x, playerState.z - boatState.z);
    return dist < 3.5 && playerState.y < 0.8;
  }

  function canDisembarkBoat() {
    if (!boatState.active) return null;
    const candidates = [
      { name: '西岸茶肆河埠', x: -5.6, z: 5.6, checkX: -3.4, checkZ: 5.6, r: 4.2 },
      { name: '西岸廊棚南埠', x: -5.8, z: 16.2, checkX: -3.4, checkZ: 16.2, r: 4.2 },
      { name: '东岸水市河埠', x: 5.8, z: -3.4, checkX: 3.4, checkZ: -3.4, r: 4.2 },
      { name: '郊外芦苇古渡', x: -5.7, z: 31.5, checkX: -3.5, checkZ: 31.5, r: 4.8 },
      { name: '枕水私家水阁', x: 5.2, z: -32.0, checkX: 3.3, checkZ: -32.0, r: 4.6 }
    ];
    for (const c of candidates) {
      if (Math.hypot(boatState.x - c.checkX, boatState.z - c.checkZ) < c.r) {
        return c;
      }
    }
    return null;
  }

  function toggleBoatBoarding() {
    if (!boatState.active) {
      if (!canBoardBoat()) return { changed: false };
      if (playerState.umbrellaOpen) toggleUmbrella(false);
      boatState.active = true;
      boatState.vel = 0;
      boatState.angVel = 0;
      playerState.targetPoint = null;
      destMarkerMat.opacity = 0;
      return { changed: true, active: true };
    } else {
      const dock = canDisembarkBoat();
      if (!dock) return { changed: false, reason: '需靠近河埠头、芦苇渡或水阁方可登岸' };
      boatState.active = false;
      boatState.vel = 0;
      boatState.angVel = 0;
      playerState.x = dock.x;
      playerState.z = dock.z;
      playerState.y = town.getGroundHeight(dock.x, dock.z, 0.3);
      return { changed: true, active: false, dockName: dock.name };
    }
  }

  function pushOffBridgeWall() {
    if (!boatState.active || !boatState.inBridgeArch || boatState.pushCooldown > 0) {
      return false;
    }
    boatState.pushCooldown = 1.4;
    const dirSign = Math.cos(boatState.rotY) >= 0 ? 1 : -1;
    boatState.vel = (Math.abs(boatState.vel) + 2.45) * (boatState.vel < -0.2 ? -1 : 1);
    boatState.angVel += -boatState.x * 0.38;
    boatState.x *= 0.88;
    if (onBoatOarCallback) onBoatOarCallback('wall_push');
    return dirSign !== 0;
  }

  function toggleSitAtSpot(spot = null) {
    if (playerState.sittingSpot) {
      playerState.sittingSpot = null;
      return null;
    }
    if (!spot || boatState.active) return null;
    if (playerState.umbrellaOpen) toggleUmbrella(false);
    playerState.sittingSpot = spot;
    playerState.x = spot.seatPos.x;
    playerState.y = spot.seatPos.y;
    playerState.z = spot.seatPos.z;
    playerState.rotY = Math.atan2(
      spot.lookTarget.x - spot.seatPos.x,
      spot.lookTarget.z - spot.seatPos.z
    );
    playerState.targetPoint = null;
    return spot;
  }

  function getNearestGazingSpot(maxDist = 2.6) {
    if (boatState.active) return null;
    for (const gs of town.gazingSpots) {
      const dy = Math.abs(gs.seatPos.y - playerState.y);
      const d = Math.hypot(gs.seatPos.x - playerState.x, gs.seatPos.z - playerState.z);
      if (dy < 1.1 && d < maxDist) return gs;
    }
    return null;
  }

  function setWalkTarget(tx, tz, clickY = null) {
    if (boatState.active) return false;
    if (playerState.sittingSpot) playerState.sittingSpot = null;
    const refY = clickY !== null ? clickY : playerState.y;
    if (town.isWalkable(tx, tz, refY)) {
      const gy = town.getGroundHeight(tx, tz, refY);
      playerState.targetPoint = new THREE.Vector3(tx, gy, tz);
      destMarker.position.set(tx, gy + 0.04, tz);
      destMarkerMat.opacity = 0.72;
      return true;
    }
    return false;
  }

  // =========================================================================
  // 3. 18 位神态各异、携器劳作的常驻镇民生态
  // =========================================================================
  const npcDefinitions = [
    {
      id: 'zhou_bo',
      name: '周伯',
      role: '摇橹老船工',
      fairPos: [-5.8, 6.4, 1.4],
      stormPos: [-6.4, -12.0, 0.8],
      robeColor: 0x38434a,
      innerColor: 0xa6a193,
      hairStyle: 'elder',
      hairColor: 0x5c5e60,
      hasBeard: true,
      hasBambooHat: true,
      sheltersInTeahouse: true,
      dialogues: {
        default: [
          '“摇了一辈子乌篷船，最认得这烟波桥洞的水性——过窄洞时顺手推一把青苔桥壁，船借水势一滑就过去了。”',
          '“北头尽头那座枕水后院，院墙把陆路封得死死的，只有摇船从河道才能靠上去。”'
        ],
        storm: [
          '“嘶……这黄昏急雨来得真邪乎，河水眼看就漫过低处的河埠石阶了！多亏掌柜的廊檐宽敞，容老汉避一避寒气。”',
          '“若是能喝上一盏刚滚出蟹眼泡的热茶，老汉跟你说说前几日夜里在桥洞底下瞧见的怪事……”'
        ],
        warmedByTea: [
          '“好茶！这一口热汤下肚，骨头缝里的湿寒都散了！掌柜的，我悄悄告诉你——前几夜我收船过烟波桥洞，见西侧桥腹石龛里塞着一只油布包，像是半卷旧曲谱！”',
          '“那放东西的人身手极轻，上了岸便往你们茶肆二楼的过街连廊去了。”'
        ]
      }
    },
    {
      id: 'chen_aqi',
      name: '陈阿七',
      role: '走街挑担货郎',
      fairPos: [-9.2, 13.5, 0.2],
      stormPos: [-6.3, -7.2, 2.2],
      robeColor: 0x5c4632,
      innerColor: 0xd8cbb8,
      propType: 'peddler_pole',
      sheltersInTeahouse: true,
      dialogues: {
        default: [
          '“针头线脑、苏杭胭脂、桐油纸伞——走街串巷最怕淋湿货担，好在咱们古镇沿河一溜都有烟雨廊棚，不撑伞也能干干爽爽走通南北！”'
        ],
        storm: [
          '“哎哟这瓢泼大雨！紧赶慢赶总算挑着货担钻进听雨茶肆檐下了，外头青石板车辙里全是积水！”'
        ],
        warmedByTea: [
          '“谢掌柜赏茶！说起来，隔壁铁匠铺二楼那个荒废多年的老阁楼露台，唯有从你家茶肆二楼连廊踩着低矮披檐瓦片才能翻过去，我昨儿瞧见上头有只旧木匣！”'
        ]
      }
    },
    {
      id: 'shen_mo',
      name: '沈墨',
      role: '游方丹青画师',
      fairPos: [-6.8, -1.8, 0.9],
      stormPos: [-6.7, -9.6, 1.5],
      robeColor: 0x4b5c68,
      innerColor: 0xeae5d9,
      hairStyle: 'scholar',
      propType: 'scroll_case',
      umbrellaPalette: ['#efe6d5', '#526b78'],
      sheltersInTeahouse: true,
      dialogues: {
        default: [
          '“江南雨天的妙处不在大红大紫，而在白墙檐下的深褐水渍、石阶吃水线的墨绿青苔，还有远处隐进烟岚里的水墨屋脊。”'
        ],
        storm: [
          '“风急雨骤，画筒里的宣纸险些湿透！幸得茶肆一檐庇护。你看周伯与阿七哥也在檐下，这雨夜茶馆倒比晴日更有烟火气。”'
        ],
        warmedByTea: [
          '“饮罢热茶听雨声，真乃人间清欢！刚才我与周伯、阿七哥在檐下闲谈才拼凑出来：当年古戏台名角留下的《烟波琵琶谱》一分为二，一半藏在桥洞水路，一半锁在二楼瓦面阁楼！”'
        ]
      }
    },
    {
      id: 'lin_yuweng',
      name: '林渔翁',
      role: '太湖早市渔家',
      fairPos: [4.2, -3.4, -1.5],
      stormPos: [4.2, -3.4, -1.5],
      onlyInPresets: ['morning_mist'],
      robeColor: 0x344742,
      innerColor: 0xb5b8ad,
      hairStyle: 'elder',
      hairColor: 0x6e7072,
      hasBeard: true,
      hasBambooHat: true,
      propType: 'fishing_gear',
      dialogues: {
        default: [
          '“趁着晨雾锁江刚从太湖芦苇荡收网回来！船舱里带了些沾着晨露的野生白莲心，拿去你家泥炉上烹一壶‘晨露莲心茶’，最能清心明目！（已获赠早市稀有茶料：晨露莲心）”'
        ]
      }
    },
    {
      id: 'ayun',
      name: '阿芸',
      role: '河埠浣衣娘子',
      fairPos: [-4.5, 16.0, 1.5],
      stormPos: [-6.9, 16.0, 1.5],
      robeColor: 0x4f6b75,
      innerColor: 0xe6e4dc,
      hairStyle: 'maiden',
      propType: 'laundry',
      dialogues: {
        default: [
          '“清晨河水清浅，蹲在河埠头最底下两级青苔石阶上捣衣最顺手；可一到黄昏下起急雨，河水涨上来连桥底暗道都会淹没呢。”'
        ],
        storm: [
          '“瞧见没？河水猛涨上来，把底下两级浣衣石阶和东岸桥底步道全淹没了，还好抱起木盆退到了廊棚里头！”'
        ]
      }
    },
    {
      id: 'zhao_miejiang',
      name: '赵篾匠',
      role: '廊棚竹编老匠',
      fairPos: [-7.1, 8.2, 1.4],
      stormPos: [-7.1, 8.2, 1.4],
      robeColor: 0x4a4337,
      innerColor: 0xc8bfa8,
      hairStyle: 'elder',
      hairColor: 0x686868,
      hasBeard: true,
      seatedInFairWeather: true,
      dialogues: {
        default: [
          '“江南的雨一下就是半个月，老祖宗修这沿河烟雨廊棚真是积了大德——头顶青瓦叮咚响，手底竹篾一寸寸编成乌篷席，半点水星子都沾不着。”'
        ]
      }
    },
    {
      id: 'qin_sulao',
      name: '秦宿老',
      role: '廊下弈棋乡贤',
      fairPos: [-7.1, 11.2, 0.1],
      stormPos: [-12.6, -7.9, 1.5],
      robeColor: 0x3b424d,
      innerColor: 0xdcd6c8,
      hairStyle: 'elder',
      hairColor: 0x7c7e80,
      hasBeard: true,
      seatedInFairWeather: true,
      sheltersInTeahouse: true,
      dialogues: {
        default: [
          '“午后梅雨敲廊瓦，正好与陆兄在廊棚石桌上杀一局残棋。掌柜的若闲来无事，也可在旁边的美人靠上坐下听会儿雨。”'
        ],
        storm: [
          '“外头风大雨急，还是你这茶肆屋里安稳！把临河的木格窗一合上，外头喧嚣的雨声顿时沉静下来，只剩泥炉火响，真叫人安心啊。”'
        ]
      }
    },
    {
      id: 'lu_juren',
      name: '陆举人',
      role: '廊下对弈棋友',
      fairPos: [-7.1, 12.4, 3.1],
      stormPos: [-12.6, -9.1, 0.2],
      robeColor: 0x4d5648,
      innerColor: 0xe2ddd0,
      hairStyle: 'elder',
      hairColor: 0x525456,
      hasBeard: true,
      seatedInFairWeather: true,
      sheltersInTeahouse: true,
      dialogues: {
        default: [
          '“落子无悔，听雨忘机。掌柜的烹茶时切记莫看沙漏，全凭耳听——泥炉水声由沉闷转为清脆蟹眼细泡时，提壶冲泡方得真味。”'
        ]
      }
    },
    {
      id: 'wen_zhiyi',
      name: '温知意',
      role: '苏州评弹琵琶女',
      fairPos: [7.2, -11.4, -1.6],
      stormPos: [7.2, -11.4, -1.6],
      nightPos: [8.8, 25.5, -1.55],
      robeColor: 0x753542,
      innerColor: 0xf4e8ea,
      trimColor: 0xdcb88e,
      hairStyle: 'maiden',
      hasPipa: true,
      dialogues: {
        default: [
          '“家师当年在古镇旧戏台留下一曲《烟波怨》，可惜曲谱散佚了上下两半，如今只记得寥寥数句残音……”',
          '“听闻待到夜雨初霁、云开月明之时，古渡口通往旧戏台的青石泥地上，常会浮现寻谱人的旧迹。”'
        ],
        complete: [
          '“这……这是桥腹油布包里的上半卷，还有老宅阁楼木匣里的下半卷《烟波怨》！失传二十载的琵琶曲终于重圆了——请听知意在古戏台上为您完整弹奏一曲，再去河畔放一盏祈福河灯吧！”'
        ]
      }
    },
    {
      id: 'xu_dengguan',
      name: '许灯倌',
      role: '夜市花灯手艺人',
      fairPos: [6.2, 14.5, -1.5],
      stormPos: [6.2, 14.5, -1.5],
      onlyInPresets: ['night_clearing'],
      robeColor: 0x6b3a28,
      innerColor: 0xeadbc8,
      propType: 'lantern_maker',
      dialogues: {
        default: [
          '“雨住云开见冷月，正是放河灯祈福的好时辰！掌柜的，点一盏莲花河灯放入烟波河，让烛火顺流穿桥而过吧！”'
        ]
      }
    },
    {
      id: 'ye_qingyi',
      name: '叶青衣',
      role: '撑伞巡桥女侠',
      fairPos: [0.2, 0.68, -0.4],
      stormPos: [-5.9, 4.6, 0.3],
      robeColor: 0x2f5957,
      innerColor: 0xe6efec,
      hairStyle: 'maiden',
      propType: 'sword_sheath',
      umbrellaPalette: ['#e8efe9', '#d97a93'],
      dialogues: {
        default: [
          '“撑开油纸伞走在桥上，伞檐压低了远处的天色，反倒让人看清了脚下青石水洼里被雨滴揉碎的红灯倒影。”'
        ]
      }
    },
    {
      id: 'su_mubai',
      name: '苏慕白',
      role: '深巷书院先生',
      fairPos: [7.6, -21.2, -1.5],
      stormPos: [8.4, -21.2, -1.5],
      robeColor: 0x435463,
      innerColor: 0xede9df,
      hairStyle: 'scholar',
      propType: 'folding_fan',
      dialogues: {
        default: [
          '“书院天井里种了几株宽叶芭蕉，每逢急雨敲叶，左右回响如鼓点，古人所谓‘雨打芭蕉闲听雨’，诚不我欺。”'
        ]
      }
    },
    {
      id: 'ouyang_tie',
      name: '欧阳铁',
      role: '铁匠铺掌炉',
      fairPos: [-8.8, 10.6, 1.45],
      stormPos: [-9.5, 10.6, 1.45],
      robeColor: 0x3b2f28,
      innerColor: 0x9e9284,
      bodyScaleX: 1.14,
      propType: 'blacksmith_hammer',
      dialogues: {
        default: [
          '“我家铺子二楼那处老露台楼梯早就拆了，倒是与你家听雨茶肆二楼隔巷相望，年轻时常有顽童顺着过街木连廊踩着披檐青瓦翻过去。”'
        ]
      }
    },
    {
      id: 'liu_sanniang',
      name: '柳三娘',
      role: '听风酒肆掌柜',
      fairPos: [-7.8, -22.8, 0.6],
      stormPos: [-8.9, -22.8, 0.8],
      robeColor: 0x7a2b28,
      innerColor: 0xf0e4d0,
      hairStyle: 'maiden',
      propType: 'wine_gourd',
      umbrellaPalette: ['#f2e5d2', '#c73e3a'],
      dialogues: {
        default: [
          '“咱们一南一北两家临水铺子，你烹雨前清茶，我温陈年黄酒。若淋了雨觉得身上发冷，快回你茶肆泥炉边烘一烘。”'
        ]
      }
    },
    {
      id: 'gu_qingnang',
      name: '顾青囊',
      role: '济世药庐郎中',
      fairPos: [8.6, 6.5, -1.55],
      stormPos: [9.3, 6.5, -1.55],
      robeColor: 0x3b4f41,
      innerColor: 0xdfe3d8,
      hairStyle: 'elder',
      hairColor: 0x5c605e,
      hasBeard: true,
      propType: 'herb_gourd',
      dialogues: {
        default: [
          '“江南梅雨湿寒重，若不撑油纸伞在露天街巷淋久了，最易受寒失温。抓几片老姜红枣配进茶汤里，驱寒最灵。”'
        ]
      }
    },
    {
      id: 'ya_shu',
      name: '守台秦伯',
      role: '旧戏台看守老人',
      fairPos: [5.9, 22.4, -0.7],
      stormPos: [7.2, 24.5, -1.4],
      robeColor: 0x3d3b38,
      innerColor: 0xbab4a8,
      hairStyle: 'elder',
      hairColor: 0x9c9e9f,
      hasBeard: true,
      propType: 'walking_staff',
      dialogues: {
        default: [
          '“旧戏台荒了有些年头喽……不过每到夜雨初霁、雨停月出的时候，从南边渡口过来的湿泥石板上总会留下一串清晰的脚印，一路通上戏台。”'
        ]
      }
    },
    {
      id: 'xiaoman',
      name: '小满',
      role: '芦苇渡口渔童',
      fairPos: [-5.8, 29.8, 0.5],
      stormPos: [-6.8, 24.2, 0.2],
      robeColor: 0x4c685e,
      innerColor: 0xe3dfd5,
      hairStyle: 'child',
      scale: 0.80,
      hasBambooHat: true,
      propType: 'fishing_gear',
      dialogues: {
        default: [
          '“芦苇荡里藏着白鹭、红锦鲤和水蛙！早上起大雾时水鸟贴着河面飞，等夜里雨一停，满岸芦苇里全是清脆的蛙鸣和萤火虫！”'
        ]
      }
    },
    {
      id: 'baifa_yinke',
      name: '白发隐客',
      role: '枕水幽居旧乐师',
      fairPos: [5.6, -32.0, -1.55],
      stormPos: [6.2, -32.0, -1.55],
      robeColor: 0x2f3842,
      innerColor: 0xebe8e1,
      hairStyle: 'elder',
      hairColor: 0xdad8d0,
      hasBeard: true,
      dialogues: {
        default: [
          '“老朽这处枕水后院三面高墙无门，唯有摇乌篷船从水路方能寻来。少东家既然乘舟至此，这卷珍藏多年的《烟波怨·下阙》指法秘要，便托付于你转交戏台知音吧！”'
        ]
      }
    }
  ];

  const npcs = [];
  const npcHitMeshes = [];

  for (const def of npcDefinitions) {
    const fig = buildTownsfolkFigure({
      robeColor: def.robeColor,
      innerColor: def.innerColor,
      trimColor: def.trimColor || 0xc4b596,
      hairStyle: def.hairStyle || 'scholar',
      hairColor: def.hairColor ?? 0x17181c,
      hasBeard: Boolean(def.hasBeard),
      umbrellaPalette: def.umbrellaPalette || null,
      hasBambooHat: Boolean(def.hasBambooHat),
      hasPipa: Boolean(def.hasPipa),
      propType: def.propType || null,
      scale: def.scale || 1.0,
      bodyScaleX: def.bodyScaleX || 1.0
    });
    const [fx, fz, frot] = def.fairPos;
    const gy = town.getGroundHeight(fx, fz, 0.4);
    fig.group.position.set(fx, gy, fz);
    fig.group.rotation.y = frot;
    root.add(fig.group);

    const hitbox = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.55, 2.25, 8),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitbox.position.y = 1.12;
    fig.group.add(hitbox);

    const npcObj = {
      ...def,
      fig,
      x: fx,
      y: gy,
      z: fz,
      rotY: frot,
      targetX: fx,
      targetZ: fz,
      targetRotY: frot,
      walkCycle: Math.random() * 6.28,
      headYaw: 0,
      isShelteringNow: false,
      servedTea: false,
      dialogueIndex: 0
    };
    hitbox.userData.npc = npcObj;
    npcHitMeshes.push(hitbox);
    npcs.push(npcObj);
  }

  function applyWeatherSchedule(presetId, rainIntensity) {
    const isHeavyStorm = presetId === 'dusk_downpour' || rainIntensity > 0.74;
    for (const npc of npcs) {
      if (npc.onlyInPresets) {
        npc.fig.group.visible = npc.onlyInPresets.includes(presetId);
      } else {
        npc.fig.group.visible = true;
      }

      if (presetId === 'night_clearing' && npc.nightPos) {
        [npc.targetX, npc.targetZ, npc.targetRotY] = npc.nightPos;
        npc.isShelteringNow = false;
      } else if (isHeavyStorm && npc.stormPos) {
        [npc.targetX, npc.targetZ, npc.targetRotY] = npc.stormPos;
        npc.isShelteringNow = Boolean(npc.sheltersInTeahouse);
      } else {
        [npc.targetX, npc.targetZ, npc.targetRotY] = npc.fairPos;
        npc.isShelteringNow = false;
      }

      if (npc.fig.umbrella) {
        const npcZone = town.getZoneInfo(npc.targetX, npc.y, npc.targetZ);
        const needUmb = rainIntensity > 0.15 && !npcZone.sheltered;
        const c = npc.fig.umbrella.canopy;
        c.scale.set(needUmb ? 1 : 0.15, needUmb ? 1 : 1.5, needUmb ? 1 : 0.15);
      }
    }
  }

  function getNearestNpc(maxDist = 3.1) {
    if (boatState.active) {
      let best = null;
      let bestD = 4.6;
      for (const npc of npcs) {
        if (!npc.fig.group.visible) continue;
        const d = Math.hypot(npc.x - boatState.x, npc.z - boatState.z);
        if (d < bestD) {
          bestD = d;
          best = npc;
        }
      }
      return best;
    }

    let best = null;
    let bestD = maxDist;
    for (const npc of npcs) {
      if (!npc.fig.group.visible) continue;
      if (Math.abs(npc.y - playerState.y) > 1.35) continue;
      const d = Math.hypot(npc.x - playerState.x, npc.z - playerState.z);
      if (d < bestD) {
        bestD = d;
        best = npc;
      }
    }
    return best;
  }

  function countShelteringGuestsInTeahouse() {
    let total = 0;
    let served = 0;
    for (const npc of npcs) {
      if (npc.sheltersInTeahouse && npc.isShelteringNow) {
        const d = Math.hypot(npc.x - npc.targetX, npc.z - npc.targetZ);
        if (d < 1.8) {
          total++;
          if (npc.servedTea) served++;
        }
      }
    }
    return { total, served };
  }

  function update(elapsed, dt, moveInput, weatherState) {
    const waterY = town.getWaterLevel();
    const rain = weatherState.rainIntensity;
    const wind = weatherState.windStrength;

    // =======================================================================
    // A. 水路层：乌篷摇橹船物理模拟
    // =======================================================================
    if (boatState.pushCooldown > 0) boatState.pushCooldown = Math.max(0, boatState.pushCooldown - dt);

    if (boatState.active) {
      const throttle = moveInput.forward;
      const steer = moveInput.strafe;

      if (Math.abs(throttle) > 0.01) {
        boatState.vel += throttle * 3.85 * dt;
        boatState.oarPhase += dt * (4.2 + Math.abs(boatState.vel) * 0.6);
        boatState.angVel += Math.sin(boatState.oarPhase) * 0.12 * dt;
        if (Math.sin(boatState.oarPhase) * Math.sin(boatState.oarPhase - dt * 4.2) <= 0 && onBoatOarCallback) {
          onBoatOarCallback('stroke');
        }
      }

      boatState.angVel -= steer * 1.95 * dt;
      boatState.angVel *= Math.exp(-2.6 * dt);
      boatState.rotY += boatState.angVel * dt;

      boatState.vel *= Math.exp(-1.25 * dt);
      boatState.vel = THREE.MathUtils.clamp(boatState.vel, -2.6, 4.6);

      const vx = Math.sin(boatState.rotY) * boatState.vel;
      const vz = Math.cos(boatState.rotY) * boatState.vel;
      let nextX = boatState.x + vx * dt;
      let nextZ = THREE.MathUtils.clamp(boatState.z + vz * dt, -37.5, 36.5);

      const inArchZ = Math.abs(nextZ) < 2.8;
      const maxHalfChannel = inArchZ ? 3.55 : 4.25;
      if (Math.abs(nextX) > maxHalfChannel) {
        nextX = Math.sign(nextX) * maxHalfChannel;
        boatState.vel *= 0.78;
        boatState.angVel -= Math.sign(nextX) * 0.45 * dt;
      }

      boatState.x = nextX;
      boatState.z = nextZ;
      boatState.speedAbs = Math.abs(boatState.vel);
      boatState.moveSign = boatState.vel >= 0 ? 1 : -1;
      boatState.inBridgeArch = Math.abs(boatState.z) < 3.2 && Math.abs(boatState.x) < 3.8;

      playerState.x = boatState.x - Math.sin(boatState.rotY) * 1.38;
      playerState.z = boatState.z - Math.cos(boatState.rotY) * 1.38;
      playerState.y = waterY + 0.24;
      playerState.rotY = boatState.rotY;
      playerState.isMoving = false;
      playerState.isSheltered = true;
      playerState.isIndoor = false;
    } else {
      boatState.speedAbs = 0;
      boatState.inBridgeArch = false;
    }

    playerBoatObj.boat.position.set(
      boatState.x,
      waterY + Math.sin(elapsed * 1.9) * 0.025,
      boatState.z
    );
    playerBoatObj.boat.rotation.y = boatState.rotY;
    playerBoatObj.boat.rotation.z = Math.sin(elapsed * 1.5) * 0.022 - boatState.angVel * 0.06;
    if (playerBoatObj.oarPivot) {
      playerBoatObj.oarPivot.rotation.y = Math.sin(boatState.oarPhase) * 0.34;
      playerBoatObj.oarPivot.rotation.z = Math.cos(boatState.oarPhase) * 0.12;
    }

    // =======================================================================
    // B. 玩家立体四层行走、迎风阻力与双关节步态动画
    // =======================================================================
    if (!boatState.active && !playerState.sittingSpot) {
      let vx = moveInput.x;
      let vz = moveInput.z;

      if (Math.abs(vx) > 0.01 || Math.abs(vz) > 0.01) {
        playerState.targetPoint = null;
        destMarkerMat.opacity = 0;
      } else if (playerState.targetPoint) {
        const dx = playerState.targetPoint.x - playerState.x;
        const dz = playerState.targetPoint.z - playerState.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.22) {
          playerState.targetPoint = null;
          destMarkerMat.opacity = 0;
        } else {
          vx = dx / dist;
          vz = dz / dist;
        }
      }

      const zone = town.getZoneInfo(playerState.x, playerState.y, playerState.z);
      playerState.isSheltered = zone.sheltered;
      playerState.isIndoor = zone.indoor;
      playerState.surfaceType = zone.surfaceType;

      if (rain > 0.16 && !zone.sheltered && !playerState.umbrellaOpen) {
        playerState.bodyWetness = Math.min(1, playerState.bodyWetness + dt * (0.06 + rain * 0.14));
      } else {
        const nearStove = Math.hypot(
          playerState.x - town.teaStoveWorldPos.x,
          playerState.z - town.teaStoveWorldPos.z
        ) < 3.2;
        const dryRate = nearStove ? 0.35 : 0.08;
        playerState.bodyWetness = Math.max(0, playerState.bodyWetness - dt * dryRate);
      }

      const dryCol = new THREE.Color(0xffffff);
      const wetCol = new THREE.Color(0x8c9ca6);
      playerFig.robeMat.color.copy(dryCol).lerp(wetCol, playerState.bodyWetness * 0.85);

      const len = Math.hypot(vx, vz);
      if (len > 0.01) {
        const nx = vx / Math.max(1, len);
        const nz = vz / Math.max(1, len);

        let windDrag = 1.0;
        if (playerState.umbrellaOpen && !zone.sheltered && wind > 0.6) {
          const intoWind = -(nx * 0.85 + nz * 0.35);
          windDrag = THREE.MathUtils.clamp(1.0 - intoWind * 0.22 * wind, 0.68, 1.08);
        }
        playerState.windDragFactor = windDrag;
        const chillPenalty = 1.0 - playerState.bodyWetness * 0.18;
        const effSpeed = playerState.baseSpeed * windDrag * chillPenalty;

        const stepX = playerState.x + nx * effSpeed * dt;
        const stepZ = playerState.z + nz * effSpeed * dt;

        if (town.isWalkable(stepX, stepZ, playerState.y)) {
          playerState.x = stepX;
          playerState.z = stepZ;
        } else if (town.isWalkable(stepX, playerState.z, playerState.y)) {
          playerState.x = stepX;
        } else if (town.isWalkable(playerState.x, stepZ, playerState.y)) {
          playerState.z = stepZ;
        }

        const targetAngle = Math.atan2(nx, nz);
        let diff = targetAngle - playerState.rotY;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        playerState.rotY += diff * Math.min(1, dt * 11);

        const prevCycle = playerState.walkCycle;
        playerState.walkCycle += dt * 8.6 * windDrag;
        if (Math.floor(playerState.walkCycle / Math.PI) !== Math.floor(prevCycle / Math.PI)) {
          if (onFootstepCallback) {
            onFootstepCallback(playerState.surfaceType, weatherState.wetness, zone.sheltered);
          }
        }
        playerState.isMoving = true;
      } else {
        playerState.isMoving = false;
        playerState.windDragFactor = 1.0;
      }

      playerState.y = THREE.MathUtils.lerp(
        playerState.y,
        town.getGroundHeight(playerState.x, playerState.z, playerState.y),
        Math.min(1, dt * 16)
      );
    }

    playerFig.group.position.set(playerState.x, playerState.y, playerState.z);
    playerFig.group.rotation.y = playerState.rotY;
    playerFig.teaTray.visible = playerState.hasTeaTray && !boatState.active;

    // Animate Oil-Paper Umbrella Open/Fold & Water-Shake Spin
    if (playerFig.umbrella) {
      const targetOpen = playerState.umbrellaOpen && !boatState.active && !playerState.sittingSpot ? 1 : 0;
      playerState.umbrellaOpenFactor = THREE.MathUtils.lerp(
        playerState.umbrellaOpenFactor,
        targetOpen,
        Math.min(1, dt * 8.5)
      );
      const uf = playerState.umbrellaOpenFactor;
      const u = playerFig.umbrella;
      u.canopy.scale.set(
        THREE.MathUtils.lerp(0.14, 1.0, uf),
        THREE.MathUtils.lerp(1.5, 1.0, uf),
        THREE.MathUtils.lerp(0.14, 1.0, uf)
      );
      u.canopy.position.y = THREE.MathUtils.lerp(0.36, 0.56, uf);
      u.group.position.set(0.04, THREE.MathUtils.lerp(-0.25, 0.22, uf), THREE.MathUtils.lerp(0.12, 0.22, uf));
      const windTilt = uf * (!playerState.isSheltered ? wind * 0.08 : 0);
      u.group.rotation.x = THREE.MathUtils.lerp(1.32, 0.46 + windTilt, uf);

      if (playerState.shakeTimer > 0) {
        playerState.shakeTimer = Math.max(0, playerState.shakeTimer - dt);
        u.group.rotation.y += dt * 26.0;
      } else {
        u.group.rotation.y = 0;
      }
    }

    // Player articulated knees, torso breathing, cloak billow & arm kinematics
    if (playerState.sittingSpot) {
      playerFig.bodyPivot.position.y = -0.22;
      playerFig.leftLegPivot.rotation.x = -1.28;
      playerFig.rightLegPivot.rotation.x = -1.28;
      playerFig.leftKneePivot.rotation.x = 1.28;
      playerFig.rightKneePivot.rotation.x = 1.28;
      playerFig.leftArmPivot.rotation.x = -0.35;
      playerFig.rightArmPivot.rotation.x = -0.35;
      playerFig.headPivot.rotation.x = 0.06 + Math.sin(elapsed * 0.8) * 0.03;
    } else if (boatState.active) {
      playerFig.bodyPivot.position.y = 0;
      playerFig.leftLegPivot.rotation.x = -0.12;
      playerFig.rightLegPivot.rotation.x = 0.14;
      playerFig.leftKneePivot.rotation.x = 0.15;
      playerFig.rightKneePivot.rotation.x = 0.10;
      playerFig.bodyPivot.rotation.y = Math.sin(boatState.oarPhase) * 0.12;
      playerFig.rightArmPivot.rotation.x = -0.68 + Math.sin(boatState.oarPhase) * 0.36;
      playerFig.leftArmPivot.rotation.x = -0.48 + Math.sin(boatState.oarPhase) * 0.26;
      playerFig.headPivot.rotation.x = 0;
    } else if (playerState.isMoving) {
      const c = playerState.walkCycle;
      const swing = Math.sin(c) * 0.50;
      // Natural stride bob & subtle torso counter-twist
      playerFig.bodyPivot.position.y = Math.abs(Math.cos(c)) * 0.032;
      playerFig.bodyPivot.rotation.y = -swing * 0.08;
      playerFig.leftLegPivot.rotation.x = swing;
      playerFig.rightLegPivot.rotation.x = -swing;
      // Realistic knee flexion on lifting leg!
      playerFig.leftKneePivot.rotation.x = Math.max(0, -Math.cos(c)) * 0.56;
      playerFig.rightKneePivot.rotation.x = Math.max(0, Math.cos(c)) * 0.56;

      playerFig.leftArmPivot.rotation.x = playerState.hasTeaTray ? -0.72 : -swing * 0.52;
      playerFig.rightArmPivot.rotation.x =
        playerState.umbrellaOpenFactor > 0.3 ? -0.64 + swing * 0.07 : swing * 0.52;
      playerFig.headPivot.rotation.x = 0.03;
      if (playerFig.cloak) {
        playerFig.cloak.rotation.x = 0.16 + Math.sin(c * 2.0) * 0.04 + wind * 0.04;
      }
    } else {
      // Subtle idle breathing & wind cloak sway
      playerFig.bodyPivot.position.y = Math.sin(elapsed * 2.1) * 0.008;
      playerFig.bodyPivot.rotation.y *= 0.85;
      playerFig.leftLegPivot.rotation.x *= 0.85;
      playerFig.rightLegPivot.rotation.x *= 0.85;
      playerFig.leftKneePivot.rotation.x *= 0.85;
      playerFig.rightKneePivot.rotation.x *= 0.85;
      playerFig.leftArmPivot.rotation.x = playerState.hasTeaTray ? -0.72 : Math.sin(elapsed * 1.8) * 0.035;
      playerFig.rightArmPivot.rotation.x =
        playerState.umbrellaOpenFactor > 0.3 ? -0.64 : -Math.sin(elapsed * 1.8) * 0.035;
      playerFig.headPivot.rotation.x = Math.sin(elapsed * 1.2) * 0.02;
      if (playerFig.cloak) {
        playerFig.cloak.rotation.x = 0.05 + Math.sin(elapsed * 2.4) * 0.025 * wind;
      }
    }

    // =======================================================================
    // C. 18 位镇民：步态、坐姿对弈/编竹、打铁/捣衣/抚琴劳作动作与玩家靠近转头注视！
    // =======================================================================
    for (const npc of npcs) {
      if (!npc.fig.group.visible) continue;
      const dx = npc.targetX - npc.x;
      const dz = npc.targetZ - npc.z;
      const dist = Math.hypot(dx, dz);

      if (dist > 0.12) {
        const spd = npc.isShelteringNow ? 3.1 : 1.65;
        const step = Math.min(dist, spd * dt);
        npc.x += (dx / dist) * step;
        npc.z += (dz / dist) * step;
        npc.rotY = Math.atan2(dx, dz);
        npc.walkCycle += dt * (npc.isShelteringNow ? 11.0 : 6.5);

        const c = npc.walkCycle;
        const sw = Math.sin(c) * 0.48;
        npc.fig.bodyPivot.position.y = Math.abs(Math.cos(c)) * 0.028;
        npc.fig.leftLegPivot.rotation.x = sw;
        npc.fig.rightLegPivot.rotation.x = -sw;
        npc.fig.leftKneePivot.rotation.x = Math.max(0, -Math.cos(c)) * 0.52;
        npc.fig.rightKneePivot.rotation.x = Math.max(0, Math.cos(c)) * 0.52;
        npc.fig.leftArmPivot.rotation.x = -sw * 0.48;
        if (!npc.fig.umbrella) npc.fig.rightArmPivot.rotation.x = sw * 0.48;

        // Peddler's bamboo shoulder pole bounces rhythmically while walking!
        if (npc.fig.propAnimGroup) {
          npc.fig.propAnimGroup.rotation.z = Math.sin(c * 2.0) * 0.045;
        }
      } else {
        npc.rotY = npc.targetRotY;
        const isSeatedNow = Boolean(npc.seatedInFairWeather && !npc.isShelteringNow);

        if (isSeatedNow) {
          // Seated naturally on corridor bench / Weiqi stone stool!
          npc.fig.bodyPivot.position.y = -0.24;
          npc.fig.leftLegPivot.rotation.x = -1.25;
          npc.fig.rightLegPivot.rotation.x = -1.25;
          npc.fig.leftKneePivot.rotation.x = 1.25;
          npc.fig.rightKneePivot.rotation.x = 1.25;
        } else {
          npc.fig.bodyPivot.position.y = Math.sin(elapsed * 2.0 + npc.x) * 0.007;
          npc.fig.leftLegPivot.rotation.x *= 0.85;
          npc.fig.rightLegPivot.rotation.x *= 0.85;
          npc.fig.leftKneePivot.rotation.x *= 0.85;
          npc.fig.rightKneePivot.rotation.x *= 0.85;
        }

        // Lively role-specific artisan work animations
        if (npc.id === 'ouyang_tie') {
          const strike = Math.pow(Math.abs(Math.sin(elapsed * 3.1)), 1.6);
          npc.fig.rightArmPivot.rotation.x = -0.35 - strike * 0.95;
          npc.fig.bodyPivot.rotation.x = strike * 0.08;
        } else if (npc.id === 'wen_zhiyi') {
          npc.fig.rightArmPivot.rotation.x = -0.58 + Math.sin(elapsed * 5.2) * 0.14;
          npc.fig.leftArmPivot.rotation.x = -0.68 + Math.cos(elapsed * 3.6) * 0.08;
        } else if (npc.id === 'ayun' && !npc.isShelteringNow) {
          // Crouching slightly at waterside dock beating laundry with wooden mallet
          npc.fig.bodyPivot.position.y = -0.14;
          npc.fig.leftLegPivot.rotation.x = -0.45;
          npc.fig.rightLegPivot.rotation.x = -0.45;
          npc.fig.leftKneePivot.rotation.x = 0.65;
          npc.fig.rightKneePivot.rotation.x = 0.65;
          npc.fig.rightArmPivot.rotation.x = -0.42 - Math.abs(Math.sin(elapsed * 3.6)) * 0.45;
        } else if (npc.id === 'zhao_miejiang') {
          // Hands weaving split-bamboo strips
          npc.fig.leftArmPivot.rotation.x = -0.62 + Math.sin(elapsed * 4.2) * 0.12;
          npc.fig.rightArmPivot.rotation.x = -0.62 - Math.sin(elapsed * 4.2) * 0.12;
        } else if ((npc.id === 'qin_sulao' || npc.id === 'lu_juren') && isSeatedNow) {
          // Alternating thoughtful Weiqi stone placement gesture
          const myTurn = Math.sin(elapsed * 0.45 + (npc.id === 'qin_sulao' ? 0 : Math.PI)) > 0.35;
          npc.fig.rightArmPivot.rotation.x = THREE.MathUtils.lerp(
            npc.fig.rightArmPivot.rotation.x,
            myTurn ? -0.82 : -0.32,
            dt * 3.0
          );
          npc.fig.leftArmPivot.rotation.x = -0.32;
        } else if (npc.id === 'su_mubai') {
          // Gently fanning with folding fan
          npc.fig.rightArmPivot.rotation.x = -0.52 + Math.sin(elapsed * 2.6) * 0.14;
        } else {
          npc.fig.leftArmPivot.rotation.x = Math.sin(elapsed * 1.6 + npc.x) * 0.04;
        }

        // Lifelike Head-Look Tracking: NPC gently turns head toward nearby player!
        const pdx = playerState.x - npc.x;
        const pdz = playerState.z - npc.z;
        const pDist = Math.hypot(pdx, pdz);
        let targetHeadYaw = Math.sin(elapsed * 0.7 + npc.z) * 0.08;
        let targetHeadPitch = 0.02;
        if (pDist < 4.5 && Math.abs(playerState.y - npc.y) < 1.5) {
          const worldBearing = Math.atan2(pdx, pdz);
          let relYaw = worldBearing - npc.rotY;
          while (relYaw > Math.PI) relYaw -= Math.PI * 2;
          while (relYaw < -Math.PI) relYaw += Math.PI * 2;
          if (Math.abs(relYaw) < 1.35) {
            targetHeadYaw = THREE.MathUtils.clamp(relYaw * 0.65, -0.58, 0.58);
            targetHeadPitch = -0.03;
          }
        }
        npc.headYaw = THREE.MathUtils.lerp(npc.headYaw, targetHeadYaw, Math.min(1, dt * 4.5));
        npc.fig.headPivot.rotation.y = npc.headYaw;
        npc.fig.headPivot.rotation.x = THREE.MathUtils.lerp(
          npc.fig.headPivot.rotation.x,
          targetHeadPitch,
          Math.min(1, dt * 4.0)
        );
      }

      npc.y = town.getGroundHeight(npc.x, npc.z, npc.y);
      npc.fig.group.position.set(npc.x, npc.y, npc.z);
      npc.fig.group.rotation.y = npc.rotY;
    }
  }

  return {
    playerFig,
    playerState,
    boatState,
    npcs,
    npcHitMeshes,
    toggleUmbrella,
    canBoardBoat,
    canDisembarkBoat,
    toggleBoatBoarding,
    pushOffBridgeWall,
    toggleSitAtSpot,
    getNearestGazingSpot,
    setWalkTarget,
    applyWeatherSchedule,
    getNearestNpc,
    countShelteringGuestsInTeahouse,
    setOnFootstep: (fn) => { onFootstepCallback = fn; },
    setOnUmbrellaShake: (fn) => { onUmbrellaShakeCallback = fn; },
    setOnBoatOar: (fn) => { onBoatOarCallback = fn; },
    update
  };
}
