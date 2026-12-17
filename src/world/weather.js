import * as THREE from 'three';

export const ATMOSPHERE_PRESETS = {
  misty_day: {
    id: 'misty_day',
    label: '烟雨江南',
    poem: '天青色等烟雨，桃红柳绿映粉墙',
    skyTop: 0x6f878c,
    skyMid: 0x95aaaa,
    fogColor: 0xb4c4c2,
    fogDensity: 0.0145,
    glowDir: [0.45, 0.42, -0.78],
    glowColor: 0xe8efe9,
    glowStrength: 0.35,
    ambientColor: 0xc8d8d8,
    ambientIntensity: 1.12,
    sunColor: 0xebf2f0,
    sunIntensity: 1.25,
    sunPos: [18, 28, -16],
    waterColor: 0x1d3335,
    rainIntensity: 0.65,
    lanternGlow: 1.55,
    windowGlow: 0.85,
    riverLanternVisible: false,
    lightningChance: 0,
    bloomStrength: 0.34,
    mountainTint: [0x4c6366, 0x677e80, 0x859b9c]
  },
  dusk_rain: {
    id: 'dusk_rain',
    label: '暮色听雨',
    poem: '暮霭沉沉楚天阔，朱灯映水卧长桥',
    skyTop: 0x182636,
    skyMid: 0x33485a,
    fogColor: 0x4c5863,
    fogDensity: 0.0155,
    glowDir: [-0.62, 0.22, -0.75],
    glowColor: 0xe89668,
    glowStrength: 0.75,
    ambientColor: 0x7a8fa6,
    ambientIntensity: 0.82,
    sunColor: 0xffae6b,
    sunIntensity: 1.05,
    sunPos: [-24, 12, -20],
    waterColor: 0x13222b,
    rainIntensity: 0.58,
    lanternGlow: 2.35,
    windowGlow: 1.45,
    riverLanternVisible: true,
    lightningChance: 0,
    bloomStrength: 0.48,
    mountainTint: [0x22303d, 0x2f3e4c, 0x3d4b57]
  },
  night_jianghu: {
    id: 'night_jianghu',
    label: '夜雨江湖',
    poem: '江湖夜雨十年灯，寒月流云渡河灯',
    skyTop: 0x070e17,
    skyMid: 0x111f2e,
    fogColor: 0x152331,
    fogDensity: 0.017,
    glowDir: [0.35, 0.48, -0.80],
    glowColor: 0xcbe0f5,
    glowStrength: 0.92,
    ambientColor: 0x3f5873,
    ambientIntensity: 0.56,
    sunColor: 0x8bb4de,
    sunIntensity: 0.55,
    sunPos: [14, 24, -22],
    waterColor: 0x09131c,
    rainIntensity: 0.85,
    lanternGlow: 2.85,
    windowGlow: 1.85,
    riverLanternVisible: true,
    lightningChance: 0.15,
    bloomStrength: 0.58,
    mountainTint: [0x0b141e, 0x101c28, 0x142230]
  },
  after_rain: {
    id: 'after_rain',
    label: '雨后初霁',
    poem: '宿雨初收山色新，落花吹絮渡桥来',
    skyTop: 0x5c8596,
    skyMid: 0x9ab8be,
    fogColor: 0xcdd8d2,
    fogDensity: 0.0095,
    glowDir: [0.55, 0.42, 0.72],
    glowColor: 0xfff0cf,
    glowStrength: 0.70,
    ambientColor: 0xdbe8e4,
    ambientIntensity: 1.2,
    sunColor: 0xfff1d6,
    sunIntensity: 1.95,
    sunPos: [24, 26, 16],
    waterColor: 0x1f3b3d,
    rainIntensity: 0.05,
    lanternGlow: 0.45,
    windowGlow: 0.22,
    riverLanternVisible: false,
    lightningChance: 0,
    bloomStrength: 0.26,
    mountainTint: [0x45615c, 0x617d78, 0x829e98]
  }
};

