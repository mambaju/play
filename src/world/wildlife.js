import * as THREE from 'three';

/**
 * 江南水乡动态生灵生态系统（让古镇真正“栩栩如生”）
 * 1. 碧波锦鲤群（红白、黄金、三色锦鲤在荷叶与河埠下摆尾游弋，遇乌篷船惊散）
 * 2. 太湖白鹭（芦苇浅滩涉水啄鱼 + 贴水振翅滑翔掠过烟波河）
 * 3. 江南剪尾雨燕（绕烟波石拱桥与沿河廊檐回旋翻飞、倾斜过弯）
 * 4. 听雨茶肆炭火泥炉旁蜷睡的橘白狸猫（随炉火微弱呼吸、偶动耳尖与尾梢）
 * 5. 夜雨初霁芦苇与芭蕉丛中的点点流萤
 */
export function createWildlifeEcology(scene, town) {
  const root = new THREE.Group();
  scene.add(root);

  // =========================================================================
  // 1. 碧波锦鲤群 (18 Sculpted Swimming Brocade Koi Fish)
  // =========================================================================
  const koiBodyPts = [
    new THREE.Vector2(0.002, -0.22), // Tail peduncle
    new THREE.Vector2(0.022, -0.14),
    new THREE.Vector2(0.052, -0.02),
    new THREE.Vector2(0.064, 0.08),  // Plump torso
    new THREE.Vector2(0.048, 0.17),
    new THREE.Vector2(0.018, 0.22),  // Snout
    new THREE.Vector2(0.001, 0.23)
  ];
  const koiBodyGeom = new THREE.LatheGeometry(koiBodyPts, 10);
  koiBodyGeom.rotateX(Math.PI * 0.5); // +Z is snout, -Z is tail
  koiBodyGeom.scale(0.85, 1.12, 1.0);

  const koiTailGeom = new THREE.ConeGeometry(0.065, 0.13, 4);
  koiTailGeom.rotateX(Math.PI * 0.5);
  koiTailGeom.scale(0.24, 1.15, 1.0);

  const koiFinGeom = new THREE.ConeGeometry(0.036, 0.08, 3);
  koiFinGeom.scale(1.0, 0.2, 0.8);

  const koiPalettes = [
    { body: 0xe34b2b, spot: 0xf7f2ea }, // 红白锦鲤
    { body: 0xf2efe6, spot: 0xd93b22 }, // 白底丹顶
    { body: 0xeb9c2d, spot: 0xfff2cf }  // 黄金锦鲤
  ];

  const koiSchools = [
    { cx: -2.2, cz: -9.5, radius: 2.6 }, // Beside Teahouse veranda
    { cx: 2.4, cz: -11.5, radius: 2.8 }, // Beneath Water Pavilion lotus pads
    { cx: -1.8, cz: 7.5, radius: 2.5 }   // South of Stone Arch Bridge
  ];

  const koiList = [];
  for (let i = 0; i < 18; i++) {
    const school = koiSchools[i % koiSchools.length];
    const pal = koiPalettes[i % koiPalettes.length];

    const bodyMat = new THREE.MeshStandardMaterial({
      color: pal.body,
      emissive: new THREE.Color(pal.body),
      emissiveIntensity: 0.18,
      roughness: 0.22
    });
    const spotMat = new THREE.MeshStandardMaterial({
      color: pal.spot,
      roughness: 0.25
    });

    const fish = new THREE.Group();
    const scale = 0.78 + (i % 4) * 0.14;
    fish.scale.setScalar(scale);

    const torso = new THREE.Mesh(koiBodyGeom, bodyMat);
    const patch = new THREE.Mesh(new THREE.SphereGeometry(0.046, 8, 6), spotMat);
    patch.scale.set(0.88, 0.65, 1.45);
    patch.position.set(0, 0.025, 0.04);
    fish.add(torso, patch);

    for (const sx of [-1, 1]) {
      const fin = new THREE.Mesh(koiFinGeom, spotMat);
      fin.position.set(sx * 0.055, -0.01, 0.06);
      fin.rotation.z = -sx * 1.1;
      fin.rotation.y = sx * 0.4;
      fish.add(fin);
    }

    const tailPivot = new THREE.Group();
    tailPivot.position.z = -0.20;
    const tail = new THREE.Mesh(koiTailGeom, spotMat);
    tail.position.z = -0.055;
    tailPivot.add(tail);
    fish.add(tailPivot);

    root.add(fish);
    const ang = (i / 18) * Math.PI * 2;
    koiList.push({
      group: fish,
      tailPivot,
      school,
      angle: ang,
      orbitR: 0.8 + (i % 5) * 0.42,
      speed: (0.38 + (i % 4) * 0.11) * (i % 2 === 0 ? 1 : -1),
      phase: i * 1.7,
      fleeX: 0,
      fleeZ: 0
    });
  }

  // =========================================================================
  // 2. 太湖白鹭 (Wading Reed-Marsh White Egrets & Low-Skimming River Egrets)
  // =========================================================================
  const egretWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf4f6f4, roughness: 0.55, side: THREE.DoubleSide });
  const egretBeakMat = new THREE.MeshStandardMaterial({ color: 0xe09b2d, roughness: 0.4 });
  const egretLegMat = new THREE.MeshStandardMaterial({ color: 0x222628, roughness: 0.6 });

  function buildEgretModel(isFlying = false) {
    const bird = new THREE.Group();

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), egretWhiteMat);
    body.scale.set(0.76, 0.82, 1.65);
    bird.add(body);

    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 5), egretWhiteMat);
    tail.rotation.x = -Math.PI * 0.52;
    tail.scale.set(1.0, 1.0, 0.3);
    tail.position.set(0, 0.02, -0.24);
    bird.add(tail);

    // Graceful S-curved egret neckPivot
    const neckPivot = new THREE.Group();
    neckPivot.position.set(0, 0.05, 0.18);
    const neckPts = isFlying
      ? [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.08, 0.14), new THREE.Vector3(0, 0.05, 0.28)]
      : [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.20, -0.03), new THREE.Vector3(0, 0.38, 0.08)];
    const neck = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(neckPts), 8, 0.024, 6, false),
      egretWhiteMat
    );
    const headPos = neckPts[2];
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.044, 8, 8), egretWhiteMat);
    head.position.copy(headPos);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.16, 6), egretBeakMat);
    beak.rotation.x = Math.PI * 0.55;
    beak.position.set(headPos.x, headPos.y - 0.01, headPos.z + 0.10);
    neckPivot.add(neck, head, beak);
    bird.add(neckPivot);

    let leftWing = null;
    let rightWing = null;
    if (isFlying) {
      for (const sx of [-1, 1]) {
        const wPivot = new THREE.Group();
        wPivot.position.set(sx * 0.07, 0.05, 0.02);
        const innerW = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.24), egretWhiteMat);
        innerW.rotation.x = -Math.PI * 0.5;
        innerW.position.set(sx * 0.23, 0, -0.02);
        const outerTip = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.18), egretWhiteMat);
        outerTip.rotation.x = -Math.PI * 0.5;
        outerTip.rotation.z = -sx * 0.24;
        outerTip.position.set(sx * 0.58, -0.02, -0.06);
        wPivot.add(innerW, outerTip);
        bird.add(wPivot);
        if (sx < 0) leftWing = wPivot;
        else rightWing = wPivot;
      }
      // Trailing legs tucked horizontally behind flying egret
      for (const sx of [-0.04, 0.04]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.007, 0.42, 5), egretLegMat);
        leg.rotation.x = Math.PI * 0.48;
        leg.position.set(sx, -0.03, -0.34);
        bird.add(leg);
      }
    } else {
      // Long slender wading legs standing in shallow marsh water
      for (const sx of [-0.045, 0.045]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.008, 0.48, 5), egretLegMat);
        leg.position.set(sx, -0.24, 0.0);
        bird.add(leg);
      }
    }

    return { bird, neckPivot, leftWing, rightWing };
  }

  const wadingEgrets = [];
  for (const [wx, wz, wrot, phase] of [
    [-3.6, 33.8, 1.2, 0.0],
    [3.7, 34.6, -1.4, 2.4]
  ]) {
    const eg = buildEgretModel(false);
    eg.bird.position.set(wx, 0.12, wz);
    eg.bird.rotation.y = wrot;
    root.add(eg.bird);
    wadingEgrets.push({ ...eg, baseX: wx, baseZ: wz, phase });
  }

  const flyingEgrets = [];
  for (let i = 0; i < 2; i++) {
    const eg = buildEgretModel(true);
    root.add(eg.bird);
    flyingEgrets.push({
      ...eg,
      phase: i * Math.PI,
      radiusX: 3.1,
      radiusZ: 24.0,
      centerZ: 6.0,
      speed: 0.24 + i * 0.04
    });
  }

  // =========================================================================
  // 3. 江南剪尾雨燕 (6 Fork-Tailed Swallows Swooping Around Bridge & Eaves)
  // =========================================================================
  const swallowDarkMat = new THREE.MeshStandardMaterial({ color: 0x17202b, roughness: 0.45, side: THREE.DoubleSide });
  const swallowBellyMat = new THREE.MeshStandardMaterial({ color: 0xebe8e0, roughness: 0.6 });

  function buildSwallowModel() {
    const sw = new THREE.Group();
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.20, 7), swallowDarkMat);
    body.rotation.x = Math.PI * 0.5;
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), swallowBellyMat);
    belly.scale.set(0.85, 0.6, 1.6);
    belly.position.set(0, -0.012, 0.01);
    sw.add(body, belly);

    // Signature scissor-forked swallow tail ("剪刀尾")
    for (const sx of [-1, 1]) {
      const fork = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.16, 4), swallowDarkMat);
      fork.rotation.x = -Math.PI * 0.5;
      fork.rotation.y = sx * 0.24;
      fork.position.set(sx * 0.025, 0, -0.14);
      sw.add(fork);
    }

    let leftWing = null;
    let rightWing = null;
    for (const sx of [-1, 1]) {
      const wp = new THREE.Group();
      wp.position.set(sx * 0.025, 0.01, 0.03);
      const wingShape = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.28, 3), swallowDarkMat);
      wingShape.scale.set(1.0, 1.0, 0.12);
      wingShape.rotation.z = -sx * Math.PI * 0.5;
      wingShape.rotation.y = -sx * 0.36; // Swept-back crescent swallow wing!
      wingShape.position.set(sx * 0.13, 0, -0.04);
      wp.add(wingShape);
      sw.add(wp);
      if (sx < 0) leftWing = wp;
      else rightWing = wp;
    }
    return { sw, leftWing, rightWing };
  }

  const swallows = [];
  for (let i = 0; i < 6; i++) {
    const m = buildSwallowModel();
    root.add(m.sw);
    swallows.push({
      ...m,
      seed: i * 1.15,
      speed: 0.72 + (i % 3) * 0.12,
      altBase: 2.3 + (i % 3) * 0.85,
      loopCenterZ: -8 + i * 5.2
    });
  }

  // =========================================================================
  // 4. 听雨茶肆泥炉旁蜷睡的橘白狸花猫 (Sleeping Teahouse Hearth Cat!)
  // =========================================================================
  const catGroup = new THREE.Group();
  // Placed right beside the warm glowing charcoal tea stove inside 1F 听雨茶肆!
  catGroup.position.set(-11.82, 0.28, -10.88);
  catGroup.rotation.y = 0.65;
  root.add(catGroup);

  const strawMat = new THREE.MeshStandardMaterial({ color: 0xb89b67, roughness: 0.88 });
  const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.29, 0.045, 14), strawMat);
  cushion.position.y = 0.022;
  catGroup.add(cushion);

  const catOrangeMat = new THREE.MeshStandardMaterial({ color: 0xc97b38, roughness: 0.72 });
  const catWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf0ebe1, roughness: 0.75 });
  const catEarPink = new THREE.MeshStandardMaterial({ color: 0xd98c8c, roughness: 0.6 });

  const catBody = new THREE.Mesh(new THREE.SphereGeometry(0.165, 12, 10), catOrangeMat);
  catBody.scale.set(1.18, 0.66, 0.96);
  catBody.position.set(0, 0.11, 0);
  catBody.castShadow = true;
  catGroup.add(catBody);

  const catBackPatch = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), catWhiteMat);
  catBackPatch.scale.set(0.9, 0.62, 0.85);
  catBackPatch.position.set(0.05, 0.10, 0.05);
  catGroup.add(catBackPatch);

  const catHead = new THREE.Group();
  catHead.position.set(0.13, 0.13, 0.09);
  catHead.rotation.y = 0.45;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 10), catOrangeMat);
  skull.scale.set(1.05, 0.92, 1.0);
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), catWhiteMat);
  muzzle.position.set(0, -0.022, 0.068);
  catHead.add(skull, muzzle);

  const catEars = [];
  for (const sx of [-1, 1]) {
    const earPivot = new THREE.Group();
    earPivot.position.set(sx * 0.055, 0.068, 0.01);
    const earOuter = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.068, 4), catOrangeMat);
    earOuter.rotation.y = Math.PI * 0.25;
    const earInner = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.045, 4), catEarPink);
    earInner.position.set(0, -0.004, 0.012);
    earInner.rotation.y = Math.PI * 0.25;
    earPivot.add(earOuter, earInner);
    earPivot.rotation.z = -sx * 0.28;
    catHead.add(earPivot);
    catEars.push(earPivot);
  }
  catGroup.add(catHead);

  // Curled cat tail gently swaying at tip
  const catTailPivot = new THREE.Group();
  catTailPivot.position.set(-0.16, 0.07, -0.04);
  const tailPts = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-0.08, 0.01, 0.12),
    new THREE.Vector3(0.04, 0.02, 0.22)
  ];
  const catTail = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tailPts), 8, 0.022, 6, false),
    catOrangeMat
  );
  catTailPivot.add(catTail);
  catGroup.add(catTailPivot);

  // =========================================================================
  // 5. 夜雨初霁流萤群 (36 Post-Rain Glowing Fireflies near Reeds & Plantains)
  // =========================================================================
  const FIREFLY_COUNT = 36;
  const fireflyGroup = new THREE.Group();
  root.add(fireflyGroup);

  const fireflyMat = new THREE.MeshBasicMaterial({
    color: 0xd8ff7a,
    transparent: true,
    opacity: 0.9
  });
  const fireflyGeom = new THREE.SphereGeometry(0.028, 6, 6);
  const fireflies = [];
  const fireflyZones = [
    [-8.5, 1.3, -4.4],
    [5.9, 1.3, -7.8],
    [-4.2, 1.1, 31.5],
    [4.4, 1.1, 32.5],
    [7.1, 1.2, -11.5],
    [-8.6, 1.3, 17.8]
  ];
  for (let i = 0; i < FIREFLY_COUNT; i++) {
    const z = fireflyZones[i % fireflyZones.length];
    const m = new THREE.Mesh(fireflyGeom, fireflyMat.clone());
    fireflyGroup.add(m);
    fireflies.push({
      mesh: m,
      mat: m.material,
      hx: z[0] + (Math.random() - 0.5) * 3.4,
      hy: z[1] + Math.random() * 1.4,
      hz: z[2] + (Math.random() - 0.5) * 3.4,
      phase: Math.random() * 6.28,
      speed: 0.8 + Math.random() * 0.9
    });
  }

  // =========================================================================
  // Per-Frame Living Ecology Update
  // =========================================================================
  function update(elapsed, dt, weatherState, activeBoat = null) {
    const waterY = town.getWaterLevel();
    const isDownpour = weatherState.rainIntensity > 0.78;

    // 1. Update Swimming Brocade Koi Fish
    for (const k of koiList) {
      k.angle += k.speed * dt;
      const targetX = THREE.MathUtils.clamp(
        k.school.cx + Math.cos(k.angle) * k.orbitR + Math.sin(elapsed * 0.7 + k.phase) * 0.35,
        -3.8,
        3.8
      );
      const targetZ = k.school.cz + Math.sin(k.angle) * (k.orbitR * 1.35);

      // Startle & dart aside smoothly when player's Wupeng boat glides close!
      if (activeBoat) {
        const bdx = (targetX + k.fleeX) - activeBoat.x;
        const bdz = (targetZ + k.fleeZ) - activeBoat.z;
        const bd = Math.hypot(bdx, bdz);
        if (bd < 2.8 && bd > 0.01) {
          k.fleeX += (bdx / bd) * 3.5 * dt;
          k.fleeZ += (bdz / bd) * 3.5 * dt;
        }
      }
      k.fleeX *= Math.exp(-1.4 * dt);
      k.fleeZ *= Math.exp(-1.4 * dt);

      const prevX = k.group.position.x;
      const prevZ = k.group.position.z;
      const nx = THREE.MathUtils.clamp(targetX + k.fleeX, -3.9, 3.9);
      const nz = targetZ + k.fleeZ;

      k.group.position.set(nx, waterY - 0.075 + Math.sin(elapsed * 2.1 + k.phase) * 0.015, nz);
      const vx = nx - prevX;
      const vz = nz - prevZ;
      if (vx * vx + vz * vz > 1e-6) {
        k.group.rotation.y = Math.atan2(vx, vz);
      }
      // S-wave body wiggle & brisk tail-fin propulsion
      const swimFreq = 8.5 + Math.hypot(k.fleeX, k.fleeZ) * 6.0;
      k.tailPivot.rotation.y = Math.sin(elapsed * swimFreq + k.phase) * 0.46;
      k.group.rotation.z = Math.sin(elapsed * swimFreq + k.phase) * 0.06;
    }

    // 2. Update Wading & Low-Skimming White Egrets
    for (const weg of wadingEgrets) {
      weg.bird.position.y = Math.max(0.08, waterY + 0.46);
      // Occasional patient fishing head-dip motion
      const dipCycle = Math.sin(elapsed * 0.85 + weg.phase);
      const dip = dipCycle > 0.78 ? Math.sin(((dipCycle - 0.78) / 0.22) * Math.PI) * 0.65 : 0;
      weg.neckPivot.rotation.x = dip + Math.sin(elapsed * 1.4 + weg.phase) * 0.05;
    }

    for (const feg of flyingEgrets) {
      feg.bird.visible = !isDownpour; // Egrets shelter in reeds during heavy downpours
      if (!feg.bird.visible) continue;
      const t = elapsed * feg.speed + feg.phase;
      const px = Math.sin(t) * feg.radiusX;
      const pz = feg.centerZ + Math.cos(t) * feg.radiusZ;
      const py = waterY + 2.4 + Math.sin(t * 2.0) * 0.65;

      const dx = Math.cos(t) * feg.radiusX * feg.speed;
      const dz = -Math.sin(t) * feg.radiusZ * feg.speed;
      feg.bird.position.set(px, py, pz);
      feg.bird.rotation.y = Math.atan2(dx, dz);
      feg.bird.rotation.z = -dx * 0.22;

      // Alternate slow graceful wingbeats with outstretched glides
      const glideMask = Math.sin(elapsed * 0.9 + feg.phase) > 0.25 ? 0.15 : 1.0;
      const flap = Math.sin(elapsed * 5.4 + feg.phase) * 0.52 * glideMask;
      feg.leftWing.rotation.z = -flap;
      feg.rightWing.rotation.z = flap;
    }

    // 3. Update Swooping Fork-Tailed Rain Swallows ("斜风细雨不须归")
    for (const sw of swallows) {
      const t = elapsed * sw.speed + sw.seed;
      // Figure-8 swooping flight across canal & beneath eaves
      const px = Math.sin(t * 1.3) * 4.8;
      const pz = sw.loopCenterZ + Math.cos(t * 0.85) * 9.5;
      const py = sw.altBase + Math.sin(t * 2.1) * 0.65;

      const vx = Math.cos(t * 1.3) * 1.3 * 4.8;
      const vz = -Math.sin(t * 0.85) * 0.85 * 9.5;
      sw.sw.position.set(px, py, pz);
      sw.sw.rotation.y = Math.atan2(vx, vz);
      // Dynamic aerodynamic roll banking into curves!
      sw.sw.rotation.z = THREE.MathUtils.clamp(-vx * 0.085, -0.58, 0.58);

      const flutter = Math.sin(elapsed * 16.5 + sw.seed * 3.0) * 0.58;
      sw.leftWing.rotation.z = -flutter;
      sw.rightWing.rotation.z = flutter;
    }

    // 4. Sleeping Teahouse Hearth Cat Breathing, Ear Flick & Lazy Tail Sway
    const breath = 1.0 + Math.sin(elapsed * 1.9) * 0.035;
    catBody.scale.set(1.18 * breath, 0.66 * breath, 0.96);
    catTailPivot.rotation.y = Math.sin(elapsed * 1.25) * 0.16;
    const earTwitch = Math.sin(elapsed * 3.7) > 0.96 ? Math.sin(elapsed * 38.0) * 0.22 : 0;
    catEars[0].rotation.z = 0.28 + earTwitch;

    // 5. Post-Rain Fireflies in 夜雨初霁
    fireflyGroup.visible = weatherState.presetId === 'night_clearing';
    if (fireflyGroup.visible) {
      for (const ff of fireflies) {
        const t = elapsed * ff.speed + ff.phase;
        ff.mesh.position.set(
          ff.hx + Math.sin(t * 0.9) * 0.75,
          ff.hy + Math.sin(t * 1.4) * 0.35,
          ff.hz + Math.cos(t * 0.8) * 0.75
        );
        const pulse = Math.max(0.08, Math.pow(Math.sin(t * 2.1) * 0.5 + 0.5, 2.2));
        ff.mat.opacity = pulse * 0.92;
      }
    }
  }

  return {
    root,
    update
  };
}
