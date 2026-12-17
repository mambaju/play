import * as THREE from 'three';

export const ATMOSPHERE_PRESETS = {
  misty_day: {
    id: 'misty_day',
    label: '烟雨江南',
    poem: '天青色等烟雨，水墨远山笼轻纱',
    skyColor: 0x9fb0b2,
    fogColor: 0x9db0b2,
    fogDensity: 0.0175,
    ambientColor: 0xc9d8d9,
    ambientIntensity: 1.05,
    sunColor: 0xe6efef,
    sunIntensity: 1.15,
    sunPos: [18, 28, -14],
    rainIntensity: 0.72,
    lanternGlow: 0.65,
    windowGlow: 0.35,
    riverLanternVisible: false,
    lightningChance: 0,
    mountainTint: [0x516568, 0x677c80, 0x7e9396]
  },
  dusk_rain: {
    id: 'dusk_rain',
    label: '暮色听雨',
    poem: '暮霭沉沉楚天阔，朱灯初上映湿阶',
    skyColor: 0x3b4b59,
    fogColor: 0x3d4d5b,
    fogDensity: 0.019,
    ambientColor: 0x7b8ea3,
    ambientIntensity: 0.72,
    sunColor: 0xffad66,
    sunIntensity: 0.95,
    sunPos: [-24, 11, -18],
    rainIntensity: 0.65,
    lanternGlow: 1.85,
    windowGlow: 1.25,
    riverLanternVisible: true,
    lightningChance: 0,
    mountainTint: [0x24313d, 0x2e3d4b, 0x364655]
  },
  night_jianghu: {
    id: 'night_jianghu',
    label: '夜雨江湖',
    poem: '江湖夜雨十年灯，河灯千点渡寒波',
    skyColor: 0x101923,
    fogColor: 0x121c27,
    fogDensity: 0.021,
    ambientColor: 0x3d536b,
    ambientIntensity: 0.48,
    sunColor: 0x7aa2cc,
    sunIntensity: 0.42,
    sunPos: [14, 24, 16],
    rainIntensity: 0.92,
    lanternGlow: 2.35,
    windowGlow: 1.65,
    riverLanternVisible: true,
    lightningChance: 0.16,
    mountainTint: [0x0a1118, 0x0e1620, 0x111b26]
  },
  after_rain: {
    id: 'after_rain',
    label: '雨后初霁',
    poem: '宿雨初收山色新，柳风吹絮渡桥来',
    skyColor: 0xc2d3cf,
    fogColor: 0xc4d4d0,
    fogDensity: 0.0105,
    ambientColor: 0xdce8e3,
    ambientIntensity: 1.15,
    sunColor: 0xfff0d4,
    sunIntensity: 1.85,
    sunPos: [24, 26, 12],
    rainIntensity: 0.06,
    lanternGlow: 0.25,
    windowGlow: 0.15,
    riverLanternVisible: false,
    lightningChance: 0,
    mountainTint: [0x4c665f, 0x648079, 0x7d9992]
  }
};

/**
 * 构建烟雨斜织雨丝、河面/石板水花涟漪、江面流岚水汽、漂流荷花河灯与竹叶飘落系统
 */