/**
 * 构建水墨流云天空穹顶着色器（带地平线雾气过渡、暮色霞光/夜雨寒月光晕）
 */
function createAtmosphericSkyDome() {
  const geom = new THREE.SphereGeometry(168, 32, 20);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTopColor: { value: new THREE.Color(0x6f878c) },
      uMidColor: { value: new THREE.Color(0x95aaaa) },
      uHorizonColor: { value: new THREE.Color(0xb4c4c2) },
      uGlowDir: { value: new THREE.Vector3(0.45, 0.42, -0.78).normalize() },
      uGlowColor: { value: new THREE.Color(0xe8efe9) },
      uGlowStrength: { value: 0.35 },
      uTime: { value: 0 }
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vWorldDir;
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uGlowDir;
      uniform vec3 uGlowColor;
      uniform float uGlowStrength;
      uniform float uTime;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p *= 2.03;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 d = normalize(vWorldDir);
        float h = clamp(d.y, 0.0, 1.0);

        // Smooth 3-tier sky wash
        vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.28, h));
        col = mix(col, uTopColor, smoothstep(0.24, 0.85, h));

        // Subtle drifting ink-wash clouds in mid/upper sky
        vec2 cloudUV = d.xz / (d.y + 0.28) * 1.4 + vec2(uTime * 0.012, uTime * 0.006);
        float clouds = fbm(cloudUV);
        float cloudMask = smoothstep(0.06, 0.45, h) * (1.0 - smoothstep(0.55, 0.95, h));
        col = mix(col, mix(uMidColor, uHorizonColor, 0.55), (clouds - 0.45) * 0.32 * cloudMask);

        // Veiled Moon / Twilight Horizon Glow
        float sunDot = max(dot(d, normalize(uGlowDir)), 0.0);
        float wideHalo = pow(sunDot, 5.0) * 0.38;
        float coreHalo = pow(sunDot, 48.0) * 0.65;
        float moonDisc = smoothstep(0.9982, 0.9993, sunDot) * 0.75;
        col += uGlowColor * (wideHalo + coreHalo + moonDisc) * uGlowStrength * (0.65 + 0.35 * clouds);

        // Soft horizon mist blend at base
        col = mix(uHorizonColor, col, smoothstep(-0.02, 0.09, d.y));
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });

  return new THREE.Mesh(geom, mat);
}

/**
 * 构建烟雨细丝、水波涟漪、江面流岚、荷花河灯与落花飞叶天气系统
 */