export function createWeatherSystem(scene, town) {
  const group = new THREE.Group();
  scene.add(group);

  // =========================================================================
  // 1. 烟雨斜织雨丝 (2,200 Slanting Raindrop Streaks)
  // =========================================================================
  const MAX_DROPS = 2200;
  const rainPositions = new Float32Array(MAX_DROPS * 6);
  const rainSpeeds = new Float32Array(MAX_DROPS);
  const rainSeeds = new Float32Array(MAX_DROPS * 3);

  const areaSpan = 46;
  const maxH = 24;

  for (let i = 0; i < MAX_DROPS; i++) {
    const x = (Math.random() - 0.5) * areaSpan;
    const y = Math.random() * maxH;
    const z = (Math.random() - 0.5) * areaSpan;
    rainSeeds[i * 3] = x;
    rainSeeds[i * 3 + 1] = y;
    rainSeeds[i * 3 + 2] = z;
    rainSpeeds[i] = 15 + Math.random() * 7;
  }

  const rainGeom = new THREE.BufferGeometry();
  rainGeom.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainMat = new THREE.LineBasicMaterial({
    color: 0xd8e8eb,
    transparent: true,
    opacity: 0.36,
    depthWrite: false
  });
  const rainLines = new THREE.LineSegments(rainGeom, rainMat);
  rainLines.frustumCulled = false;
  group.add(rainLines);

  // =========================================================================
  // 2. 雨滴落水与青石街面涟漪 (Expanding Raindrop Ripples)
  // =========================================================================
  const RIPPLE_COUNT = 68;
  const rippleGeom = new THREE.RingGeometry(0.05, 0.085, 16);
  rippleGeom.rotateX(-Math.PI * 0.5);

  const ripples = [];
  for (let i = 0; i < RIPPLE_COUNT; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xd9eaec,
      transparent: true,
      opacity: 0,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(rippleGeom, mat);
    group.add(mesh);
    ripples.push({
      mesh,
      mat,
      age: Math.random(),
      duration: 0.65 + Math.random() * 0.55
    });
    respawnRipple(ripples[i]);
  }

  function respawnRipple(r) {
    const onCanal = Math.random() < 0.56;
    if (onCanal) {
      r.mesh.position.set(
        (Math.random() - 0.5) * 9.2,
        -0.33,
        (Math.random() - 0.5) * 52
      );
    } else {
      const bank = Math.random() < 0.5 ? -1 : 1;
      const rx = bank * (5.8 + Math.random() * 8.5);
      const rz = (Math.random() - 0.5) * 44;
      r.mesh.position.set(rx, town.getGroundHeight(rx, rz) + 0.02, rz);
    }
  }

  // =========================================================================
  // 3. 江面低空流岚薄雾 (Drifting River Mist Ribbons)
  // =========================================================================
  const mistCanvas = document.createElement('canvas');
  mistCanvas.width = 128;
  mistCanvas.height = 128;
  const mctx = mistCanvas.getContext('2d');
  const mg = mctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  mg.addColorStop(0, 'rgba(220, 234, 235, 0.24)');
  mg.addColorStop(0.55, 'rgba(210, 226, 228, 0.1)');
  mg.addColorStop(1, 'rgba(210, 226, 228, 0)');
  mctx.fillStyle = mg;
  mctx.fillRect(0, 0, 128, 128);
  const mistTex = new THREE.CanvasTexture(mistCanvas);

  const mistPuffs = [];
  const mistMat = new THREE.MeshBasicMaterial({
    map: mistTex,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    side: THREE.DoubleSide
  });

  for (let i = 0; i < 20; i++) {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(9.5, 4.2), mistMat);
    plane.position.set(
      (Math.random() - 0.5) * 14,
      0.55 + Math.random() * 1.4,
      -34 + i * 3.6
    );
    group.add(plane);
    mistPuffs.push({
      mesh: plane,
      baseX: plane.position.x,
      speed: 0.45 + Math.random() * 0.35,
      phase: i * 0.9
    });
  }

  // =========================================================================
  // 4. 漂流荷花河灯 (Floating Glowing Lotus River Lanterns for Dusk & Night)
  // =========================================================================
  const riverLanternGroup = new THREE.Group();
  group.add(riverLanternGroup);
  const riverLanterns = [];
  const lotusFlameMat = new THREE.MeshStandardMaterial({
    color: 0xffb85c,
    emissive: new THREE.Color(0xff7b1c),
    emissiveIntensity: 2.5,
    roughness: 0.3
  });
  const lotusBaseMat = new THREE.MeshStandardMaterial({
    color: 0xe36b7d,
    emissive: new THREE.Color(0x9e2b3c),
    emissiveIntensity: 0.85,
    roughness: 0.5
  });

  for (let i = 0; i < 16; i++) {
    const rl = new THREE.Group();
    const petals = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.12, 0.1, 7), lotusBaseMat);
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), lotusFlameMat);
    flame.position.y = 0.08;
    rl.add(petals, flame);

    if (i % 4 === 0) {
      const pt = new THREE.PointLight(0xff8c38, 0.9, 5.5, 2.0);
      pt.position.y = 0.25;
      rl.add(pt);
    }

    const startZ = -34 + i * 4.4;
    const startX = (Math.sin(i * 3.7) * 0.5) * 3.6;
    rl.position.set(startX, -0.32, startZ);
    riverLanternGroup.add(rl);
    riverLanterns.push({
      group: rl,
      x: startX,
      z: startZ,
      speed: 0.72 + (i % 3) * 0.14,
      phase: i * 1.3
    });
  }

  // =========================================================================
  // 5. 竹叶飞花微粒 (Drifting Bamboo & Willow Leaves)
  // =========================================================================
  const LEAF_COUNT = 75;
  const leafGeom = new THREE.PlaneGeometry(0.14, 0.06);
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x5d8259,
    roughness: 0.7,
    side: THREE.DoubleSide
  });
  const leaves = [];
  for (let i = 0; i < LEAF_COUNT; i++) {
    const m = new THREE.Mesh(leafGeom, leafMat);
    m.position.set(
      (Math.random() - 0.5) * 38,
      1 + Math.random() * 8,
      (Math.random() - 0.5) * 42
    );
    group.add(m);
    leaves.push({
      mesh: m,
      vx: 0.45 + Math.random() * 0.5,
      vy: -(0.55 + Math.random() * 0.45),
      vz: 0.25 + Math.random() * 0.4,
      spin: 1.5 + Math.random() * 2.5
    });
  }

  // Lighting controlled by weather
  const ambientLight = new THREE.AmbientLight(0xc9d8d9, 1.05);
  scene.add(ambientLight);

  const hemiLight = new THREE.HemisphereLight(0xd4e4e6, 0x34423c, 0.55);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xe6efef, 1.15);
  sunLight.position.set(18, 28, -14);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 90;
  const d = 28;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  scene.background = new THREE.Color(0x9fb0b2);
  scene.fog = new THREE.FogExp2(0x9db0b2, 0.0175);

  const state = {
    presetId: 'misty_day',
    rainIntensity: 0.72,
    fogScale: 1.0,
    lightningFlash: 0,
    baseFogDensity: 0.0175,
    baseSkyColor: new THREE.Color(0x9fb0b2)
  };

  function applyPreset(presetId) {
    const p = ATMOSPHERE_PRESETS[presetId] || ATMOSPHERE_PRESETS.misty_day;
    state.presetId = p.id;
    state.rainIntensity = p.rainIntensity;
    state.baseFogDensity = p.fogDensity;
    state.baseSkyColor.setHex(p.skyColor);

    scene.background.setHex(p.skyColor);
    scene.fog.color.setHex(p.fogColor);
    scene.fog.density = p.fogDensity * state.fogScale;

    ambientLight.color.setHex(p.ambientColor);
    ambientLight.intensity = p.ambientIntensity;
    sunLight.color.setHex(p.sunColor);
    sunLight.intensity = p.sunIntensity;
    sunLight.position.set(...p.sunPos);

    riverLanternGroup.visible = p.riverLanternVisible;

    town.applyAtmosphere({
      lanternGlow: p.lanternGlow,
      windowGlow: p.windowGlow,
      wetness: Math.max(0.2, p.rainIntensity),
      mountainTint: p.mountainTint
    });

    return p;
  }

  function setRainIntensity(val) {
    state.rainIntensity = THREE.MathUtils.clamp(val, 0, 1);
    const p = ATMOSPHERE_PRESETS[state.presetId];
    town.applyAtmosphere({
      lanternGlow: p.lanternGlow,
      windowGlow: p.windowGlow,
      wetness: Math.max(0.12, state.rainIntensity)
    });
  }

  function setFogScale(scale) {
    state.fogScale = THREE.MathUtils.clamp(scale, 0.35, 1.85);
    scene.fog.density = state.baseFogDensity * state.fogScale;
    mistMat.opacity = THREE.MathUtils.clamp(0.45 * state.fogScale, 0.1, 0.85);
  }

  function update(elapsed, dt, focusTarget, camera) {
    const activeDrops = Math.floor(MAX_DROPS * state.rainIntensity);
    rainLines.visible = activeDrops > 10;
    rainMat.opacity = 0.18 + state.rainIntensity * 0.26;

    // 1. Update slanting rain streaks centered around camera target
    if (rainLines.visible) {
      const cx = focusTarget.x;
      const cz = focusTarget.z;
      const slantX = 1.35;
      const slantZ = 0.55;
      const streakLen = 0.72 + state.rainIntensity * 0.35;

      for (let i = 0; i < MAX_DROPS; i++) {
        const idx = i * 6;
        if (i >= activeDrops) {
          rainPositions[idx] = 0;
          rainPositions[idx + 1] = -999;
          rainPositions[idx + 2] = 0;
          rainPositions[idx + 3] = 0;
          rainPositions[idx + 4] = -999;
          rainPositions[idx + 5] = 0;
          continue;
        }

        let rx = rainSeeds[i * 3];
        let ry = rainSeeds[i * 3 + 1];
        let rz = rainSeeds[i * 3 + 2];

        ry -= rainSpeeds[i] * dt * (0.7 + state.rainIntensity * 0.45);
        rx += slantX * dt * 2.4;
        rz += slantZ * dt * 2.4;

        if (ry < -0.4) {
          ry = maxH;
          rx = (Math.random() - 0.5) * areaSpan;
          rz = (Math.random() - 0.5) * areaSpan;
        }

        rainSeeds[i * 3] = rx;
        rainSeeds[i * 3 + 1] = ry;
        rainSeeds[i * 3 + 2] = rz;

        const wx = cx + rx;
        const wz = cz + rz;
        rainPositions[idx] = wx;
        rainPositions[idx + 1] = ry;
        rainPositions[idx + 2] = wz;
        rainPositions[idx + 3] = wx - slantX * 0.14;
        rainPositions[idx + 4] = ry + streakLen;
        rainPositions[idx + 5] = wz - slantZ * 0.14;
      }
      rainGeom.attributes.position.needsUpdate = true;
    }

    // 2. Raindrop splashes & expanding ripples
    const activeRipples = Math.floor(RIPPLE_COUNT * state.rainIntensity);
    for (let i = 0; i < RIPPLE_COUNT; i++) {
      const r = ripples[i];
      if (i >= activeRipples) {
        r.mat.opacity = 0;
        continue;
      }
      r.age += dt / r.duration;
      if (r.age >= 1) {
        r.age = 0;
        respawnRipple(r);
      }
      const s = 0.6 + r.age * 3.8;
      r.mesh.scale.setScalar(s);
      r.mat.opacity = (1 - r.age) * 0.36 * state.rainIntensity;
    }

    // 3. Drifting valley mist puffs billboarded gently toward camera
    for (const m of mistPuffs) {
      m.mesh.position.z += m.speed * dt;
      if (m.mesh.position.z > 36) m.mesh.position.z = -36;
      m.mesh.position.x = m.baseX + Math.sin(elapsed * 0.35 + m.phase) * 1.8;
      m.mesh.lookAt(camera.position.x, m.mesh.position.y, camera.position.z);
    }

    // 4. Floating river lotus lanterns
    if (riverLanternGroup.visible) {
      for (const rl of riverLanterns) {
        rl.z += rl.speed * dt;
        if (rl.z > 36) rl.z = -36;
        rl.group.position.z = rl.z;
        rl.group.position.x = rl.x + Math.sin(elapsed * 0.7 + rl.phase) * 0.28;
        rl.group.position.y = -0.32 + Math.sin(elapsed * 2.3 + rl.phase) * 0.025;
      }
    }

    // 5. Drifting bamboo leaves
    for (const lf of leaves) {
      lf.mesh.position.x += lf.vx * dt;
      lf.mesh.position.y += lf.vy * dt;
      lf.mesh.position.z += lf.vz * dt;
      lf.mesh.rotation.x += lf.spin * dt;
      lf.mesh.rotation.y += lf.spin * 0.8 * dt;
      if (lf.mesh.position.y < 0.05) {
        lf.mesh.position.set(
          focusTarget.x + (Math.random() - 0.5) * 34,
          7 + Math.random() * 6,
          focusTarget.z + (Math.random() - 0.5) * 34
        );
      }
    }

    // 6. Subtle distant sheet-lightning in Night Jianghu storm
    const preset = ATMOSPHERE_PRESETS[state.presetId];
    if (preset.lightningChance > 0 && state.rainIntensity > 0.4) {
      if (state.lightningFlash <= 0 && Math.random() < preset.lightningChance * dt) {
        state.lightningFlash = 0.32;
      }
    }
    if (state.lightningFlash > 0) {
      state.lightningFlash = Math.max(0, state.lightningFlash - dt);
      const boost = Math.sin((state.lightningFlash / 0.32) * Math.PI) * 0.55;
      scene.background.copy(state.baseSkyColor).lerp(new THREE.Color(0x6e8ca8), boost);
      ambientLight.intensity = preset.ambientIntensity + boost * 1.8;
    } else {
      scene.background.copy(state.baseSkyColor);
      ambientLight.intensity = preset.ambientIntensity;
    }
  }

  // Initialize default preset
  applyPreset('misty_day');

  return {
    state,
    applyPreset,
    setRainIntensity,
    setFogScale,
    update
  };
}