export function createWeatherSystem(scene, town) {
  const group = new THREE.Group();
  scene.add(group);

  const skyDome = createAtmosphericSkyDome();
  scene.add(skyDome);

  // =========================================================================
  // 1. 如丝细雨 (1,800 Silky Translucent Rain Streaks)
  // =========================================================================
  const MAX_DROPS = 1800;
  const rainPositions = new Float32Array(MAX_DROPS * 6);
  const rainSpeeds = new Float32Array(MAX_DROPS);
  const rainSeeds = new Float32Array(MAX_DROPS * 3);

  const areaSpan = 44;
  const maxH = 22;

  for (let i = 0; i < MAX_DROPS; i++) {
    rainSeeds[i * 3] = (Math.random() - 0.5) * areaSpan;
    rainSeeds[i * 3 + 1] = Math.random() * maxH;
    rainSeeds[i * 3 + 2] = (Math.random() - 0.5) * areaSpan;
    rainSpeeds[i] = 15 + Math.random() * 6;
  }

  const rainGeom = new THREE.BufferGeometry();
  rainGeom.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainMat = new THREE.LineBasicMaterial({
    color: 0xdce8ea,
    transparent: true,
    opacity: 0.20,
    depthWrite: false
  });
  const rainLines = new THREE.LineSegments(rainGeom, rainMat);
  rainLines.frustumCulled = false;
  group.add(rainLines);

  // =========================================================================
  // 2. 雨滴落水与青石街面涟漪
  // =========================================================================
  const RIPPLE_COUNT = 64;
  const rippleGeom = new THREE.RingGeometry(0.045, 0.072, 18);
  rippleGeom.rotateX(-Math.PI * 0.5);

  const ripples = [];
  for (let i = 0; i < RIPPLE_COUNT; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xdfeff0,
      transparent: true,
      opacity: 0,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(rippleGeom, mat);
    group.add(mesh);
    const rObj = {
      mesh,
      mat,
      age: Math.random(),
      duration: 0.7 + Math.random() * 0.55
    };
    ripples.push(rObj);
    respawnRipple(rObj);
  }

  function respawnRipple(r) {
    if (Math.random() < 0.58) {
      r.mesh.position.set((Math.random() - 0.5) * 9.2, -0.33, (Math.random() - 0.5) * 50);
    } else {
      const bank = Math.random() < 0.5 ? -1 : 1;
      const rx = bank * (5.8 + Math.random() * 8.5);
      const rz = (Math.random() - 0.5) * 42;
      r.mesh.position.set(rx, town.getGroundHeight(rx, rz) + 0.02, rz);
    }
  }

  // =========================================================================
  // 3. 江面低空流岚薄雾 (Soft Drifting River Mist Wisps)
  // =========================================================================
  const mistCanvas = document.createElement('canvas');
  mistCanvas.width = 128;
  mistCanvas.height = 128;
  const mctx = mistCanvas.getContext('2d');
  const mg = mctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  mg.addColorStop(0, 'rgba(225, 238, 238, 0.18)');
  mg.addColorStop(0.55, 'rgba(212, 228, 229, 0.07)');
  mg.addColorStop(1, 'rgba(212, 228, 229, 0)');
  mctx.fillStyle = mg;
  mctx.fillRect(0, 0, 128, 128);
  const mistTex = new THREE.CanvasTexture(mistCanvas);

  const mistMat = new THREE.MeshBasicMaterial({
    map: mistTex,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
    side: THREE.DoubleSide
  });

  const mistPuffs = [];
  for (let i = 0; i < 16; i++) {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(11.0, 4.2), mistMat);
    plane.position.set((Math.random() - 0.5) * 12, 0.5 + Math.random() * 1.2, -32 + i * 4.2);
    group.add(plane);
    mistPuffs.push({
      mesh: plane,
      baseX: plane.position.x,
      speed: 0.4 + Math.random() * 0.3,
      phase: i * 0.9
    });
  }

  // =========================================================================
  // 4. 漂流荷花河灯 (Glowing Lotus River Lanterns with Soft Halo Sprites)
  // =========================================================================
  const riverLanternGroup = new THREE.Group();
  group.add(riverLanternGroup);
  const riverLanterns = [];
  const lotusFlameMat = new THREE.MeshStandardMaterial({
    color: 0xffca7a,
    emissive: new THREE.Color(0xff8424),
    emissiveIntensity: 2.4,
    roughness: 0.25
  });
  const lotusBaseMat = new THREE.MeshStandardMaterial({
    color: 0xeb7a8e,
    emissive: new THREE.Color(0xb03048),
    emissiveIntensity: 0.95,
    roughness: 0.45
  });

  for (let i = 0; i < 16; i++) {
    const rl = new THREE.Group();
    const petals = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.11, 0.09, 7), lotusBaseMat);
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), lotusFlameMat);
    flame.position.y = 0.08;
    const halo = new THREE.Sprite(town.mats.lanternHalo);
    halo.position.y = 0.12;
    halo.scale.set(0.95, 0.95, 1);
    rl.add(petals, flame, halo);

    const startZ = -34 + i * 4.4;
    const startX = Math.sin(i * 3.7) * 1.9;
    rl.position.set(startX, -0.32, startZ);
    riverLanternGroup.add(rl);
    riverLanterns.push({
      group: rl,
      x: startX,
      z: startZ,
      speed: 0.68 + (i % 3) * 0.14,
      phase: i * 1.3
    });
  }

  // =========================================================================
  // 5. 烟雨落花与竹叶微粒 (Drifting Pink Peach Petals & Bamboo Leaves!)
  // =========================================================================
  const PETAL_COUNT = 80;
  const petalGeom = new THREE.CircleGeometry(0.055, 5);
  const pinkPetalMat = new THREE.MeshStandardMaterial({
    color: 0xf5b3c4,
    emissive: new THREE.Color(0x521c2a),
    emissiveIntensity: 0.25,
    roughness: 0.6,
    side: THREE.DoubleSide
  });
  const bambooLeafMat = new THREE.MeshStandardMaterial({
    color: 0x5c8558,
    roughness: 0.68,
    side: THREE.DoubleSide
  });

  const petals = [];
  for (let i = 0; i < PETAL_COUNT; i++) {
    const isPetal = i % 3 !== 0;
    const m = new THREE.Mesh(petalGeom, isPetal ? pinkPetalMat : bambooLeafMat);
    if (!isPetal) m.scale.set(1.8, 0.55, 1);
    m.position.set(
      (Math.random() - 0.5) * 34,
      1 + Math.random() * 7,
      (Math.random() - 0.5) * 38
    );
    group.add(m);
    petals.push({
      mesh: m,
      vx: 0.42 + Math.random() * 0.45,
      vy: -(0.45 + Math.random() * 0.38),
      vz: 0.22 + Math.random() * 0.35,
      spin: 1.4 + Math.random() * 2.2,
      phase: i * 0.7
    });
  }

  // Scene Lights
  const ambientLight = new THREE.AmbientLight(0xc8d8d8, 1.12);
  scene.add(ambientLight);

  const hemiLight = new THREE.HemisphereLight(0xdce8e8, 0x2c3834, 0.6);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xebf2f0, 1.25);
  sunLight.position.set(18, 28, -16);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 92;
  const d = 28;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  scene.fog = new THREE.FogExp2(0xb4c4c2, 0.0145);

  const state = {
    presetId: 'misty_day',
    rainIntensity: 0.65,
    fogScale: 1.0,
    lightningFlash: 0,
    baseFogDensity: 0.0145,
    bloomStrength: 0.34
  };

  let onBloomChange = null;
  function setBloomCallback(fn) {
    onBloomChange = fn;
  }

  function applyPreset(presetId) {
    const p = ATMOSPHERE_PRESETS[presetId] || ATMOSPHERE_PRESETS.misty_day;
    state.presetId = p.id;
    state.rainIntensity = p.rainIntensity;
    state.baseFogDensity = p.fogDensity;
    state.bloomStrength = p.bloomStrength;

    // Update sky dome shader uniforms
    const u = skyDome.material.uniforms;
    u.uTopColor.value.setHex(p.skyTop);
    u.uMidColor.value.setHex(p.skyMid);
    u.uHorizonColor.value.setHex(p.fogColor);
    u.uGlowDir.value.set(...p.glowDir).normalize();
    u.uGlowColor.value.setHex(p.glowColor);
    u.uGlowStrength.value = p.glowStrength;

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
      wetness: Math.max(0.24, p.rainIntensity),
      mountainTint: p.mountainTint,
      waterColor: p.waterColor,
      sunColor: p.sunColor,
      sunDir: new THREE.Vector3(...p.sunPos)
    });

    if (onBloomChange) onBloomChange(p.bloomStrength);

    return p;
  }

  function setRainIntensity(val) {
    state.rainIntensity = THREE.MathUtils.clamp(val, 0, 1);
    const p = ATMOSPHERE_PRESETS[state.presetId];
    town.applyAtmosphere({
      lanternGlow: p.lanternGlow,
      windowGlow: p.windowGlow,
      wetness: Math.max(0.15, state.rainIntensity)
    });
  }

  function setFogScale(scale) {
    state.fogScale = THREE.MathUtils.clamp(scale, 0.35, 1.85);
    scene.fog.density = state.baseFogDensity * state.fogScale;
    mistMat.opacity = THREE.MathUtils.clamp(0.42 * state.fogScale, 0.08, 0.78);
  }

  function update(elapsed, dt, focusTarget, camera) {
    skyDome.position.copy(camera.position);
    skyDome.material.uniforms.uTime.value = elapsed;

    const activeDrops = Math.floor(MAX_DROPS * state.rainIntensity);
    rainLines.visible = activeDrops > 10;
    rainMat.opacity = 0.11 + state.rainIntensity * 0.16;

    if (rainLines.visible) {
      const cx = focusTarget.x;
      const cz = focusTarget.z;
      const slantX = 1.15;
      const slantZ = 0.45;
      const streakLen = 0.48 + state.rainIntensity * 0.24;

      for (let i = 0; i < MAX_DROPS; i++) {
        const idx = i * 6;
        if (i >= activeDrops) {
          rainPositions[idx + 1] = -999;
          rainPositions[idx + 4] = -999;
          continue;
        }

        let rx = rainSeeds[i * 3];
        let ry = rainSeeds[i * 3 + 1];
        let rz = rainSeeds[i * 3 + 2];

        ry -= rainSpeeds[i] * dt * (0.72 + state.rainIntensity * 0.42);
        rx += slantX * dt * 2.1;
        rz += slantZ * dt * 2.1;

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
        rainPositions[idx + 3] = wx - slantX * 0.10;
        rainPositions[idx + 4] = ry + streakLen;
        rainPositions[idx + 5] = wz - slantZ * 0.10;
      }
      rainGeom.attributes.position.needsUpdate = true;
    }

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
      r.mesh.scale.setScalar(0.6 + r.age * 3.6);
      r.mat.opacity = (1 - r.age) * 0.30 * state.rainIntensity;
    }

    for (const m of mistPuffs) {
      m.mesh.position.z += m.speed * dt;
      if (m.mesh.position.z > 35) m.mesh.position.z = -35;
      m.mesh.position.x = m.baseX + Math.sin(elapsed * 0.35 + m.phase) * 1.6;
      m.mesh.lookAt(camera.position.x, m.mesh.position.y, camera.position.z);
    }

    if (riverLanternGroup.visible) {
      for (const rl of riverLanterns) {
        rl.z += rl.speed * dt;
        if (rl.z > 36) rl.z = -36;
        rl.group.position.z = rl.z;
        rl.group.position.x = rl.x + Math.sin(elapsed * 0.7 + rl.phase) * 0.26;
        rl.group.position.y = -0.32 + Math.sin(elapsed * 2.2 + rl.phase) * 0.022;
      }
    }

    for (const pt of petals) {
      pt.mesh.position.x += (pt.vx + Math.sin(elapsed * 1.4 + pt.phase) * 0.25) * dt;
      pt.mesh.position.y += pt.vy * dt;
      pt.mesh.position.z += pt.vz * dt;
      pt.mesh.rotation.x += pt.spin * dt;
      pt.mesh.rotation.y += pt.spin * 0.8 * dt;
      if (pt.mesh.position.y < 0.04) {
        pt.mesh.position.set(
          focusTarget.x + (Math.random() - 0.5) * 30,
          6 + Math.random() * 5,
          focusTarget.z + (Math.random() - 0.5) * 30
        );
      }
    }

    // Sheet lightning in midnight rainstorm
    const preset = ATMOSPHERE_PRESETS[state.presetId];
    if (preset.lightningChance > 0 && state.rainIntensity > 0.4) {
      if (state.lightningFlash <= 0 && Math.random() < preset.lightningChance * dt) {
        state.lightningFlash = 0.30;
      }
    }
    if (state.lightningFlash > 0) {
      state.lightningFlash = Math.max(0, state.lightningFlash - dt);
      const boost = Math.sin((state.lightningFlash / 0.30) * Math.PI) * 0.5;
      ambientLight.intensity = preset.ambientIntensity + boost * 1.8;
    } else {
      ambientLight.intensity = preset.ambientIntensity;
    }
  }

  applyPreset('dusk_rain');

  return {
    state,
    setBloomCallback,
    applyPreset,
    setRainIntensity,
    setFogScale,
    update
  };
}
